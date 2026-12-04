// ECE252 lab 5 cheat sheet, everything in one file.  curl multi first, then
// lab 4 (threads), lab 3 (processes), lab 2 (pthreads, curl, paster),
// lab 1 (png).
//
// build: gcc -Wall -g -std=c99 -o all cheatsheet.c crc.c zutil.c -lpthread
// -lcurl -lz -lssl -lcrypto
//
// run:   ./all hash URL1 .. URL5           Lab5.pdf: SHA-256 of each page
//        ./all fetchmax 2 URL1 URL2 ...    at most MAX at once, finish order
//        ./all tp3 50 20 42            P3_203 (lab 3 test) as threads
//        ./all tlogs 5 50 42           Lab4.pdf: thread log counter
//        ./all temp 3 20 99           lab 3 test (oct 19): sliding-window temps
//        ./all logs 5 20 999          lab 3 test: shared-memory log counter
//        ./all logsmp 2 3 5 300 42    same with P collectors, C aggregators
//        ./all odd 4 1 3 5 7        thread i sums odd numbers 0..Ni
//        ./all sum 4 123            24 random ints, T slices, slice sums
//        ./all min 4 123            same, slice minimums
//        ./all mutex 4 123          same sum via one shared total + mutex
//        ./all skel 3 5 6 7         generic skeleton (prints zeros)
//        ./all fetch -t 4           curl: T threads each GET one strip
//        ./all paster -t 6 -n 1     lab 2 project: all 50 strips -> all.png
//        ./all pnginfo f.png | findpng dir | catpng a.png b.png ...
//        ./all chunks f.png  | pixel f.png x y | height f.png h
//
//        or ln -s all tlogs (etc) and it picks the tool from its own name

#define _DEFAULT_SOURCE // must be first: lets -std=c99 see posix

#include "crc.h"
#include "lab_png.h"
#include "zutil.h"
#include <arpa/inet.h> // ntohl, htonl
#include <curl/curl.h>
#include <dirent.h>
#include <openssl/evp.h> // EVP_Digest, EVP_sha256
#include <openssl/sha.h> // SHA256, SHA256_DIGEST_LENGTH
#include <libgen.h> // basename
#include <limits.h>
#include <pthread.h>
#include <semaphore.h> // sem_t, sem_init, sem_wait, sem_post
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/shm.h> // shmget, shmat, shmdt, shmctl
#include <sys/stat.h>
#include <sys/time.h> // gettimeofday
#include <sys/wait.h> // waitpid, WIFEXITED
#include <unistd.h>   // getopt, usleep

// curl multi (lab 5)

// one easy handle per URL, all added to one multi handle, then
// perform -> wait -> perform until still_running is 0. wait sleeps on the
// sockets, so the loop does not spin. remove a handle before cleaning it up.

// Lab5.pdf: ./all hash URL1 .. URL5 -> one SHA-256 hex line per URL

typedef struct {
  char *url;
  char *buf;
  size_t size;
} L5Page;

static size_t l5_write_cb(char *data, size_t size, size_t nmemb, void *p) {
  L5Page *pg = p;
  size_t n = size * nmemb;
  pg->buf = realloc(pg->buf, pg->size + n);
  memcpy(pg->buf + pg->size, data, n);
  pg->size += n;
  return n;
}

static int hash_main(int argc, char *argv[]) {
  if (argc < 2 || argc > 6) {
    printf("Usage Error!\n");
    return 0;
  }
  int cnt = argc - 1;
  L5Page pages[5] = {0};
  CURL *handles[5];

  curl_global_init(CURL_GLOBAL_ALL);
  CURLM *cm = curl_multi_init();

  for (int i = 0; i < cnt; i++) {
    CURL *eh = curl_easy_init();
    curl_easy_setopt(eh, CURLOPT_URL, argv[i + 1]);
    curl_easy_setopt(eh, CURLOPT_WRITEFUNCTION, l5_write_cb);
    curl_easy_setopt(eh, CURLOPT_WRITEDATA, &pages[i]);
    curl_easy_setopt(eh, CURLOPT_FOLLOWLOCATION, 1L);
    curl_multi_add_handle(cm, eh);
    handles[i] = eh;
  }

  int still_running = 0;
  curl_multi_perform(cm, &still_running);
  while (still_running) {
    int numfds = 0;
    curl_multi_wait(cm, NULL, 0, 30000, &numfds);
    curl_multi_perform(cm, &still_running);
  }

  for (int i = 0; i < cnt; i++) {
    unsigned char hash[SHA256_DIGEST_LENGTH];
    SHA256((unsigned char *)pages[i].buf, pages[i].size, hash);
    for (int j = 0; j < SHA256_DIGEST_LENGTH; j++) {
      printf("%02x", hash[j]);
    }
    printf("\n");

    curl_multi_remove_handle(cm, handles[i]);
    curl_easy_cleanup(handles[i]);
    free(pages[i].buf);
  }

  curl_multi_cleanup(cm);
  curl_global_cleanup();
  return 0;
}

// variant: ./all fetchmax MAX URL ...  at most MAX transfers at once, a new
// one starts as each finishes. prints "url status bytes sha256" in the order
// they finish (info_read), or "url: error". EVP_Digest takes any algorithm:
// EVP_sha256(), EVP_sha1(), EVP_md5().

static void l5_add(CURLM *cm, L5Page *pg) {
  CURL *eh = curl_easy_init();
  curl_easy_setopt(eh, CURLOPT_URL, pg->url);
  curl_easy_setopt(eh, CURLOPT_WRITEFUNCTION, l5_write_cb);
  curl_easy_setopt(eh, CURLOPT_WRITEDATA, pg);
  curl_easy_setopt(eh, CURLOPT_PRIVATE, pg);
  curl_easy_setopt(eh, CURLOPT_FOLLOWLOCATION, 1L);
  curl_multi_add_handle(cm, eh);
}

static void l5_print_hash(L5Page *pg) {
  unsigned char md[EVP_MAX_MD_SIZE];
  unsigned int len;
  EVP_Digest(pg->buf, pg->size, md, &len, EVP_sha256(), NULL);
  for (unsigned int j = 0; j < len; j++) {
    printf("%02x", md[j]);
  }
  printf("\n");
}

