// lab2 T N1 .. NT: thread i sums the odd numbers in 0..Ni
// main prints each, then the total.  4 1 3 5 7 -> 1 4 9 16 30
#define _DEFAULT_SOURCE
#include <stdio.h>
#include <stdlib.h>
#include <pthread.h>

static void *work(void *arg) {
    int n = *(int *)arg;
    long *res = malloc(sizeof *res);  // main frees it
    *res = 0;
    for (int i = 1; i <= n; i += 2) {
        *res += i;
    }
    return res;
}

int main(int argc, char *argv[]) {
    int T = argc > 1 ? atoi(argv[1]) : 0;
    if (T < 1 || argc != T + 2) {
        printf("Error!\n");
        return 0;
    }

    int n[T];
    pthread_t tid[T];
    for (int i = 0; i < T; i++) {
        n[i] = atoi(argv[i + 2]);  // own slot per thread
        pthread_create(&tid[i], NULL, work, &n[i]);
    }

    long total = 0;
    for (int i = 0; i < T; i++) {  // in order -> ordered
        long *r;
        pthread_join(tid[i], (void **)&r);
        printf("%ld\n", *r);  // or print inside work
        total += *r;
        free(r);
    }

    printf("%ld\n", total);
    return 0;
}
