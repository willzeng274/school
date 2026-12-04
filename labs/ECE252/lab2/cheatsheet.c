// ECE252 lab 2 cheat sheet, everything in one file.  pthreads first.
//
// build: gcc -Wall -g -std=c99 -o all cheatsheet.c crc.c zutil.c -lpthread
// -lcurl -lz
//
// run:   ./all odd 4 1 3 5 7        thread i sums odd numbers 0..Ni
//        ./all sum 4 123            24 random ints, T slices, slice sums
//        ./all min 4 123            same, slice minimums
//        ./all mutex 4 123          same sum via one shared total + mutex
//        ./all skel 3 5 6 7         generic skeleton (prints zeros)
//        ./all fetch -t 4           curl: T threads each GET one strip
//        ./all paster -t 6 -n 1     lab 2 project: all 50 strips -> all.png
//        ./all pnginfo f.png | findpng dir | catpng a.png b.png ...
//        ./all chunks f.png  | pixel f.png x y | height f.png h
//
//        or ln -s all odd (etc) and it picks the tool from its own name

#define _DEFAULT_SOURCE  // must be first: lets -std=c99 see posix

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>  // getopt, usleep
#include <pthread.h>
#include <arpa/inet.h>  // ntohl, htonl
#include <dirent.h>
#include <sys/stat.h>
#include <limits.h>
#include <libgen.h>  // basename
#include <curl/curl.h>
#include "lab_png.h"
#include "crc.h"
#include "zutil.h"

// pthreads

#define N 24  // array size for the sum / min / mutex tests

static int arr[N];

typedef struct {  // one slice of arr, plus that slice's answer
    int start;
    int len;
    long result;
} Part;

// lab2 T N1 .. NT: thread i sums the odd numbers in 0..Ni
// each thread prints its sum, main prints the total.  4 1 3 5 7 ->
// 1 4 9 16 30

static void *odd_work(void *arg) {
    int n = *(int *)arg;
    long *res = malloc(sizeof *res);  // main frees it
    *res = 0;
    for (int i = 1; i <= n; i += 2) {
        *res += i;
    }
    printf("%ld\n", *res);  // the thread prints its own result
    return res;
}

static int odd_main(int argc, char *argv[]) {
    int T = argc > 1 ? atoi(argv[1]) : 0;
    if (T < 1 || argc != T + 2) {
        printf("Error!\n");
        return 0;
    }

    int n[T];
    pthread_t tid[T];
    for (int i = 0; i < T; i++) {
        n[i] = atoi(argv[i + 2]);  // own slot per thread
        pthread_create(&tid[i], NULL, odd_work, &n[i]);
    }

    long total = 0;
    for (int i = 0; i < T; i++) {
        long *r;
        pthread_join(tid[i], (void **)&r);
        total += *r;
        free(r);
    }

    printf("%ld\n", total);
    return 0;
}

// lab2 T S: 24 random ints in T equal slices, one thread per
// slice sums it (MIN: comments show the min version)

static void *sum_work(void *arg) {
    Part *p = arg;
    p->result = 0;  // MIN: = arr[p->start];

    for (int i = p->start; i < p->start + p->len; i++) {
        p->result += arr[i];  // MIN: if (arr[i] < p->result)
                              //          p->result = arr[i];
    }
    printf("%ld\n", p->result);  // the thread prints its own result
    return NULL;
}

static int sum_main(int argc, char *argv[]) {
    if (argc != 3) {
        printf("Error!\n");
        return 0;
    }

    int T = atoi(argv[1]);
    int S = atoi(argv[2]);
    if (T < 1 || N % T != 0 || S <= 0) {
        printf("Error!\n");
        return 0;
    }

    srand(S);
    for (int i = 0; i < N; i++) {
        arr[i] = rand() % 101;  // 0..100 inclusive
    }

    Part part[T];
    pthread_t tid[T];
    for (int i = 0; i < T; i++) {
        part[i].start = i * (N / T);
        part[i].len = N / T;
        pthread_create(&tid[i], NULL, sum_work, &part[i]);
    }

    long total = 0;
    for (int i = 0; i < T; i++) {
        pthread_join(tid[i], NULL);
        total += part[i].result;
    }

    printf("%ld\n", total);
    return 0;
}

// lab2 T S: 24 random ints in T equal slices, one thread per
// slice finds and prints its min, main prints the sum of mins

