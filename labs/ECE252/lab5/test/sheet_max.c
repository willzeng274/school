// variant: ./v MAX URL ...  MAX at once, finish order, status
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <curl/curl.h>
#include <openssl/evp.h>
typedef struct {
    char *url;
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
void add(CURLM *cm, Page *pg) {
    CURL *eh = curl_easy_init();
    curl_easy_setopt(eh, CURLOPT_URL, pg->url);
    curl_easy_setopt(eh, CURLOPT_WRITEFUNCTION, write_cb);
    curl_easy_setopt(eh, CURLOPT_WRITEDATA, pg);
    curl_easy_setopt(eh, CURLOPT_PRIVATE, pg);
    curl_easy_setopt(eh, CURLOPT_FOLLOWLOCATION, 1L);
    curl_multi_add_handle(cm, eh);
}
void print_hash(Page *pg) {
    unsigned char md[EVP_MAX_MD_SIZE];
    unsigned int len;
    EVP_Digest(pg->buf, pg->size, md, &len, EVP_sha256(), NULL);
    for (unsigned int j = 0; j < len; j++) {
        printf("%02x", md[j]);
    }
    printf("\n");
}
int main(int argc, char *argv[]) {
    if (argc < 3) {
        printf("Usage Error!\n");
        return 0;
    }
    int max = atoi(argv[1]);
    int cnt = argc - 2;
    Page *pages = calloc(cnt, sizeof(Page));
    for (int i = 0; i < cnt; i++) {
        pages[i].url = argv[i + 2];
    }
    curl_global_init(CURL_GLOBAL_ALL);
    CURLM *cm = curl_multi_init();
    int next = 0;
    while (next < cnt && next < max) {
        add(cm, &pages[next++]);
    }
    int still_running = 1;
    while (still_running) {
        int numfds = 0;
        curl_multi_perform(cm, &still_running);
        CURLMsg *msg;
        int left;
        while ((msg = curl_multi_info_read(cm, &left))) {
            if (msg->msg != CURLMSG_DONE) {
                continue;
            }
            CURL *eh = msg->easy_handle;
            Page *pg;
            long code = 0;
            curl_easy_getinfo(eh, CURLINFO_PRIVATE, &pg);
            curl_easy_getinfo(eh, CURLINFO_RESPONSE_CODE, &code);
            if (msg->data.result != CURLE_OK) {
                printf("%s: %s\n", pg->url,
                       curl_easy_strerror(msg->data.result));
            } else {
                printf("%s %ld %zu ", pg->url, code, pg->size);
                print_hash(pg);
            }
            curl_multi_remove_handle(cm, eh);
            curl_easy_cleanup(eh);
            if (next < cnt) {
                add(cm, &pages[next++]);
                still_running = 1;
            }
        }
        if (still_running) {
            curl_multi_wait(cm, NULL, 0, 1000, &numfds);
        }
    }
    for (int i = 0; i < cnt; i++) {
        free(pages[i].buf);
    }
    free(pages);
    curl_multi_cleanup(cm);
    curl_global_cleanup();
    return 0;
}
