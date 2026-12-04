// ./lab3 buffer_size num_readings seed
#define _DEFAULT_SOURCE
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <semaphore.h>
#include <sys/shm.h>
#include <sys/stat.h>
#include <sys/wait.h>

typedef struct {
    sem_t full;
    sem_t empty;
    int head;
    int tail;
    int size;
    double buf[];
} Shared;

double make_temp(void) {
    return 15.0 + (rand() % 2001) / 100.0; // given formula
}

void producer(Shared *sh, int n, int seed) {
    srand(seed);
    for (int i = 0; i < n; i++) {
        double t = make_temp();
        sem_wait(&sh->empty);
        sh->buf[sh->tail] = t;
        sh->tail = (sh->tail + 1) % sh->size;
        sem_post(&sh->full);
    }
}

void consumer(Shared *sh, int n) {
    double window[10];
    int filled = 0;
    int next = 0;

    for (int i = 0; i < n; i++) {
        sem_wait(&sh->full);
        double t = sh->buf[sh->head];
        sh->head = (sh->head + 1) % sh->size;
        sem_post(&sh->empty);

        window[next] = t;
        next = (next + 1) % 10;
        if (filled < 10) {
            filled++;
        }

        double sum = 0;
        for (int j = 0; j < filled; j++) {
            sum += window[j];
        }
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

    size_t bytes = sizeof(Shared) + size * sizeof(double);
    int shmid = shmget(IPC_PRIVATE, bytes,
                       IPC_CREAT | S_IRUSR | S_IWUSR);
    Shared *sh = shmat(shmid, NULL, 0);
    memset(sh, 0, bytes);
    sh->size = size;
    sem_init(&sh->full, 1, 0);
    sem_init(&sh->empty, 1, size);

    fflush(stdout);
    pid_t pid = fork();
    if (pid == 0) {
        producer(sh, n, seed);
        shmdt(sh);
        exit(0);
    }

    consumer(sh, n);
    waitpid(pid, NULL, 0);

    sem_destroy(&sh->full);
    sem_destroy(&sh->empty);
    shmdt(sh);
    shmctl(shmid, IPC_RMID, NULL);
    return 0;
}
