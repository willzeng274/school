// catpng.c: stack same-width PNG strips vertically into all.png
//   for each input: read chunks, inflate IDAT, append rows to one buffer
//   then: deflate the buffer into one IDAT, reuse first IHDR with new height

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <arpa/inet.h>
#include "lab_png.h"
#include "zutil.h"

// open one PNG, fill *ih from its IHDR, return its three chunks (NULL on error)
static simple_PNG_p load_png(const char *path, struct data_IHDR *ih) {
    FILE *fp = fopen(path, "rb");
    if (!fp) { perror(path); return NULL; }

    U8 sig[8];
    size_t n = fread(sig, 1, 8, fp);
    if (!is_png(sig, n)) {
        printf("%s: Not a PNG file\n", path);
        fclose(fp);
        return NULL;
    }

    simple_PNG_p png = mallocPNG();
    if (get_png_data_IHDR(ih, fp, 16, SEEK_SET) != 0 ||
        get_png_chunks(png, fp, 8, SEEK_SET) != 0) {
        fprintf(stderr, "%s: bad PNG\n", path);
        free_png(png);
        png = NULL;
    }
    fclose(fp);
    return png;
}

// build a chunk around data (chunk takes ownership of data) and compute its crc
static chunk_p make_chunk(const char *type, U8 *data, U32 len) {
    chunk_p ck = malloc(sizeof(struct chunk));
    ck->length = len;
    memcpy(ck->type, type, 4);
    ck->p_data = data;
    ck->crc = calculate_chunk_crc(ck);
    return ck;
}

int main(int argc, char *argv[]) {
    if (argc < 2) { fprintf(stderr, "Usage: %s <png>...\n", argv[0]); return 1; }

    U8 *raw = NULL;          // all inflated rows, stacked in order
    U64 raw_len = 0;
    U32 width = 0, height = 0;
    chunk_p ihdr = NULL;     // first file's IHDR, reused for the output

    for (int i = 1; i < argc; i++) {
        struct data_IHDR ih;
        simple_PNG_p png = load_png(argv[i], &ih);
        if (!png) return 1;

        if (i == 1) { width = ih.width; ihdr = png->p_IHDR; png->p_IHDR = NULL; }
        if (ih.width != width) {
            fprintf(stderr, "%s: width %u != %u\n", argv[i], ih.width, width);
            free_png(png);
            return 1;
        }

        U64 need = (U64)ih.height * (ih.width * 4 + 1);   // rows * (filter + RGBA)
        raw = realloc(raw, raw_len + need);
        U64 got = 0;
        if (mem_inf(raw + raw_len, &got, png->p_IDAT->p_data, png->p_IDAT->length) != 0) {
            fprintf(stderr, "%s: inflate failed\n", argv[i]);
            free_png(png);
            return 1;
        }
        raw_len += got;
        height += ih.height;
        free_png(png);
    }

    U64 def_len = 0;
    U8 *def = malloc(compressBound(raw_len));
    if (mem_def(def, &def_len, raw, raw_len, Z_DEFAULT_COMPRESSION) != 0) {
        fprintf(stderr, "deflate failed\n");
        return 1;
    }

    U32 h_be = htonl(height);
    memcpy(ihdr->p_data + 4, &h_be, 4);      // patch height, then redo its crc
    ihdr->crc = calculate_chunk_crc(ihdr);

    simple_PNG_p out = mallocPNG();
    out->p_IHDR = ihdr;
    out->p_IDAT = make_chunk("IDAT", def, (U32)def_len);
    out->p_IEND = make_chunk("IEND", NULL, 0);
    int rc = write_PNG("all.png", out);
    if (rc != 0) perror("all.png");

    free_png(out);
    free(raw);
    return rc == 0 ? 0 : 1;
}
