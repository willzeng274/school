// forkn N   fork basics
// fork N children; each prints its ids and exits with code i.
// parent waits for each one and reads its exit code, then
// prints the elapsed time the way paster2 has to.

static double now_seconds(void) {
    struct timeval tv;
    gettimeofday(&tv, NULL);
    return tv.tv_sec + tv.tv_usec / 1000000.0;
}

int main(int argc, char *argv[]) {
    int n = argc > 1 ? atoi(argv[1]) : 0;
    if (n < 1) {
        printf("Error!\n");
        return 0;
    }

    double start = now_seconds();
    pid_t pids[n];

    fflush(stdout);  // flush BEFORE fork, or buffered output
                     // is printed twice
    for (int i = 0; i < n; i++) {
        pid_t pid = fork();
        if (pid == -1) {
            perror("fork");
            return 1;
        }
        if (pid == 0) {  // child: fork returned 0
            printf("child %d: pid %d, parent %d\n", i,
                   getpid(), getppid());
            exit(i);  // child must exit, or it keeps running
                      // the loop
        }
        pids[i] =
            pid;  // parent: fork returned the child's pid
    }

    for (int i = 0; i < n; i++) {
        int status;
        waitpid(pids[i], &status,
                0);  // no wait = zombie until parent exits
        if (WIFEXITED(status)) {
            printf("child %d exited with %d\n", i,
                   WEXITSTATUS(status));
        }
    }

    printf("forkn execution time: %.6f seconds\n",
           now_seconds() - start);
    return 0;
}
