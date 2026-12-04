/**
 * VARIANT 4 (the general one): verify PNG signature, then list EVERY chunk
 * with its offset, type, length, and whether its CRC checks out.
 *
 *   gcc -Wall -g -std=c99 -o chunk_list chunk_list.c crc.c
 *   ./chunk_list WEEF_1.png
 *
 * If the test asks for "the second chunk", "all chunk types", "how many
 * chunks", "which chunk is corrupted", etc., this is the skeleton.
 * It's also what pngcheck does under the hood.
 */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <arpa/inet.h>   /* ntohl */
#include "crc.h"

static const unsigned char PNG_SIG[8] = {0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A};

int main(int argc, char *argv[])
{
    if (argc != 2) {
        fprintf(stderr, "Usage: %s <file.png>\n", argv[0]);
        return 1;
    }

    FILE *fp = fopen(argv[1], "rb");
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

    printf("%s\n", argv[1]);
    printf("  #  offset  type  length      crc(file)  crc(calc)  status\n");

    long pos = 8;
    int index = 0;
    int count = 0;
    int bad = 0;

    for (;;) {
        unsigned int len_be, crc_be;
        unsigned char type[5] = {0};

        /* header: length + type */
        if (fseek(fp, pos, SEEK_SET) != 0) break;
        if (fread(&len_be, 4, 1, fp) != 1) break;       /* clean EOF */
        if (fread(type, 1, 4, fp) != 4) break;
        unsigned int length = ntohl(len_be);
        count++;

        /* a corrupted type field may hold non-printable bytes; make a display
           copy with '.' so the table stays aligned (the corrupted sample has
           "END\n"). The CRC must still use the ORIGINAL bytes. */
        unsigned char disp[5] = {0};
        for (int k = 0; k < 4; k++) {
            disp[k] = (type[k] < 0x20 || type[k] > 0x7E) ? '.' : type[k];
        }

        /* data */
        unsigned char *data = malloc(length + 4);       /* +4: room for type in front */
        if (data == NULL) { perror("malloc"); break; }
        memcpy(data, type, 4);                          /* type goes first for CRC */
        if (length > 0 && fread(data + 4, 1, length, fp) != length) {
            printf("  %d  %6ld  %s  %-10u  (truncated: data short)\n", index, pos, disp, length);
            free(data);
            bad++;
            break;
        }

        /* crc */
        if (fread(&crc_be, 4, 1, fp) != 1) {
            printf("  %d  %6ld  %s  %-10u  (truncated: no CRC)\n", index, pos, disp, length);
            free(data);
            bad++;
            break;
        }
        unsigned int crc_file = ntohl(crc_be);
        unsigned int crc_calc = (unsigned int)crc(data, 4 + length);
        free(data);

        int ok = (crc_file == crc_calc);
        if (!ok) bad++;
        printf("  %d  %6ld  %s  %-10u  %08x   %08x   %s\n",
               index, pos, disp, length, crc_file, crc_calc, ok ? "ok" : "CRC MISMATCH");

        if (memcmp(type, "IEND", 4) == 0) break;        /* IEND is last by definition */

        pos += 4 + 4 + length + 4;
        index++;
    }

    fclose(fp);
    printf("  %d chunk(s), %d bad\n", count, bad);
    return bad ? 2 : 0;
}
