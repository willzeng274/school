// ECE252 lab 1, everything in one file.
// build:  gcc -Wall -g -std=c99 -o all cheatsheet.c crc.c zutil.c -lz
// run:    ./all pnginfo f.png | ./all findpng dir | ./all catpng a.png b.png
//         ./all chunks f.png | ./all pixel f.png x y | ./all height f.png h
//         or ln -s all pnginfo (etc) and it picks the tool from its name
#define _DEFAULT_SOURCE  // before includes: lets -std=c99 see lstat, realpath
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <arpa/inet.h>
#include <dirent.h>
#include <sys/stat.h>
#include <limits.h>
#include <libgen.h>
#include "lab_png.h"
#include "crc.h"
#include "zutil.h"

// lab_png functions
static const U8 SIG[8] = {0x89,0x50,0x4E,0x47,0x0D,0x0A,0x1A,0x0A};

int is_png(U8 *buf, size_t n) {
    return buf != NULL && n >= 8 && memcmp(buf, SIG, 8) == 0;
}
chunk_p get_chunk(FILE *fp) {  // fp at chunk start
    chunk_p ck = malloc(sizeof(struct chunk));
    ck->p_data = NULL;
    U32 len, c;
    if (fread(&len, 4, 1, fp) != 1 ||
        fread(ck->type, 4, 1, fp) != 1) {
        free(ck);
        return NULL;
    }
    ck->length = ntohl(len);
    if (ck->length) {
        ck->p_data = malloc(ck->length);
        U32 n = fread(ck->p_data, 1, ck->length, fp);
        if (n != ck->length) { free_chunk(ck); return NULL; }
    }
    if (fread(&c, 4, 1, fp) != 1) {
        free_chunk(ck);
        return NULL;
    }
    ck->crc = ntohl(c);
    return ck;
}
int get_png_chunks(simple_PNG_p o, FILE *fp,
                   long off, int wh) {
    fseek(fp, off, wh);  // off = 8
    o->p_IHDR = get_chunk(fp);
    o->p_IDAT = get_chunk(fp);
    o->p_IEND = get_chunk(fp);
    return (o->p_IHDR && o->p_IDAT && o->p_IEND) ? 0 : -1;
}
int get_png_data_IHDR(struct data_IHDR *o, FILE *fp,
                      long off, int wh) {
    U8 b[13]; U32 w, h;  // off = 16
    fseek(fp, off, wh);
    if (fread(b, 1, 13, fp) != 13) return -1;
    memcpy(&w, b, 4); memcpy(&h, b + 4, 4);
    o->width = ntohl(w); o->height = ntohl(h);
    o->bit_depth = b[8]; o->color_type = b[9];
    o->compression = b[10]; o->filter = b[11];
    o->interlace = b[12];
    return 0;
}
U32 calculate_chunk_crc(chunk_p in) {  // crc of type + data
    U8 *buf = malloc(4 + in->length);
    memcpy(buf, in->type, 4);
    if (in->length) memcpy(buf + 4, in->p_data, in->length);
    U32 r = crc(buf, 4 + in->length);
    free(buf);
    return r;
}
simple_PNG_p mallocPNG(void) {
    simple_PNG_p p = malloc(sizeof(struct simple_PNG));
    p->p_IHDR = p->p_IDAT = p->p_IEND = NULL;
    return p;
}
void free_chunk(chunk_p c) {
    if (c) { free(c->p_data); free(c); }
}
void free_png(simple_PNG_p p) {
    if (!p) return;
    free_chunk(p->p_IHDR);
    free_chunk(p->p_IDAT);
    free_chunk(p->p_IEND);
    free(p);
}
int write_chunk(FILE *fp, chunk_p in) {
    U32 len = htonl(in->length), c = htonl(in->crc);
    fwrite(&len, 4, 1, fp);
    fwrite(in->type, 4, 1, fp);
    if (in->length) fwrite(in->p_data, 1, in->length, fp);
    fwrite(&c, 4, 1, fp);
    return 0;
}
int write_PNG(char *path, simple_PNG_p in) {
    FILE *fp = fopen(path, "wb");
    if (!fp) return -1;
    fwrite(SIG, 1, 8, fp);
    write_chunk(fp, in->p_IHDR);
    write_chunk(fp, in->p_IDAT);
    write_chunk(fp, in->p_IEND);
    return fclose(fp);
}

