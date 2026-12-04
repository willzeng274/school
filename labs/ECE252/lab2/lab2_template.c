// skeleton: parse, validate, T threads, join in order, total
#define _DEFAULT_SOURCE
#include <stdio.h>
#include <stdlib.h>
#include <pthread.h>

typedef struct {  // a thread's inputs + its answer
    int id;
    int in;
    long out;
} Job;

static void *work(void *arg) {
    Job *j = arg;
    j->out = 0;   // ... compute from j->in ...
    return NULL;  // answer is in the struct
}

int main(int argc, char *argv[]) {
    int T = argc > 1 ? atoi(argv[1]) : 0;
    if (T < 1) {
        printf("Error!\n");
        return 0;
    }

    Job job[T];
    pthread_t tid[T];
    for (int i = 0; i < T; i++) {
        job[i].id = i;
        job[i].in = argc > i + 2 ? atoi(argv[i + 2]) : 0;
        if (pthread_create(&tid[i], NULL, work, &job[i])) {
            perror("pthread_create");
            return 1;
        }
    }

    long total = 0;
    for (int i = 0; i < T; i++) {
        pthread_join(tid[i], NULL);
        printf("%ld\n", job[i].out);
        total += job[i].out;
    }

    printf("%ld\n", total);
    return 0;
}

// shared counter instead of per-thread slots:
//   static long total;
//   static pthread_mutex_t m = PTHREAD_MUTEX_INITIALIZER;
//   pthread_mutex_lock(&m);
//   total += x;
//   pthread_mutex_unlock(&m);
// thread returns a malloc'd value instead:
//   long *r = malloc(sizeof *r);
//   *r = ...;
//   return r;
//
//   long *r;
//   pthread_join(tid[i], (void **)&r);
//   total += *r;
//   free(r);