static void *min_work(void *arg) {
    Part *p = arg;
    p->result = arr[p->start];  // start from first item

    for (int i = p->start; i < p->start + p->len; i++) {
        if (arr[i] < p->result) {
            p->result = arr[i];
        }
    }
    printf("%ld\n", p->result);  // the thread prints its own result
    return NULL;
}

static int min_main(int argc, char *argv[]) {
    if (argc != 3) {
        printf("Error!\n");
        return 0;
    }

    int T = atoi(argv[1]);
    int S = atoi(argv[2]);
    if (T < 1 || N % T != 0 || S <= 0) {
        printf("Error!\n");
        return 0;
    }

    srand(S);
    for (int i = 0; i < N; i++) {
        arr[i] = rand() % 101;  // 0..100 inclusive
    }

    Part part[T];
    pthread_t tid[T];
    for (int i = 0; i < T; i++) {
        part[i].start = i * (N / T);
        part[i].len = N / T;
        pthread_create(&tid[i], NULL, min_work, &part[i]);
    }

    long total = 0;
    for (int i = 0; i < T; i++) {
        pthread_join(tid[i], NULL);
        total += part[i].result;
    }

    printf("%ld\n", total);
    return 0;
}

// same sum, but every thread adds into ONE shared total under a mutex
// instead of writing to its own slot

static long shared_total = 0;

static pthread_mutex_t shared_lock = PTHREAD_MUTEX_INITIALIZER;

static void *mutex_work(void *arg) {
    Part *p = arg;
    long s = 0;
    for (int i = p->start; i < p->start + p->len; i++) {
        s += arr[i];
    }

    pthread_mutex_lock(&shared_lock);  // critical section
    shared_total += s;
    pthread_mutex_unlock(&shared_lock);

    printf("%ld\n", s);  // thread prints its own part
    return NULL;
}

static int mutex_main(int argc, char *argv[]) {
    if (argc != 3) {
        printf("Error!\n");
        return 0;
    }

    int T = atoi(argv[1]);
    int S = atoi(argv[2]);
    if (T < 1 || N % T != 0 || S <= 0) {
        printf("Error!\n");
        return 0;
    }

    srand(S);
    for (int i = 0; i < N; i++) {
        arr[i] = rand() % 101;
    }

    Part part[T];
    pthread_t tid[T];
    for (int i = 0; i < T; i++) {
        part[i].start = i * (N / T);
        part[i].len = N / T;
        pthread_create(&tid[i], NULL, mutex_work, &part[i]);
    }

    for (int i = 0; i < T; i++) {
        pthread_join(tid[i], NULL);
    }

    printf("%ld\n", shared_total);
    return 0;
}

// skeleton: parse, validate, T threads, join in order, total

typedef struct {  // a thread's inputs + its answer
    int id;
    int in;
    long out;
} Job;

static void *skel_work(void *arg) {
    Job *j = arg;
    j->out = 0;   // ... compute from j->in ...
    return NULL;  // answer is in the struct
}

static int skel_main(int argc, char *argv[]) {
    int T = argc > 1 ? atoi(argv[1]) : 0;
    if (T < 1) {
        printf("Error!\n");
        return 0;
    }

    Job job[T];
    pthread_t tid[T];
    for (int i = 0; i < T; i++) {
        job[i].id = i;
        job[i].in = argc > i + 2 ? atoi(argv[i + 2]) : 0;
        if (pthread_create(&tid[i], NULL, skel_work, &job[i])) {
            perror("pthread_create");
            return 1;
        }
    }

    long total = 0;
    for (int i = 0; i < T; i++) {
        pthread_join(tid[i], NULL);
        printf("%ld\n", job[i].out);
        total += job[i].out;
    }

    printf("%ld\n", total);
    return 0;
}

// shared counter instead of per-thread slots:
//   static long total;
//   static pthread_mutex_t m = PTHREAD_MUTEX_INITIALIZER;
//   pthread_mutex_lock(&m); total += x;
//   pthread_mutex_unlock(&m);
// thread returns a malloc'd value instead:
//   long *r = malloc(sizeof *r); *r = ...; return r;
//   pthread_join(tid[i], (void **)&r); total += *r; free(r);

// curl

// fetch.c  -t T threads, each GETs one strip: frag + w x h
#ifndef URL
#define URL "http://ece252-1.uwaterloo.ca:2520/image?img=1"
#endif

typedef struct {
    U8 *buf;
    size_t size;
    size_t cap;
    int seq;  // from the header
} RECV_BUF;

