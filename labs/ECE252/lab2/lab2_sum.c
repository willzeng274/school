// lab2 T S: 24 random ints in T equal slices, one thread per
// slice sums it. MIN comments show the min version.
#define _DEFAULT_SOURCE
#include <stdio.h>
#include <stdlib.h>
#include <pthread.h>

#define N 24

static int arr[N];

typedef struct {
    int start;
    int len;
    long result;
} Part;

static void *work(void *arg) {
    Part *p = arg;
    p->result = 0;  // MIN: p->result = arr[p->start];
    for (int i = p->start; i < p->start + p->len; i++) {
        p->result += arr[i];
        // MIN: replace the line above with
        // if (arr[i] < p->result) {
        //     p->result = arr[i];
        // }
    }
    return NULL;
}

int main(int argc, char *argv[]) {
    if (argc != 3) {
        printf("Error!\n");
        return 0;
    }

    int T = atoi(argv[1]);
    int S = atoi(argv[2]);
    if (T < 1 || N % T != 0 || S <= 0) {
        printf("Error!\n");
        return 0;
    }

    srand(S);
    for (int i = 0; i < N; i++) {
        arr[i] = rand() % 101;  // 0..100 inclusive
    }

    Part part[T];
    pthread_t tid[T];
    for (int i = 0; i < T; i++) {
        part[i].start = i * (N / T);
        part[i].len = N / T;
        pthread_create(&tid[i], NULL, work, &part[i]);
    }

    long total = 0;
    for (int i = 0; i < T; i++) {
        pthread_join(tid[i], NULL);
        printf("%ld\n", part[i].result);
        total += part[i].result;
    }

    printf("%ld\n", total);
    return 0;
}
