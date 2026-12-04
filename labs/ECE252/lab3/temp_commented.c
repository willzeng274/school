// lab3 buffer_size num_readings rand_seed      e.g. ./lab3 3 20 99
// producer process: makes num_readings temperatures, puts them in a
// shared circular buffer.  consumer process: takes each one out and
// prints the average of the latest 10 readings (sliding window).
#define _DEFAULT_SOURCE

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <semaphore.h>
#include <sys/shm.h>
#include <sys/stat.h>
#include <sys/wait.h>

#define WINDOW 10

typedef struct {
    sem_t full;     // readings ready, starts at 0
    sem_t empty;    // free slots, starts at size
    int head;       // consumer reads here
    int tail;       // producer writes here
    int size;       // buffer_size
    double buf[];   // circular buffer, size doubles
} Shared;

static double make_temp(void) {
    // TODO: replace with the formula given in the test
    return 15.0 + (rand() % 2001) / 100.0;  // 15.00 .. 35.00
}

static void producer(Shared *sh, int n, int seed) {
    srand(seed);
    for (int i = 0; i < n; i++) {
        double t = make_temp();

        sem_wait(&sh->empty);   // wait for a free slot
        sh->buf[sh->tail] = t;
        sh->tail = (sh->tail + 1) % sh->size;
        sem_post(&sh->full);    // one more reading
    }
}

static void consumer(Shared *sh, int n) {
    double window[WINDOW];  // latest readings
    int filled = 0;         // slots in use
    int next = 0;           // slot for the next one

    for (int i = 0; i < n; i++) {
        sem_wait(&sh->full);    // wait for a reading
        double t = sh->buf[sh->head];
        sh->head = (sh->head + 1) % sh->size;
        sem_post(&sh->empty);   // slot is free again

        window[next] = t;       // overwrites the oldest once full
        next = (next + 1) % WINDOW;
        if (filled < WINDOW) {
            filled++;
        }

        // re-add the window every time: a running sum (subtract the
        // oldest, add the newest) drifts and can change the 2nd decimal
        double sum = 0;
        for (int j = 0; j < filled; j++) {
            sum += window[j];
        }

        // prints every time; if only full windows count, wrap this
        // in: if (filled == WINDOW) { ... }
        printf("%.2f\n", sum / filled);
    }
}

int main(int argc, char *argv[]) {
    if (argc != 4) {
        printf("Error!\n");
        return 0;
    }

    int size = atoi(argv[1]);
    int n = atoi(argv[2]);
    int seed = atoi(argv[3]);
    if (size < 1 || n < 0) {
        printf("Error!\n");
        return 0;
    }

    // shared memory: the struct plus size doubles
    size_t shm_size = sizeof(Shared) + size * sizeof(double);
    int shmid = shmget(IPC_PRIVATE, shm_size, IPC_CREAT | S_IRUSR | S_IWUSR);
    if (shmid == -1) {
        perror("shmget");
        return 1;
    }
    Shared *sh = shmat(shmid, NULL, 0);
    if (sh == (void *)-1) {
        perror("shmat");
        return 1;
    }

    memset(sh, 0, shm_size);
    sh->size = size;
    sem_init(&sh->full, 1, 0);  // 1 = across processes
    sem_init(&sh->empty, 1, size);

    fflush(stdout);
    pid_t pid = fork();
    if (pid == -1) {
        perror("fork");
        return 1;
    }
    if (pid == 0) {                 // child = producer
        producer(sh, n, seed);
        shmdt(sh);
        exit(0);
    }

    consumer(sh, n);                // parent = consumer
    waitpid(pid, NULL, 0);

    sem_destroy(&sh->full);
    sem_destroy(&sh->empty);
    shmdt(sh);
    shmctl(shmid, IPC_RMID, NULL);
    return 0;
}