static size_t write_cb(char *p, size_t size, size_t n, void *ud) {
    RECV_BUF *r = ud;
    size_t len = size * n;
    if (r->size + len > r->cap) {  // grow
        r->cap = r->cap * 2 + len;
        r->buf = realloc(r->buf, r->cap);
    }
    memcpy(r->buf + r->size, p, len);
    r->size += len;
    return len;  // must equal len
}

static size_t header_cb(char *p, size_t size, size_t n, void *ud) {
    RECV_BUF *r = ud;
    const char *key = "X-Ece252-Fragment: ";
    size_t k = strlen(key);
    if (size * n > k && !strncmp(p, key, k)) {
        r->seq = atoi(p + k);
    }
    return size * n;
}

static U32 be32(U8 *p) {
    U32 v;
    memcpy(&v, p, 4);
    return ntohl(v);
}

static void *fetch_thread(void *arg) {
    int id = *(int *)arg;
    RECV_BUF r = {malloc(10000), 0, 10000, -1};
    CURL *c = curl_easy_init();  // 1 handle per thread
    curl_easy_setopt(c, CURLOPT_URL, URL);
    curl_easy_setopt(c, CURLOPT_WRITEFUNCTION, write_cb);
    curl_easy_setopt(c, CURLOPT_WRITEDATA, &r);
    curl_easy_setopt(c, CURLOPT_HEADERFUNCTION, header_cb);
    curl_easy_setopt(c, CURLOPT_HEADERDATA, &r);
    CURLcode rc = curl_easy_perform(c);  // blocks till done
    if (rc != CURLE_OK) {
        fprintf(stderr, "curl: %s\n", curl_easy_strerror(rc));
    } else {
        static const U8 SIG[8] = {0x89, 0x50, 0x4E, 0x47,
                                  0x0D, 0x0A, 0x1A, 0x0A};
        int png = r.size >= 8 && !memcmp(r.buf, SIG, 8);
        printf("thread %d: fragment %d, %zu bytes, %s", id, r.seq, r.size,
               png ? "png " : "not png\n");
        if (png) {
            printf("%u x %u\n", be32(r.buf + 16), be32(r.buf + 20));
        }
    }
    curl_easy_cleanup(c);
    free(r.buf);
    return NULL;
}

static int fetch_main(int argc, char *argv[]) {
    int t = 1;
    int c;
    while ((c = getopt(argc, argv, "t:")) != -1) {
        if (c == 't') {
            t = atoi(optarg);
        }
    }

    curl_global_init(CURL_GLOBAL_DEFAULT);

    pthread_t tid[t];
    int id[t];

    for (int i = 0; i < t; i++) {
        id[i] = i;
        pthread_create(&tid[i], NULL, fetch_thread, &id[i]);
    }

    for (int i = 0; i < t; i++) {
        pthread_join(tid[i], NULL);
    }
    curl_global_cleanup();
    return 0;
}

// paster: lab 2 project
// ./paster [-t NUM] [-n NUM]   fetch all 50 strips of picture NUM with NUM
// threads spread over the 3 servers, paste them in order into all.png

#ifndef PASTER_URL
#define PASTER_URL "http://ece252-%d.uwaterloo.ca:2520/image?img=%d"
#endif

#ifndef NSTRIPS
#define NSTRIPS 50
#endif

static RECV_BUF strips[NSTRIPS];  // strips[m] = strip with fragment m
static int strips_have = 0;       // how many distinct strips so far
static int paster_img = 1;
static pthread_mutex_t strips_lock = PTHREAD_MUTEX_INITIALIZER;

static void *paster_thread(void *arg) {
    int server = *(int *)arg;
    char url[128];
    snprintf(url, sizeof url, PASTER_URL, server, paster_img);

    CURL *c = curl_easy_init();  // each thread has its own handle
    curl_easy_setopt(c, CURLOPT_URL, url);
    curl_easy_setopt(c, CURLOPT_WRITEFUNCTION, write_cb);
    curl_easy_setopt(c, CURLOPT_HEADERFUNCTION, header_cb);

    while (1) {
        pthread_mutex_lock(&strips_lock);
        int done = strips_have == NSTRIPS;
        pthread_mutex_unlock(&strips_lock);
        if (done) {
            break;
        }

        RECV_BUF r;
        r.buf = malloc(10000);  // strips are under 10 KB, grows if not
        r.size = 0;
        r.cap = 10000;
        r.seq = -1;
        curl_easy_setopt(c, CURLOPT_WRITEDATA, &r);
        curl_easy_setopt(c, CURLOPT_HEADERDATA, &r);

        CURLcode rc = curl_easy_perform(c);
        if (rc != CURLE_OK || r.seq < 0 || r.seq >= NSTRIPS) {
            free(r.buf);  // failed request or no fragment header
            continue;
        }

        pthread_mutex_lock(&strips_lock);
        if (strips[r.seq].buf == NULL) {  // first copy of this strip
            strips[r.seq] = r;
            strips_have++;
            r.buf = NULL;  // the table owns it now
        }
        pthread_mutex_unlock(&strips_lock);

        free(r.buf);  // a duplicate, or NULL if we kept it
    }

    curl_easy_cleanup(c);
    return NULL;
}

