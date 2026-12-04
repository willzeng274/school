// same P3 as lab 3 (processes) for comparison
#define _DEFAULT_SOURCE
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>
#include <semaphore.h>
#include <sys/shm.h>
#include <sys/stat.h>
#include <sys/wait.h>
typedef struct {
    sem_t full;
    sem_t empty;
    int head, tail, size;
    int buf[];
} Shared;
void producer(Shared *sh, int n, int seed) {
    srand(seed);
    for (int i = 0; i < n; i++) {
        int p = rand() % 1437 + 64;
        usleep(10000);
        sem_wait(&sh->empty);
        sh->buf[sh->tail] = p;
        sh->tail = (sh->tail + 1) % sh->size;
        sem_post(&sh->full);
    }
}
void consumer(Shared *sh, int n) {
    int window[5] = {0}, sum = 0;
    for (int i = 0; i < n; i++) {
        sem_wait(&sh->full);
        int p = sh->buf[sh->head];
        sh->head = (sh->head + 1) % sh->size;
        sem_post(&sh->empty);
        int slot = i % 5;
        sum = sum - window[slot] + p;
        window[slot] = p;
        if (i >= 4) {
            printf("%.2f\n", sum / ((5 * 0.01) * 1024));
        }
    }
}
int main(int argc, char *argv[]) {
    int size = atoi(argv[1]);
    int n = atoi(argv[2]);
    int seed = atoi(argv[3]);
    size_t bytes = sizeof(Shared) + size * sizeof(int);
    int shmid = shmget(IPC_PRIVATE, bytes,
                       IPC_CREAT | S_IRUSR | S_IWUSR);
    Shared *sh = shmat(shmid, NULL, 0);
    sh->head = 0; sh->tail = 0; sh->size = size;
    sem_init(&sh->full, 1, 0); sem_init(&sh->empty, 1, size);
    fflush(stdout);
    pid_t p1 = fork();
    if (p1 == 0) {
        producer(sh, n, seed);
        shmdt(sh);
        exit(0);
    }
    pid_t p2 = fork();
    if (p2 == 0) {
        consumer(sh, n);
        shmdt(sh);
        exit(0);
    }
    waitpid(p1, NULL, 0); waitpid(p2, NULL, 0);
    sem_destroy(&sh->full); sem_destroy(&sh->empty);
    shmdt(sh);
    shmctl(shmid, IPC_RMID, NULL);
    return 0;
}
