// Lab5.pdf: ./lab5 URL1 .. URL5   (1 to 5 URLs)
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
    if (argc < 2 || argc > 6) {
        printf("Usage Error!\n");
        return 0;
    }
    int cnt = argc - 1;
    Page pages[5] = {0}; CURL *handles[5];
    curl_global_init(CURL_GLOBAL_ALL);
    CURLM *cm = curl_multi_init();
    for (int i = 0; i < cnt; i++) {
        CURL *eh = curl_easy_init();
        curl_easy_setopt(eh, CURLOPT_URL, argv[i + 1]);
        curl_easy_setopt(eh, CURLOPT_WRITEFUNCTION, write_cb);
        curl_easy_setopt(eh, CURLOPT_WRITEDATA, &pages[i]);
        curl_easy_setopt(eh, CURLOPT_FOLLOWLOCATION, 1L);
        curl_multi_add_handle(cm, eh);
        handles[i] = eh;
    }
    int still_running = 0;
    curl_multi_perform(cm, &still_running);
    while (still_running) {
        int numfds = 0;
        curl_multi_wait(cm, NULL, 0, 30000, &numfds);
        curl_multi_perform(cm, &still_running);
    }
    for (int i = 0; i < cnt; i++) {
        unsigned char hash[SHA256_DIGEST_LENGTH];
        SHA256((unsigned char *)pages[i].buf, pages[i].size, hash);
        for (int j = 0; j < SHA256_DIGEST_LENGTH; j++) {
            printf("%02x", hash[j]);
        }
        printf("\n");
        curl_multi_remove_handle(cm, handles[i]);
        curl_easy_cleanup(handles[i]);
        free(pages[i].buf);
    }
    curl_multi_cleanup(cm); curl_global_cleanup();
    return 0;
}
