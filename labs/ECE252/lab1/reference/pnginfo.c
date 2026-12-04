/**
 * @file pnginfo.c
 * @brief Pre-lab: print "<file>: W x H" for a PNG, "Not a PNG file" otherwise,
 *        plus one line per chunk whose CRC does not match.
 *
 * Usage: ./pnginfo <file>
 */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "lab_png.h"

/* Print a CRC-mismatch line for one chunk if needed. Returns 1 if bad. */
static int check_chunk_crc(chunk_p ck)
{
    U32 computed = calculate_chunk_crc(ck);
    U32 expected = get_chunk_crc(ck);
    if (computed != expected) {
        printf("%.4s chunk CRC error: computed %08x, expected %08x\n",
               ck->type, computed, expected);
        return 1;
    }
    return 0;
}

int main(int argc, char *argv[])
{
    if (argc != 2) {
        fprintf(stderr, "Usage: %s <file>\n", argv[0]);
        return 1;
    }
    const char *path = argv[1];

    FILE *fp = fopen(path, "rb");
    if (fp == NULL) {
        perror(path);
        return 1;
    }

    /* Step 1: signature */
    U8 sig[PNG_SIG_SIZE];
    size_t n = fread(sig, 1, PNG_SIG_SIZE, fp);
    if (!is_png(sig, n)) {
        printf("%s: Not a PNG file\n", path);
        fclose(fp);
        return 0;
    }

    /* Step 2: dimensions from IHDR data, which starts right after
       signature(8) + length(4) + type(4) = byte 16 */
    struct data_IHDR ihdr;
    if (get_png_data_IHDR(&ihdr, fp, PNG_SIG_SIZE + CHUNK_LEN_SIZE + CHUNK_TYPE_SIZE, SEEK_SET) != 0) {
        fprintf(stderr, "%s: failed to read IHDR\n", path);
        fclose(fp);
        return 1;
    }
    printf("%s: %d x %d\n", path, get_png_width(&ihdr), get_png_height(&ihdr));

    /* Step 3: read all three chunks and verify each CRC */
    simple_PNG_p png = mallocPNG();
    if (png == NULL || get_png_chunks(png, fp, PNG_SIG_SIZE, SEEK_SET) != 0) {
        fprintf(stderr, "%s: failed to read chunks\n", path);
        free_png(png);
        fclose(fp);
        return 1;
    }
    fclose(fp);

    /* Like pngcheck: report the first bad chunk and stop. Anything after a
       corrupted chunk is unreliable anyway. */
    if (check_chunk_crc(png->p_IHDR) == 0 &&
        check_chunk_crc(png->p_IDAT) == 0) {
        check_chunk_crc(png->p_IEND);
    }

    free_png(png);
    return 0;
}
