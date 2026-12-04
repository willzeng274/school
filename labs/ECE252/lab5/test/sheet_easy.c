// sequential, curl_easy_perform (lab 2 style)
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <curl/curl.h>
#include <openssl/sha.h>
typedef struct {
    char *buf;
    size_t size;
} Page;
size_t write_cb(char *data, size_t size, size_t nmemb, void *p) {
    Page *pg = p;
    size_t n = size * nmemb;
    pg->buf = realloc(pg->buf, pg->size + n);
    memcpy(pg->buf + pg->size, data, n);
    pg->size += n;
    return n;
}
int main(int argc, char *argv[]) {
    curl_global_init(CURL_GLOBAL_ALL);
    for (int i = 1; i < argc; i++) {
        Page pg = {0};
        CURL *eh = curl_easy_init();
        curl_easy_setopt(eh, CURLOPT_URL, argv[i]);
        curl_easy_setopt(eh, CURLOPT_WRITEFUNCTION, write_cb);
        curl_easy_setopt(eh, CURLOPT_WRITEDATA, &pg);
        curl_easy_setopt(eh, CURLOPT_FOLLOWLOCATION, 1L);
        CURLcode res = curl_easy_perform(eh);
        if (res != CURLE_OK) {
            printf("%s\n", curl_easy_strerror(res));
        }
        unsigned char hash[SHA256_DIGEST_LENGTH];
        SHA256((unsigned char *)pg.buf, pg.size, hash);
        for (int j = 0; j < SHA256_DIGEST_LENGTH; j++) {
            printf("%02x", hash[j]);
        }
        printf("\n");
        curl_easy_cleanup(eh);
        free(pg.buf);
    }
    curl_global_cleanup();
    return 0;
}
