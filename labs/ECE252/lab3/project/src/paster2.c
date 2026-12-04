// paster2 B P C X N
//   B  buffer size in image segments   1..50
//   P  producer processes               1..20
//   C  consumer processes               1..20
//   X  consumer sleep in milliseconds   0..1000
//   N  image number                     1..3
// producers download strips into a shared bounded buffer, consumers
// inflate them into a shared image buffer, the parent writes all.png.
// strip M of image N: http://ece252-1.uwaterloo.ca:2530/image?img=N&part=M
#define _DEFAULT_SOURCE

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <semaphore.h>
#include <sys/shm.h>
#include <sys/stat.h>
#include <sys/time.h>
#include <sys/wait.h>
#include <curl/curl.h>
#include "lab_png.h"
#include "crc.h"
#include "zutil.h"

static double now_seconds(void) {
    struct timeval tv;
    gettimeofday(&tv, NULL);
    return tv.tv_sec + tv.tv_usec / 1000000.0;
}

int main(int argc, char *argv[]) {
    if (argc != 6) {
        fprintf(stderr, "usage: %s B P C X N\n", argv[0]);
        return 1;
    }

    int B = atoi(argv[1]);
    int P = atoi(argv[2]);
    int C = atoi(argv[3]);
    int X = atoi(argv[4]);
    int N = atoi(argv[5]);
    if (B < 1 || B > 50 || P < 1 || P > 20 || C < 1 || C > 20 || X < 0 ||
        X > 1000 || N < 1 || N > 3) {
        fprintf(stderr, "usage: %s B P C X N (see ranges at top of file)\n",
                argv[0]);
        return 1;
    }

    double start = now_seconds();

    // TODO: shared memory, semaphores, fork P producers and C consumers,
    //       wait for all, write all.png, clean up IPC

    printf("paster2 execution time: %.6f seconds\n", now_seconds() - start);
    return 0;
}
