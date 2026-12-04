#define _DEFAULT_SOURCE
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>
#include <pthread.h>
#include <semaphore.h>

int *buf;
int size;
int head = 0;
int tail = 0;
int count = 0;
int done = 0;
int n;
int seed;

pthread_mutex_t mutex;
sem_t items;
sem_t spaces;

void *collector(void *arg) {
    srand(seed);
    for (int i = 0; i < n; i++) {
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

        sem_wait(&spaces);
        pthread_mutex_lock(&mutex);
        buf[tail] = type;
        tail = (tail + 1) % size;
        count++;
        pthread_mutex_unlock(&mutex);
        sem_post(&items);
    }
    pthread_mutex_lock(&mutex);
    done = 1;
    pthread_mutex_unlock(&mutex);
    sem_post(&items);  // extra post so aggregator can exit
    return NULL;
}

void *aggregator(void *arg) {
    int c[3] = {0, 0, 0};
    while (1) {
        sem_wait(&items);
        pthread_mutex_lock(&mutex);
        if (done && count == 0) {
            pthread_mutex_unlock(&mutex);
            break;
        }
        int type = buf[head];
        head = (head + 1) % size;
        count--;
        pthread_mutex_unlock(&mutex);
        sem_post(&spaces);
        c[type]++;
    }
    printf("INFO: %d\n", c[0]);
    printf("WARNING: %d\n", c[1]);
    printf("ERROR: %d\n", c[2]);
    return NULL;
}

int main(int argc, char *argv[]) {
    if (argc != 4) {
        printf("Error!\n");
        return 0;
    }
    size = atoi(argv[1]);
    n = atoi(argv[2]);
    seed = atoi(argv[3]);

    buf = malloc(size * sizeof(int));
    pthread_mutex_init(&mutex, NULL);
    sem_init(&items, 0, 0);
    sem_init(&spaces, 0, size);

    pthread_t t1, t2;
    pthread_create(&t1, NULL, collector, NULL);
    pthread_create(&t2, NULL, aggregator, NULL);
    pthread_join(t1, NULL);
    pthread_join(t2, NULL);

    sem_destroy(&items);
    sem_destroy(&spaces);
    pthread_mutex_destroy(&mutex);
    free(buf);
    return 0;
}