static int fetchmax_main(int argc, char *argv[]) {
  if (argc < 3) {
    printf("Usage Error!\n");
    return 0;
  }
  int max = atoi(argv[1]);
  int cnt = argc - 2;
  L5Page *pages = calloc(cnt, sizeof(L5Page));
  for (int i = 0; i < cnt; i++) {
    pages[i].url = argv[i + 2];
  }

  curl_global_init(CURL_GLOBAL_ALL);
  CURLM *cm = curl_multi_init();
  int next = 0;
  while (next < cnt && next < max) {
    l5_add(cm, &pages[next++]);
  }

  int still_running = 1;
  while (still_running) {
    int numfds = 0;
    curl_multi_perform(cm, &still_running);
    CURLMsg *msg;
    int left;
    while ((msg = curl_multi_info_read(cm, &left))) {
      if (msg->msg != CURLMSG_DONE) {
        continue;
      }
      CURL *eh = msg->easy_handle;
      L5Page *pg;
      long code = 0;
      curl_easy_getinfo(eh, CURLINFO_PRIVATE, &pg);
      curl_easy_getinfo(eh, CURLINFO_RESPONSE_CODE, &code);
      if (msg->data.result != CURLE_OK) {
        printf("%s: %s\n", pg->url, curl_easy_strerror(msg->data.result));
      } else {
        printf("%s %ld %zu ", pg->url, code, pg->size);
        l5_print_hash(pg);
      }
      curl_multi_remove_handle(cm, eh);
      curl_easy_cleanup(eh);
      if (next < cnt) {
        l5_add(cm, &pages[next++]); // refill the free slot
        still_running = 1;
      }
    }
    if (still_running) {
      curl_multi_wait(cm, NULL, 0, 1000, &numfds);
    }
  }

  for (int i = 0; i < cnt; i++) {
    free(pages[i].buf);
  }
  free(pages);
  curl_multi_cleanup(cm);
  curl_global_cleanup();
  return 0;
}

// threads (lab 4)

// threads share the heap, so malloc one struct and pass it as the arg.
// sem_init's middle argument is 0 (between threads). sem_wait first, then
// lock. the grader counts pthread_create calls, checks cpu < 25% of wall
// time and runs valgrind.

// P3_203 as threads: ./all tp3 buffer_size num_packets seed
// prints num_packets - 4 moving averages (KB/s), one per line.

typedef struct {
  sem_t full;
  sem_t empty;
  pthread_mutex_t mutex;
  int head, tail, size, n, seed;
  int buf[];
} P3Shared;

static void *p3_producer(void *arg) {
  P3Shared *sh = arg;
  srand(sh->seed);
  for (int i = 0; i < sh->n; i++) {
    int p = rand() % 1437 + 64;
    usleep(10000);
    sem_wait(&sh->empty);
    pthread_mutex_lock(&sh->mutex);
    sh->buf[sh->tail] = p;
    sh->tail = (sh->tail + 1) % sh->size;
    pthread_mutex_unlock(&sh->mutex);
    sem_post(&sh->full);
  }
  return NULL;
}

static void *p3_consumer(void *arg) {
  P3Shared *sh = arg;
  int window[5] = {0}, sum = 0;
  for (int i = 0; i < sh->n; i++) {
    sem_wait(&sh->full);
    pthread_mutex_lock(&sh->mutex);
    int p = sh->buf[sh->head];
    sh->head = (sh->head + 1) % sh->size;
    pthread_mutex_unlock(&sh->mutex);
    sem_post(&sh->empty);

    int slot = i % 5;
    sum = sum - window[slot] + p;
    window[slot] = p;
    if (i >= 4) {
      printf("%.2f\n", sum / ((5 * 0.01) * 1024));
    }
  }
  return NULL;
}

static int tp3_main(int argc, char *argv[]) {
  if (argc != 4) {
    printf("Error!\n");
    return 0;
  }
  int size = atoi(argv[1]);

  P3Shared *sh = malloc(sizeof(P3Shared) + size * sizeof(int));
  sh->head = 0;
  sh->tail = 0;
  sh->size = size;
  sh->n = atoi(argv[2]);
  sh->seed = atoi(argv[3]);
  sem_init(&sh->full, 0, 0);
  sem_init(&sh->empty, 0, size);
  pthread_mutex_init(&sh->mutex, NULL);

  pthread_t prod, cons;
  pthread_create(&prod, NULL, p3_producer, sh);
  pthread_create(&cons, NULL, p3_consumer, sh);
  pthread_join(prod, NULL);
  pthread_join(cons, NULL);

  sem_destroy(&sh->full);
  sem_destroy(&sh->empty);
  pthread_mutex_destroy(&sh->mutex);
  free(sh);
  return 0;
}

// log aggregator (Lab4.pdf): ./all tlogs buffer_size num_events seed
// 5 50 42 -> INFO: 35  WARNING: 11  ERROR: 4
// count unknown to the aggregator: done flag + one extra post to wake it.

typedef struct {
  sem_t full;
  sem_t empty;
  pthread_mutex_t mutex;
  int head, tail, size, n, seed;
  int count, done;
  int buf[];
} LogShared;

static void *tl_collector(void *arg) {
  LogShared *sh = arg;
  srand(sh->seed);
  for (int i = 0; i < sh->n; i++) {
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

    sem_wait(&sh->empty);
    pthread_mutex_lock(&sh->mutex);
    sh->buf[sh->tail] = type;
    sh->tail = (sh->tail + 1) % sh->size;
    sh->count++;
    pthread_mutex_unlock(&sh->mutex);
    sem_post(&sh->full);
  }
  pthread_mutex_lock(&sh->mutex);
  sh->done = 1;
  pthread_mutex_unlock(&sh->mutex);
  sem_post(&sh->full); // extra: wake aggregator
  return NULL;
}

