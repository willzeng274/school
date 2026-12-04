/**
 * @file lab_png.c
 * @brief PNG chunk read/write helpers shared by pnginfo, findpng, catpng.
 *
 * Byte-order rule: everything inside our structs is HOST order.
 * Conversion (ntohl / htonl) happens only in get_chunk(), get_png_data_IHDR()
 * and write_chunk(), i.e. right at the file boundary.
 */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <arpa/inet.h>   /* ntohl(), htonl() */
#include "lab_png.h"
#include "crc.h"

/* The 8-byte PNG signature: 0x89 'P' 'N' 'G' \r \n 0x1A \n */
static const U8 PNG_SIG[PNG_SIG_SIZE] = {0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A};

/* ------------------------------------------------------------------------ */
/* Signature                                                                 */
/* ------------------------------------------------------------------------ */

int is_png(U8 *buf, size_t n)
{
    if (buf == NULL || n < PNG_SIG_SIZE) {
        return 0;
    }
    return memcmp(buf, PNG_SIG, PNG_SIG_SIZE) == 0;
}

/* ------------------------------------------------------------------------ */
/* Reading                                                                   */
/* ------------------------------------------------------------------------ */

/**
 * Read one chunk starting at the current file position.
 * Returns a malloc'd chunk, or NULL on any short read / allocation failure.
 * Caller owns the result and must free_chunk() it.
 */
chunk_p get_chunk(FILE *fp)
{
    U32 len_be, crc_be;

    chunk_p ck = malloc(sizeof(struct chunk));
    if (ck == NULL) {
        return NULL;
    }
    ck->p_data = NULL;

    /* 4-byte length, big endian on disk */
    if (fread(&len_be, CHUNK_LEN_SIZE, 1, fp) != 1) {
        free(ck);
        return NULL;
    }
    ck->length = ntohl(len_be);

    /* 4-byte type, raw ASCII, no conversion */
    if (fread(ck->type, CHUNK_TYPE_SIZE, 1, fp) != 1) {
        free(ck);
        return NULL;
    }

    /* data: may be zero length (IEND) */
    if (ck->length > 0) {
        ck->p_data = malloc(ck->length);
        if (ck->p_data == NULL) {
            free(ck);
            return NULL;
        }
        if (fread(ck->p_data, 1, ck->length, fp) != ck->length) {
            free_chunk(ck);
            return NULL;
        }
    }

    /* 4-byte CRC, big endian on disk */
    if (fread(&crc_be, CHUNK_CRC_SIZE, 1, fp) != 1) {
        free_chunk(ck);
        return NULL;
    }
    ck->crc = ntohl(crc_be);

    return ck;
}

/**
 * Seek to `offset` (relative to `whence`, same meaning as fseek) and read
 * the three chunks IHDR, IDAT, IEND into `out`.
 * Returns 0 on success, -1 on failure. On failure `out` may be partially
 * filled; free_png() handles that.
 *
 * Only the IHDR type is verified. A corrupted file may have garbage in the
 * later type fields (red-green-16x16-corrupted.png has "END\n" where IEND
 * should be) and we still want to load it so pnginfo can report the CRC
 * mismatch the way pngcheck does.
 */
int get_png_chunks(simple_PNG_p out, FILE *fp, long offset, int whence)
{
    if (fseek(fp, offset, whence) != 0) {
        return -1;
    }

    out->p_IHDR = get_chunk(fp);
    if (out->p_IHDR == NULL || memcmp(out->p_IHDR->type, "IHDR", 4) != 0) {
        return -1;
    }

    out->p_IDAT = get_chunk(fp);
    if (out->p_IDAT == NULL) {
        return -1;
    }

    out->p_IEND = get_chunk(fp);
    if (out->p_IEND == NULL) {
        return -1;
    }

    return 0;
}

/**
 * Read the 13-byte IHDR data field. `offset`/`whence` must point at the
 * first byte of the DATA field (i.e. past the 8-byte length+type).
 * For a normal file that is offset = 8 + 4 + 4 = 16 from SEEK_SET.
 * Returns 0 on success, -1 on failure.
 */
