// lab 3 temps as threads (window/delay from grader log)
#define _DEFAULT_SOURCE
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>
#include <pthread.h>
#include <semaphore.h>

#define WIN 5

double *buf;
int size;
int head = 0;
int tail = 0;
int n;
int seed;

pthread_mutex_t mutex;
sem_t full;
sem_t empty;

double make_temp(void) {
    return 15.0 + (rand() % 2001) / 100.0; // given formula
}

void *producer(void *arg) {
    srand(seed);
    for (int i = 0; i < n; i++) {
        double t = make_temp();
        usleep(10000);
        sem_wait(&empty);
        pthread_mutex_lock(&mutex);
        buf[tail] = t;
        tail = (tail + 1) % size;
        pthread_mutex_unlock(&mutex);
        sem_post(&full);
    }
    return NULL;
}

void *consumer(void *arg) {
    double window[WIN];
    int filled = 0;
    int next = 0;

    for (int i = 0; i < n; i++) {
        sem_wait(&full);
        pthread_mutex_lock(&mutex);
        double t = buf[head];
        head = (head + 1) % size;
        pthread_mutex_unlock(&mutex);
        sem_post(&empty);

        window[next] = t;
        next = (next + 1) % WIN;
        if (filled < WIN) {
            filled++;
        }
        if (filled == WIN) {
            double sum = 0;
            for (int j = 0; j < WIN; j++) {
                sum += window[j];
            }
            printf("%.2f\n", sum / WIN);
        }
    }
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

    buf = malloc(size * sizeof(double));
    pthread_mutex_init(&mutex, NULL);
    sem_init(&full, 0, 0);
    sem_init(&empty, 0, size);

    pthread_t t1, t2;
    pthread_create(&t1, NULL, producer, NULL);
    pthread_create(&t2, NULL, consumer, NULL);
    pthread_join(t1, NULL);
    pthread_join(t2, NULL);

    sem_destroy(&full);
    sem_destroy(&empty);
    pthread_mutex_destroy(&mutex);
    free(buf);
    return 0;
}
