// gcc -o lab5 lab5.c -lcurl -lssl -lcrypto
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <ctype.h>
#include <curl/curl.h>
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
    Page pages[5] = {0};
    CURL *handles[5];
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
        // ===== CHANGES: count words (swap this box) =====
        int words = 0, in_word = 0;
        for (size_t j = 0; j < pages[i].size; j++) {
            if (isspace((unsigned char)pages[i].buf[j])) {
                in_word = 0;
            } else if (!in_word) {
                in_word = 1;
                words++;
            }
        }
        printf("%d\n", words);
        // ===== END CHANGES =====
        curl_multi_remove_handle(cm, handles[i]);
        curl_easy_cleanup(handles[i]);
        free(pages[i].buf);
    }
    curl_multi_cleanup(cm);
    curl_global_cleanup();
    return 0;
}

/* ===== ORIGINAL: SHA-256, goes in the CHANGES box (#include <openssl/sha.h>) =====
unsigned char hash[SHA256_DIGEST_LENGTH];
SHA256((unsigned char *)pages[i].buf, pages[i].size, hash);
for (int j = 0; j < SHA256_DIGEST_LENGTH; j++) {
    printf("%02x", hash[j]);
}
printf("\n");
*/
