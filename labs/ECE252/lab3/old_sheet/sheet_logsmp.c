// lab3 P C buffer num_events seed   (variant)
// same includes and INFO / WARNING / ERROR as above
// same buffer, but P collector processes split the events
// (collector i seeds with seed + i) and C aggregator
// processes drain it. totals are kept in shared memory and
// printed by the parent. termination: the LAST collector sets
// done and posts items C times, one wake-up per aggregator.
// an aggregator that wakes to an empty buffer with done set
// knows it is finished.

typedef struct {
    sem_t mutex;
    sem_t items;
    sem_t spaces;
    int head;
    int tail;
    int count;
    int size;
    int collectors_left;  // last one to finish sets done
    int done;
    int totals[3];  // per type, all aggregators
    int buf[];
} SharedMP;

static void mp_collector(SharedMP *sh, int n, int seed,
                         int consumers) {
    srand(seed);
    for (int i = 0; i < n; i++) {
        int r = rand() % 100;
        int type = r < 60 ? INFO : (r < 90 ? WARNING : ERROR);

        sem_wait(&sh->spaces);
        sem_wait(&sh->mutex);
        sh->buf[sh->tail] = type;
        sh->tail = (sh->tail + 1) % sh->size;
        sh->count++;
        sem_post(&sh->mutex);
        sem_post(&sh->items);
    }

    sem_wait(&sh->mutex);
    sh->collectors_left--;
    int last = sh->collectors_left == 0;
    if (last) {
        sh->done = 1;
    }
    sem_post(&sh->mutex);

    if (last) {
        for (int i = 0; i < consumers; i++) {
            sem_post(&sh->items);  // wake each aggregator
        }
    }
}

static void mp_aggregator(SharedMP *sh) {
    int local[3] = {0, 0, 0};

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
        local[type]++;
    }

    sem_wait(&sh->mutex);  // add counts to the totals
    for (int i = 0; i < 3; i++) {
        sh->totals[i] += local[i];
    }
    sem_post(&sh->mutex);
}

int main(int argc, char *argv[]) {
    if (argc != 6) {
        printf("Error!\n");
        return 0;
    }

    int P = atoi(argv[1]);
    int C = atoi(argv[2]);
    int size = atoi(argv[3]);
    int n = atoi(argv[4]);
    int seed = atoi(argv[5]);
    if (P < 1 || C < 1 || size < 1 || n < 0) {
        printf("Error!\n");
        return 0;
    }

    size_t shm_size = sizeof(SharedMP) + size * sizeof(int);
    int shmid = shmget(IPC_PRIVATE, shm_size,
                       IPC_CREAT | S_IRUSR | S_IWUSR);
    if (shmid == -1) {
        perror("shmget");
        return 1;
    }
    SharedMP *sh = shmat(shmid, NULL, 0);
    if (sh == (void *)-1) {
        perror("shmat");
        return 1;
    }

    memset(sh, 0, shm_size);
    sh->size = size;
    sh->collectors_left = P;
    sem_init(&sh->mutex, 1, 1);
    sem_init(&sh->items, 1, 0);
    sem_init(&sh->spaces, 1, size);

    pid_t pids[P + C];
    fflush(stdout);
    for (int i = 0; i < P; i++) {
        pids[i] = fork();
        if (pids[i] == 0) {
            int share = n / P;  // split n evenly, the first
            if (i < n % P) {    // n % P collectors get one more
                share++;
            }
            mp_collector(sh, share, seed + i, C);
            shmdt(sh);
            exit(0);
        }
    }
    for (int i = 0; i < C; i++) {
        pids[P + i] = fork();
        if (pids[P + i] == 0) {
            mp_aggregator(sh);
            shmdt(sh);
            exit(0);
        }
    }

    for (int i = 0; i < P + C; i++) {
        waitpid(pids[i], NULL, 0);
    }

    printf("INFO: %d\n", sh->totals[INFO]);
    printf("WARNING: %d\n", sh->totals[WARNING]);
    printf("ERROR: %d\n", sh->totals[ERROR]);

    sem_destroy(&sh->mutex);
    sem_destroy(&sh->items);
    sem_destroy(&sh->spaces);
    shmdt(sh);
    shmctl(shmid, IPC_RMID, NULL);
    return 0;
}