// pnginfo
static int pnginfo_main(int argc, char *argv[]) {
    FILE *fp = fopen(argv[1], "rb");
    if (!fp) { perror(argv[1]); return 1; }
    U8 sig[8];
    if (!is_png(sig, fread(sig, 1, 8, fp))) {
        printf("%s: Not a PNG file\n", argv[1]);
        fclose(fp);
        return 0;
    }
    struct data_IHDR ih;
    get_png_data_IHDR(&ih, fp, 16, SEEK_SET);
    printf("%s: %u x %u\n", argv[1], ih.width, ih.height);
    simple_PNG_p png = mallocPNG();
    get_png_chunks(png, fp, 8, SEEK_SET);
    fclose(fp);
    chunk_p c[3] = {png->p_IHDR, png->p_IDAT, png->p_IEND};
    for (int i = 0; i < 3; i++) {  // first bad crc only
        U32 got = calculate_chunk_crc(c[i]);
        if (got != c[i]->crc) {
            printf("%.4s chunk CRC error: computed %08x, "
                   "expected %08x\n",
                   c[i]->type, got, c[i]->crc);
            break;
        }
    }
    free_png(png);
    return 0;
}

// findpng
static int file_is_png(const char *path) {
    FILE *fp = fopen(path, "rb");
    if (!fp) return 0;
    U8 s[8];
    int ok = is_png(s, fread(s, 1, 8, fp));
    fclose(fp);
    return ok;
}
static void walk(const char *dir, int *count) {
    DIR *d = opendir(dir);
    if (!d) return;
    struct dirent *e; struct stat st; char p[PATH_MAX];
    while ((e = readdir(d))) {
        if (!strcmp(e->d_name, ".") ||
            !strcmp(e->d_name, "..")) continue;
        int n = snprintf(p, sizeof p, "%s/%s",
                         dir, e->d_name);
        if (n < 0) continue;
        lstat(p, &st);  // lstat: symlinks are not followed
        // absolute: realpath(p, full), char full[PATH_MAX]
        if (S_ISDIR(st.st_mode)) walk(p, count);
        else if (S_ISREG(st.st_mode) && file_is_png(p)) {
            printf("%s\n", p);
            (*count)++;
        }
    }
    closedir(d);
}
static int findpng_main(int argc, char *argv[]) {
    int count = 0;
    walk(argv[1], &count);
    if (!count) printf("findpng: No PNG file found\n");
    return 0;
}

// catpng
static chunk_p make_chunk(const char *type,
                          U8 *data, U32 len) {
    chunk_p ck = malloc(sizeof(struct chunk));
    ck->length = len;
    memcpy(ck->type, type, 4);
    ck->p_data = data;
    ck->crc = calculate_chunk_crc(ck);
    return ck;
}
static int catpng_main(int argc, char *argv[]) {
    U8 *raw = NULL;         // rows of every image, in order
    U64 raw_len = 0;
    U32 width = 0, height = 0;
    chunk_p ihdr = NULL;        // first image's IHDR, reused
    for (int i = 1; i < argc; i++) {
        FILE *fp = fopen(argv[i], "rb");
        if (!fp) { perror(argv[i]); return 1; }
        struct data_IHDR ih;
        get_png_data_IHDR(&ih, fp, 16, SEEK_SET);
        simple_PNG_p png = mallocPNG();
        get_png_chunks(png, fp, 8, SEEK_SET);
        fclose(fp);
        if (i == 1) {
            width = ih.width;
            ihdr = png->p_IHDR;
            png->p_IHDR = NULL;  // keep it from free_png
        }
        if (ih.width != width) return 1;
        U64 need = (U64)ih.height * (ih.width * 4 + 1);
        raw = realloc(raw, raw_len + need);
        U64 got = 0;
        chunk_p d = png->p_IDAT;
        mem_inf(raw + raw_len, &got, d->p_data, d->length);
        raw_len += got;
        height += ih.height;
        free_png(png);
    }
    U64 def_len = 0;
    U8 *def = malloc(compressBound(raw_len));
    mem_def(def, &def_len, raw, raw_len,
            Z_DEFAULT_COMPRESSION);
    U32 h = htonl(height);
    memcpy(ihdr->p_data + 4, &h, 4);  // new height + crc
    ihdr->crc = calculate_chunk_crc(ihdr);
    simple_PNG_p out = mallocPNG();
    out->p_IHDR = ihdr;
    out->p_IDAT = make_chunk("IDAT", def, def_len);
    out->p_IEND = make_chunk("IEND", NULL, 0);
    write_PNG("all.png", out);
    free_png(out);
    free(raw);
    return 0;
}

