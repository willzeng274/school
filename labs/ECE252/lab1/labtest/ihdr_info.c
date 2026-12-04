/**
 * VARIANT 1: verify PNG signature, then print every field of the IHDR chunk.
 *
 *   gcc -Wall -g -std=c99 -o ihdr_info ihdr_info.c crc.c
 *   ./ihdr_info WEEF_1.png
 *
 * File layout (byte offsets from start of file):
 *   0..7    signature        89 50 4E 47 0D 0A 1A 0A
 *   8..11   IHDR length      always 00 00 00 0D (=13)
 *   12..15  IHDR type        "IHDR"
 *   16..28  IHDR data        13 bytes, see below
 *   29..32  IHDR CRC
 *   33..    next chunk (IDAT)
 *
 * IHDR data (13 bytes, all big endian):
 *   +0  width        4 bytes
 *   +4  height       4 bytes
 *   +8  bit depth    1 byte   (8 in this course)
 *   +9  colour type  1 byte   (6 = RGBA in this course)
 *   +10 compression  1 byte   (0)
 *   +11 filter       1 byte   (0)
 *   +12 interlace    1 byte   (0)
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

    /* ---- Step 1: signature (first 8 bytes) ---- */
    unsigned char sig[8];
    if (fread(sig, 1, 8, fp) != 8 || memcmp(sig, PNG_SIG, 8) != 0) {
        printf("%s: Not a PNG file\n", argv[1]);
        fclose(fp);
        return 1;
    }

    /* ---- Step 2: IHDR length + type (bytes 8..15) ----
       We're already at byte 8 after the fread above, but fseek anyway to
       show the pattern. SEEK_SET = absolute offset from start of file. */
    unsigned int len_be;
    unsigned char type[5] = {0};   /* 5 so it's a printable C string */

    fseek(fp, 8, SEEK_SET);
    fread(&len_be, 4, 1, fp);
    fread(type, 1, 4, fp);
    unsigned int length = ntohl(len_be);   /* big endian -> host */

    if (strcmp((char *)type, "IHDR") != 0) {
        printf("%s: first chunk is %s, not IHDR\n", argv[1], type);
        fclose(fp);
        return 1;
    }

    /* ---- Step 3: IHDR data (bytes 16..28) ----
       Read the 13 raw bytes into a buffer, then pick fields out by offset.
       Don't fread into a struct: padding + byte order will bite you. */
    unsigned char data[13];
    fseek(fp, 16, SEEK_SET);
    if (fread(data, 1, 13, fp) != 13) {
        fprintf(stderr, "short read on IHDR data\n");
        fclose(fp);
        return 1;
    }

    unsigned int width_be, height_be;
    memcpy(&width_be,  data + 0, 4);
    memcpy(&height_be, data + 4, 4);
    unsigned int width  = ntohl(width_be);
    unsigned int height = ntohl(height_be);
    unsigned char bit_depth   = data[8];
    unsigned char color_type  = data[9];
    unsigned char compression = data[10];
    unsigned char filter      = data[11];
    unsigned char interlace   = data[12];

    /* ---- Step 4: IHDR CRC (bytes 29..32) ----
       CRC is computed over TYPE + DATA (17 bytes), NOT the length field. */
    unsigned int crc_be;
    fread(&crc_be, 4, 1, fp);          /* file position is already at 29 */
    unsigned int crc_expected = ntohl(crc_be);

    unsigned char crc_buf[4 + 13];
    memcpy(crc_buf, type, 4);
    memcpy(crc_buf + 4, data, 13);
    unsigned int crc_computed = (unsigned int)crc(crc_buf, 17);

    fclose(fp);

    /* ---- Step 5: print ---- */
    printf("%s: %u x %u\n", argv[1], width, height);
    printf("  chunk type   : %s\n", type);
    printf("  chunk length : %u\n", length);
    printf("  width        : %u\n", width);
    printf("  height       : %u\n", height);
    printf("  bit depth    : %u\n", bit_depth);
    printf("  colour type  : %u\n", color_type);
    printf("  compression  : %u\n", compression);
    printf("  filter       : %u\n", filter);
    printf("  interlace    : %u\n", interlace);
    printf("  CRC expected : %08x\n", crc_expected);
    printf("  CRC computed : %08x  (%s)\n", crc_computed,
           crc_expected == crc_computed ? "ok" : "MISMATCH");

    return 0;
}
