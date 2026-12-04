// fetch.c  -t T threads, each GETs one strip: frag + w x h
#define _DEFAULT_SOURCE
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <pthread.h>
#include <arpa/inet.h>
#include <curl/curl.h>
#ifndef URL
#define URL "http://ece252-1.uwaterloo.ca:2520/image?img=1"
#endif
typedef unsigned char U8;
typedef unsigned int U32;
typedef struct {
    U8 *buf; size_t size, cap;
    int seq;                         // from the header
} RECV_BUF;

static size_t write_cb(char *p, size_t size, size_t n,
                       void *ud) {
    RECV_BUF *r = ud;
    size_t len = size * n;
    if (r->size + len > r->cap) {              // grow
        r->cap = r->cap * 2 + len;
        r->buf = realloc(r->buf, r->cap);
    }
    memcpy(r->buf + r->size, p, len);
    r->size += len;
    return len;                            // must equal len
}
static size_t header_cb(char *p, size_t size, size_t n,
                        void *ud) {
    RECV_BUF *r = ud;
    const char *key = "X-Ece252-Fragment: ";
    size_t k = strlen(key);
    if (size * n > k && !strncmp(p, key, k))
        r->seq = atoi(p + k);
    return size * n;
}
static U32 be32(U8 *p) {
    U32 v; memcpy(&v, p, 4); return ntohl(v);
}

static void *fetch(void *arg) {
    int id = *(int *)arg;
    RECV_BUF r = { malloc(10000), 0, 10000, -1 };
    CURL *c = curl_easy_init();        // 1 handle per thread
    curl_easy_setopt(c, CURLOPT_URL, URL);
    curl_easy_setopt(c, CURLOPT_WRITEFUNCTION, write_cb);
    curl_easy_setopt(c, CURLOPT_WRITEDATA, &r);
    curl_easy_setopt(c, CURLOPT_HEADERFUNCTION, header_cb);
    curl_easy_setopt(c, CURLOPT_HEADERDATA, &r);
    CURLcode rc = curl_easy_perform(c);   // blocks till done
    if (rc != CURLE_OK) {
        fprintf(stderr, "curl: %s\n", curl_easy_strerror(rc));
    } else {
        static const U8 SIG[8] =
            {0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A};
        int png = r.size >= 8 && !memcmp(r.buf, SIG, 8);
        printf("thread %d: fragment %d, %zu bytes, %s", id,
               r.seq, r.size, png ? "png " : "not png\n");
        if (png) printf("%u x %u\n", be32(r.buf + 16),
                        be32(r.buf + 20));
    }
    curl_easy_cleanup(c);
    free(r.buf);
    return NULL;
}

int main(int argc, char *argv[]) {
    int t = 1, c;
    while ((c = getopt(argc, argv, "t:")) != -1)
        if (c == 't') t = atoi(optarg);
    curl_global_init(CURL_GLOBAL_DEFAULT);
    pthread_t tid[t];
    int id[t];
    for (int i = 0; i < t; i++) {
        id[i] = i;
        pthread_create(&tid[i], NULL, fetch, &id[i]);
    }
    for (int i = 0; i < t; i++) pthread_join(tid[i], NULL);
    curl_global_cleanup();
    return 0;
}
