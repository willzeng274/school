# ECE252 Lab 1 test cheat sheet

## Compile and run

```
gcc -Wall -g -std=c99 -o prog prog.c crc.c -lz
./prog file.png
gdb ./prog        run file.png        where        (on segfault)
```

## PNG layout (byte offsets from start of file)

```
 0..7    signature   89 50 4E 47 0D 0A 1A 0A       ("\x89PNG\r\n\x1a\n")
 8..11   IHDR length 00 00 00 0D  (13)
12..15   IHDR type   "IHDR"
16..19   width       big endian u32
20..23   height      big endian u32
24       bit depth   (8)
25       colour type (6 = RGBA)
26       compression (0)
27       filter      (0)
28       interlace   (0)
29..32   IHDR CRC
33..     IDAT chunk: length(4) type(4) data(length) crc(4)
...      IEND chunk: 00 00 00 00 "IEND" AE 42 60 82   (always last, always these 12 bytes)
```

Every chunk = `length(4) | type(4) | data(length) | crc(4)`. Total = 12 + length.
CRC covers **type + data only**, not the length.
All multi-byte ints are **big endian**: `ntohl()` to read, `htonl()` to write. `#include <arpa/inet.h>`.

## Headers

```c
#include <stdio.h>       // fopen fread fseek ftell fwrite fclose printf perror
#include <stdlib.h>      // malloc free exit strtoul
#include <string.h>      // memcmp memcpy strcmp
#include <arpa/inet.h>   // ntohl htonl
#include <zlib.h>        // uncompress compress crc32  (link -lz)
#include "crc.h"         // crc()  from starter png_util
// directory stuff:
#include <dirent.h>      // opendir readdir closedir, struct dirent (d_name)
#include <sys/stat.h>    // lstat, struct stat, S_ISREG S_ISDIR S_ISLNK
```

## Skeleton (memorise this)

```c
static const unsigned char SIG[8] = {0x89,0x50,0x4E,0x47,0x0D,0x0A,0x1A,0x0A};

FILE *fp = fopen(argv[1], "rb");            // "rb+" if you need to write back
if (!fp) { perror(argv[1]); return 1; }

unsigned char sig[8];
if (fread(sig, 1, 8, fp) != 8 || memcmp(sig, SIG, 8) != 0) {
    printf("%s: Not a PNG file\n", argv[1]); fclose(fp); return 1;
}
```

## Read a field at a known offset

```c
unsigned int be;
fseek(fp, 16, SEEK_SET);          // SEEK_SET = from start, SEEK_CUR = from here, SEEK_END = from end
fread(&be, 4, 1, fp);             // fread(ptr, size_of_each, how_many, fp) -> returns how_many on success
unsigned int width = ntohl(be);
```

Reading a 13-byte block then unpacking:

```c
unsigned char d[13];
fseek(fp, 16, SEEK_SET); fread(d, 1, 13, fp);
unsigned int w_be, h_be;
memcpy(&w_be, d, 4); memcpy(&h_be, d + 4, 4);
unsigned int w = ntohl(w_be), h = ntohl(h_be);
unsigned char depth = d[8], ctype = d[9];
```

Don't `fread` straight into a struct: padding + byte order.

## Walk all chunks

```c
long pos = 8;
for (;;) {
    unsigned int len_be, crc_be; unsigned char type[5] = {0};
    fseek(fp, pos, SEEK_SET);
    if (fread(&len_be, 4, 1, fp) != 1) break;          // EOF
    fread(type, 1, 4, fp);
    unsigned int len = ntohl(len_be);

    unsigned char *buf = malloc(4 + len);               // type + data, for CRC
    memcpy(buf, type, 4);
    fread(buf + 4, 1, len, fp);
    fread(&crc_be, 4, 1, fp);

    unsigned int crc_file = ntohl(crc_be);
    unsigned int crc_calc = crc(buf, 4 + len);          // or crc32(0, buf, 4+len) from zlib
    free(buf);

    if (memcmp(type, "IDAT", 4) == 0) { /* found it */ }
    if (memcmp(type, "IEND", 4) == 0) break;
    pos += 12 + len;
}
```

## Write back (fix CRC, change height)

```c
FILE *fp = fopen(path, "rb+");
unsigned int be = htonl(value);
fseek(fp, offset, SEEK_SET);
fwrite(&be, 4, 1, fp);
fclose(fp);                        // MUST close or the write may not flush
```

Changing IHDR height: write at 20, then recompute CRC over bytes 12..28 (17 bytes), write at 29.

## Decompress IDAT

```c
unsigned long raw_len = (unsigned long)h * (w * 4 + 1);   // 1 filter byte + 4 bytes/pixel per row
unsigned char *raw = malloc(raw_len);
uncompress(raw, &raw_len, data, len);      // zlib; or mem_inf(raw, &raw_len, data, len) from zutil.c
// raw[0] = row 0 filter byte, raw[1..4] = pixel (0,0) RGBA
// row r starts at raw[r * (w*4+1)], pixel (x,y) at raw[y*(w*4+1) + 1 + x*4]
```

Compress: `compress(dst, &dst_len, raw, raw_len)` with `dst_len = compressBound(raw_len)`, or `mem_def(dst, &dst_len, raw, raw_len, Z_DEFAULT_COMPRESSION)`.

## File size

```c
fseek(fp, 0, SEEK_END); long size = ftell(fp);      // or: struct stat st; stat(path,&st); st.st_size
```

## Directory walk

```c
DIR *d = opendir(path);
struct dirent *e;
while ((e = readdir(d)) != NULL) {
    if (!strcmp(e->d_name, ".") || !strcmp(e->d_name, "..")) continue;
    char full[4096]; snprintf(full, sizeof full, "%s/%s", path, e->d_name);
    struct stat st; lstat(full, &st);                   // lstat: don't follow symlinks
    if (S_ISDIR(st.st_mode)) recurse(full);
    else if (S_ISREG(st.st_mode)) { /* fopen + check sig */ }
}
closedir(d);
```

## Print formats

```
%u  unsigned int      %lu unsigned long     %ld long
%08x  8-digit hex     %02x  byte as hex     %.4s  first 4 chars of a non-terminated string
```

## Gotchas

- `fread` returns the count of *items*, not bytes, unless size is 1.
- `fopen` mode needs `b` on binary files. `"rb"` read, `"rb+"` read/write existing, `"wb"` create/truncate.
- `ntohl` on **every** 4-byte int read from the file. `htonl` on every one written.
- `type` buffer of 5 bytes zeroed so you can `%s` / `strcmp` it. Or use `memcmp(type, "IHDR", 4)`.
- `malloc(0)` is legal but check `len > 0` before `fread` of data (IEND has length 0).
- CRC of IEND is always `ae426082`. If you compute something else, your CRC is including the length field.
- Signature check: `memcmp`, not `strcmp` (the sig has a 0x00-free but non-ASCII first byte and isn't NUL-terminated).