static void *tl_aggregator(void *arg) {
  LogShared *sh = arg;
  int c[3] = {0, 0, 0};
  while (1) {
    sem_wait(&sh->full);
    pthread_mutex_lock(&sh->mutex);
    if (sh->done && sh->count == 0) {
      pthread_mutex_unlock(&sh->mutex); // unlock before break
      break;
    }
    int type = sh->buf[sh->head];
    sh->head = (sh->head + 1) % sh->size;
    sh->count--;
    pthread_mutex_unlock(&sh->mutex);
    sem_post(&sh->empty);
    c[type]++;
  }
  printf("INFO: %d\n", c[0]);
  printf("WARNING: %d\n", c[1]);
  printf("ERROR: %d\n", c[2]);
  return NULL;
  // alt, send result to main (replaces the 3 printfs + return):
  // int *res = malloc(3 * sizeof(int));
  // res[0] = c[0]; res[1] = c[1]; res[2] = c[2];
  // return res;
}

static int tlogs_main(int argc, char *argv[]) {
  if (argc != 4) {
    printf("Error!\n");
    return 0;
  }
  int size = atoi(argv[1]);

  LogShared *sh = malloc(sizeof(LogShared) + size * sizeof(int));
  sh->head = 0;
  sh->tail = 0;
  sh->count = 0;
  sh->done = 0;
  sh->size = size;
  sh->n = atoi(argv[2]);
  sh->seed = atoi(argv[3]);
  sem_init(&sh->full, 0, 0);
  sem_init(&sh->empty, 0, size);
  pthread_mutex_init(&sh->mutex, NULL);

  pthread_t t1, t2;
  pthread_create(&t1, NULL, tl_collector, sh);
  pthread_create(&t2, NULL, tl_aggregator, sh);
  pthread_join(t1, NULL);
  pthread_join(t2, NULL);
  // alt: void *r; pthread_join(t2, &r); int *res = r;
  // printf("INFO: %d\n", res[0]);  (same for [1], [2])
  // free(res);

  sem_destroy(&sh->full);
  sem_destroy(&sh->empty);
  pthread_mutex_destroy(&sh->mutex);
  free(sh);
  return 0;
}

// processes (lab 3)

// log aggregator (lab 3 test): ./all logs buffer_size num_events seed
// 5 20 999 -> INFO: 12  WARNING: 5  ERROR: 3

#define INFO 0
#define WARNING 1
#define ERROR 2

// everything the two processes share lives in ONE shared memory segment
typedef struct {
  sem_t mutex;        // 1: only one process touches the buffer at a time
  sem_t items;        // how many events are waiting to be read
  sem_t spaces;       // how many free slots are left
  int head;           // next slot to read
  int tail;           // next slot to write
  int count;          // events currently in the buffer
  int collector_done; // set to 1 after the last event is written
  int size;           // buffer_size
  int buf[];          // the circular buffer itself, size ints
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

    sem_wait(&sh->spaces); // wait for a free slot
    sem_wait(&sh->mutex);
    sh->buf[sh->tail] = type;
    sh->tail = (sh->tail + 1) % sh->size;
    sh->count++;
    sem_post(&sh->mutex);
    sem_post(&sh->items); // one more event to read
  }

  sem_wait(&sh->mutex);
  sh->collector_done = 1;
  sem_post(&sh->mutex);
  sem_post(&sh->items); // extra post wakes the aggregator to finish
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
      break; // nothing left and nothing coming
    }
    int type = sh->buf[sh->head];
    sh->head = (sh->head + 1) % sh->size;
    sh->count--;
    sem_post(&sh->mutex);
    sem_post(&sh->spaces); // slot is free again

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

