/**
 * VARIANT 6 (modify a field): change the height in the IHDR chunk and fix
 * the IHDR CRC so the file stays valid.
 *
 *   gcc -Wall -g -std=c99 -o set_height set_height.c crc.c
 *   cp WEEF_1.png test.png && ./set_height test.png 100 && pngcheck test.png
 *
 * This is the "write to a fixed offset" pattern. Height lives at byte 20
 * (16 + 4). After changing it the CRC at byte 29 is stale and must be
 * recomputed over type(12..15) + data(16..28).
 *
 * The resulting image will be flagged by strict decoders since the IDAT
 * no longer matches the declared height, but the chunk structure and CRCs
 * are all valid, which is what pngcheck verifies.
 */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <arpa/inet.h>   /* ntohl, htonl */
#include "crc.h"

static const unsigned char PNG_SIG[8] = {0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A};

int main(int argc, char *argv[])
{
    if (argc != 3) {
        fprintf(stderr, "Usage: %s <file.png> <new_height>   (modifies the file!)\n", argv[0]);
        return 1;
    }
    unsigned int new_height = (unsigned int)strtoul(argv[2], NULL, 10);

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

    /* read current height */
    unsigned int old_be;
    fseek(fp, 20, SEEK_SET);
    fread(&old_be, 4, 1, fp);
    unsigned int old_height = ntohl(old_be);

    /* write new height at the same spot */
    unsigned int new_be = htonl(new_height);
    fseek(fp, 20, SEEK_SET);
    fwrite(&new_be, 4, 1, fp);

    /* recompute IHDR CRC over type + data = bytes 12..28 (17 bytes) */
    unsigned char buf[17];
    fseek(fp, 12, SEEK_SET);
    fread(buf, 1, 17, fp);                 /* re-read so buf has the NEW height */
    unsigned int crc_be = htonl((unsigned int)crc(buf, 17));

    fseek(fp, 29, SEEK_SET);
    fwrite(&crc_be, 4, 1, fp);

    fclose(fp);

    printf("%s: height %u -> %u, IHDR CRC updated to %08x\n",
           argv[1], old_height, new_height, ntohl(crc_be));
    return 0;
}