int get_png_data_IHDR(struct data_IHDR *out, FILE *fp, long offset, int whence)
{
    U8 buf[DATA_IHDR_SIZE];

    if (fseek(fp, offset, whence) != 0) {
        return -1;
    }
    if (fread(buf, 1, DATA_IHDR_SIZE, fp) != DATA_IHDR_SIZE) {
        return -1;
    }

    /* Don't fread() straight into the struct: it has padding and the
       U32 fields are big endian on disk. Unpack field by field. */
    U32 w_be, h_be;
    memcpy(&w_be, buf + 0, 4);
    memcpy(&h_be, buf + 4, 4);
    out->width       = ntohl(w_be);
    out->height      = ntohl(h_be);
    out->bit_depth   = buf[8];
    out->color_type  = buf[9];
    out->compression = buf[10];
    out->filter      = buf[11];
    out->interlace   = buf[12];

    return 0;
}

int get_png_width(struct data_IHDR *buf)
{
    return (int)buf->width;
}

int get_png_height(struct data_IHDR *buf)
{
    return (int)buf->height;
}

/* ------------------------------------------------------------------------ */
/* CRC                                                                       */
/* ------------------------------------------------------------------------ */

U32 get_chunk_crc(chunk_p in)
{
    return in->crc;
}

/**
 * CRC covers TYPE followed by DATA. The LENGTH field is NOT included.
 * crc() needs one contiguous buffer, so we glue type+data together.
 */
U32 calculate_chunk_crc(chunk_p in)
{
    U32 n = CHUNK_TYPE_SIZE + in->length;
    U8 *buf = malloc(n);
    if (buf == NULL) {
        return 0;
    }
    memcpy(buf, in->type, CHUNK_TYPE_SIZE);
    if (in->length > 0) {
        memcpy(buf + CHUNK_TYPE_SIZE, in->p_data, in->length);
    }
    U32 result = (U32)crc(buf, (int)n);
    free(buf);
    return result;
}

/* ------------------------------------------------------------------------ */
/* Memory                                                                    */
/* ------------------------------------------------------------------------ */

simple_PNG_p mallocPNG(void)
{
    simple_PNG_p p = malloc(sizeof(struct simple_PNG));
    if (p != NULL) {
        p->p_IHDR = NULL;
        p->p_IDAT = NULL;
        p->p_IEND = NULL;
    }
    return p;
}

void free_chunk(chunk_p in)
{
    if (in == NULL) {
        return;
    }
    free(in->p_data);   /* free(NULL) is a no-op, fine for IEND */
    free(in);
}

void free_png(simple_PNG_p in)
{
    if (in == NULL) {
        return;
    }
    free_chunk(in->p_IHDR);
    free_chunk(in->p_IDAT);
    free_chunk(in->p_IEND);
    free(in);
}

/* ------------------------------------------------------------------------ */
/* Writing                                                                   */
/* ------------------------------------------------------------------------ */

/**
 * Write one chunk at the current file position. Mirror image of get_chunk().
 * Returns 0 on success, -1 on failure.
 */
int write_chunk(FILE *fp, chunk_p in)
{
    U32 len_be = htonl(in->length);
    U32 crc_be = htonl(in->crc);

    if (fwrite(&len_be, CHUNK_LEN_SIZE, 1, fp) != 1) return -1;
    if (fwrite(in->type, CHUNK_TYPE_SIZE, 1, fp) != 1) return -1;
    if (in->length > 0) {
        if (fwrite(in->p_data, 1, in->length, fp) != in->length) return -1;
    }
    if (fwrite(&crc_be, CHUNK_CRC_SIZE, 1, fp) != 1) return -1;

    return 0;
}

/**
 * Write signature + IHDR + IDAT + IEND to `filepath`.
 * Returns 0 on success, -1 on failure.
 */
int write_PNG(char *filepath, simple_PNG_p in)
{
    FILE *fp = fopen(filepath, "wb");
    if (fp == NULL) {
        return -1;
    }

    int rc = 0;
    if (fwrite(PNG_SIG, 1, PNG_SIG_SIZE, fp) != PNG_SIG_SIZE) rc = -1;
    if (rc == 0 && write_chunk(fp, in->p_IHDR) != 0) rc = -1;
    if (rc == 0 && write_chunk(fp, in->p_IDAT) != 0) rc = -1;
    if (rc == 0 && write_chunk(fp, in->p_IEND) != 0) rc = -1;

    if (fclose(fp) != 0) {
        rc = -1;
    }
    return rc;
}
