// ./lab3 buffer_size num_events seed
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
    sem_t mutex;
    sem_t items;
    sem_t spaces;
    int head;
    int tail;
    int count;
    int done;
    int size;
    int buf[];
} Shared;

void collector(Shared *sh, int n, int seed) {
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

        sem_wait(&sh->spaces);
        sem_wait(&sh->mutex);
        sh->buf[sh->tail] = type;
        sh->tail = (sh->tail + 1) % sh->size;
        sh->count++;
        sem_post(&sh->mutex);
        sem_post(&sh->items);
    }
    sem_wait(&sh->mutex);
    sh->done = 1;
    sem_post(&sh->mutex);
    sem_post(&sh->items); // extra: wake aggregator
}

void aggregator(Shared *sh) {
    int c[3] = {0, 0, 0};
    while (1) {
        sem_wait(&sh->items);
        sem_wait(&sh->mutex);
        if (sh->done && sh->count == 0) {
            sem_post(&sh->mutex);
            break;
        }
        int type = sh->buf[sh->head];
        sh->head = (sh->head + 1) % sh->size;
        sh->count--;
        sem_post(&sh->mutex);
        sem_post(&sh->spaces);
        c[type]++;
    }
    printf("INFO: %d\n", c[0]);
    printf("WARNING: %d\n", c[1]);
    printf("ERROR: %d\n", c[2]);
}

int main(int argc, char *argv[]) {
    if (argc != 4) {
        printf("Error!\n");
        return 0;
    }
    int size = atoi(argv[1]);
    int n = atoi(argv[2]);
    int seed = atoi(argv[3]);

    size_t bytes = sizeof(Shared) + size * sizeof(int);
    int shmid = shmget(IPC_PRIVATE, bytes,
                       IPC_CREAT | S_IRUSR | S_IWUSR);
    Shared *sh = shmat(shmid, NULL, 0);
    memset(sh, 0, bytes);
    sh->size = size;
    sem_init(&sh->mutex, 1, 1);
    sem_init(&sh->items, 1, 0);
    sem_init(&sh->spaces, 1, size);

    pid_t p1 = fork();
    if (p1 == 0) {
        collector(sh, n, seed);
        shmdt(sh);
        exit(0);
    }
    pid_t p2 = fork();
    if (p2 == 0) {
        aggregator(sh);
        shmdt(sh);
        exit(0);
    }
    waitpid(p1, NULL, 0);
    waitpid(p2, NULL, 0);

    sem_destroy(&sh->mutex);
    sem_destroy(&sh->items);
    sem_destroy(&sh->spaces);
    shmdt(sh);
    shmctl(shmid, IPC_RMID, NULL);
    return 0;
}
