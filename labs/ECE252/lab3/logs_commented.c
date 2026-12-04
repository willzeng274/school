// lab3 buffer_size num_events seed
// one collector process writes random events into a shared circular
// buffer, one aggregator process reads and counts them.
// ./lab3 5 20 999  ->  INFO: 12  WARNING: 5  ERROR: 3
#define _DEFAULT_SOURCE  // usleep with -std=c99

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>      // fork, usleep
#include <semaphore.h>   // sem_t, sem_init, sem_wait, sem_post
#include <sys/shm.h>     // shmget, shmat, shmdt, shmctl
#include <sys/stat.h>    // S_IRUSR, S_IWUSR
#include <sys/wait.h>    // waitpid

#define INFO 0
#define WARNING 1
#define ERROR 2

// everything the two processes share lives in ONE shared memory segment
typedef struct {
    sem_t mutex;         // 1: only one process touches the buffer at a time
    sem_t items;         // how many events are waiting to be read
    sem_t spaces;        // how many free slots are left
    int head;            // next slot to read
    int tail;            // next slot to write
    int count;           // events currently in the buffer
    int collector_done;  // set to 1 after the last event is written
    int size;            // buffer_size
    int buf[];           // the circular buffer itself, size ints
} Shared;

static void collector(Shared *sh, int num_events, int seed) {
    srand(seed);
    for (int i = 0; i < num_events; i++) {
        int r = rand() % 100;
        int type;
        if (r < 60) {
            type = INFO;
        } else if (r < 90) {
            type = WARNING;
        } else {
            type = ERROR;
        }

        usleep(2000);

        sem_wait(&sh->spaces);  // wait for a free slot
        sem_wait(&sh->mutex);
        sh->buf[sh->tail] = type;
        sh->tail = (sh->tail + 1) % sh->size;
        sh->count++;
        sem_post(&sh->mutex);
        sem_post(&sh->items);   // one more event to read
    }

    sem_wait(&sh->mutex);
    sh->collector_done = 1;
    sem_post(&sh->mutex);
    sem_post(&sh->items);       // extra post wakes the aggregator to finish
}

static void aggregator(Shared *sh) {
    int info_count = 0;
    int warning_count = 0;
    int error_count = 0;

    while (1) {
        sem_wait(&sh->items);
        sem_wait(&sh->mutex);
        if (sh->collector_done && sh->count == 0) {
            sem_post(&sh->mutex);
            break;              // nothing left and nothing coming
        }
        int type = sh->buf[sh->head];
        sh->head = (sh->head + 1) % sh->size;
        sh->count--;
        sem_post(&sh->mutex);
        sem_post(&sh->spaces);  // slot is free again

        if (type == INFO) {
            info_count++;
        } else if (type == WARNING) {
            warning_count++;
        } else {
            error_count++;
        }
    }

    printf("INFO: %d\n", info_count);
    printf("WARNING: %d\n", warning_count);
    printf("ERROR: %d\n", error_count);
}

int main(int argc, char *argv[]) {
    if (argc != 4) {
        printf("Error!\n");
        return 0;
    }

    int buffer_size = atoi(argv[1]);
    int num_events = atoi(argv[2]);
    int seed = atoi(argv[3]);
    if (buffer_size < 1 || num_events < 0) {
        printf("Error!\n");
        return 0;
    }

    // create and attach shared memory: the struct plus buffer_size ints
    size_t shm_size = sizeof(Shared) + buffer_size * sizeof(int);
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

    // initialize shared data and semaphores (pshared = 1: across processes)
    memset(sh, 0, shm_size);
    sh->size = buffer_size;
    sem_init(&sh->mutex, 1, 1);
    sem_init(&sh->items, 1, 0);
    sem_init(&sh->spaces, 1, buffer_size);

    pid_t collector_pid = fork();
    if (collector_pid == 0) {
        collector(sh, num_events, seed);
        shmdt(sh);
        exit(0);
    }

    pid_t aggregator_pid = fork();
    if (aggregator_pid == 0) {
        aggregator(sh);
        shmdt(sh);
        exit(0);
    }

    waitpid(collector_pid, NULL, 0);
    waitpid(aggregator_pid, NULL, 0);

    // clean up every IPC resource
    sem_destroy(&sh->mutex);
    sem_destroy(&sh->items);
    sem_destroy(&sh->spaces);
    shmdt(sh);
    shmctl(shmid, IPC_RMID, NULL);
    return 0;
}