static chunk_p paster_chunk(const char *type, U8 *data, U32 len) {
    chunk_p ck = malloc(sizeof(struct chunk));
    ck->length = len;
    memcpy(ck->type, type, 4);
    ck->p_data = data;  // the chunk owns data now
    ck->crc = calculate_chunk_crc(ck);
    return ck;
}

static int paster_main(int argc, char *argv[]) {
    int t = 1;
    int c;
    while ((c = getopt(argc, argv, "t:n:")) != -1) {
        if (c == 't') {
            t = atoi(optarg);
        } else if (c == 'n') {
            paster_img = atoi(optarg);
        } else {
            return 1;
        }
    }
    if (t < 1 || paster_img < 1 || paster_img > 3) {
        fprintf(stderr, "usage: paster [-t NUM] [-n 1..3]\n");
        return 1;
    }

    // 1. download: t threads, thread i uses server i % 3 + 1
    curl_global_init(CURL_GLOBAL_DEFAULT);

    pthread_t tid[t];
    int server[t];
    for (int i = 0; i < t; i++) {
        server[i] = i % 3 + 1;
        pthread_create(&tid[i], NULL, paster_thread, &server[i]);
    }

    for (int i = 0; i < t; i++) {
        pthread_join(tid[i], NULL);
    }

    curl_global_cleanup();

    // 2. inflate every strip's IDAT and stack the rows in order
    //    strip bytes: signature 8, IHDR 25, IDAT length at 33, data at 41
    U32 width = be32(strips[0].buf + 16);
    U32 height = 0;
    U8 *raw = NULL;
    U64 raw_len = 0;

    for (int i = 0; i < NSTRIPS; i++) {
        U8 *b = strips[i].buf;
        U32 h = be32(b + 20);
        U32 idat_len = be32(b + 33);
        U64 need = (U64)h * (width * 4 + 1);
        U64 got = 0;

        raw = realloc(raw, raw_len + need);
        if (mem_inf(raw + raw_len, &got, b + 41, idat_len) != 0) {
            fprintf(stderr, "paster: inflate failed on strip %d\n", i);
            return 1;
        }
        raw_len += got;
        height += h;
    }

    // 3. deflate all rows into one IDAT
    U8 *def = malloc(compressBound(raw_len));
    U64 def_len = 0;
    mem_def(def, &def_len, raw, raw_len, Z_DEFAULT_COMPRESSION);

    // 4. IHDR = strip 0's IHDR data with the total height patched in
    U8 *ihdr = malloc(DATA_IHDR_SIZE);
    memcpy(ihdr, strips[0].buf + 16, DATA_IHDR_SIZE);
    U32 height_be = htonl(height);
    memcpy(ihdr + 4, &height_be, 4);

    simple_PNG_p out = mallocPNG();
    out->p_IHDR = paster_chunk("IHDR", ihdr, DATA_IHDR_SIZE);
    out->p_IDAT = paster_chunk("IDAT", def, def_len);
    out->p_IEND = paster_chunk("IEND", NULL, 0);
    int rc = write_PNG("all.png", out);

    free_png(out);  // also frees ihdr and def
    free(raw);
    for (int i = 0; i < NSTRIPS; i++) {
        free(strips[i].buf);
    }
    return rc == 0 ? 0 : 1;
}

// png (lab 1)

// lab_png functions

static const U8 SIG[8] = {0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A};

int is_png(U8 *buf, size_t n) {
    return buf != NULL && n >= 8 && memcmp(buf, SIG, 8) == 0;
}