static int logs_main(int argc, char *argv[]) {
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

// sliding-window temperatures (lab 3 test, oct 19): ./all temp 3 20 99
// producer -> circular buffer of doubles -> consumer prints the
// average of the latest 10 readings. 2 semaphores, no mutex.

#define WINDOW 10

typedef struct {
  sem_t full;   // readings ready, starts at 0
  sem_t empty;  // free slots, starts at size
  int head;     // consumer reads here
  int tail;     // producer writes here
  int size;     // buffer_size
  double buf[]; // circular buffer, size doubles
} TempShared;

static double temp_make(void) {
  // TODO: replace with the formula given in the test
  return 15.0 + (rand() % 2001) / 100.0; // 15.00 .. 35.00
}

static void temp_producer(TempShared *sh, int n, int seed) {
  srand(seed);
  for (int i = 0; i < n; i++) {
    double t = temp_make();

    sem_wait(&sh->empty); // wait for a free slot
    sh->buf[sh->tail] = t;
    sh->tail = (sh->tail + 1) % sh->size;
    sem_post(&sh->full); // one more reading
  }
}

static void temp_consumer(TempShared *sh, int n) {
  double window[WINDOW]; // latest readings
  int filled = 0;        // slots in use
  int next = 0;          // slot for the next one

  for (int i = 0; i < n; i++) {
    sem_wait(&sh->full); // wait for a reading
    double t = sh->buf[sh->head];
    sh->head = (sh->head + 1) % sh->size;
    sem_post(&sh->empty); // slot is free again

    window[next] = t; // overwrites the oldest once full
    next = (next + 1) % WINDOW;
    if (filled < WINDOW) {
      filled++;
    }

    // re-add the window every time: a running sum (subtract the
    // oldest, add the newest) drifts and can change the 2nd decimal
    double sum = 0;
    for (int j = 0; j < filled; j++) {
      sum += window[j];
    }

    // prints every time; if only full windows count, wrap this
    // in: if (filled == WINDOW) { ... }
    printf("%.2f\n", sum / filled);
  }
}

static int temp_main(int argc, char *argv[]) {
  if (argc != 4) {
    printf("Error!\n");
    return 0;
  }

  int size = atoi(argv[1]);
  int n = atoi(argv[2]);
  int seed = atoi(argv[3]);
  if (size < 1 || n < 0) {
    printf("Error!\n");
    return 0;
  }

  // shared memory: the struct plus size doubles
  size_t shm_size = sizeof(TempShared) + size * sizeof(double);
  int shmid = shmget(IPC_PRIVATE, shm_size, IPC_CREAT | S_IRUSR | S_IWUSR);
  if (shmid == -1) {
    perror("shmget");
    return 1;
  }
  TempShared *sh = shmat(shmid, NULL, 0);
  if (sh == (void *)-1) {
    perror("shmat");
    return 1;
  }

  memset(sh, 0, shm_size);
  sh->size = size;
  sem_init(&sh->full, 1, 0); // 1 = across processes
  sem_init(&sh->empty, 1, size);

  fflush(stdout);
  pid_t pid = fork();
  if (pid == -1) {
    perror("fork");
    return 1;
  }
  if (pid == 0) { // child = producer
    temp_producer(sh, n, seed);
    shmdt(sh);
    exit(0);
  }

  temp_consumer(sh, n); // parent = consumer
  waitpid(pid, NULL, 0);

  sem_destroy(&sh->full);
  sem_destroy(&sh->empty);
  shmdt(sh);
  shmctl(shmid, IPC_RMID, NULL);
  return 0;
}

// many collectors and aggregators: ./all logsmp P C buffer num_events seed
// same buffer, but P collector processes split the events (collector i
// seeds with seed + i) and C aggregator processes drain it. totals are
// kept in shared memory and printed by the parent.
// termination: the LAST collector sets done and posts items C times, one
// wake-up per aggregator. an aggregator that wakes to an empty buffer
// with done set knows it is finished.

typedef struct {
  sem_t mutex;
  sem_t items;
  sem_t spaces;
  int head;
  int tail;
  int count;
  int size;
  int collectors_left; // last collector to finish sets done
  int done;
  int totals[3]; // INFO, WARNING, ERROR summed over aggregators
  int buf[];
} SharedMP;

static void mp_collector(SharedMP *sh, int n, int seed, int consumers) {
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
      sem_post(&sh->items); // one wake-up per aggregator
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

  sem_wait(&sh->mutex); // add this aggregator's counts to the totals
  for (int i = 0; i < 3; i++) {
    sh->totals[i] += local[i];
  }
  sem_post(&sh->mutex);
}

static int logsmp_main(int argc, char *argv[]) {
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
  int shmid = shmget(IPC_PRIVATE, shm_size, IPC_CREAT | S_IRUSR | S_IWUSR);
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
      int share = n / P + (i < n % P ? 1 : 0); // split n as evenly as possible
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

// leftover segments after a crash:  ipcs -m  lists them,  ipcrm -m <id>
// removes one.  ipcs -s / ipcrm -s  do the same for System V semaphores.

// pthreads

#define N 24 // array size for the sum / min / mutex tests

static int arr[N];

typedef struct { // one slice of arr, plus that slice's answer
  int start;
  int len;
  long result;
} Part;

// lab2 T N1 .. NT: thread i sums the odd numbers in 0..Ni
// each thread prints its sum, main prints the total.  4 1 3 5 7 ->
// 1 4 9 16 30

static void *odd_work(void *arg) {
  int n = *(int *)arg;
  long *res = malloc(sizeof *res); // main frees it
  *res = 0;
  for (int i = 1; i <= n; i += 2) {
    *res += i;
  }
  printf("%ld\n", *res); // the thread prints its own result
  return res;
}

static int odd_main(int argc, char *argv[]) {
  int T = argc > 1 ? atoi(argv[1]) : 0;
  if (T < 1 || argc != T + 2) {
    printf("Error!\n");
    return 0;
  }

  int n[T];
  pthread_t tid[T];
  for (int i = 0; i < T; i++) {
    n[i] = atoi(argv[i + 2]); // own slot per thread
    pthread_create(&tid[i], NULL, odd_work, &n[i]);
  }

  long total = 0;
  for (int i = 0; i < T; i++) {
    long *r;
    pthread_join(tid[i], (void **)&r);
    total += *r;
    free(r);
  }

  printf("%ld\n", total);
  return 0;
}

// lab2 T S: 24 random ints in T equal slices, one thread per
// slice sums it (MIN: comments show the min version)

static void *sum_work(void *arg) {
  Part *p = arg;
  p->result = 0; // MIN: = arr[p->start];

  for (int i = p->start; i < p->start + p->len; i++) {
    p->result += arr[i]; // MIN: if (arr[i] < p->result)
                         //          p->result = arr[i];
  }
  printf("%ld\n", p->result); // the thread prints its own result
  return NULL;
}

static int sum_main(int argc, char *argv[]) {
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
    arr[i] = rand() % 101; // 0..100 inclusive
  }

  Part part[T];
  pthread_t tid[T];
  for (int i = 0; i < T; i++) {
    part[i].start = i * (N / T);
    part[i].len = N / T;
    pthread_create(&tid[i], NULL, sum_work, &part[i]);
  }

  long total = 0;
  for (int i = 0; i < T; i++) {
    pthread_join(tid[i], NULL);
    total += part[i].result;
  }

  printf("%ld\n", total);
  return 0;
}

// lab2 T S: 24 random ints in T equal slices, one thread per
// slice finds and prints its min, main prints the sum of mins

static void *min_work(void *arg) {
  Part *p = arg;
  p->result = arr[p->start]; // start from first item

  for (int i = p->start; i < p->start + p->len; i++) {
    if (arr[i] < p->result) {
      p->result = arr[i];
    }
  }
  printf("%ld\n", p->result); // the thread prints its own result
  return NULL;
}

static int min_main(int argc, char *argv[]) {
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
    arr[i] = rand() % 101; // 0..100 inclusive
  }

  Part part[T];
  pthread_t tid[T];
  for (int i = 0; i < T; i++) {
    part[i].start = i * (N / T);
    part[i].len = N / T;
    pthread_create(&tid[i], NULL, min_work, &part[i]);
  }

  long total = 0;
  for (int i = 0; i < T; i++) {
    pthread_join(tid[i], NULL);
    total += part[i].result;
  }

  printf("%ld\n", total);
  return 0;
}

// same sum, but every thread adds into ONE shared total under a mutex
// instead of writing to its own slot

static long shared_total = 0;

static pthread_mutex_t shared_lock = PTHREAD_MUTEX_INITIALIZER;

static void *mutex_work(void *arg) {
  Part *p = arg;
  long s = 0;
  for (int i = p->start; i < p->start + p->len; i++) {
    s += arr[i];
  }

  pthread_mutex_lock(&shared_lock); // critical section
  shared_total += s;
  pthread_mutex_unlock(&shared_lock);

  printf("%ld\n", s); // thread prints its own part
  return NULL;
}

static int mutex_main(int argc, char *argv[]) {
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
    arr[i] = rand() % 101;
  }

  Part part[T];
  pthread_t tid[T];
  for (int i = 0; i < T; i++) {
    part[i].start = i * (N / T);
    part[i].len = N / T;
    pthread_create(&tid[i], NULL, mutex_work, &part[i]);
  }

  for (int i = 0; i < T; i++) {
    pthread_join(tid[i], NULL);
  }

  printf("%ld\n", shared_total);
  return 0;
}

