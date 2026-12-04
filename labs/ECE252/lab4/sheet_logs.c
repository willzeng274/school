// ./lab4 buffer_size num_events seed   (Lab4.pdf)
#define _DEFAULT_SOURCE
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>
#include <pthread.h>
#include <semaphore.h>

typedef struct {
    sem_t full;
    sem_t empty;
    pthread_mutex_t mutex;
    int head, tail, size, n, seed;
    int count, done;
    int buf[];
} Shared;

void *collector(void *arg) {
    Shared *sh = arg;
    srand(sh->seed);
    for (int i = 0; i < sh->n; i++) {
        int r = rand() % 100;
        int type;
        if (r < 60) {
            type = 0;
        } else if (r < 90) {
            type = 1;
        } else {
            type = 2;
        }
        usleep(2000);
        sem_wait(&sh->empty);
        pthread_mutex_lock(&sh->mutex);
        sh->buf[sh->tail] = type;
        sh->tail = (sh->tail + 1) % sh->size;
        sh->count++;
        pthread_mutex_unlock(&sh->mutex);
        sem_post(&sh->full);
    }
    pthread_mutex_lock(&sh->mutex);
    sh->done = 1;
    pthread_mutex_unlock(&sh->mutex);
    sem_post(&sh->full);  // extra: wake aggregator
    return NULL;
}

void *aggregator(void *arg) {
    Shared *sh = arg;
    int c[3] = {0, 0, 0};
    while (1) {
        sem_wait(&sh->full);
        pthread_mutex_lock(&sh->mutex);
        if (sh->done && sh->count == 0) {
            pthread_mutex_unlock(&sh->mutex);
            break;
        }
        int type = sh->buf[sh->head];
        sh->head = (sh->head + 1) % sh->size;
        sh->count--;
        pthread_mutex_unlock(&sh->mutex);
        sem_post(&sh->empty);
        c[type]++;
    }
    printf("INFO: %d\n", c[0]);
    printf("WARNING: %d\n", c[1]);
    printf("ERROR: %d\n", c[2]);
    return NULL;
    // alt, send result to main (replaces the 3 printfs + return):
    // int *res = malloc(3 * sizeof(int));
    // res[0] = c[0]; res[1] = c[1]; res[2] = c[2];
    // return res;
}

int main(int argc, char *argv[]) {
    if (argc != 4) {
        printf("Error!\n");
        return 0;
    }
    int size = atoi(argv[1]);
    Shared *sh = malloc(sizeof(Shared) + size * sizeof(int));
    sh->head = 0; sh->tail = 0; sh->count = 0; sh->done = 0;
    sh->size = size;
    sh->n = atoi(argv[2]);
    sh->seed = atoi(argv[3]);
    sem_init(&sh->full, 0, 0); sem_init(&sh->empty, 0, size);
    pthread_mutex_init(&sh->mutex, NULL);
    pthread_t t1, t2;
    pthread_create(&t1, NULL, collector, sh);
    pthread_create(&t2, NULL, aggregator, sh);
    pthread_join(t1, NULL);
    pthread_join(t2, NULL);
    // alt: void *r; pthread_join(t2, &r); int *res = r;
    // printf("INFO: %d\n", res[0]);  (same for [1], [2])
    // free(res);
    sem_destroy(&sh->full); sem_destroy(&sh->empty);
    pthread_mutex_destroy(&sh->mutex);
    free(sh);
    return 0;
}