// test snippets
static void list_chunks(FILE *fp) {  // offset type len crc
    long pos = 8;
    chunk_p ck;
    while (!fseek(fp, pos, SEEK_SET) &&
           (ck = get_chunk(fp))) {
        U32 calc = calculate_chunk_crc(ck);
        printf("%ld %.4s len=%u crc=%08x %s\n", pos, ck->type,
               ck->length, ck->crc,
               calc == ck->crc ? "ok" : "BAD");
        int end = memcmp(ck->type, "IEND", 4) == 0;
        pos += 12 + ck->length;
        free_chunk(ck);
        if (end) break;
    }
}
// fix crc in place ("rb+"):
//   c = htonl(calculate_chunk_crc(ck));
//   fseek(fp, pos + 8 + ck->length, SEEK_SET);
//   fwrite(&c, 4, 1, fp);
// set IHDR height ("rb+"): be = htonl(h);
//   fseek(fp, 20, SEEK_SET); fwrite(&be, 4, 1, fp);
//   then re-read the IHDR chunk and fix its crc
// pixel(x,y) = raw[y*(w*4+1) + 1 + x*4]  (exact if filter 0)
// IEND directly: fseek(fp, -12, SEEK_END); e = get_chunk(fp);
// inflate one IDAT: n = (U64)h * (w*4 + 1); raw = malloc(n);
//   mem_inf(raw, &n, idat->p_data, idat->length);
static void print_pixel(U8 *raw, U32 w, U32 x, U32 y) {
    // raw from mem_inf, still FILTERED: exact only if
    // the row's filter byte raw[y*(w*4+1)] is 0
    U8 *px = raw + y * (w * 4 + 1) + 1 + x * 4;
    printf("R=%u G=%u B=%u A=%u\n",
           px[0], px[1], px[2], px[3]);
}
static void fix_crc(FILE *fp, long pos, chunk_p ck) {  // "rb+"
    U32 c = htonl(calculate_chunk_crc(ck));
    fseek(fp, pos + 8 + ck->length, SEEK_SET);
    fwrite(&c, 4, 1, fp);
}
static void set_height(FILE *fp, U32 h) {  // "rb+"
    U32 be = htonl(h);
    fseek(fp, 20, SEEK_SET);
    fwrite(&be, 4, 1, fp);
    fseek(fp, 8, SEEK_SET);
    chunk_p ihdr = get_chunk(fp);
    fix_crc(fp, 8, ihdr);
    free_chunk(ihdr);
}

static int chunks_main(int argc, char *argv[]) {
    (void)argc;
    FILE *fp = fopen(argv[1], "rb");
    if (!fp) { perror(argv[1]); return 1; }
    list_chunks(fp);
    fclose(fp);
    return 0;
}
static int pixel_main(int argc, char *argv[]) {  // pixel f.png x y
    if (argc < 4) return 1;
    FILE *fp = fopen(argv[1], "rb");
    if (!fp) { perror(argv[1]); return 1; }
    struct data_IHDR ih;
    get_png_data_IHDR(&ih, fp, 16, SEEK_SET);
    simple_PNG_p png = mallocPNG();
    get_png_chunks(png, fp, 8, SEEK_SET);
    fclose(fp);
    U64 n = (U64)ih.height * (ih.width * 4 + 1);
    U8 *raw = malloc(n);
    mem_inf(raw, &n, png->p_IDAT->p_data, png->p_IDAT->length);
    print_pixel(raw, ih.width, strtoul(argv[2], NULL, 10),
                strtoul(argv[3], NULL, 10));
    free(raw);
    free_png(png);
    return 0;
}
static int height_main(int argc, char *argv[]) {  // height f.png h
    if (argc < 3) return 1;
    FILE *fp = fopen(argv[1], "rb+");
    if (!fp) { perror(argv[1]); return 1; }
    set_height(fp, strtoul(argv[2], NULL, 10));
    fclose(fp);
    return 0;
}
static const char *TOOLS[] = {"pnginfo", "findpng", "catpng",
                              "chunks", "pixel", "height", NULL};
int main(int argc, char *argv[]) {  // tool = program name or first arg
    char *tool = basename(argv[0]);
    int known = 0;
    for (int i = 0; TOOLS[i]; i++) known |= !strcmp(tool, TOOLS[i]);
    if (!known) {
        if (argc < 2) { fprintf(stderr, "usage: all <tool> <args>\n"); return 1; }
        tool = argv[1]; argv++; argc--;
    }
    if (argc < 2) { fprintf(stderr, "usage: %s <args>\n", tool); return 1; }
    if (!strcmp(tool, "pnginfo")) return pnginfo_main(argc, argv);
    if (!strcmp(tool, "findpng")) return findpng_main(argc, argv);
    if (!strcmp(tool, "catpng"))  return catpng_main(argc, argv);
    if (!strcmp(tool, "chunks"))  return chunks_main(argc, argv);
    if (!strcmp(tool, "pixel"))   return pixel_main(argc, argv);
    if (!strcmp(tool, "height"))  return height_main(argc, argv);
    fprintf(stderr, "unknown tool %s\n", tool);
    return 1;
}

/* Makefile (recipe line starts with a TAB)
CC = gcc
CFLAGS = -Wall -g -std=c99
LDLIBS = -lz          # only when using zutil (zlib compression)
lab1: lab1.c          # $@ = target (lab1), $^ = all dependencies (lab1.c)
	$(CC) $(CFLAGS) -o $@ $^ $(LDLIBS)
*/
