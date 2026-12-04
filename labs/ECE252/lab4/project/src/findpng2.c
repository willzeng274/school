// findpng2 [-t NUM] [-m NUM] [-v LOGFILE] SEED_URL
//   -t  crawler threads, exactly NUM pthread_create calls   default 1
//   -m  stop after this many unique PNG URLs                default 50
//   -v  log every visited URL, one per line                 default off
// writes png_urls.txt (created even if empty), prints the run time.
// e.g. ./findpng2 -t 10 -m 20 -v log.txt http://ece252-1.uwaterloo.ca/lab4
#define _DEFAULT_SOURCE

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <pthread.h>
#include <sys/time.h>
#include <curl/curl.h>
#include <libxml/HTMLparser.h>

static double now_seconds(void) {
    struct timeval tv;
    gettimeofday(&tv, NULL);
    return tv.tv_sec + tv.tv_usec / 1000000.0;
}

// accepts "-t 10", "-t10" and "-t=10"
static const char *opt_value(const char *s) {
    return s[0] == '=' ? s + 1 : s;
}

int main(int argc, char *argv[]) {
    int t = 1;
    int m = 50;
    char *logfile = NULL;
    int c;

    while ((c = getopt(argc, argv, "t:m:v:")) != -1) {
        switch (c) {
        case 't':
            t = atoi(opt_value(optarg));
            break;
        case 'm':
            m = atoi(opt_value(optarg));
            break;
        case 'v':
            logfile = (char *)opt_value(optarg);
            break;
        default:
            fprintf(stderr, "usage: %s [-t NUM] [-m NUM] [-v LOGFILE] SEED_URL\n",
                    argv[0]);
            return 1;
        }
    }
    if (optind != argc - 1 || t < 1 || m < 0) {
        fprintf(stderr, "usage: %s [-t NUM] [-m NUM] [-v LOGFILE] SEED_URL\n",
                argv[0]);
        return 1;
    }
    char *seed = argv[optind];

    double start = now_seconds();
    curl_global_init(CURL_GLOBAL_DEFAULT);
    xmlInitParser();

    // TODO: frontier queue, visited set, png table, all under one mutex
    //       + a condition variable for "frontier got a URL"
    // TODO: t threads: take URL -> curl it -> image/png and signature ok:
    //       add to png table; text/html: add new links to the frontier
    // TODO: stop when m PNGs found, or frontier empty and no thread busy
    (void)seed;
    (void)logfile;

    FILE *out = fopen("png_urls.txt", "w");  // empty file if nothing found
    if (out) {
        fclose(out);
    }

    xmlCleanupParser();
    curl_global_cleanup();
    printf("findpng2 execution time: %.6f seconds\n", now_seconds() - start);
    return 0;
}
