// ECE 252 typing drill: the code patterns that midterm "complete the function" questions are built from.
// {t: topic key from bank.js, title, code}. Indentation after a newline is filled in automatically.
const C = String.raw;
window.TYPE = [
{t: 'fork', title: 'fork + waitpid', code: C`
pid_t pid = fork();
if (pid < 0) {
    perror("fork");
    return -1;
} else if (pid == 0) {
    printf("child %d\n", getpid());
    exit(0);
} else {
    int status;
    waitpid(pid, &status, 0);
    if (WIFEXITED(status)) {
        printf("exit code %d\n", WEXITSTATUS(status));
    }
}`},
{t: 'fork', title: 'fork + exec', code: C`
pid_t pid = fork();
if (pid == 0) {
    execlp("ls", "ls", "-l", NULL);
    perror("execlp");
    exit(1);
}
wait(NULL);`},
{t: 'file', title: 'open / read / close', code: C`
int fd = open("data.txt", O_RDONLY);
if (fd == -1) {
    perror("open");
    return -1;
}
char buf[256];
ssize_t n;
while ((n = read(fd, buf, sizeof(buf))) > 0) {
    write(STDOUT_FILENO, buf, n);
}
close(fd);`},
{t: 'sig', title: 'SIGINT handler', code: C`
volatile int quit = 0;

void handler(int signum) {
    if (signum == SIGINT) {
        quit = 1;
    }
}

int main() {
    set_up();
    signal(SIGINT, handler);
    while (quit == 0) {
        do_useful_work();
    }
    clean_up();
    return 0;
}`},
{t: 'sig', title: 'Block a signal', code: C`
sigset_t set;
sigset_t previous;
sigemptyset(&set);
sigaddset(&set, SIGINT);
sigprocmask(SIG_BLOCK, &set, &previous);
/* SIGINT is blocked here */
sigprocmask(SIG_SETMASK, &previous, NULL);`},
{t: 'mq', title: 'Message queue: send', code: C`
struct msg {
    long mtype;
    int data;
};

key_t key = ftok("server.c", 1);
int msqid = msgget(key, 0640 | IPC_CREAT);
struct msg m;
m.mtype = 1;
m.data = 42;
msgsnd(msqid, &m, sizeof(int), 0);`},
{t: 'mq', title: 'Message queue: receive + remove', code: C`
struct msg m;
msgrcv(msqid, &m, sizeof(int), 1, 0);
printf("got %d\n", m.data);
msgctl(msqid, IPC_RMID, NULL);`},
{t: 'pipe', title: 'Pipe: parent writes, child reads', code: C`
int fd[2];
pipe(fd);
pid_t pid = fork();
if (pid == 0) {
    close(fd[1]);
    char buf[64];
    int n = read(fd[0], buf, sizeof(buf) - 1);
    buf[n] = '\0';
    printf("%s\n", buf);
    close(fd[0]);
    exit(0);
}
close(fd[0]);
write(fd[1], "hello", 5);
close(fd[1]);
wait(NULL);`},
{t: 'pipe', title: 'Shared memory: child returns a result', code: C`
int shmid = shmget(IPC_PRIVATE, sizeof(int), IPC_CREAT | 0600);
pid_t pid = fork();
if (pid == 0) {
    int *result = shmat(shmid, NULL, 0);
    *result = do_work();
    shmdt(result);
    exit(0);
}
wait(NULL);
int *result = shmat(shmid, NULL, 0);
printf("%d\n", *result);
shmdt(result);
shmctl(shmid, IPC_RMID, NULL);`},
{t: 'pipe', title: 'mmap shared with a child', code: C`
int *shared = mmap(NULL, sizeof(int), PROT_READ | PROT_WRITE,
    MAP_SHARED | MAP_ANONYMOUS, -1, 0);
pid_t pid = fork();
if (pid == 0) {
    *shared = do_work();
    exit(0);
}
wait(NULL);
printf("%d\n", *shared);
munmap(shared, sizeof(int));`},
{t: 'sock', title: 'Socket client', code: C`
struct addrinfo hints;
struct addrinfo *res;
memset(&hints, 0, sizeof(hints));
hints.ai_family = AF_INET;
hints.ai_socktype = SOCK_STREAM;
getaddrinfo("www.example.com", "2520", &hints, &res);

int sockfd = socket(res->ai_family, res->ai_socktype, res->ai_protocol);
connect(sockfd, res->ai_addr, res->ai_addrlen);
send(sockfd, "ping", 4, 0);
char buf[64];
int n = recv(sockfd, buf, sizeof(buf), 0);
freeaddrinfo(res);
close(sockfd);`},
{t: 'sock', title: 'Socket server loop', code: C`
struct addrinfo hints;
struct addrinfo *res;
memset(&hints, 0, sizeof(hints));
hints.ai_family = AF_INET;
hints.ai_socktype = SOCK_STREAM;
hints.ai_flags = AI_PASSIVE;
getaddrinfo(NULL, "2520", &hints, &res);

int sockfd = socket(res->ai_family, res->ai_socktype, res->ai_protocol);
bind(sockfd, res->ai_addr, res->ai_addrlen);
listen(sockfd, 10);
freeaddrinfo(res);

struct sockaddr_storage client;
socklen_t len = sizeof(client);
while (1) {
    int newfd = accept(sockfd, (struct sockaddr *) &client, &len);
    recv(newfd, buf, sizeof(buf), 0);
    send(newfd, reply, strlen(reply), 0);
    close(newfd);
}`},
{t: 'sock', title: 'Server: sockaddr_in + bind / listen / accept', code: C`
int sockfd = socket(AF_INET, SOCK_STREAM, 0);
struct sockaddr_in addr;
memset(&addr, 0, sizeof(addr));
addr.sin_family = AF_INET;
addr.sin_port = htons(2520);
addr.sin_addr.s_addr = htonl(INADDR_ANY);
bind(sockfd, (struct sockaddr *) &addr, sizeof(addr));
listen(sockfd, 10);

struct sockaddr_in client_addr;
socklen_t client_len = sizeof(client_addr);
int clientfd = accept(sockfd, (struct sockaddr *) &client_addr, &client_len);
char buf[64];
recv(clientfd, buf, sizeof(buf), 0);
close(clientfd);
close(sockfd);`},
{t: 'sock', title: 'sendall: keep sending until done', code: C`
int sendall(int sockfd, char *buf, int *len) {
    int total = 0;
    int bytesleft = *len;
    int n;
    while (total < *len) {
        n = send(sockfd, buf + total, bytesleft, 0);
        if (n == -1) {
            break;
        }
        total += n;
        bytesleft -= n;
    }
    *len = total;
    return n == -1 ? -1 : 0;
}`},
{t: 'sock', title: 'recv until the other side closes', code: C`
char buf[256];
ssize_t n;
while ((n = recv(sockfd, buf, sizeof(buf) - 1, 0)) > 0) {
    buf[n] = '\0';
    printf("%s", buf);
}
if (n == -1) {
    perror("recv");
}
close(sockfd);`},
{t: 'sock', title: 'UDP: sendto / recvfrom', code: C`
int sockfd = socket(AF_INET, SOCK_DGRAM, 0);
struct sockaddr_in dest;
memset(&dest, 0, sizeof(dest));
dest.sin_family = AF_INET;
dest.sin_port = htons(2520);
dest.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
sendto(sockfd, "ping", 4, 0, (struct sockaddr *) &dest, sizeof(dest));

char buf[64];
struct sockaddr_in from;
socklen_t fromlen = sizeof(from);
ssize_t n = recvfrom(sockfd, buf, sizeof(buf), 0, (struct sockaddr *) &from, &fromlen);
close(sockfd);`},
{t: 'sock', title: 'Server: fork a child per client', code: C`
while (1) {
    int clientfd = accept(sockfd, NULL, NULL);
    pid_t pid = fork();
    if (pid == 0) {
        close(sockfd);
        handle(clientfd);
        close(clientfd);
        exit(0);
    }
    close(clientfd);
}`},
{t: 'thr', title: 'Thread with a return value', code: C`
void *run(void *arg) {
    int *n = (int *) arg;
    int *result = malloc(sizeof(int));
    *result = *n * 2;
    pthread_exit(result);
}

int main() {
    pthread_t t;
    int arg = 21;
    void *ret;
    pthread_create(&t, NULL, run, &arg);
    pthread_join(t, &ret);
    printf("%d\n", *(int *) ret);
    free(ret);
    return 0;
}`},
{t: 'thr', title: 'Create and join N threads', code: C`
pthread_t threads[N];
int ids[N];
for (int i = 0; i < N; ++i) {
    ids[i] = i;
    pthread_create(&threads[i], NULL, worker, &ids[i]);
}
for (int i = 0; i < N; ++i) {
    pthread_join(threads[i], NULL);
}`},
{t: 'thr', title: 'Cancellation cleanup handler', code: C`
void cleanup(void *arg) {
    free(arg);
}

void *run(void *arg) {
    int *buf = malloc(100 * sizeof(int));
    pthread_cleanup_push(cleanup, buf);
    while (1) {
        do_work(buf);
        pthread_testcancel();
    }
    pthread_cleanup_pop(1);
    return NULL;
}`},
{t: 'sem', title: 'Semaphore as a lock', code: C`
sem_t sem;
int counter = 0;

void *increment(void *arg) {
    for (int i = 0; i < 1000; ++i) {
        sem_wait(&sem);
        counter++;
        sem_post(&sem);
    }
    return NULL;
}

int main() {
    sem_init(&sem, 0, 1);
    /* create and join threads */
    sem_destroy(&sem);
    return 0;
}`},
{t: 'sem', title: 'Semaphore ordering: A before B', code: C`
sem_t ready;

void *first(void *arg) {
    printf("A\n");
    sem_post(&ready);
    return NULL;
}

void *second(void *arg) {
    sem_wait(&ready);
    printf("B\n");
    return NULL;
}

int main() {
    sem_init(&ready, 0, 0);
    /* create and join both threads */
    sem_destroy(&ready);
    return 0;
}`},
];