chunk_p get_chunk(FILE *fp) {  // fp at chunk start
    chunk_p ck = malloc(sizeof(struct chunk));
    ck->p_data = NULL;
    U32 len;
    U32 c;
    if (fread(&len, 4, 1, fp) != 1 || fread(ck->type, 4, 1, fp) != 1) {
        free(ck);
        return NULL;
    }
    ck->length = ntohl(len);
    if (ck->length) {
        ck->p_data = malloc(ck->length);
        U32 n = fread(ck->p_data, 1, ck->length, fp);
        if (n != ck->length) {
            free_chunk(ck);
            return NULL;
        }
    }
    if (fread(&c, 4, 1, fp) != 1) {
        free_chunk(ck);
        return NULL;
    }
    ck->crc = ntohl(c);
    return ck;
}

int get_png_chunks(simple_PNG_p o, FILE *fp, long off, int wh) {
    fseek(fp, off, wh);  // off = 8
    o->p_IHDR = get_chunk(fp);
    o->p_IDAT = get_chunk(fp);
    o->p_IEND = get_chunk(fp);
    return (o->p_IHDR && o->p_IDAT && o->p_IEND) ? 0 : -1;
}

int get_png_data_IHDR(struct data_IHDR *o, FILE *fp, long off, int wh) {
    U8 b[13];
    U32 w;  // off = 16
    U32 h;
    fseek(fp, off, wh);
    if (fread(b, 1, 13, fp) != 13) {
        return -1;
    }
    memcpy(&w, b, 4);
    memcpy(&h, b + 4, 4);
    o->width = ntohl(w);
    o->height = ntohl(h);
    o->bit_depth = b[8];
    o->color_type = b[9];
    o->compression = b[10];
    o->filter = b[11];
    o->interlace = b[12];
    return 0;
}

U32 calculate_chunk_crc(chunk_p in) {  // crc of type + data
    U8 *buf = malloc(4 + in->length);
    memcpy(buf, in->type, 4);
    if (in->length) {
        memcpy(buf + 4, in->p_data, in->length);
    }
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
    if (c) {
        free(c->p_data);
        free(c);
    }
}

void free_png(simple_PNG_p p) {
    if (!p) {
        return;
    }
    free_chunk(p->p_IHDR);
    free_chunk(p->p_IDAT);
    free_chunk(p->p_IEND);
    free(p);
}

int write_chunk(FILE *fp, chunk_p in) {
    U32 len = htonl(in->length);
    U32 c = htonl(in->crc);
    fwrite(&len, 4, 1, fp);
    fwrite(in->type, 4, 1, fp);
    if (in->length) {
        fwrite(in->p_data, 1, in->length, fp);
    }
    fwrite(&c, 4, 1, fp);
    return 0;
}

int write_PNG(char *path, simple_PNG_p in) {
    FILE *fp = fopen(path, "wb");
    if (!fp) {
        return -1;
    }
    fwrite(SIG, 1, 8, fp);
    write_chunk(fp, in->p_IHDR);
    write_chunk(fp, in->p_IDAT);
    write_chunk(fp, in->p_IEND);
    return fclose(fp);
}

// pnginfo

static int pnginfo_main(int argc, char *argv[]) {
    FILE *fp = fopen(argv[1], "rb");
    if (!fp) {
        perror(argv[1]);
        return 1;
    }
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
    if (!fp) {
        return 0;
    }
    U8 s[8];
    int ok = is_png(s, fread(s, 1, 8, fp));

    fclose(fp);
    return ok;
}

static void walk(const char *dir, int *count) {
    DIR *d = opendir(dir);
    if (!d) {
        return;
    }
    struct dirent *e;
    struct stat st;
    char p[PATH_MAX];
    while ((e = readdir(d))) {
        if (!strcmp(e->d_name, ".") || !strcmp(e->d_name, "..")) {
            continue;
        }
        int n = snprintf(p, sizeof p, "%s/%s", dir, e->d_name);
        if (n < 0) {
            continue;
        }
        lstat(p, &st);  // lstat: symlinks are not followed
        // absolute: realpath(p, full), char full[PATH_MAX]
        if (S_ISDIR(st.st_mode)) {
            walk(p, count);
        } else if (S_ISREG(st.st_mode) && file_is_png(p)) {
            printf("%s\n", p);
            (*count)++;
        }
    }
    closedir(d);
}

static int findpng_main(int argc, char *argv[]) {
    int count = 0;
    walk(argv[1], &count);
    if (!count) {
        printf("findpng: No PNG file found\n");
    }
    return 0;
}

// catpng

