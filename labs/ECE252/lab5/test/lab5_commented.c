#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <curl/curl.h>
#include <openssl/sha.h>  // SHA256, SHA256_DIGEST_LENGTH (32)

// one per URL: the downloaded bytes, grown as data arrives
typedef struct {
    char *buf;
    size_t size;
} Page;

// curl calls this many times per URL, each with the next chunk of data.
// p is whatever we passed as CURLOPT_WRITEDATA (this URL's Page).
// must return the number of bytes handled, or curl aborts the transfer.
size_t write_cb(char *data, size_t size, size_t nmemb, void *p) {
    Page *pg = p;
    size_t n = size * nmemb;
    pg->buf = realloc(pg->buf, pg->size + n);  // realloc(NULL, n) = malloc
    memcpy(pg->buf + pg->size, data, n);       // binary safe, not strcpy
    pg->size += n;
    return n;
}

int main(int argc, char *argv[]) {
    if (argc < 2 || argc > 6) {  // 1 to 5 URLs
        printf("Usage Error!\n");
        return 0;
    }
    int cnt = argc - 1;
    Page pages[5] = {0};  // buf = NULL, size = 0
    CURL *handles[5];

    curl_global_init(CURL_GLOBAL_ALL);
    CURLM *cm = curl_multi_init();

    // one easy handle per URL, all added before anything runs
    for (int i = 0; i < cnt; i++) {
        CURL *eh = curl_easy_init();
        curl_easy_setopt(eh, CURLOPT_URL, argv[i + 1]);
        curl_easy_setopt(eh, CURLOPT_WRITEFUNCTION, write_cb);
        curl_easy_setopt(eh, CURLOPT_WRITEDATA, &pages[i]);
        curl_easy_setopt(eh, CURLOPT_FOLLOWLOCATION, 1L);  // follow 301/302
        curl_multi_add_handle(cm, eh);
        handles[i] = eh;
    }

    // perform does whatever work is ready without blocking and sets
    // still_running to the number of unfinished transfers. wait sleeps until
    // a socket has activity (or 30 s), so this loop does not spin the CPU.
    int still_running = 0;
    curl_multi_perform(cm, &still_running);
    while (still_running) {
        int numfds = 0;
        curl_multi_wait(cm, NULL, 0, 30000, &numfds);
        curl_multi_perform(cm, &still_running);
    }

    // everything is downloaded: hash and print in argument order
    for (int i = 0; i < cnt; i++) {
        unsigned char hash[SHA256_DIGEST_LENGTH];
        SHA256((unsigned char *)pages[i].buf, pages[i].size, hash);
        for (int j = 0; j < SHA256_DIGEST_LENGTH; j++) {
            printf("%02x", hash[j]);  // 2 hex digits per byte, 64 chars
        }
        printf("\n");

        curl_multi_remove_handle(cm, handles[i]);  // remove before cleanup
        curl_easy_cleanup(handles[i]);
        free(pages[i].buf);
    }

    curl_multi_cleanup(cm);
    curl_global_cleanup();
    return 0;
}
