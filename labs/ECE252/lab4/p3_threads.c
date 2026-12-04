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
    int head;
    int tail;
    int size;
    int n;
    int seed;
    int buf[];
} Shared;

void *producer(void *arg) {
    Shared *sh = arg;
    srand(sh->seed);
    for (int i = 0; i < sh->n; i++) {
        int p = rand() % 1437 + 64;
        usleep(10000);
        sem_wait(&sh->empty);
        pthread_mutex_lock(&sh->mutex);
        sh->buf[sh->tail] = p;
        sh->tail = (sh->tail + 1) % sh->size;
        pthread_mutex_unlock(&sh->mutex);
        sem_post(&sh->full);
    }
    return NULL;
}

void *consumer(void *arg) {
    Shared *sh = arg;
    int window[5] = {0};
    int sum = 0;
    for (int i = 0; i < sh->n; i++) {
        sem_wait(&sh->full);
        pthread_mutex_lock(&sh->mutex);
        int p = sh->buf[sh->head];
        sh->head = (sh->head + 1) % sh->size;
        pthread_mutex_unlock(&sh->mutex);
        sem_post(&sh->empty);

        int slot = i % 5;
        sum = sum - window[slot] + p;
        window[slot] = p;
        if (i >= 4) {
            printf("%.2f\n", sum / ((5 * 0.01) * 1024));
        }
    }
    return NULL;
}

int main(int argc, char *argv[]) {
    if (argc != 4) {
        printf("Error!\n");
        return 0;
    }
    int size = atoi(argv[1]);

    Shared *sh = malloc(sizeof(Shared) + size * sizeof(int));
    sh->head = 0;
    sh->tail = 0;
    sh->size = size;
    sh->n = atoi(argv[2]);
    sh->seed = atoi(argv[3]);
    sem_init(&sh->full, 0, 0);
    sem_init(&sh->empty, 0, size);
    pthread_mutex_init(&sh->mutex, NULL);

    pthread_t prod, cons;
    pthread_create(&prod, NULL, producer, sh);
    pthread_create(&cons, NULL, consumer, sh);
    pthread_join(prod, NULL);
    pthread_join(cons, NULL);

    sem_destroy(&sh->full);
    sem_destroy(&sh->empty);
    pthread_mutex_destroy(&sh->mutex);
    free(sh);
    return 0;
}
