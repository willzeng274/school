/**
 * VARIANT 3: verify PNG signature, find the IEND chunk, print its details,
 * and check nothing follows it.
 *
 *   gcc -Wall -g -std=c99 -o iend_info iend_info.c crc.c
 *   ./iend_info WEEF_1.png
 *
 * IEND is always the LAST chunk and always looks like this (12 bytes):
 *   00 00 00 00   length = 0
 *   49 45 4E 44   "IEND"
 *   AE 42 60 82   CRC (constant, since type+data is always just "IEND")
 *
 * Two ways to find it:
 *   (a) walk the chunks from offset 8 until type == "IEND"   <- shown here
 *   (b) fseek(fp, -12, SEEK_END) and read 12 bytes            <- shortcut,
 *       only valid if there's no trailing garbage after IEND
 * This program does (a) and then confirms with (b).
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

    /* ---- signature ---- */
    unsigned char sig[8];
    if (fread(sig, 1, 8, fp) != 8 || memcmp(sig, PNG_SIG, 8) != 0) {
        printf("%s: Not a PNG file\n", argv[1]);
        fclose(fp);
        return 1;
    }

    /* ---- file size via fseek/ftell (or use stat() and st_size) ---- */
    fseek(fp, 0, SEEK_END);
    long file_size = ftell(fp);

    /* ---- (a) walk chunks until IEND ---- */
    long pos = 8;
    int chunk_index = 0;
    unsigned int length = 0;
    unsigned char type[5] = {0};
    int found = 0;

    while (!found) {
        unsigned int len_be;
        if (fseek(fp, pos, SEEK_SET) != 0) break;
        if (fread(&len_be, 4, 1, fp) != 1) break;      /* EOF before IEND */
        if (fread(type, 1, 4, fp) != 4) break;
        length = ntohl(len_be);

        if (memcmp(type, "IEND", 4) == 0) {
            found = 1;
        } else {
            pos += 4 + 4 + length + 4;
            chunk_index++;
        }
    }

    if (!found) {
        printf("%s: no IEND chunk found (file truncated or corrupted)\n", argv[1]);
        fclose(fp);
        return 1;
    }

    /* ---- read the CRC (data is zero length so it comes next) ---- */
    unsigned int crc_be;
    fread(&crc_be, 4, 1, fp);
    unsigned int crc_expected = ntohl(crc_be);
    long end_of_iend = ftell(fp);

    /* CRC over type only, since data is empty */
    unsigned int crc_computed = (unsigned int)crc(type, 4);

    /* ---- (b) the shortcut: last 12 bytes of the file ---- */
    unsigned char tail[12];
    fseek(fp, -12, SEEK_END);
    fread(tail, 1, 12, fp);
    fclose(fp);

    /* ---- print ---- */
    printf("%s:\n", argv[1]);
    printf("  file size       : %ld bytes\n", file_size);
    printf("  IEND is chunk # : %d (0-based)\n", chunk_index);
    printf("  IEND offset     : %ld\n", pos);
    printf("  IEND length     : %u  (%s)\n", length, length == 0 ? "ok" : "should be 0");
    printf("  CRC expected    : %08x\n", crc_expected);
    printf("  CRC computed    : %08x  (%s)\n", crc_computed,
           crc_expected == crc_computed ? "ok" : "MISMATCH");
    printf("  bytes after IEND: %ld  (%s)\n", file_size - end_of_iend,
           file_size == end_of_iend ? "ok, IEND is last" : "trailing garbage");
    printf("  last 12 bytes   : ");
    for (int i = 0; i < 12; i++) printf("%02x ", tail[i]);
    printf("\n");

    return 0;
}
