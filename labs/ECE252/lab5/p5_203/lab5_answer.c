#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <ctype.h>
#include <curl/curl.h>

typedef struct {
  char *buf;
  size_t size;
} Page;

size_t write_cb(char * data, size_t size, size_t nmemb, void *p) {
  Page *pg = p;
  size_t n = size * nmemb;
  pg->buf = realloc(pg->buf, pg->size + n);
  memcpy(pg->buf + pg->size, data, n);
  pg->size += n;
  return n;
}

int main(int argc, char *argv[]) {
  if (argc < 3 || argc > 7) {
    printf("Error!\n");
    return 0;
  }

  int cnt = argc - 2; // count of URLs, remove ./lab5 <KEYWORD>

  char *keyword = argv[1];
  int word_len = strlen(keyword); // definitely non zero
  // printf("DEBUG: %s, %d\n", keyword, word_len);

  Page pages[5] = {0};
  CURL *handles[5];
  curl_global_init(CURL_GLOBAL_ALL);
  CURLM *cm = curl_multi_init();
  for (int i = 0; i < cnt; ++i) {
    CURL *eh = curl_easy_init();

    curl_easy_setopt(eh, CURLOPT_URL, argv[i+2]);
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

  for (int i = 0; i < cnt; ++i) {
    // BEGIN LOGIC
    int words = 0, idx = 0;

    for (size_t j = 0; j < pages[i].size; ++j) {
      // for each character
      // if space -> word end -> increment word if idx, reset idx to 0
      // else:
      //  if length is already over OR idx == -1, idx = -1, keep going
      //  otherwise check current character, increment idx if valid
      // need to run the if branch another time at the end

      unsigned char c = pages[i].buf[j];

      if (isspace(c)) {
        // word ends here
        if (idx == word_len) {
          ++words;
        }
        idx = 0; // reset to new word
      } else {
        if (idx > word_len) {
          idx = -1; // it's wrong for sure
          continue;
        }
        if (idx == -1) {
          continue; // it was already wrong
        }
        if (tolower(c) != tolower(keyword[idx])) {
          idx = -1;
          continue; // mismatch, it's wrong
        }
        ++idx;
      }
    }
    // last check
    if (idx == word_len) {
      ++words;
    }
    printf("%d\n", words);
    // END LOGIC
    curl_multi_remove_handle(cm, handles[i]);
    curl_easy_cleanup(handles[i]);
    free(pages[i].buf);
  }
  curl_multi_cleanup(cm);
  curl_global_cleanup();
  return 0;
}