static chunk_p make_chunk(const char *type, U8 *data, U32 len) {
    chunk_p ck = malloc(sizeof(struct chunk));
    ck->length = len;
    memcpy(ck->type, type, 4);
    ck->p_data = data;
    ck->crc = calculate_chunk_crc(ck);
    return ck;
}

static int catpng_main(int argc, char *argv[]) {
    U8 *raw = NULL;  // rows of every image, in order
    U64 raw_len = 0;
    U32 width = 0;
    U32 height = 0;
    chunk_p ihdr = NULL;  // first image's IHDR, reused

    for (int i = 1; i < argc; i++) {
        FILE *fp = fopen(argv[i], "rb");
        if (!fp) {
            perror(argv[i]);
            return 1;
        }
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
        if (ih.width != width) {
            return 1;
        }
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
    mem_def(def, &def_len, raw, raw_len, Z_DEFAULT_COMPRESSION);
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
    while (!fseek(fp, pos, SEEK_SET) && (ck = get_chunk(fp))) {
        U32 calc = calculate_chunk_crc(ck);
        printf("%ld %.4s len=%u crc=%08x %s\n", pos, ck->type, ck->length,
               ck->crc, calc == ck->crc ? "ok" : "BAD");
        int end = memcmp(ck->type, "IEND", 4) == 0;
        pos += 12 + ck->length;
        free_chunk(ck);
        if (end) {
            break;
        }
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
    printf("R=%u G=%u B=%u A=%u\n", px[0], px[1], px[2], px[3]);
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
    if (!fp) {
        perror(argv[1]);
        return 1;
    }
    list_chunks(fp);

    fclose(fp);
    return 0;
}

static int pixel_main(int argc, char *argv[]) {  // pixel f.png x y
    if (argc < 4) {
        return 1;
    }
    FILE *fp = fopen(argv[1], "rb");
    if (!fp) {
        perror(argv[1]);
        return 1;
    }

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
    if (argc < 3) {
        return 1;
    }
    FILE *fp = fopen(argv[1], "rb+");
    if (!fp) {
        perror(argv[1]);
        return 1;
    }
    set_height(fp, strtoul(argv[2], NULL, 10));

    fclose(fp);
    return 0;
}

// dispatcher

static const char *TOOLS[] = {
    "odd",     "sum",     "min",    "mutex",  "skel",  "fetch",  "paster",
    "pnginfo", "findpng", "catpng", "chunks", "pixel", "height", NULL};

int main(int argc, char *argv[]) {
    // tool = program name, or the first argument if the name is unknown
    char *tool = basename(argv[0]);
    int known = 0;

    for (int i = 0; TOOLS[i]; i++) {
        known |= !strcmp(tool, TOOLS[i]);
    }
    if (!known) {
        if (argc < 2) {
            fprintf(stderr, "usage: all <tool> <args>\n");
            return 1;
        }
        tool = argv[1];
        argv++;
        argc--;
    }

    if (!strcmp(tool, "odd")) {
        return odd_main(argc, argv);
    }
    if (!strcmp(tool, "sum")) {
        return sum_main(argc, argv);
    }
    if (!strcmp(tool, "min")) {
        return min_main(argc, argv);
    }
    if (!strcmp(tool, "mutex")) {
        return mutex_main(argc, argv);
    }
    if (!strcmp(tool, "skel")) {
        return skel_main(argc, argv);
    }
    if (!strcmp(tool, "fetch")) {
        return fetch_main(argc, argv);
    }
    if (!strcmp(tool, "paster")) {
        return paster_main(argc, argv);
    }
    if (!strcmp(tool, "pnginfo")) {
        return pnginfo_main(argc, argv);
    }
    if (!strcmp(tool, "findpng")) {
        return findpng_main(argc, argv);
    }
    if (!strcmp(tool, "catpng")) {
        return catpng_main(argc, argv);
    }
    if (!strcmp(tool, "chunks")) {
        return chunks_main(argc, argv);
    }
    if (!strcmp(tool, "pixel")) {
        return pixel_main(argc, argv);
    }
    if (!strcmp(tool, "height")) {
        return height_main(argc, argv);
    }
    fprintf(stderr, "unknown tool %s\n", tool);
    return 1;
}

/* Makefile (recipe line starts with a TAB)
CC = gcc
CFLAGS = -Wall -g -std=c99
LDLIBS = -lpthread            # + -lcurl for curl, -lz for zutil
lab2: lab2.c
        $(CC) $(CFLAGS) -o $@ $^ $(LDLIBS)
*/
