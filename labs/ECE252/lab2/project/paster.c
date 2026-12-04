// paster: fetch all 50 strips of picture N with T threads, paste into all.png
// usage: ./paster [-t NUM] [-n NUM]     defaults: -t 1 -n 1
#define _DEFAULT_SOURCE
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <pthread.h>
#include <curl/curl.h>
#include "lab_png.h"
#include "crc.h"
#include "zutil.h"

int main(int argc, char *argv[]) {
    int t = 1;
    int n = 1;
    int c;
    while ((c = getopt(argc, argv, "t:n:")) != -1) {
        if (c == 't') {
            t = atoi(optarg);
        } else if (c == 'n') {
            n = atoi(optarg);
        } else {
            return 1;
        }
    }
    if (t < 1 || n < 1 || n > 3) {
        fprintf(stderr, "usage: %s [-t NUM] [-n 1..3]\n", argv[0]);
        return 1;
    }

    // TODO: curl_global_init, create t threads, join, paste, write all.png

    return 0;
}