// skeleton: parse, validate, T threads, join in order, total

typedef struct { // a thread's inputs + its answer
  int id;
  int in;
  long out;
} Job;

static void *skel_work(void *arg) {
  Job *j = arg;
  j->out = 0;  // ... compute from j->in ...
  return NULL; // answer is in the struct
}

static int skel_main(int argc, char *argv[]) {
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
    if (pthread_create(&tid[i], NULL, skel_work, &job[i])) {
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
//   pthread_mutex_lock(&m); total += x;
//   pthread_mutex_unlock(&m);
// thread returns a malloc'd value instead:
//   long *r = malloc(sizeof *r); *r = ...; return r;
//   pthread_join(tid[i], (void **)&r); total += *r; free(r);

// curl

// fetch.c  -t T threads, each GETs one strip: frag + w x h
#ifndef URL
#define URL "http://ece252-1.uwaterloo.ca:2520/image?img=1"
#endif

typedef struct {
  U8 *buf;
  size_t size;
  size_t cap;
  int seq; // from the header
} RECV_BUF;

static size_t write_cb(char *p, size_t size, size_t n, void *ud) {
  RECV_BUF *r = ud;
  size_t len = size * n;
  if (r->size + len > r->cap) { // grow
    r->cap = r->cap * 2 + len;
    r->buf = realloc(r->buf, r->cap);
  }
  memcpy(r->buf + r->size, p, len);
  r->size += len;
  return len; // must equal len
}

static size_t header_cb(char *p, size_t size, size_t n, void *ud) {
  RECV_BUF *r = ud;
  const char *key = "X-Ece252-Fragment: ";
  size_t k = strlen(key);
  if (size * n > k && !strncmp(p, key, k)) {
    r->seq = atoi(p + k);
  }
  return size * n;
}

static U32 be32(U8 *p) {
  U32 v;
  memcpy(&v, p, 4);
  return ntohl(v);
}

static void *fetch_thread(void *arg) {
  int id = *(int *)arg;
  RECV_BUF r = {malloc(10000), 0, 10000, -1};
  CURL *c = curl_easy_init(); // 1 handle per thread
  curl_easy_setopt(c, CURLOPT_URL, URL);
  curl_easy_setopt(c, CURLOPT_WRITEFUNCTION, write_cb);
  curl_easy_setopt(c, CURLOPT_WRITEDATA, &r);
  curl_easy_setopt(c, CURLOPT_HEADERFUNCTION, header_cb);
  curl_easy_setopt(c, CURLOPT_HEADERDATA, &r);
  CURLcode rc = curl_easy_perform(c); // blocks till done
  if (rc != CURLE_OK) {
    fprintf(stderr, "curl: %s\n", curl_easy_strerror(rc));
  } else {
    static const U8 SIG[8] = {0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A};
    int png = r.size >= 8 && !memcmp(r.buf, SIG, 8);
    printf("thread %d: fragment %d, %zu bytes, %s", id, r.seq, r.size,
           png ? "png " : "not png\n");
    if (png) {
      printf("%u x %u\n", be32(r.buf + 16), be32(r.buf + 20));
    }
  }
  curl_easy_cleanup(c);
  free(r.buf);
  return NULL;
}

static int fetch_main(int argc, char *argv[]) {
  int t = 1;
  int c;
  while ((c = getopt(argc, argv, "t:")) != -1) {
    if (c == 't') {
      t = atoi(optarg);
    }
  }

  curl_global_init(CURL_GLOBAL_DEFAULT);

  pthread_t tid[t];
  int id[t];

  for (int i = 0; i < t; i++) {
    id[i] = i;
    pthread_create(&tid[i], NULL, fetch_thread, &id[i]);
  }

  for (int i = 0; i < t; i++) {
    pthread_join(tid[i], NULL);
  }
  curl_global_cleanup();
  return 0;
}

// paster: lab 2 project
// ./paster [-t NUM] [-n NUM]   fetch all 50 strips of picture NUM with NUM
// threads spread over the 3 servers, paste them in order into all.png

#ifndef PASTER_URL
#define PASTER_URL "http://ece252-%d.uwaterloo.ca:2520/image?img=%d"
#endif

#ifndef NSTRIPS
#define NSTRIPS 50
#endif

static RECV_BUF strips[NSTRIPS]; // strips[m] = strip with fragment m
static int strips_have = 0;      // how many distinct strips so far
static int paster_img = 1;
static pthread_mutex_t strips_lock = PTHREAD_MUTEX_INITIALIZER;

static void *paster_thread(void *arg) {
  int server = *(int *)arg;
  char url[128];
  snprintf(url, sizeof url, PASTER_URL, server, paster_img);

  CURL *c = curl_easy_init(); // each thread has its own handle
  curl_easy_setopt(c, CURLOPT_URL, url);
  curl_easy_setopt(c, CURLOPT_WRITEFUNCTION, write_cb);
  curl_easy_setopt(c, CURLOPT_HEADERFUNCTION, header_cb);

  while (1) {
    pthread_mutex_lock(&strips_lock);
    int done = strips_have == NSTRIPS;
    pthread_mutex_unlock(&strips_lock);
    if (done) {
      break;
    }

    RECV_BUF r;
    r.buf = malloc(10000); // strips are under 10 KB, grows if not
    r.size = 0;
    r.cap = 10000;
    r.seq = -1;
    curl_easy_setopt(c, CURLOPT_WRITEDATA, &r);
    curl_easy_setopt(c, CURLOPT_HEADERDATA, &r);

    CURLcode rc = curl_easy_perform(c);
    if (rc != CURLE_OK || r.seq < 0 || r.seq >= NSTRIPS) {
      free(r.buf); // failed request or no fragment header
      continue;
    }

    pthread_mutex_lock(&strips_lock);
    if (strips[r.seq].buf == NULL) { // first copy of this strip
      strips[r.seq] = r;
      strips_have++;
      r.buf = NULL; // the table owns it now
    }
    pthread_mutex_unlock(&strips_lock);

    free(r.buf); // a duplicate, or NULL if we kept it
  }

  curl_easy_cleanup(c);
  return NULL;
}

static chunk_p paster_chunk(const char *type, U8 *data, U32 len) {
  chunk_p ck = malloc(sizeof(struct chunk));
  ck->length = len;
  memcpy(ck->type, type, 4);
  ck->p_data = data; // the chunk owns data now
  ck->crc = calculate_chunk_crc(ck);
  return ck;
}

static int paster_main(int argc, char *argv[]) {
  int t = 1;
  int c;
  while ((c = getopt(argc, argv, "t:n:")) != -1) {
    if (c == 't') {
      t = atoi(optarg);
    } else if (c == 'n') {
      paster_img = atoi(optarg);
    } else {
      return 1;
    }
  }
  if (t < 1 || paster_img < 1 || paster_img > 3) {
    fprintf(stderr, "usage: paster [-t NUM] [-n 1..3]\n");
    return 1;
  }

  // 1. download: t threads, thread i uses server i % 3 + 1
  curl_global_init(CURL_GLOBAL_DEFAULT);

  pthread_t tid[t];
  int server[t];
  for (int i = 0; i < t; i++) {
    server[i] = i % 3 + 1;
    pthread_create(&tid[i], NULL, paster_thread, &server[i]);
  }

  for (int i = 0; i < t; i++) {
    pthread_join(tid[i], NULL);
  }

  curl_global_cleanup();

  // 2. inflate every strip's IDAT and stack the rows in order
  //    strip bytes: signature 8, IHDR 25, IDAT length at 33, data at 41
  U32 width = be32(strips[0].buf + 16);
  U32 height = 0;
  U8 *raw = NULL;
  U64 raw_len = 0;

  for (int i = 0; i < NSTRIPS; i++) {
    U8 *b = strips[i].buf;
    U32 h = be32(b + 20);
    U32 idat_len = be32(b + 33);
    U64 need = (U64)h * (width * 4 + 1);
    U64 got = 0;

    raw = realloc(raw, raw_len + need);
    if (mem_inf(raw + raw_len, &got, b + 41, idat_len) != 0) {
      fprintf(stderr, "paster: inflate failed on strip %d\n", i);
      return 1;
    }
    raw_len += got;
    height += h;
  }

  // 3. deflate all rows into one IDAT
  U8 *def = malloc(compressBound(raw_len));
  U64 def_len = 0;
  mem_def(def, &def_len, raw, raw_len, Z_DEFAULT_COMPRESSION);

  // 4. IHDR = strip 0's IHDR data with the total height patched in
  U8 *ihdr = malloc(DATA_IHDR_SIZE);
  memcpy(ihdr, strips[0].buf + 16, DATA_IHDR_SIZE);
  U32 height_be = htonl(height);
  memcpy(ihdr + 4, &height_be, 4);

  simple_PNG_p out = mallocPNG();
  out->p_IHDR = paster_chunk("IHDR", ihdr, DATA_IHDR_SIZE);
  out->p_IDAT = paster_chunk("IDAT", def, def_len);
  out->p_IEND = paster_chunk("IEND", NULL, 0);
  int rc = write_PNG("all.png", out);

  free_png(out); // also frees ihdr and def
  free(raw);
  for (int i = 0; i < NSTRIPS; i++) {
    free(strips[i].buf);
  }
  return rc == 0 ? 0 : 1;
}

// png (lab 1)

// lab_png functions

static const U8 SIG[8] = {0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A};

int is_png(U8 *buf, size_t n) {
  return buf != NULL && n >= 8 && memcmp(buf, SIG, 8) == 0;
}

chunk_p get_chunk(FILE *fp) { // fp at chunk start
  chunk_p ck = malloc(sizeof(struct chunk));
  ck->p_data = NULL;
  U32 len;
  U32 c;
  if (fread(&len, 4, 1, fp) != 1 || fread(ck->type, 4, 1, fp) != 1) {
    free(ck);
    return NULL;
  }
  ck->length = ntohl(len);
  if (ck->length) {
    ck->p_data = malloc(ck->length);
    U32 n = fread(ck->p_data, 1, ck->length, fp);
    if (n != ck->length) {
      free_chunk(ck);
      return NULL;
    }
  }
  if (fread(&c, 4, 1, fp) != 1) {
    free_chunk(ck);
    return NULL;
  }
  ck->crc = ntohl(c);
  return ck;
}

int get_png_chunks(simple_PNG_p o, FILE *fp, long off, int wh) {
  fseek(fp, off, wh); // off = 8
  o->p_IHDR = get_chunk(fp);
  o->p_IDAT = get_chunk(fp);
  o->p_IEND = get_chunk(fp);
  return (o->p_IHDR && o->p_IDAT && o->p_IEND) ? 0 : -1;
}

int get_png_data_IHDR(struct data_IHDR *o, FILE *fp, long off, int wh) {
  U8 b[13];
  U32 w; // off = 16
  U32 h;
  fseek(fp, off, wh);
  if (fread(b, 1, 13, fp) != 13) {
    return -1;
  }
  memcpy(&w, b, 4);
  memcpy(&h, b + 4, 4);
  o->width = ntohl(w);
  o->height = ntohl(h);
  o->bit_depth = b[8];
  o->color_type = b[9];
  o->compression = b[10];
  o->filter = b[11];
  o->interlace = b[12];
  return 0;
}

U32 calculate_chunk_crc(chunk_p in) { // crc of type + data
  U8 *buf = malloc(4 + in->length);
  memcpy(buf, in->type, 4);
  if (in->length) {
    memcpy(buf + 4, in->p_data, in->length);
  }
  U32 r = crc(buf, 4 + in->length);
  free(buf);
  return r;
}

simple_PNG_p mallocPNG(void) {
  simple_PNG_p p = malloc(sizeof(struct simple_PNG));
  p->p_IHDR = p->p_IDAT = p->p_IEND = NULL;
  return p;
}

void free_chunk(chunk_p c) {
  if (c) {
    free(c->p_data);
    free(c);
  }
}

void free_png(simple_PNG_p p) {
  if (!p) {
    return;
  }
  free_chunk(p->p_IHDR);
  free_chunk(p->p_IDAT);
  free_chunk(p->p_IEND);
  free(p);
}

int write_chunk(FILE *fp, chunk_p in) {
  U32 len = htonl(in->length);
  U32 c = htonl(in->crc);
  fwrite(&len, 4, 1, fp);
  fwrite(in->type, 4, 1, fp);
  if (in->length) {
    fwrite(in->p_data, 1, in->length, fp);
  }
  fwrite(&c, 4, 1, fp);
  return 0;
}

int write_PNG(char *path, simple_PNG_p in) {
  FILE *fp = fopen(path, "wb");
  if (!fp) {
    return -1;
  }
  fwrite(SIG, 1, 8, fp);
  write_chunk(fp, in->p_IHDR);
  write_chunk(fp, in->p_IDAT);
  write_chunk(fp, in->p_IEND);
  return fclose(fp);
}

// pnginfo

static int pnginfo_main(int argc, char *argv[]) {
  FILE *fp = fopen(argv[1], "rb");
  if (!fp) {
    perror(argv[1]);
    return 1;
  }
  U8 sig[8];
  if (!is_png(sig, fread(sig, 1, 8, fp))) {
    printf("%s: Not a PNG file\n", argv[1]);
    fclose(fp);
    return 0;
  }

  struct data_IHDR ih;
  get_png_data_IHDR(&ih, fp, 16, SEEK_SET);
  printf("%s: %u x %u\n", argv[1], ih.width, ih.height);

  simple_PNG_p png = mallocPNG();
  get_png_chunks(png, fp, 8, SEEK_SET);

  fclose(fp);
  chunk_p c[3] = {png->p_IHDR, png->p_IDAT, png->p_IEND};

  for (int i = 0; i < 3; i++) { // first bad crc only
    U32 got = calculate_chunk_crc(c[i]);
    if (got != c[i]->crc) {
      printf("%.4s chunk CRC error: computed %08x, "
             "expected %08x\n",
             c[i]->type, got, c[i]->crc);
      break;
    }
  }

  free_png(png);
  return 0;
}

// findpng

static int file_is_png(const char *path) {
  FILE *fp = fopen(path, "rb");
  if (!fp) {
    return 0;
  }
  U8 s[8];
  int ok = is_png(s, fread(s, 1, 8, fp));

  fclose(fp);
  return ok;
}

static void walk(const char *dir, int *count) {
  DIR *d = opendir(dir);
  if (!d) {
    return;
  }
  struct dirent *e;
  struct stat st;
  char p[PATH_MAX];
  while ((e = readdir(d))) {
    if (!strcmp(e->d_name, ".") || !strcmp(e->d_name, "..")) {
      continue;
    }
    int n = snprintf(p, sizeof p, "%s/%s", dir, e->d_name);
    if (n < 0) {
      continue;
    }
    lstat(p, &st); // lstat: symlinks are not followed
    // absolute: realpath(p, full), char full[PATH_MAX]
    if (S_ISDIR(st.st_mode)) {
      walk(p, count);
    } else if (S_ISREG(st.st_mode) && file_is_png(p)) {
      printf("%s\n", p);
      (*count)++;
    }
  }
  closedir(d);
}

static int findpng_main(int argc, char *argv[]) {
  int count = 0;
  walk(argv[1], &count);
  if (!count) {
    printf("findpng: No PNG file found\n");
  }
  return 0;
}

// catpng

static chunk_p make_chunk(const char *type, U8 *data, U32 len) {
  chunk_p ck = malloc(sizeof(struct chunk));
  ck->length = len;
  memcpy(ck->type, type, 4);
  ck->p_data = data;
  ck->crc = calculate_chunk_crc(ck);
  return ck;
}

static int catpng_main(int argc, char *argv[]) {
  U8 *raw = NULL; // rows of every image, in order
  U64 raw_len = 0;
  U32 width = 0;
  U32 height = 0;
  chunk_p ihdr = NULL; // first image's IHDR, reused

  for (int i = 1; i < argc; i++) {
    FILE *fp = fopen(argv[i], "rb");
    if (!fp) {
      perror(argv[i]);
      return 1;
    }
    struct data_IHDR ih;
    get_png_data_IHDR(&ih, fp, 16, SEEK_SET);
    simple_PNG_p png = mallocPNG();
    get_png_chunks(png, fp, 8, SEEK_SET);
    fclose(fp);
    if (i == 1) {
      width = ih.width;
      ihdr = png->p_IHDR;
      png->p_IHDR = NULL; // keep it from free_png
    }
    if (ih.width != width) {
      return 1;
    }
    U64 need = (U64)ih.height * (ih.width * 4 + 1);
    raw = realloc(raw, raw_len + need);
    U64 got = 0;
    chunk_p d = png->p_IDAT;
    mem_inf(raw + raw_len, &got, d->p_data, d->length);
    raw_len += got;
    height += ih.height;
    free_png(png);
  }

  U64 def_len = 0;
  U8 *def = malloc(compressBound(raw_len));
  mem_def(def, &def_len, raw, raw_len, Z_DEFAULT_COMPRESSION);
  U32 h = htonl(height);
  memcpy(ihdr->p_data + 4, &h, 4); // new height + crc
  ihdr->crc = calculate_chunk_crc(ihdr);

  simple_PNG_p out = mallocPNG();
  out->p_IHDR = ihdr;
  out->p_IDAT = make_chunk("IDAT", def, def_len);
  out->p_IEND = make_chunk("IEND", NULL, 0);
  write_PNG("all.png", out);

  free_png(out);
  free(raw);
  return 0;
}

// test snippets

static void list_chunks(FILE *fp) { // offset type len crc
  long pos = 8;
  chunk_p ck;
  while (!fseek(fp, pos, SEEK_SET) && (ck = get_chunk(fp))) {
    U32 calc = calculate_chunk_crc(ck);
    printf("%ld %.4s len=%u crc=%08x %s\n", pos, ck->type, ck->length, ck->crc,
           calc == ck->crc ? "ok" : "BAD");
    int end = memcmp(ck->type, "IEND", 4) == 0;
    pos += 12 + ck->length;
    free_chunk(ck);
    if (end) {
      break;
    }
  }
}

// fix crc in place ("rb+"):
//   c = htonl(calculate_chunk_crc(ck));
//   fseek(fp, pos + 8 + ck->length, SEEK_SET);
//   fwrite(&c, 4, 1, fp);
// set IHDR height ("rb+"): be = htonl(h);
//   fseek(fp, 20, SEEK_SET); fwrite(&be, 4, 1, fp);
//   then re-read the IHDR chunk and fix its crc
// pixel(x,y) = raw[y*(w*4+1) + 1 + x*4]  (exact if filter 0)
// IEND directly: fseek(fp, -12, SEEK_END); e = get_chunk(fp);
// inflate one IDAT: n = (U64)h * (w*4 + 1); raw = malloc(n);
//   mem_inf(raw, &n, idat->p_data, idat->length);

static void print_pixel(U8 *raw, U32 w, U32 x, U32 y) {
  // raw from mem_inf, still FILTERED: exact only if
  // the row's filter byte raw[y*(w*4+1)] is 0
  U8 *px = raw + y * (w * 4 + 1) + 1 + x * 4;
  printf("R=%u G=%u B=%u A=%u\n", px[0], px[1], px[2], px[3]);
}

static void fix_crc(FILE *fp, long pos, chunk_p ck) { // "rb+"
  U32 c = htonl(calculate_chunk_crc(ck));
  fseek(fp, pos + 8 + ck->length, SEEK_SET);
  fwrite(&c, 4, 1, fp);
}

static void set_height(FILE *fp, U32 h) { // "rb+"
  U32 be = htonl(h);
  fseek(fp, 20, SEEK_SET);
  fwrite(&be, 4, 1, fp);
  fseek(fp, 8, SEEK_SET);
  chunk_p ihdr = get_chunk(fp);
  fix_crc(fp, 8, ihdr);
  free_chunk(ihdr);
}

static int chunks_main(int argc, char *argv[]) {
  (void)argc;
  FILE *fp = fopen(argv[1], "rb");
  if (!fp) {
    perror(argv[1]);
    return 1;
  }
  list_chunks(fp);

  fclose(fp);
  return 0;
}

static int pixel_main(int argc, char *argv[]) { // pixel f.png x y
  if (argc < 4) {
    return 1;
  }
  FILE *fp = fopen(argv[1], "rb");
  if (!fp) {
    perror(argv[1]);
    return 1;
  }

  struct data_IHDR ih;
  get_png_data_IHDR(&ih, fp, 16, SEEK_SET);

  simple_PNG_p png = mallocPNG();
  get_png_chunks(png, fp, 8, SEEK_SET);

  fclose(fp);
  U64 n = (U64)ih.height * (ih.width * 4 + 1);
  U8 *raw = malloc(n);
  mem_inf(raw, &n, png->p_IDAT->p_data, png->p_IDAT->length);
  print_pixel(raw, ih.width, strtoul(argv[2], NULL, 10),
              strtoul(argv[3], NULL, 10));
  free(raw);

  free_png(png);
  return 0;
}

static int height_main(int argc, char *argv[]) { // height f.png h
  if (argc < 3) {
    return 1;
  }
  FILE *fp = fopen(argv[1], "rb+");
  if (!fp) {
    perror(argv[1]);
    return 1;
  }
  set_height(fp, strtoul(argv[2], NULL, 10));

  fclose(fp);
  return 0;
}

// dispatcher

static const char *TOOLS[] = {
    "hash",   "fetchmax", "tp3",    "tlogs",
    "temp",   "logs",   "logsmp", "odd",    "sum",     "min",
    "mutex",  "skel",   "fetch", "paster", "pnginfo", "findpng",
    "catpng", "chunks", "pixel", "height", NULL};

int main(int argc, char *argv[]) {
  // tool = program name, or the first argument if the name is unknown
  char *tool = basename(argv[0]);
  int known = 0;

  for (int i = 0; TOOLS[i]; i++) {
    known |= !strcmp(tool, TOOLS[i]);
  }
  if (!known) {
    if (argc < 2) {
      fprintf(stderr, "usage: all <tool> <args>\n");
      return 1;
    }
    tool = argv[1];
    argv++;
    argc--;
  }

  if (!strcmp(tool, "hash")) {
    return hash_main(argc, argv);
  }
  if (!strcmp(tool, "fetchmax")) {
    return fetchmax_main(argc, argv);
  }
  if (!strcmp(tool, "tp3")) {
    return tp3_main(argc, argv);
  }
  if (!strcmp(tool, "tlogs")) {
    return tlogs_main(argc, argv);
  }
  if (!strcmp(tool, "temp")) {
    return temp_main(argc, argv);
  }
  if (!strcmp(tool, "logs")) {
    return logs_main(argc, argv);
  }
  if (!strcmp(tool, "logsmp")) {
    return logsmp_main(argc, argv);
  }
  if (!strcmp(tool, "odd")) {
    return odd_main(argc, argv);
  }
  if (!strcmp(tool, "sum")) {
    return sum_main(argc, argv);
  }
  if (!strcmp(tool, "min")) {
    return min_main(argc, argv);
  }
  if (!strcmp(tool, "mutex")) {
    return mutex_main(argc, argv);
  }
  if (!strcmp(tool, "skel")) {
    return skel_main(argc, argv);
  }
  if (!strcmp(tool, "fetch")) {
    return fetch_main(argc, argv);
  }
  if (!strcmp(tool, "paster")) {
    return paster_main(argc, argv);
  }
  if (!strcmp(tool, "pnginfo")) {
    return pnginfo_main(argc, argv);
  }
  if (!strcmp(tool, "findpng")) {
    return findpng_main(argc, argv);
  }
  if (!strcmp(tool, "catpng")) {
    return catpng_main(argc, argv);
  }
  if (!strcmp(tool, "chunks")) {
    return chunks_main(argc, argv);
  }
  if (!strcmp(tool, "pixel")) {
    return pixel_main(argc, argv);
  }
  if (!strcmp(tool, "height")) {
    return height_main(argc, argv);
  }
  fprintf(stderr, "unknown tool %s\n", tool);
  return 1;
}

/* Makefile (recipe line starts with a TAB)
CC = gcc
CFLAGS = -Wall -g -std=c99
LDLIBS = -lpthread            # sem_* need it; + -lcurl, -lz for curl/zutil
lab3: lab3.c
        $(CC) $(CFLAGS) -o $@ $^ $(LDLIBS)
*/
