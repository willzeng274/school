/**
 * VARIANT 5 (the WRITE variant): open a PNG read/write, walk the chunks,
 * and for any chunk whose CRC is wrong, recompute it and write the fix
 * back into the file in place.
 *
 *   gcc -Wall -g -std=c99 -o fix_crc fix_crc.c crc.c
 *   cp red-green-16x16-corrupted.png test.png && ./fix_crc test.png
 *
 * Demonstrates the other half of file I/O: fopen "rb+", fseek back to a
 * known offset, htonl, fwrite. Same shape works for "change the height in
 * IHDR" or "zero out a chunk": seek, write, recompute CRC, seek, write CRC.
 *
 * NOTE: red-green-16x16-corrupted.png also has a corrupted IEND *type*
 * ("END\n"), which no CRC fix can repair. This tool will "fix" that chunk's
 * CRC to match its garbage type. That's expected; the point is the mechanics.
 */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <arpa/inet.h>   /* ntohl, htonl */
#include "crc.h"

static const unsigned char PNG_SIG[8] = {0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A};

int main(int argc, char *argv[])
{
    if (argc != 2) {
        fprintf(stderr, "Usage: %s <file.png>   (modifies the file!)\n", argv[0]);
        return 1;
    }

    /* "rb+" = binary, read AND write, file must already exist, not truncated */
    FILE *fp = fopen(argv[1], "rb+");
    if (fp == NULL) {
        perror(argv[1]);
        return 1;
    }

    unsigned char sig[8];
    if (fread(sig, 1, 8, fp) != 8 || memcmp(sig, PNG_SIG, 8) != 0) {
        printf("%s: Not a PNG file\n", argv[1]);
        fclose(fp);
        return 1;
    }

    long pos = 8;
    int fixed = 0;

    for (;;) {
        unsigned int len_be, crc_be;
        unsigned char type[5] = {0};

        if (fseek(fp, pos, SEEK_SET) != 0) break;
        if (fread(&len_be, 4, 1, fp) != 1) break;
        if (fread(type, 1, 4, fp) != 4) break;
        unsigned int length = ntohl(len_be);

        unsigned char *buf = malloc(4 + length);
        if (buf == NULL) { perror("malloc"); break; }
        memcpy(buf, type, 4);
        if (length > 0 && fread(buf + 4, 1, length, fp) != length) { free(buf); break; }

        long crc_offset = pos + 4 + 4 + length;         /* where the CRC lives */
        if (fread(&crc_be, 4, 1, fp) != 1) { free(buf); break; }
        unsigned int crc_file = ntohl(crc_be);
        unsigned int crc_calc = (unsigned int)crc(buf, 4 + length);
        free(buf);

        if (crc_file != crc_calc) {
            printf("%s chunk at %ld: CRC %08x -> %08x\n", type, pos, crc_file, crc_calc);

            /* ---- the write: seek back to the CRC field, write host->big endian ---- */
            unsigned int fixed_be = htonl(crc_calc);
            fseek(fp, crc_offset, SEEK_SET);
            if (fwrite(&fixed_be, 4, 1, fp) != 1) {
                perror("fwrite");
                fclose(fp);
                return 1;
            }
            fixed++;
        }

        if (memcmp(type, "IEND", 4) == 0) break;
        pos += 4 + 4 + length + 4;
    }

    /* fclose flushes the write buffer to disk. Forget this and the fix is lost. */
    if (fclose(fp) != 0) {
        perror("fclose");
        return 1;
    }

    printf("%s: %d CRC(s) fixed\n", argv[1], fixed);
    return 0;
}
