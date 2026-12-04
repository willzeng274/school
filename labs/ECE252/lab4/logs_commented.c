// lab4 buffer_size num_events seed
// one collector thread writes random events into a shared circular
// buffer, one aggregator thread reads and counts them.
// ./lab4 5 50 42  ->  INFO: 35  WARNING: 11  ERROR: 4
#define _DEFAULT_SOURCE  // usleep with -std=c99

#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>      // usleep
#include <pthread.h>     // pthread_create/join, pthread_mutex_*
#include <semaphore.h>   // sem_init, sem_wait, sem_post, sem_destroy

// threads share all memory, so shared state is just globals (no shm)
int *buf;         // the circular buffer, malloc'd in main
int size;         // buffer_size
int head = 0;     // next slot to read  (only the aggregator moves it)
int tail = 0;     // next slot to write (only the collector moves it)
int count = 0;    // events in the buffer: BOTH threads change it
int done = 0;     // 1 after the last event is written: BOTH touch it
int n;            // num_events
int seed;         // random_seed

pthread_mutex_t mutex;  // protects buf, head, tail, count, done
sem_t items;            // events waiting to be read, starts at 0
sem_t spaces;           // free slots, starts at buffer_size

void *collector(void *arg) {
    srand(seed);  // seed once, in the thread that calls rand()
    for (int i = 0; i < n; i++) {
        int r = rand() % 100;
        int type;
        if (r < 60) {
            type = 0;  // INFO
        } else if (r < 90) {
            type = 1;  // WARNING
        } else {
            type = 2;  // ERROR
        }

        usleep(2000);  // 2 ms, required by the spec

        sem_wait(&spaces);             // wait for a free slot FIRST
        pthread_mutex_lock(&mutex);    // then lock (other order deadlocks)
        buf[tail] = type;
        tail = (tail + 1) % size;      // wrap around at the end
        count++;
        pthread_mutex_unlock(&mutex);
        sem_post(&items);              // one more event to read
    }

    pthread_mutex_lock(&mutex);
    done = 1;
    pthread_mutex_unlock(&mutex);
    sem_post(&items);  // extra post: wakes the aggregator one last time
    return NULL;       // return, not pthread_exit
}

void *aggregator(void *arg) {
    int c[3] = {0, 0, 0};  // c[0] INFO, c[1] WARNING, c[2] ERROR

    while (1) {
        sem_wait(&items);             // wait for an event (or the extra post)
        pthread_mutex_lock(&mutex);
        if (done && count == 0) {     // nothing left and nothing coming
            pthread_mutex_unlock(&mutex);  // unlock before leaving
            break;
        }
        int type = buf[head];
        head = (head + 1) % size;
        count--;
        pthread_mutex_unlock(&mutex);
        sem_post(&spaces);            // slot is free again
        c[type]++;                    // local, no lock needed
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

    buf = malloc(size * sizeof(int));     // heap is shared by threads
    pthread_mutex_init(&mutex, NULL);     // NULL = default attributes
    sem_init(&items, 0, 0);               // 0 = shared between threads
    sem_init(&spaces, 0, size);           // (1 would mean processes)

    pthread_t t1, t2;
    pthread_create(&t1, NULL, collector, NULL);   // NULL arg: uses globals
    pthread_create(&t2, NULL, aggregator, NULL);
    pthread_join(t1, NULL);               // wait for both to finish
    pthread_join(t2, NULL);

    // release everything: semaphores, mutex, buffer
    sem_destroy(&items);
    sem_destroy(&spaces);
    pthread_mutex_destroy(&mutex);
    free(buf);
    return 0;
}
