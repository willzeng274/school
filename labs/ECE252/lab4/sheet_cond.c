// condition variable version, same output
#define _DEFAULT_SOURCE
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>
#include <pthread.h>

int *buf;
int size;
int head = 0;
int tail = 0;
int count = 0;
int done = 0;
int n;
int seed;

pthread_mutex_t mutex;
pthread_cond_t not_empty;
pthread_cond_t not_full;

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

        pthread_mutex_lock(&mutex);
        while (count == size) {
            pthread_cond_wait(&not_full, &mutex);
        }
        buf[tail] = type;
        tail = (tail + 1) % size;
        count++;
        pthread_cond_signal(&not_empty);
        pthread_mutex_unlock(&mutex);
    }
    pthread_mutex_lock(&mutex);
    done = 1;
    pthread_cond_signal(&not_empty); // wake aggregator
    pthread_mutex_unlock(&mutex);
    return NULL;
}

void *aggregator(void *arg) {
    int c[3] = {0, 0, 0};
    while (1) {
        pthread_mutex_lock(&mutex);
        while (count == 0 && !done) {
            pthread_cond_wait(&not_empty, &mutex);
        }
        if (count == 0 && done) {
            pthread_mutex_unlock(&mutex);
            break;
        }
        int type = buf[head];
        head = (head + 1) % size;
        count--;
        pthread_cond_signal(&not_full);
        pthread_mutex_unlock(&mutex);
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
    pthread_cond_init(&not_empty, NULL);
    pthread_cond_init(&not_full, NULL);

    pthread_t t1, t2;
    pthread_create(&t1, NULL, collector, NULL);
    pthread_create(&t2, NULL, aggregator, NULL);
    pthread_join(t1, NULL);
    pthread_join(t2, NULL);

    pthread_cond_destroy(&not_empty);
    pthread_cond_destroy(&not_full);
    pthread_mutex_destroy(&mutex);
    free(buf);
    return 0;
}
