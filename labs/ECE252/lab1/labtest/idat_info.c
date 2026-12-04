/**
 * VARIANT 2: verify PNG signature, walk the chunks until IDAT, then print
 * everything about it: offset, length, CRC check, decompressed size, and
 * the first pixel.
 *
 *   gcc -Wall -g -std=c99 -o idat_info idat_info.c crc.c -lz
 *   ./idat_info WEEF_1.png
 *
 * Unlike IHDR, IDAT is NOT at a fixed offset (other chunks could sit in
 * between), so you find it with a loop:
 *
 *   pos = 8
 *   loop:
 *     fseek(fp, pos, SEEK_SET)
 *     read length (4), type (4)
 *     if type == "IDAT": found, data starts at pos + 8
 *     pos += 4 + 4 + length + 4        <- skip to next chunk
 *
 * For the images in this course there is exactly one IDAT and it is the
 * second chunk, so pos will be 33 on the first hit.
 */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <arpa/inet.h>   /* ntohl */
#include <zlib.h>        /* uncompress() */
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

    /* ---- grab width/height from IHDR so we can size the inflate buffer ---- */
    unsigned int w_be, h_be;
    fseek(fp, 16, SEEK_SET);
    fread(&w_be, 4, 1, fp);
    fread(&h_be, 4, 1, fp);
    unsigned int width  = ntohl(w_be);
    unsigned int height = ntohl(h_be);

    /* ---- walk chunks until IDAT ---- */
    long pos = 8;                    /* first chunk starts right after the sig */
    unsigned int length = 0;
    unsigned char type[5] = {0};
    int found = 0;

    while (!found) {
        unsigned int len_be;
        if (fseek(fp, pos, SEEK_SET) != 0) break;
        if (fread(&len_be, 4, 1, fp) != 1) break;      /* hit EOF: no IDAT */
        if (fread(type, 1, 4, fp) != 4) break;
        length = ntohl(len_be);

        if (memcmp(type, "IDAT", 4) == 0) {
            found = 1;               /* fp is now positioned at IDAT data */
        } else if (memcmp(type, "IEND", 4) == 0) {
            break;                   /* reached the end without an IDAT */
        } else {
            pos += 4 + 4 + length + 4;   /* skip this whole chunk */
        }
    }

    if (!found) {
        printf("%s: no IDAT chunk found\n", argv[1]);
        fclose(fp);
        return 1;
    }

    /* ---- read IDAT data + CRC ---- */
    unsigned char *data = malloc(length);
    if (data == NULL) { perror("malloc"); fclose(fp); return 1; }

    if (fread(data, 1, length, fp) != length) {
        fprintf(stderr, "short read on IDAT data\n");
        free(data); fclose(fp); return 1;
    }
    unsigned int crc_be;
    fread(&crc_be, 4, 1, fp);
    unsigned int crc_expected = ntohl(crc_be);
    fclose(fp);

    /* ---- CRC over type + data ---- */
    unsigned char *crc_buf = malloc(4 + length);
    memcpy(crc_buf, type, 4);
    memcpy(crc_buf + 4, data, length);
    unsigned int crc_computed = (unsigned int)crc(crc_buf, 4 + length);
    free(crc_buf);

    /* ---- inflate (decompress) the pixel data ----
       Expected raw size: each scanline = 1 filter byte + width*4 (RGBA). */
    unsigned long raw_expected = (unsigned long)height * (width * 4 + 1);
    unsigned char *raw = malloc(raw_expected);
    unsigned long raw_len = raw_expected;    /* in: capacity, out: bytes written */
    int zret = uncompress(raw, &raw_len, data, length);
    /* mem_inf(raw, &raw_len, data, length) from zutil.c does the same thing */

    /* ---- print ---- */
    printf("%s: %u x %u\n", argv[1], width, height);
    printf("  IDAT offset     : %ld  (length field at %ld, type at %ld, data at %ld)\n",
           pos, pos, pos + 4, pos + 8);
    printf("  IDAT length     : %u bytes (compressed)\n", length);
    printf("  first 8 bytes   : ");
    for (unsigned int i = 0; i < 8 && i < length; i++) printf("%02x ", data[i]);
    printf("\n");
    printf("  CRC expected    : %08x\n", crc_expected);
    printf("  CRC computed    : %08x  (%s)\n", crc_computed,
           crc_expected == crc_computed ? "ok" : "MISMATCH");

    if (zret == Z_OK) {
        printf("  inflated size   : %lu bytes (expected %lu, %s)\n", raw_len, raw_expected,
               raw_len == raw_expected ? "ok" : "MISMATCH");
        printf("  ratio           : %.1f%%\n", 100.0 * length / raw_len);
        /* raw[0] is scanline 0's filter byte, raw[1..4] is pixel (0,0) */
        printf("  row 0 filter    : %u\n", raw[0]);
        printf("  pixel (0,0)     : R=%u G=%u B=%u A=%u\n", raw[1], raw[2], raw[3], raw[4]);
    } else {
        printf("  inflate failed  : zlib error %d\n", zret);
    }

    free(raw);
    free(data);
    return 0;
}
