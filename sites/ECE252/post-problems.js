(function(){
var G='https://github.com/jzarnett/ece252/blob/master/lectures/compiled/';
function esc(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function c(s){return '<pre class="code">'+esc(s.replace(/^\n/,'').replace(/\s+$/,''))+'</pre>'}
var L=[];
function lec(o){L.push(o)}
lec({n:14,title:'Synchronization patterns',sub:'Signal, rendezvous, mutex, multiplex, barrier',pdf:'L14-Synchronization_Patterns.pdf',
notes:['For each pattern write: the problem it solves, how many semaphores, their initial values, and the 3–6 line skeleton.','Signalling: who waits, who posts, why it starts at 0.','Rendezvous: the two orders (post-then-wait vs wait-then-post) and why wait-wait deadlocks.','Multiplex: a mutex is just a multiplex starting at 1.','Barrier: why the single turnstile fails when reused, and the two-turnstile fix.'],
probs:[
{tag:'Signalling',lvl:'warm-up',q:`Thread <b>L</b> reads a settings file into a global struct. Thread <b>U</b> starts a UI that reads that struct. U must never read the struct before L has finished. Write both threads using one semaphore. Give its initial value.`,
s:`One semaphore <code>loaded</code> starting at <b>0</b>, so U blocks until L posts.`+c(`
sem_t loaded;               /* sem_init(&loaded, 0, 0) */

/* L */                      /* U */
read_settings(&cfg);         sem_wait(&loaded);
sem_post(&loaded);           start_ui(&cfg);`)+`If L finishes first, the post leaves the value at 1 and U goes straight through. The order of the threads doesn't matter, which is the point of the pattern.`},
{tag:'Rendezvous',lvl:'warm-up',q:`Two threads each run <code>a1(); a2();</code> and <code>b1(); b2();</code>. Neither may start its second step until <i>both</i> have finished their first. Use two semaphores. Then explain what goes wrong if both threads wait before they post.`,
s:`<code>aDone</code> and <code>bDone</code>, both starting at 0.`+c(`
/* A */                 /* B */
a1();                   b1();
sem_post(&aDone);       sem_post(&bDone);
sem_wait(&bDone);       sem_wait(&aDone);
a2();                   b2();`)+`If both threads wait first, A waits for B's post while B waits for A's post. Neither ever posts, so they deadlock. Post-then-wait in both threads is the cleanest version. Wait-then-post in only one thread also works, but it can cost one extra context switch.`},
{tag:'Multiplex',lvl:'core',q:`A parking garage has 40 spots. Each car is a thread that calls <code>park()</code>, stays a while, then calls <code>leave()</code>. At most 40 cars may be inside at once. There is also a shared counter <code>inside</code> that the sign at the entrance displays.<ol><li>Write the entry and exit code.</li><li>Why can't the <code>inside</code> counter be protected by the same semaphore that limits the spots?</li></ol>`,
s:`<code>spots</code> starts at 40 and acts as the multiplex. <code>m</code> starts at 1 and protects the counter.`+c(`
sem_wait(&spots);
sem_wait(&m); inside++; sem_post(&m);
park();
sem_wait(&m); inside--; sem_post(&m);
leave();
sem_post(&spots);`)+`<code>spots</code> lets up to 40 threads through at the same time, so it can't give mutual exclusion. Two cars could do <code>inside++</code> at the same moment and lose an update. A counter needs a semaphore that lets only one thread in, which means initial value 1.`},
{tag:'Barrier',lvl:'core',q:`<i>N</i> threads each run <code>work(); report();</code>. Nobody may call <code>report()</code> until all <i>N</i> have finished <code>work()</code>. Write it with a counter, a mutex, and one turnstile semaphore. Then show what goes wrong if the turnstile is posted only once.`,
s:c(`
int count = 0;          /* sem m = 1, sem turnstile = 0 */

work();
sem_wait(&m);
count++;
if (count == N) sem_post(&turnstile);   /* last one opens it */
sem_post(&m);
sem_wait(&turnstile);
sem_post(&turnstile);   /* pass it on to the next thread */
report();`)+`The <code>wait</code> followed by <code>post</code> is the turnstile: each thread that gets through lets the next one through. If threads only waited, with no post after, the last thread's single post would release exactly one thread and the other <i>N</i>−1 would block forever.`},
{tag:'Reusable barrier',lvl:'exam-level',q:`Now the threads loop: <code>while(1){ work(); report(); }</code>. Every thread must finish round <i>k</i>'s <code>work()</code> before anyone reports, and every thread must finish reporting before anyone starts round <i>k</i>+1's <code>work()</code>.<ol><li>Explain why the single-turnstile barrier above breaks when it is reused.</li><li>Write the two-turnstile version.</li></ol>`,
s:`<b>Why it breaks:</b> after the last thread passes, the turnstile is left at 1, so it stays open. A fast thread can loop around, finish <code>work()</code> again and walk straight through into the next round's <code>report()</code> while slower threads are still on the previous round. The count also never gets reset.`+c(`
/* m = 1, turn1 = 0 (closed), turn2 = 1 (open), count = 0 */
while (1) {
  work();
  sem_wait(&m);
  if (++count == N) {
    sem_wait(&turn2);                  /* close gate 2 */
    sem_post(&turn1);                  /* open gate 1 */
  }
  sem_post(&m);
  sem_wait(&turn1); sem_post(&turn1);

  report();

  sem_wait(&m);
  if (--count == 0) {
    sem_wait(&turn1);                  /* close gate 1 */
    sem_post(&turn2);                  /* open gate 2 */
  }
  sem_post(&m);
  sem_wait(&turn2); sem_post(&turn2);
}`)+`Exactly one gate is open at any time. Gate 1 opens only once everyone has arrived, and the last arrival closes gate 2 first. Gate 2 opens only once everyone has reported, and the last reporter closes gate 1 first. A fast thread that loops around finds gate 1 closed, so nobody can lap the others.`},
{tag:'Concept',lvl:'core',q:`A teammate writes a "signal" using a plain <code>int ready = 0;</code>: the waiter spins on <code>while(!ready);</code> and the signaller sets <code>ready = 1</code>. Give two reasons this is worse than a semaphore.`,
s:`<ol><li><b>Busy waiting:</b> the waiter burns a CPU core spinning, where a semaphore wait puts the thread to sleep.</li><li><b>Not safe without atomics or barriers:</b> the compiler can keep <code>ready</code> in a register so the loop never sees the change, and writes made before <code>ready = 1</code> may become visible to the other thread in a different order. A semaphore's wait and post include the needed memory ordering.</li></ol>`}
]});
lec({n:15,title:'Producer–consumer',sub:'Bounded buffer and the ordering trap',pdf:'L15-The_Producer-Consumer_Problem.pdf',
notes:['The three semaphores: <code>spaces</code> = N, <code>items</code> = 0, <code>mutex</code> = 1, and what each one counts.','The full producer and consumer skeleton (memorize it).','The ordering trap: why you wait on the counter <i>before</i> locking the mutex. Write down a deadlock trace.','Process version: semaphores must sit in shared memory and use <code>pshared = 1</code>.','When adding producers or consumers helps throughput, and when it doesn\'t.'],
probs:[
{tag:'Bounded buffer',lvl:'warm-up',q:`A ring buffer holds 16 <code>int</code> slots. Write <code>produce(int x)</code> and <code>int consume()</code> for any number of producer and consumer threads. List every semaphore with its initial value.`,
s:c(`
int buf[16]; int in = 0, out = 0;
sem_t spaces, items, mutex;   /* 16, 0, 1 */

void produce(int x) {
  sem_wait(&spaces);
  sem_wait(&mutex);
  buf[in] = x; in = (in + 1) % 16;
  sem_post(&mutex);
  sem_post(&items);
}
int consume(void) {
  sem_wait(&items);
  sem_wait(&mutex);
  int x = buf[out]; out = (out + 1) % 16;
  sem_post(&mutex);
  sem_post(&spaces);
  return x;
}`)},
{tag:'Ordering trap',lvl:'core',q:`A teammate swaps the first two lines of the consumer so it locks <code>mutex</code> first and then waits on <code>items</code>. Give a specific sequence of events that deadlocks, starting from an empty buffer.`,
s:`<ol><li>The buffer is empty, so <code>items</code> = 0.</li><li>A consumer locks <code>mutex</code>, then blocks on <code>items</code> <i>while still holding mutex</i>.</li><li>A producer gets past <code>spaces</code>, then blocks on <code>mutex</code>.</li><li>The consumer waits for an item that only the producer can add. The producer waits for the mutex that only the consumer can release. That's a deadlock.</li></ol>The rule: never block on a counting semaphore while you hold the mutex.`},
{tag:'Variant',lvl:'core',q:`Change the consumer so it always removes <b>two</b> items at once and processes them as a pair. Producers still add one item at a time. Is calling <code>sem_wait(&items)</code> twice safe when there are several consumers? If not, fix it.`,
s:`Two waits in a row are <b>not</b> safe. With 2 items in the buffer and two consumers, each could take one count from <code>items</code> and then both block forever waiting for a second, even though two items were there. That's a deadlock caused by grabbing resources one at a time.<br>Fix: let only one consumer collect a pair at a time.`+c(`
sem_t pairLock;  /* = 1 */
sem_wait(&pairLock);
sem_wait(&items);
sem_wait(&items);
sem_post(&pairLock);
sem_wait(&mutex);
take two items;
sem_post(&mutex);
sem_post(&spaces); sem_post(&spaces);`)},
{tag:'Processes + shm',lvl:'exam-level',q:`Do it with processes this time. The parent sets up a 10-slot buffer of <code>int</code> in System V shared memory, then forks 3 producers and 2 consumers. Producers each make 50 items. Consumers each take 75. Write:<ol><li>the shared struct,</li><li>the setup: <code>shmget</code>, <code>shmat</code>, <code>sem_init</code>,</li><li>the fork loop,</li><li>the cleanup in the parent.</li></ol>Name the two settings that make the semaphores work across processes.`,
s:c(`
typedef struct {
  int buf[10]; int in, out;
  sem_t spaces, items, mutex;
} shared_t;

int shmid = shmget(IPC_PRIVATE, sizeof(shared_t), IPC_CREAT | 0600);
shared_t *sh = shmat(shmid, NULL, 0);
sh->in = sh->out = 0;
sem_init(&sh->spaces, 1, 10);    /* pshared = 1 */
sem_init(&sh->items,  1, 0);
sem_init(&sh->mutex,  1, 1);

for (int i = 0; i < 5; i++) {
  pid_t pid = fork();
  if (pid == 0) {
    if (i < 3) producer(sh, 50); else consumer(sh, 75);
    shmdt(sh);
    exit(0);
  }
}
for (int i = 0; i < 5; i++) wait(NULL);
sem_destroy(&sh->spaces); sem_destroy(&sh->items); sem_destroy(&sh->mutex);
shmdt(sh);
shmctl(shmid, IPC_RMID, NULL);`)+`The two settings: the <code>sem_t</code> objects live <b>inside the shared segment</b>, and <code>sem_init</code> gets <b>pshared = 1</b>. If either is missing, each child ends up with its own private copy. Also check the counts: 3×50 = 150 produced and 2×75 = 150 consumed. If they didn't match, someone would block forever.`},
{tag:'Pipeline',lvl:'exam-level',q:`Stage A reads records and passes them to stage B, which transforms them and passes them to stage C, which writes them out. There are 2 threads in A, 4 in B, and 1 in C. Queue A→B holds 8 records and queue B→C holds 4. Say which semaphores you need and write B's loop.`,
s:`Each queue gets its own <code>spaces</code>, <code>items</code> and <code>mutex</code>, so 6 semaphores in total: <code>abSpaces = 8, abItems = 0, abMutex = 1, bcSpaces = 4, bcItems = 0, bcMutex = 1</code>.`+c(`
while (1) {
  sem_wait(&abItems);
  sem_wait(&abMutex); r = ab_take(); sem_post(&abMutex);
  sem_post(&abSpaces);

  r2 = transform(r);           /* outside every lock */

  sem_wait(&bcSpaces);
  sem_wait(&bcMutex); bc_put(r2); sem_post(&bcMutex);
  sem_post(&bcItems);
}`)+`B releases queue AB completely before it touches queue BC. Holding one queue's mutex while waiting on the other is how pipelines deadlock.`},
{tag:'Throughput',lvl:'core',q:`Producers are fast. Consumers each spend 200 ms processing an item. The buffer is always full. Will adding producers help? Will adding consumers help? Is there a limit to adding consumers?`,
s:`Adding producers won't help. The buffer is already full, so new producers just block on <code>spaces</code>. Adding consumers will help, because consumers are the bottleneck. Throughput rises until either producers can't keep up, which makes the buffer go empty and the bottleneck moves, or the consumers run out of CPU cores, memory, or the mutex becomes a hotspot. Past that point, extra threads just add switching overhead.`}
]});
lec({n:16,title:'Readers–writers',sub:'Lightswitch, starvation, rwlock',pdf:'L16-The_Readers-Writers_Problem.pdf',
notes:['The rules: many readers together, writers alone.','Lightswitch: the first reader in locks <code>roomEmpty</code>, the last reader out unlocks it. Write the skeleton.','Why writers can starve, and the turnstile fix. Who can starve after the fix?','The writer-priority version and its trade-off.','<code>pthread_rwlock_*</code> calls, and when a rwlock is slower than a mutex.'],
probs:[
{tag:'Lightswitch',lvl:'warm-up',q:`Write reader and writer code for a shared dictionary: any number of readers at once, writers exclusive. Use <code>mutex</code>, <code>roomEmpty</code> and an int <code>readers</code>.`,
s:c(`
int readers = 0;   /* mutex = 1, roomEmpty = 1 */

/* reader */
sem_wait(&mutex);
if (++readers == 1) sem_wait(&roomEmpty);   /* first in locks */
sem_post(&mutex);
read_dict();
sem_wait(&mutex);
if (--readers == 0) sem_post(&roomEmpty);   /* last out unlocks */
sem_post(&mutex);

/* writer */
sem_wait(&roomEmpty);
write_dict();
sem_post(&roomEmpty);`)},
{tag:'Starvation',lvl:'core',q:`<ol><li>In the solution above, describe a schedule where a writer waits forever.</li><li>Add a turnstile so a waiting writer blocks new readers. Write both sides.</li><li>After your fix, can readers starve?</li></ol>`,
s:`<b>(1)</b> Reader R1 enters. Before it leaves, R2 enters, then R1 leaves, then R3 enters, and so on. <code>readers</code> never drops to 0, so <code>roomEmpty</code> is never posted and the writer waits forever.`+c(`
/* turnstile = 1 */
/* reader */                       /* writer */
sem_wait(&turnstile);              sem_wait(&turnstile);
sem_post(&turnstile);              sem_wait(&roomEmpty);
...lightswitch as before...        sem_post(&turnstile);
                                   write_dict();
                                   sem_post(&roomEmpty);`)+`<b>(2)</b> A writer that is waiting holds the turnstile, so new readers queue up behind it. Readers already inside finish, the room empties, and the writer goes in.<br><b>(3)</b> With this version, not really: when the writer leaves the turnstile, the waiting readers get their turn. With a writer-priority version, where writers keep a lightswitch on the readers' gate, a steady stream of writers <i>can</i> starve readers.`},
{tag:'Multiplex mix',lvl:'core',q:`A study room allows at most 6 readers at once, and writers (cleaners) need the room completely empty. Modify the lightswitch solution.`,
s:`Add a multiplex <code>seats = 6</code> that only readers use, around the read itself.`+c(`
/* reader */
sem_wait(&seats);
sem_wait(&mutex);
if (++readers == 1) sem_wait(&roomEmpty);
sem_post(&mutex);
read();
sem_wait(&mutex);
if (--readers == 0) sem_post(&roomEmpty);
sem_post(&mutex);
sem_post(&seats);`)+`Writers don't change. Waiting on <code>seats</code> before the mutex keeps the mutex from being held while blocked, which is the same rule as producer–consumer.`},
{tag:'Find the bug',lvl:'exam-level',q:`What's wrong with this reader? Give a schedule that breaks it.`+c(`
sem_wait(&mutex);
readers++;
sem_post(&mutex);
if (readers == 1) sem_wait(&roomEmpty);
read();
sem_wait(&mutex);
readers--;
sem_post(&mutex);
if (readers == 0) sem_post(&roomEmpty);`),
s:`The <code>if</code> checks happen <b>outside</b> the mutex, so they read <code>readers</code> after another thread may have changed it.<br>Schedule: R1 increments to 1 and releases the mutex. Before R1 checks, R2 increments to 2. Now R1 sees 2 and doesn't lock <code>roomEmpty</code>, and R2 also sees 2. Both read while <code>roomEmpty</code> is unlocked, so a writer can come in at the same time. The exit side has the same race: two readers could both see 0 and post twice, which leaves <code>roomEmpty</code> at 2 and lets two writers in. The test must happen inside the same critical section as the change to the count.`},
{tag:'rwlock',lvl:'core',q:`Protect a hash table with <code>pthread_rwlock_t</code>: write <code>lookup</code> and <code>insert</code>, including init and destroy. Then name one situation where a plain mutex would perform better.`,
s:c(`
pthread_rwlock_t rw;
pthread_rwlock_init(&rw, NULL);

int lookup(key k) {
  pthread_rwlock_rdlock(&rw);
  int v = table_get(k);
  pthread_rwlock_unlock(&rw);
  return v;
}
void insert(key k, int v) {
  pthread_rwlock_wrlock(&rw);
  table_put(k, v);
  pthread_rwlock_unlock(&rw);
}
pthread_rwlock_destroy(&rw);`)+`A mutex wins when critical sections are tiny or writes are frequent. The rwlock has to update a shared reader count on every read, which costs more than the read itself saves. It only pays off when reads are long and much more common than writes.`}
]});
function T(h,rows){return '<table class="m"><tr>'+h.map(function(x){return '<th>'+x+'</th>'}).join('')+'</tr>'+rows.map(function(r){return '<tr>'+r.map(function(x){return '<td>'+x+'</td>'}).join('')+'</tr>'}).join('')+'</table>'}
lec({n:17,title:'Deadlock & prevention',sub:'Four conditions, dining philosophers, lock ordering',pdf:'L17-Deadlock.pdf',
notes:['The four conditions (mutual exclusion, hold-and-wait, no preemption, circular wait), each with a one-line meaning.','For each condition, one way to break it and its cost.','Dining philosophers: the naive deadlock and three fixes. Note which condition each fix breaks.','Resource allocation graph notation: process → resource is a request, resource → process is an assignment. A cycle means deadlock only when every resource has a single instance.','Lock ordering, applied to real code.'],
probs:[
{tag:'Four conditions',lvl:'warm-up',q:`Four cars arrive at a 4-way intersection at the same moment. Each car pulls into the quarter of the intersection in front of it and needs the next quarter (to its left) to finish turning. Map the situation onto each of the four deadlock conditions.`,
s:`<ul><li><b>Mutual exclusion:</b> a quarter of the road can hold only one car.</li><li><b>Hold and wait:</b> each car occupies its own quarter while it waits for the next one.</li><li><b>No preemption:</b> you can't remove a car from its quarter (no reversing, no tow truck).</li><li><b>Circular wait:</b> car 1 waits on car 2's quarter, car 2 on car 3's, car 3 on car 4's, and car 4 on car 1's.</li></ul>`},
{tag:'Prevention',lvl:'core',q:`For the intersection, propose one rule that breaks each condition, and say which rule is the most practical.`,
s:`<ul><li><b>Mutual exclusion:</b> make the intersection wide enough to share. That's physically impossible here.</li><li><b>Hold and wait:</b> a car may enter only if it can claim every quarter it needs at once. This works, but it lowers throughput.</li><li><b>No preemption:</b> one car is forced to back up. Workable but clumsy, and the car loses its progress.</li><li><b>Circular wait:</b> impose an order, such as a traffic light or "north–south goes first". This is the most practical, and it's what lock ordering does in code.</li></ul>`},
{tag:'Lock ordering',lvl:'exam-level',q:`This bank transfer can deadlock. Explain how, then fix it without a global lock.`+c(`
void transfer(account *from, account *to, int amt) {
  pthread_mutex_lock(&from->lock);
  pthread_mutex_lock(&to->lock);
  from->bal -= amt; to->bal += amt;
  pthread_mutex_unlock(&to->lock);
  pthread_mutex_unlock(&from->lock);
}`),
s:`Thread 1 runs <code>transfer(A, B)</code> and locks A. Thread 2 runs <code>transfer(B, A)</code> and locks B. Each now waits for the lock the other holds, which is a circular wait. Fix: always lock the account with the smaller <code>id</code> first.`+c(`
void transfer(account *from, account *to, int amt) {
  account *first  = from->id < to->id ? from : to;
  account *second = from->id < to->id ? to : from;
  pthread_mutex_lock(&first->lock);
  pthread_mutex_lock(&second->lock);
  from->bal -= amt; to->bal += amt;
  pthread_mutex_unlock(&second->lock);
  pthread_mutex_unlock(&first->lock);
}`)+`Watch for one edge case: if <code>from == to</code> the code locks the same mutex twice. Check for it first.`},
{tag:'Philosophers',lvl:'core',q:`Five philosophers, five forks. Give three different fixes for the deadlock where everyone grabs their left fork first. For each, name the condition it breaks.`,
s:`<ol><li><b>Asymmetric order:</b> the last philosopher picks up the right fork first, or equivalently everyone picks the lower-numbered fork first. This breaks <b>circular wait</b>.</li><li><b>Footman:</b> a multiplex lets at most 4 philosophers reach for forks at once, so at least one can always get both. This breaks <b>circular wait</b> because a full cycle of 5 can never form.</li><li><b>Both or neither:</b> a philosopher takes both forks atomically under one mutex, or puts the first one back if the second is busy. This breaks <b>hold-and-wait</b>.</li></ol>`},
{tag:'RAG',lvl:'core',q:`Single-instance resources R1, R2, R3. P1 holds R1 and requests R2. P2 holds R2 and requests R3. P3 holds R3. Is there a deadlock? What if P3 now requests R1?`,
s:`The edges are R1→P1→R2→P2→R3→P3. That's a chain with no cycle, so there's no deadlock: P3 can finish and release R3, then P2, then P1.<br>If P3 requests R1, the graph gains P3→R1, closing the cycle P1→R2→P2→R3→P3→R1→P1. Every resource has one instance, so the cycle <b>is</b> a deadlock.`}
]});
lec({n:18,title:'Deadlock avoidance',sub:'Safe states and the Banker’s algorithm',pdf:'L18-Deadlock_Avoidance.pdf',
notes:['Safe vs unsafe: an unsafe state is not necessarily deadlocked, but it might be.','The quantities: Max, Allocation, Need = Max − Allocation, Available = Total − ΣAllocation.','The safety check loop: find a process whose Need ≤ Available, pretend it finishes, add its Allocation back to Available, repeat.','Handling a request: check Request ≤ Need, check Request ≤ Available, pretend to grant it, run the safety check, then grant or make it wait.','Claim edges in the resource allocation graph (single-instance version).'],
probs:[
{tag:'Banker’s',lvl:'exam-level',q:`Resources A, B, C with totals (9, 6, 6).`+T(['','Alloc A B C','Max A B C'],[['P0','1 1 0','4 3 2'],['P1','2 0 1','3 2 2'],['P2','1 2 1','6 3 3'],['P3','0 1 1','2 2 2'],['P4','2 1 0','3 1 1']])+`<ol><li>Compute Need and Available.</li><li>Is the state safe? Give a safe sequence.</li><li>P1 requests (1, 1, 0). Grant it?</li><li>Starting from the original state, P0 requests (3, 1, 2). Grant it?</li></ol>`,
s:`<b>(1)</b> Available = (9,6,6) − (6,5,3) = <b>(3,1,3)</b>.`+T(['','Need'],[['P0','3 2 2'],['P1','1 2 1'],['P2','5 1 2'],['P3','2 1 1'],['P4','1 0 1']])+
`<b>(2)</b> Safe. P3 (2,1,1) ≤ (3,1,3), so Available becomes (3,2,4). P4 then (5,3,4). P0 then (6,4,4). P1 then (8,4,5). P2 then (9,6,6). Sequence <b>P3, P4, P0, P1, P2</b>. Other orders also work, such as P3, P4, P1, P0, P2.<br>
<b>(3)</b> (1,1,0) ≤ Need (1,2,1) and ≤ Available (3,1,3). Pretend: Available (2,0,3), P1 Alloc (3,1,1), P1 Need (0,1,1). Safety check: P4 (1,0,1) gives (4,1,3). P1 (0,1,1) gives (7,2,4). P2 (5,1,2) gives (8,4,5). Then P3, then P0. Safe, so <b>grant</b>.<br>
<b>(4)</b> (3,1,2) ≤ Need (3,2,2) and ≤ Available (3,1,3). Pretend: Available (0,0,1). No process's Need fits: P4 needs A = 1 and only 0 is free, and everyone else needs more. Unsafe, so <b>deny</b> and make P0 wait, even though the resources are physically free.`},
{tag:'Concept',lvl:'core',q:`Why is an unsafe state not necessarily a deadlock? And why don't real operating systems run the Banker's algorithm on every lock?`,
s:`Unsafe only means the OS can't <i>guarantee</i> that everyone finishes if every process asks for its full Max. Processes may never actually ask for that much, or may release resources early, so things can still turn out fine.<br>Real systems skip it because it needs every process's maximum claim in advance, a fixed number of processes and resources, and an O(n²·m) check on every request. Most programs can't state their maximum needs, and the check would slow down every lock.`},
{tag:'Claim edges',lvl:'core',q:`Single-instance R1 and R2. P1 holds R1 and has a claim edge to R2. P2 has claim edges to R1 and R2. P2 now requests R2. Should the system grant it?`,
s:`Pretend to grant it, so the edge becomes R2→P2. The graph then has P1 ⇢ R2 → P2 ⇢ R1 → P1 (⇢ is a claim edge). That's a cycle, so the state would be unsafe. <b>Don't grant it</b>, and make P2 wait.`}
]});
lec({n:19,title:'Detection & recovery',sub:'E/A/C/R, wait-for graph, recovery',pdf:'L19-Deadlock_Detection_Recovery.pdf',
notes:['E = existing (totals), A = available, C = current allocation, R = outstanding requests.','The detection loop: find an unmarked process with R<sub>i</sub> ≤ A, add C<sub>i</sub> to A, mark it, repeat. Whatever is left unmarked is deadlocked.','Detection vs avoidance: detection needs no Max, but it lets deadlock happen first.','The wait-for graph for single-instance resources.','Recovery options: preemption, rollback (checkpoints), killing processes. How to choose a victim.'],
probs:[
{tag:'Detection',lvl:'exam-level',q:`E = (2, 2, 3).`+T(['','C (alloc)','R (request)'],[['P1','1 0 1','0 1 0'],['P2','1 2 0','1 0 0'],['P3','0 0 1','0 0 1'],['P4','0 0 0','0 0 2']])+`Which processes, if any, are deadlocked?`,
s:`A = E − ΣC = (2,2,3) − (2,2,2) = <b>(0,0,1)</b>.<br>P3's request (0,0,1) ≤ A, so mark P3 and A becomes (0,0,2). P4's request (0,0,2) ≤ A, so mark P4 and A stays (0,0,2) because P4 held nothing. P1 needs B = 1 and 0 are free. P2 needs A = 1 and 0 are free. Nothing else can be marked.<br><b>P1 and P2 are deadlocked</b>: P1 waits on the B that P2 holds, and P2 waits on the A that P1 holds.`},
{tag:'Recovery',lvl:'core',q:`Two deadlocked processes: a database transaction that has been running for 2 hours and holds row locks, and a 3-second report generator. Which recovery would you use, and on whom? What does rollback require?`,
s:`Kill (or roll back) the <b>report generator</b>. It's cheap to restart and little work is lost. Killing the transaction throws away 2 hours of work. Pick victims by the least work lost, the fewest resources held, how close each process is to finishing, and how many times it has already been a victim, so nothing starves.<br>Rollback requires <b>checkpoints</b>: saved states you can restore. Databases get this for free from their transaction logs.`},
{tag:'Wait-for',lvl:'warm-up',q:`Single-instance resources. P1 waits for a resource held by P2, P2 for one held by P3, P3 for one held by P1, and P4 for one held by P2. Draw the wait-for graph. Who is deadlocked?`,
s:`The edges are P1→P2, P2→P3, P3→P1 and P4→P2. The cycle P1→P2→P3→P1 means <b>P1, P2 and P3 are deadlocked</b>. P4 isn't part of the cycle, but it is stuck behind it and will wait forever unless the cycle is broken.`}
]});
lec({n:20,title:'Advanced concurrency problems',sub:'Pizza makers, barbershop, scoreboard + barrier',pdf:'L20-Advanced_Concurrency_Problems.pdf',
notes:['Pizza makers: why the naive "each contestant grabs what they need" deadlocks, and how helpers plus booleans fix it.','The <b>scoreboard</b> pattern: lock the mutex, look at the counts, either complete a group (post the queues) or add yourself to the count and wait in a queue.','Barbershop: balking (leave when full), and the customer/barber rendezvous.','Hoth / H₂O: grouping threads by type. Note who holds the mutex until the group has left.','For each problem, check deadlock (nested waits?) and starvation.'],
probs:[
{tag:'Pizza-makers pattern',lvl:'exam-level',q:`A burrito needs <b>rice, beans, tortilla</b>. Three cooks each have an unlimited supply of one ingredient. A supplier (which you may not modify) repeatedly waits on <code>supplier</code>, then posts two of the three semaphores <code>rice</code>, <code>beans</code>, <code>tortilla</code>. The cook who has the missing ingredient should take both, make a burrito, and post <code>supplier</code>.<ol><li>Show how "each cook just waits on its two ingredients" deadlocks.</li><li>Fix it with three helper threads, booleans, a mutex, and one semaphore per cook.</li></ol>`,
s:`<b>(1)</b> The supplier puts out rice and beans, meant for the tortilla cook. The beans cook (who needs rice and tortilla) grabs the rice, and the rice cook (who needs beans and tortilla) grabs the beans. Each now waits for a tortilla that never comes. Nobody posts <code>supplier</code>, so everything is stuck.<br><b>(2)</b> One helper per ingredient. The helper wakes when its ingredient appears, records it on the scoreboard, and when it sees the second ingredient it wakes the right cook.`+c(`
bool riceOn = false, beansOn = false, tortOn = false;   /* mutex = 1 */
/* cookRice = cookBeans = cookTort = 0 */

/* rice helper */
sem_wait(&rice);
sem_wait(&mutex);
if (beansOn)     { beansOn = false; sem_post(&cookTort);  }
else if (tortOn) { tortOn  = false; sem_post(&cookBeans); }
else             riceOn = true;
sem_post(&mutex);
/* beans and tortilla helpers are symmetric */

/* tortilla cook (has tortilla, needs rice + beans) */
sem_wait(&cookTort);
make_burrito();
sem_post(&supplier);`)+`Whichever helper runs second sees the first ingredient's flag and knows exactly which cook to wake, so no ingredient is ever taken by the wrong cook.`},
{tag:'Barbershop pattern',lvl:'exam-level',q:`A bubble tea shop has one barista and 4 waiting stools. If no customers are waiting, the barista sleeps. A customer who arrives when all stools are taken leaves. Otherwise they wait, and the barista serves one at a time. The customer calls <code>get_drink()</code> and the barista calls <code>make_drink()</code>. Write both. Can either side starve?`,
s:`Counter <code>waiting</code>, <code>mutex = 1</code>, <code>customer = 0</code> (customers ready), <code>barista = 0</code> (barista calls the next customer up).`+c(`
/* customer */
sem_wait(&mutex);
if (waiting == 4) { sem_post(&mutex); return; }   /* balk */
waiting++;
sem_post(&mutex);
sem_post(&customer);      /* wake the barista */
sem_wait(&barista);       /* wait to be called */
sem_wait(&mutex); waiting--; sem_post(&mutex);
get_drink();

/* barista */
while (1) {
  sem_wait(&customer);    /* sleep until someone is waiting */
  sem_post(&barista);     /* call them up */
  make_drink();
}`)+`There are no nested waits, so no deadlock. Nobody starves either: the barista serves whoever is there, and the waiting area is bounded, so every customer who stays gets served in finite time. The ones who leave are refused, which is different from starving.<br>Here <code>waiting--</code> runs as soon as the customer is called, so the stool frees up while they're being served. Moving it after <code>get_drink()</code> would make the person being served count against the 4 stools.`},
{tag:'Scoreboard + barrier',lvl:'exam-level',q:`Ammonia, NH₃: each molecule needs <b>1 nitrogen</b> and <b>3 hydrogen</b> threads. Threads arrive in any order. When a full set is present, exactly those 4 call <code>bond()</code>, and no thread from the next molecule may call <code>bond()</code> until all 4 have finished. You have a reusable 4-thread barrier <code>barrier_enter()/barrier_exit()</code>. Write <code>nitrogen()</code> and <code>hydrogen()</code>.`,
s:`Counts <code>n = 0, h = 0</code>; <code>mutex = 1</code>; <code>nQueue = 0</code>; <code>hQueue = 0</code>. The thread that completes a group keeps the mutex, so no other group can start. The nitrogen releases it after the barrier.`+c(`
void nitrogen(void) {
  sem_wait(&mutex);
  n++;
  if (h >= 3) {
    sem_post(&hQueue); sem_post(&hQueue); sem_post(&hQueue); h -= 3;
    sem_post(&nQueue); n--;
  } else {
    sem_post(&mutex);
  }
  sem_wait(&nQueue);
  bond();
  barrier_enter(); barrier_exit();
  sem_post(&mutex);              /* exactly one N per molecule */
}

void hydrogen(void) {
  sem_wait(&mutex);
  h++;
  if (h >= 3 && n >= 1) {
    sem_post(&hQueue); sem_post(&hQueue); sem_post(&hQueue); h -= 3;
    sem_post(&nQueue); n--;
  } else {
    sem_post(&mutex);
  }
  sem_wait(&hQueue);
  bond();
  barrier_enter(); barrier_exit();
}`)+`This is the course's H₂O structure with different numbers. Notice the mutex is <i>passed on</i> rather than posted by the thread that took it: the completer locks it and the group's nitrogen unlocks it.`},
{tag:'Matchmaking',lvl:'core',q:`Ferry boarding: each car needs exactly one ticket agent to check it in, and each agent handles one car at a time. Cars and agents arrive in any order. Write it with the scoreboard pattern, using counts <code>cars</code> and <code>agents</code>.`,
s:c(`
/* mutex = 1, carQ = 0, agentQ = 0 */
/* car */                              /* agent */
sem_wait(&mutex);                      sem_wait(&mutex);
if (agents > 0) {                      if (cars > 0) {
  agents--; sem_post(&agentQ);           cars--; sem_post(&carQ);
  sem_post(&mutex);                      sem_post(&mutex);
} else {                               } else {
  cars++; sem_post(&mutex);              agents++; sem_post(&mutex);
  sem_wait(&carQ);                       sem_wait(&agentQ);
}                                      }
check_in();                            check_in();`)+`Same shape as fighters and transports on Hoth: look at the scoreboard, then either take a partner off it or put yourself on it, always posting the mutex before you wait.`}
]});
lec({n:21,title:'Condition variables, monitors, atomics',sub:'wait in a while loop, signal vs broadcast, CAS',pdf:'L21-Condition_Variables_Monitors_Atomic_Types.pdf',
notes:['<code>pthread_cond_wait(&cv, &m)</code> atomically unlocks <code>m</code>, sleeps, and re-locks <code>m</code> before it returns.','Always <code>while (!condition) wait</code>, never <code>if</code>: spurious wakeups, and another thread may grab the state first.','Change the state <i>under the lock</i>, then signal or broadcast. A signal with nobody waiting is lost, unlike a semaphore post.','<code>signal</code> wakes one waiter. Use <code>broadcast</code> when waiters wait on different conditions or several can proceed.','Monitor = a lock plus condition variables wrapped in an object. Atomic types: <code>atomic_fetch_add</code>, compare-and-swap, spinlocks.'],
probs:[
{tag:'CV bounded buffer',lvl:'core',q:`Rewrite the 16-slot bounded buffer with one mutex and two condition variables (<code>notFull</code>, <code>notEmpty</code>) instead of semaphores.`,
s:c(`
pthread_mutex_t m = PTHREAD_MUTEX_INITIALIZER;
pthread_cond_t notFull = PTHREAD_COND_INITIALIZER, notEmpty = PTHREAD_COND_INITIALIZER;
int count = 0;

void produce(int x) {
  pthread_mutex_lock(&m);
  while (count == 16) pthread_cond_wait(&notFull, &m);
  buf[in] = x; in = (in + 1) % 16; count++;
  pthread_cond_signal(&notEmpty);
  pthread_mutex_unlock(&m);
}
int consume(void) {
  pthread_mutex_lock(&m);
  while (count == 0) pthread_cond_wait(&notEmpty, &m);
  int x = buf[out]; out = (out + 1) % 16; count--;
  pthread_cond_signal(&notFull);
  pthread_mutex_unlock(&m);
  return x;
}`)+`Here the condition variable has no counter of its own. The <i>condition</i> is <code>count</code>, which you check yourself inside the while loop.`},
{tag:'Find 3 bugs',lvl:'exam-level',q:`A thread waits until a job queue is non-empty. Find three bugs.`+c(`
/* waiter */                         /* adder */
pthread_mutex_lock(&m);              add_job(j);
if (queue_empty())                   pthread_cond_signal(&cv);
    pthread_cond_wait(&cv, &m);
j = take_job();
pthread_mutex_unlock(&m);`),
s:`<ol><li><b><code>if</code> instead of <code>while</code>:</b> after waking up, the queue may be empty again because of a spurious wakeup or because another waiter took the job. It must be <code>while (queue_empty())</code>.</li><li><b>The adder changes the queue without holding <code>m</code>:</b> that's a data race on the queue.</li><li><b>Lost wakeup:</b> because the adder doesn't hold the lock, it can add and signal in the gap between the waiter checking <code>queue_empty()</code> and actually sleeping. The signal hits nobody, and the waiter then sleeps forever. Fix: the adder does <code>lock; add_job; signal; unlock</code>.</li></ol>`},
{tag:'signal vs broadcast',lvl:'core',q:`A memory pool has <code>free_bytes</code>. Threads call <code>alloc(n)</code>, which must wait until <code>free_bytes ≥ n</code>, and <code>release(n)</code>. Several waiters ask for different sizes. Should <code>release</code> use signal or broadcast? Why?`,
s:`<b>Broadcast.</b> With signal, the one thread woken might want 500 bytes when only 100 were freed. It goes back to sleep, while a thread wanting 50 bytes, which could have run, never gets woken. Waiters wait on <i>different</i> conditions, so wake them all and let each re-check its own <code>while (free_bytes &lt; n)</code>.`},
{tag:'Atomics',lvl:'core',q:`<ol><li>Make <code>hits++</code>, run from 8 threads, correct without a mutex.</li><li>Write a spinlock using <code>atomic_flag</code>.</li><li>When is a spinlock a bad idea?</li></ol>`,
s:c(`
#include <stdatomic.h>
atomic_int hits = 0;
atomic_fetch_add(&hits, 1);        /* (1) one indivisible read-modify-write */

atomic_flag lock = ATOMIC_FLAG_INIT;
void spin_lock(void)   { while (atomic_flag_test_and_set(&lock)) { /* spin */ } }
void spin_unlock(void) { atomic_flag_clear(&lock); }`)+`<b>(3)</b> When the lock is held for a long time, or the holder may be descheduled, especially on a single core. Waiters burn CPU spinning while the holder can't run. Spinlocks only make sense for very short critical sections on multicore machines.`}
]});
lec({n:22,title:'Valgrind & Helgrind',sub:'Reading memory and race reports',pdf:'L22-Of_Asgard_Hel.pdf',
notes:['Memcheck reports: invalid read/write, use of uninitialised value, invalid free, and leak categories (definitely, indirectly, possibly, still reachable).','Helgrind reports: possible data race, lock order violation, misuse of the pthreads API.','Helgrind finds races on the schedules it happened to see. It can miss races and produce false positives.','Run with <code>-g</code> for line numbers.'],
probs:[
{tag:'Interpret',lvl:'core',q:`What bug does each line point to?<ol><li><code>Invalid write of size 4 … Address is 0 bytes after a block of size 40 alloc'd</code></li><li><code>40 bytes in 1 blocks are definitely lost</code></li><li><code>Conditional jump or move depends on uninitialised value(s)</code></li><li><code>Invalid free() / delete … Address is 0 bytes inside a block of size 16 free'd</code></li></ol>`,
s:`<ol><li>An off-by-one past the end of an array: <code>int a[10]</code> or <code>malloc(10*sizeof(int))</code>, then a write to <code>a[10]</code>.</li><li>A leak: <code>malloc</code>'d memory whose last pointer was lost without a <code>free</code>.</li><li>An <code>if</code> or loop tests a variable or heap memory that was never set, for example a <code>malloc</code> without <code>memset</code> or a missing initializer.</li><li>A double free: the block was already freed.</li></ol>`},
{tag:'Helgrind',lvl:'core',q:`Helgrind prints "Possible data race during write of size 4 at … by thread #3 … This conflicts with a previous read … by thread #2", and "Thread #4: lock order "0x… before 0x…" violated". What do these mean, and how would you fix each?`,
s:`<b>Data race:</b> two threads access the same variable, at least one of them writes, and no common lock orders the accesses. Fix: protect every access with the same mutex, or make the variable atomic.<br><b>Lock order violation:</b> some thread took lock A then B, and another took B then A. That's a potential deadlock even if it didn't happen on this run. Fix: one global lock order, the same as in the bank-transfer problem.`},
{tag:'Concept',lvl:'warm-up',q:`Your program runs clean under Helgrind 20 times. Can you say it is race-free?`,
s:`No. Helgrind checks the interleavings that actually happened during those runs, so a race that needs a rare schedule may never show up. A clean run is evidence, not proof.`}
]});
lec({n:23,title:'Distributed agreement',sub:'Two generals, Byzantine generals',pdf:'L23-The_Byzantine_Generals_Problem.pdf',
notes:['Two generals: over an unreliable channel, no finite number of messages guarantees agreement. Know the "last message" argument.','Byzantine generals: some nodes are traitors who send conflicting messages. Agreement needs n ≥ 3m + 1 for m traitors when messages aren\'t signed.','What signed messages change.','Real-world links: replication, blockchains, flight computers.'],
probs:[
{tag:'Two generals',lvl:'core',q:`Explain in 3–4 sentences why the two generals can never be <i>certain</i> they agree, however many acknowledgements they send.`,
s:`Suppose some finite protocol worked, and take the shortest one. Its last message might be lost. The sender can't know whether it arrived, so it must act the same either way, which means the last message wasn't needed. Remove it and you get a shorter working protocol, a contradiction. So no finite protocol gives certainty. Real systems settle for a high probability instead (retries, timeouts).`},
{tag:'Byzantine',lvl:'core',q:`<ol><li>With 7 generals and unsigned messages, how many traitors can the loyal ones tolerate?</li><li>How many generals do you need to tolerate 3 traitors?</li><li>Why does the 3-general, 1-traitor case fail?</li></ol>`,
s:`<b>(1)</b> n ≥ 3m + 1 gives 7 ≥ 3m + 1, so m = <b>2</b>.<br><b>(2)</b> 3·3 + 1 = <b>10</b>.<br><b>(3)</b> A loyal lieutenant receives "attack" from the commander and "the commander said retreat" from the other lieutenant. It can't tell whether the commander is the traitor (and sent different orders) or the other lieutenant is lying. Both situations look identical, so no rule works in both.`}
]});
lec({n:24,title:'Concurrency in file systems',sub:'Lock files, flock, fcntl record locks',pdf:'L24-Concurrency_in_File_Systems.pdf',
notes:['Why "check whether the file exists, then create it" is racy (time of check vs time of use).','Lock file with <code>open(path, O_CREAT | O_EXCL | O_WRONLY, 0644)</code>. It\'s atomic, and if it fails with <code>EEXIST</code> someone else holds the lock. Unlock with <code>unlink</code>.','The problem with lock files: if the process crashes, the stale lock stays behind.','<code>flock</code> locks the whole file, shared or exclusive. <code>fcntl</code> with <code>struct flock</code> locks byte ranges (<code>F_SETLK</code>, <code>F_SETLKW</code>, <code>F_GETLK</code>). Both are released on close or death, and both are <i>advisory</i>.'],
probs:[
{tag:'TOCTOU',lvl:'warm-up',q:`What's wrong with this, and how do you fix it?`+c(`
if (access("app.lock", F_OK) != 0) {     /* lock file doesn't exist */
  int fd = open("app.lock", O_CREAT | O_WRONLY, 0644);
  /* we hold the lock */
}`),
s:`Two processes can both see "doesn't exist" before either creates the file, and then both think they hold the lock. The check and the create must be one atomic step:`+c(`
int fd = open("app.lock", O_CREAT | O_EXCL | O_WRONLY, 0644);
if (fd == -1) {
  if (errno == EEXIST) { /* someone else holds it */ }
  else perror("open");
} else {
  /* critical section */
  close(fd);
  unlink("app.lock");
}`)},
{tag:'Stale locks',lvl:'core',q:`Your app uses a lock file. It crashes while holding the lock, and now it refuses to start. Give two ways to deal with it, and say why <code>flock</code> doesn't have this problem.`,
s:`<ol><li>Write the holder's PID into the lock file. On startup, if the file exists, check whether that PID is still alive (for example <code>kill(pid, 0)</code>), and remove the lock if it isn't.</li><li>Expire locks older than a timeout, or have an admin remove them by hand.</li></ol><code>flock</code> locks belong to the open file description, so the kernel releases them automatically when the process closes the file <i>or dies</i>.`},
{tag:'Record lock',lvl:'exam-level',q:`Several processes update records in a file of fixed-size 64-byte records. Write <code>lock_record(fd, i)</code> and <code>unlock_record(fd, i)</code> using <code>fcntl</code>, so different records can be updated in parallel. Should you use <code>F_SETLK</code> or <code>F_SETLKW</code>?`,
s:c(`
int lock_record(int fd, int i) {
  struct flock fl;
  memset(&fl, 0, sizeof(fl));
  fl.l_type = F_WRLCK;          /* exclusive */
  fl.l_whence = SEEK_SET;
  fl.l_start = i * 64;
  fl.l_len = 64;
  return fcntl(fd, F_SETLKW, &fl);   /* wait until available */
}
int unlock_record(int fd, int i) {
  struct flock fl;
  memset(&fl, 0, sizeof(fl));
  fl.l_type = F_UNLCK;
  fl.l_whence = SEEK_SET;
  fl.l_start = i * 64;
  fl.l_len = 64;
  return fcntl(fd, F_SETLK, &fl);
}`)+`Use <code>F_SETLKW</code> if you want to block until the record is free. <code>F_SETLK</code> returns −1 right away (errno <code>EACCES</code> or <code>EAGAIN</code>), which suits a "try, otherwise do something else" design. Reset the struct each time, because <code>F_GETLK</code> overwrites it.`},
{tag:'Advisory',lvl:'warm-up',q:`What does "advisory lock" mean for a program that never calls <code>flock</code>?`,
s:`It can read and write the file freely. Advisory locks only coordinate processes that agree to check them, and the kernel doesn't stop anyone else.`}
]});
lec({n:25,title:'More file-system concurrency',sub:'Lock-modify-unlock vs copy-modify-merge, inotify, journalling',pdf:'L25-More_Concurrency_in_File_Systems.pdf',
notes:['Lock-modify-unlock (pessimistic) vs copy-modify-merge (optimistic, like git). When each is better.','Transactions: all or nothing.','inotify: <code>inotify_init</code>, <code>inotify_add_watch(fd, path, mask)</code>, then <code>read</code> events. Linux only.','Journalling: write intent to the log, commit, apply (checkpoint), and on a crash replay the committed entries.','Copy-on-write (ZFS, APFS): never overwrite in place, swap the root pointer atomically. NTFS journals metadata.'],
probs:[
{tag:'Strategy',lvl:'core',q:`Pick lock-modify-unlock or copy-modify-merge for each, with a reason:<ol><li>A team editing source code, where people rarely touch the same lines.</li><li>Photoshop files shared on a network drive.</li><li>A seat-booking file where two agents might book the same seat.</li></ol>`,
s:`<ol><li><b>Copy-modify-merge.</b> Conflicts are rare and text merges well, so nobody waits on a lock.</li><li><b>Lock-modify-unlock.</b> Binary files can't be merged, so two people editing at once means one of them loses their work.</li><li><b>Lock</b> (or a transaction). A double booking can't be "merged" after the fact, so the check and the write must be exclusive.</li></ol>`},
{tag:'Journalling',lvl:'core',q:`The system crashes (a) after the journal entry is written but before the commit record, and (b) after the commit record but before the change reaches its real location. What happens on reboot in each case?`,
s:`<b>(a)</b> The entry is uncommitted, so it's ignored. The file system is as it was before the operation, which is all-or-nothing in the "nothing" direction.<br><b>(b)</b> The entry is committed, so it's <b>replayed</b> during recovery and the change gets applied. Replay must be idempotent, meaning applying it twice is harmless.`},
{tag:'inotify',lvl:'core',q:`Sketch code that blocks until a file named <code>config.ini</code> in the current directory is modified, then reloads it. Which calls, in what order?`,
s:c(`
int fd = inotify_init();
int wd = inotify_add_watch(fd, "config.ini", IN_MODIFY);
char buf[4096];
while (1) {
  ssize_t n = read(fd, buf, sizeof(buf));     /* blocks until an event */
  /* buf holds one or more struct inotify_event */
  reload_config();
}
inotify_rm_watch(fd, wd);
close(fd);`)+`Since it's just a file descriptor, it also fits into <code>select</code> or <code>poll</code> alongside sockets.`}
]});
lec({n:26,title:'select & poll',sub:'One thread, many file descriptors',pdf:'L26-Asynchronous_I_O_with_select_poll.pdf',
notes:['Why: blocking <code>recv</code> on one socket ignores all the others. The alternatives are a thread per connection, non-blocking sockets plus spinning, or <code>select</code>/<code>poll</code>.','<code>select(nfds, &r, &w, &e, &tv)</code>: <code>nfds</code> = highest fd + 1. The sets are modified in place, so <b>rebuild them every loop</b>. The timeout may be modified too. NULL timeout = wait forever, zero timeout = return immediately.','<code>FD_ZERO</code>, <code>FD_SET</code>, <code>FD_CLR</code>, <code>FD_ISSET</code>.','<code>poll(struct pollfd *fds, nfds_t n, int timeout_ms)</code>: <code>events</code> in, <code>revents</code> out, no fd-number limit, no rebuilding.','Return values: −1 error, 0 timeout, &gt;0 number of ready fds. Check every fd, since several can be ready at once.'],
probs:[
{tag:'select server',lvl:'exam-level',q:`A server has a listening socket <code>lsock</code> and up to 20 client sockets in <code>int clients[20]</code> (−1 = empty slot). Write the main loop with <code>select</code>: accept new clients into free slots, and for any client with data, <code>recv</code> into a 256-byte buffer and pass it to <code>handle(buf, n)</code>. Close and free the slot when a client disconnects.`,
s:c(`
while (1) {
  fd_set rfds;
  FD_ZERO(&rfds);
  FD_SET(lsock, &rfds);
  int maxfd = lsock;
  for (int i = 0; i < 20; i++) {
    if (clients[i] != -1) {
      FD_SET(clients[i], &rfds);
      if (clients[i] > maxfd) maxfd = clients[i];
    }
  }
  int r = select(maxfd + 1, &rfds, NULL, NULL, NULL);
  if (r == -1) { perror("select"); break; }

  if (FD_ISSET(lsock, &rfds)) {
    int c = accept(lsock, NULL, NULL);
    if (c != -1) {
      int i = 0;
      while (i < 20 && clients[i] != -1) i++;
      if (i < 20) clients[i] = c; else close(c);   /* full */
    }
  }
  for (int i = 0; i < 20; i++) {
    if (clients[i] != -1 && FD_ISSET(clients[i], &rfds)) {
      char buf[256];
      ssize_t n = recv(clients[i], buf, sizeof(buf), 0);
      if (n <= 0) { close(clients[i]); clients[i] = -1; }  /* 0 = closed, -1 = error */
      else handle(buf, n);
    }
  }
}`)+`The marks are usually in: rebuilding the set inside the loop, <code>maxfd + 1</code>, checking every fd and not just the first ready one, and treating <code>recv == 0</code> as a disconnect.`},
{tag:'poll',lvl:'core',q:`Rewrite just the waiting-and-checking part with <code>poll</code>, for three sockets <code>a, b, c</code>, with a 2-second timeout. What do you do if <code>poll</code> returns 0?`,
s:c(`
struct pollfd fds[3] = {
  { .fd = a, .events = POLLIN },
  { .fd = b, .events = POLLIN },
  { .fd = c, .events = POLLIN },
};
int r = poll(fds, 3, 2000);
if (r == -1)      perror("poll");
else if (r == 0)  { /* timeout: nothing ready, do periodic work */ }
else {
  for (int i = 0; i < 3; i++)
    if (fds[i].revents & POLLIN) service(fds[i].fd);
}`)+`Nothing needs rebuilding: <code>events</code> stays put and the kernel writes only <code>revents</code>.`},
{tag:'Concept',lvl:'core',q:`Give two drawbacks of <code>select</code> compared with <code>poll</code>. Then explain why a server using <code>select</code> must still be careful when <code>handle()</code> takes 2 seconds.`,
s:`<code>select</code> drawbacks: an fd-number limit (<code>FD_SETSIZE</code>, often 1024), you rebuild the sets every call, it scans 0..nfds−1 even for a few high fds, and the timeout may be clobbered.<br>The whole server is one thread, so while <code>handle()</code> runs for 2 seconds, every other client waits. Event loops need short handlers, or slow work handed off to worker threads.`}
]});
lec({n:27,title:'cURL multi',sub:'Many transfers, one thread',pdf:'L27-Asynchronous_I_O_with_cURL.pdf',
notes:['Easy handle: <code>curl_easy_init</code>, <code>setopt</code> (URL, WRITEFUNCTION, WRITEDATA, PRIVATE), <code>curl_easy_perform</code>, <code>curl_easy_cleanup</code>.','Multi: <code>curl_multi_init</code>, then <code>curl_multi_add_handle</code> for each easy handle, then a loop of <code>curl_multi_perform(cm, &still_running)</code> and <code>curl_multi_wait</code>.','Results: <code>while ((msg = curl_multi_info_read(cm, &left)))</code>, check <code>msg->msg == CURLMSG_DONE</code>, then <code>msg->data.result</code>, <code>curl_easy_getinfo</code> (RESPONSE_CODE, PRIVATE), <code>remove_handle</code>, <code>easy_cleanup</code>.','End with <code>curl_multi_cleanup</code>, plus <code>curl_global_init</code>/<code>cleanup</code> once per program.','Keeping K transfers running: when one finishes, add the next URL.'],
probs:[
{tag:'Order of calls',lvl:'warm-up',q:`Put these in order for downloading 5 URLs at once: <code>curl_multi_cleanup</code>, <code>curl_multi_add_handle</code>, <code>curl_easy_cleanup</code>, <code>curl_multi_perform</code>, <code>curl_multi_init</code>, <code>curl_multi_info_read</code>, <code>curl_easy_init</code>, <code>curl_multi_remove_handle</code>, <code>curl_multi_wait</code>.`,
s:`<code>curl_multi_init</code> → (for each URL) <code>curl_easy_init</code>, setopt, <code>curl_multi_add_handle</code> → loop { <code>curl_multi_perform</code>, <code>curl_multi_wait</code> } → <code>curl_multi_info_read</code> → for each finished handle: <code>curl_multi_remove_handle</code>, <code>curl_easy_cleanup</code> → <code>curl_multi_cleanup</code>.`},
{tag:'Sliding window',lvl:'exam-level',q:`You have <code>char *urls[N]</code> and want at most <b>K = 4</b> transfers in flight at once. Whenever one finishes, print its URL and HTTP status, clean it up, and start the next URL. Write it. Assume <code>add_transfer(cm, url)</code> creates an easy handle, sets URL, PRIVATE = url and a write callback, and adds it to <code>cm</code>.`,
s:c(`
curl_global_init(CURL_GLOBAL_DEFAULT);
CURLM *cm = curl_multi_init();
int next = 0, running = 0;
for (; next < K && next < N; next++) add_transfer(cm, urls[next]);

do {
  curl_multi_perform(cm, &running);
  int numfds;
  curl_multi_wait(cm, NULL, 0, 1000, &numfds);

  CURLMsg *msg; int left;
  while ((msg = curl_multi_info_read(cm, &left))) {
    if (msg->msg != CURLMSG_DONE) continue;
    CURL *eh = msg->easy_handle;
    char *url; long code = 0;
    curl_easy_getinfo(eh, CURLINFO_PRIVATE, &url);
    if (msg->data.result == CURLE_OK) {
      curl_easy_getinfo(eh, CURLINFO_RESPONSE_CODE, &code);
      printf("%s -> %ld\\n", url, code);
    } else {
      fprintf(stderr, "%s failed: %s\\n", url, curl_easy_strerror(msg->data.result));
    }
    curl_multi_remove_handle(cm, eh);
    curl_easy_cleanup(eh);
    if (next < N) add_transfer(cm, urls[next++]);   /* refill the window */
  }
} while (running > 0 || next < N);

curl_multi_cleanup(cm);
curl_global_cleanup();`)+`Watch for: removing before cleaning up, checking <code>msg->data.result</code> before reading the status, and a loop condition that doesn't stop early while URLs are still queued. That last one is why it checks <code>next &lt; N</code> as well as <code>running</code>.`},
{tag:'Write callback',lvl:'core',q:`Write a write callback that appends incoming data to a growable buffer <code>struct buf { char *data; size_t len; }</code> passed through <code>CURLOPT_WRITEDATA</code>. What must it return?`,
s:c(`
size_t cb(char *ptr, size_t size, size_t nmemb, void *userdata) {
  size_t n = size * nmemb;
  struct buf *b = userdata;
  char *p = realloc(b->data, b->len + n + 1);
  if (p == NULL) return 0;            /* tells curl to abort */
  b->data = p;
  memcpy(b->data + b->len, ptr, n);
  b->len += n;
  b->data[b->len] = '\\0';
  return n;
}`)+`It must return the number of bytes it handled (<code>size * nmemb</code>). Anything else makes curl abort the transfer with a write error. Each handle needs its <i>own</i> buffer, so <code>WRITEDATA</code> differs per handle.`},
{tag:'Concept',lvl:'core',q:`Why can a single thread with cURL multi beat 4 threads each calling <code>curl_easy_perform</code> on 4 URLs? When wouldn't it?`,
s:`Downloads spend almost all their time waiting on the network. One thread can wait on many sockets at once without thread creation, stacks, or context switches, and without locking shared results. It loses when per-response processing is CPU-heavy, because then the single thread becomes the bottleneck and real threads can use multiple cores.`}
]});
lec({n:28,title:'POSIX AIO',sub:'Submit now, collect later',pdf:'L28-Asynchronous_I_O_with_AIO.pdf',
notes:['<code>struct aiocb</code>: <code>aio_fildes</code>, <code>aio_buf</code>, <code>aio_nbytes</code>, <code>aio_offset</code>, <code>aio_sigevent</code>. <b>memset it to 0 first.</b>','<code>aio_read</code>/<code>aio_write</code> return right away. <code>aio_error</code> returns <code>EINPROGRESS</code> while running, 0 when done. <code>aio_return</code> gives the byte count and must be called once.','The buffer and the aiocb must stay valid until the operation finishes, so no stack buffers that go out of scope.','Notification: poll <code>aio_error</code>, block with <code>aio_suspend</code>, or <code>SIGEV_THREAD</code> callback / <code>SIGEV_SIGNAL</code>.','<code>lio_listio</code> submits many at once. Why AIO is hard and rarely used.'],
probs:[
{tag:'Basic AIO',lvl:'exam-level',q:`Read the first 4096 bytes of <code>data.bin</code> asynchronously. While it's in flight, call <code>do_other_work()</code> repeatedly. When it finishes, print how many bytes were read, or the error. Include setup and cleanup.`,
s:c(`
int fd = open("data.bin", O_RDONLY);
if (fd == -1) { perror("open"); return -1; }
char *buffer = malloc(4096);

struct aiocb cb;
memset(&cb, 0, sizeof(struct aiocb));
cb.aio_fildes = fd;
cb.aio_buf    = buffer;
cb.aio_nbytes = 4096;
cb.aio_offset = 0;

if (aio_read(&cb) == -1) { perror("aio_read"); free(buffer); close(fd); return -1; }
while (aio_error(&cb) == EINPROGRESS) {
  do_other_work();
}
int err = aio_error(&cb);
ssize_t n = aio_return(&cb);       /* always call once; frees internal state */
if (err != 0) fprintf(stderr, "read failed: %s\\n", strerror(err));
else printf("read %zd bytes\\n", n);

free(buffer);
close(fd);`)+`Common mistakes: forgetting the memset, which leaves garbage in <code>aio_sigevent</code>; freeing or reusing the buffer while the request is still running; and skipping <code>aio_return</code>.`},
{tag:'Callback',lvl:'core',q:`Change it so a function <code>done(union sigval sv)</code> runs on a new thread when the read completes, and receives a pointer to the aiocb. Which fields do you set?`,
s:c(`
cb.aio_sigevent.sigev_notify = SIGEV_THREAD;
cb.aio_sigevent.sigev_notify_function = done;
cb.aio_sigevent.sigev_notify_attributes = NULL;
cb.aio_sigevent.sigev_value.sival_ptr = &cb;

void done(union sigval sv) {
  struct aiocb *req = sv.sival_ptr;
  if (aio_error(req) == 0) {
    ssize_t n = aio_return(req);
    /* use (char *) req->aio_buf, n bytes */
  }
}`)+`The callback runs on another thread, so anything it shares with the main thread needs synchronization, and <code>cb</code> must outlive the operation. Don't put it on the stack of a function that returns.`},
{tag:'Bug hunt',lvl:'exam-level',q:`What's wrong?`+c(`
void start_read(int fd) {
  char buf[1024];
  struct aiocb cb;
  cb.aio_fildes = fd; cb.aio_buf = buf; cb.aio_nbytes = 1024;
  aio_read(&cb);
}   /* caller checks later */`),
s:`<ol><li><code>buf</code> and <code>cb</code> are local, so they're gone when the function returns while the kernel may still be writing into <code>buf</code> and using <code>cb</code>. Allocate both on the heap, or make them outlive the request.</li><li>No <code>memset</code>, so <code>aio_offset</code> and <code>aio_sigevent</code> are garbage.</li><li>The return value of <code>aio_read</code> isn't checked.</li><li>The caller can't check anything, because it has no pointer to <code>cb</code>.</li></ol>`}
]});
lec({n:29,title:'libevent',sub:'Event loop with callbacks',pdf:'L29-Event-Driven_I_O_with_libevent.pdf',
notes:['<code>event_base_new()</code> creates the loop.','<code>event_new(base, fd, EV_READ | EV_PERSIST, cb, arg)</code>, then <code>event_add(ev, timeout)</code>. Without <code>EV_PERSIST</code> the event fires once.','<code>event_base_dispatch(base)</code> runs until no events remain or <code>event_base_loopexit</code> is called.','Callback signature: <code>void cb(evutil_socket_t fd, short what, void *arg)</code>.','Cleanup order: <code>event_del</code>, <code>event_free</code>, then <code>event_base_free</code>. bufferevents handle the buffering for you.'],
probs:[
{tag:'Skeleton',lvl:'core',q:`Using libevent, watch a listening socket <code>lsock</code> and call <code>on_accept</code> every time a connection arrives, forever. Also add a timer that calls <code>tick</code> every 5 seconds. Write the setup, the dispatch, and the cleanup.`,
s:c(`
struct event_base *base = event_base_new();

struct event *acc = event_new(base, lsock, EV_READ | EV_PERSIST, on_accept, base);
event_add(acc, NULL);

struct timeval five = { 5, 0 };
struct event *tmr = event_new(base, -1, EV_PERSIST, tick, NULL);
event_add(tmr, &five);

event_base_dispatch(base);     /* runs callbacks until loopexit / no events */

event_free(acc);
event_free(tmr);
event_base_free(base);

void on_accept(evutil_socket_t fd, short what, void *arg) {
  int c = accept(fd, NULL, NULL);
  /* create a new EV_READ | EV_PERSIST event for c on the same base */
}`)+`Without <code>EV_PERSIST</code>, the accept event would fire once and then need <code>event_add</code> again.`},
{tag:'Compare',lvl:'core',q:`Compare readiness-based I/O (select, poll, libevent) with completion-based I/O (AIO). Which one tells you "you can read now", and which tells you "your read is done"? Why did libevent catch on more than POSIX AIO?`,
s:`<b>Readiness</b> (select, poll, epoll, libevent): you're told an fd can be read without blocking, and then you do the read yourself. <b>Completion</b> (AIO, io_uring, Windows IOCP): you start the read, and you're told when it has finished and the data is in your buffer.<br>libevent caught on because it wraps the best readiness mechanism on each OS behind one portable callback API and works well for sockets. POSIX AIO is awkward to use, was historically implemented with hidden threads on Linux, and handles sockets poorly.`}
]});

var MAP={pat:[14],pc:[15],rw:[16],dl:[17],avoid:[18],detect:[19],classic:[20],cv:[21],tools:[22],dist:[23],fs:[24,25],sel:[26],curl:[27],aio:[28,29]};
function byN(n){return L.filter(function(l){return l.n===n})[0]}
POST.units.forEach(function(u){
  var ls=(MAP[u.id]||[]).map(byN).filter(Boolean);if(!ls.length)return;
  var read='<span class="tag">Read · L'+ls.map(function(l){return l.n}).join(' + L')+'</span><h3>'+ls.map(function(l){return l.title}).join(' / ')+'</h3>'+
    '<div class="rnotes"><b>While reading, note:</b><ul>'+ls.map(function(l){return l.notes.map(function(x){return '<li>'+x+'</li>'}).join('')}).join('')+'</ul></div>'+
    '<div class="rsw"><div class="rtabs"><button class="rtab on" data-k="n">Notes</button><button class="rtab" data-k="s">Slides</button></div>'+
    '<div class="rpane" data-k="n">'+ls.map(function(l){return '<div class="pdfv" data-src="/notes/L'+l.n+'.pdf"></div>'}).join('')+'</div>'+
    '<div class="rpane" data-k="s" hidden>'+ls.map(function(l){return '<div class="pdfv" data-crop="0" data-src="/notes/L'+l.n+'s.pdf"></div>'}).join('')+'</div></div>';
  var probs=[];ls.forEach(function(l){probs=probs.concat(l.probs)});
  var pr='<span class="tag">Problems · on paper</span><p class="note">Do each one before opening the solution.</p>'+probs.map(function(p,i){
    return '<div class="pq"><div class="pqh"><b>'+(i+1)+'. '+p.tag+'</b><span>'+p.lvl+'</span></div>'+p.q+'<details><summary>Solution</summary>'+p.s+'</details></div>'}).join('');
  u.steps=[read].concat(u.steps,[pr]);
});
POST.scope=(POST.scope||'')+' · <a href="/review">Pre-midterm review</a>';
var OE={
pat:[['Initial values for: signalling, rendezvous (each sem), mutex, multiplex of N, barrier turnstile.','Signal 0. Rendezvous 0 and 0. Mutex 1. Multiplex N. Turnstile 0.'],['Why does a one-turnstile barrier break when reused?','It stays open after the last thread passes, so a fast thread can lap the others. Two turnstiles, exactly one open at a time, fix it.'],['Rendezvous: why must at least one thread post before waiting?','If both wait first, each waits for a post that only the other can make, which is a deadlock.']],
pc:[['Write the producer from memory, with every semaphore and initial value.','spaces = N, items = 0, mutex = 1. wait(spaces); wait(mutex); put; post(mutex); post(items).'],['What deadlocks if the consumer locks the mutex before waiting on items?','With an empty buffer it blocks on items while holding the mutex, and the producer can never get in to add an item.'],['Two settings that make semaphores work between processes?','The sem_t lives inside the shared memory segment, and sem_init uses pshared = 1.']],
rw:[['Lightswitch in one sentence.','The first reader in locks roomEmpty and the last reader out unlocks it, with the reader count protected by a mutex.'],['How do writers starve in the basic solution, and what fixes it?','Overlapping readers keep the count above 0 forever. A turnstile that a waiting writer holds blocks new readers.'],['When is a rwlock slower than a plain mutex?','When critical sections are tiny or writes are common: updating the shared reader count costs more than it saves.']],
dl:[['Name the four deadlock conditions.','Mutual exclusion, hold and wait, no preemption, circular wait.'],['Which condition does lock ordering break, and how do you order locks in practice?','Circular wait. Always acquire in a global order, such as by id or address.'],['Three dining philosophers fixes and the condition each breaks.','Asymmetric pickup (circular wait), footman allowing N−1 (circular wait), take both or neither (hold and wait).']],
avoid:[['Banker\'s safety check loop in three lines.','Find a process with Need ≤ Available. Pretend it finishes: Available += its Allocation. Repeat. Safe if everyone finishes.'],['Is an unsafe state deadlocked?','Not necessarily. It only means the OS can\'t guarantee completion if everyone asks for their max.'],['Steps to handle a request in Banker\'s?','Check Request ≤ Need, check Request ≤ Available, pretend to grant it, run the safety check, then grant or make it wait.']],
detect:[['Detection algorithm with E, A, C, R.','Find an unmarked process with R_i ≤ A, add C_i to A, mark it, repeat. Whatever is left unmarked is deadlocked.'],['Detection vs avoidance: what does detection not need?','The maximum claims. It works with current allocations and requests only, but it lets deadlock happen first.'],['How do you pick a victim for recovery?','The least work lost, fewest resources held, closest to restartable, and not one that has already been picked many times (avoid starvation).']],
classic:[['Describe the scoreboard pattern.','Lock the mutex and look at the counts. Either complete a group by posting the queues, or add yourself to the count, post the mutex and wait on your queue.'],['Why does the naive pizza-makers solution deadlock?','Two contestants each grab one of the two ingredients that were meant for a third, and both block waiting for something that never comes.'],['In the barbershop problem, what happens when the waiting room is full?','The customer leaves (balks): unlock the mutex and return.']],
cv:[['Why while and not if around pthread_cond_wait?','Spurious wakeups, and another thread may change the state before you re-acquire the lock.'],['What does pthread_cond_wait do atomically?','Unlocks the mutex and sleeps. It re-locks the mutex before returning.'],['signal vs broadcast: when must you broadcast?','When waiters wait for different conditions, or several of them can proceed after one state change.']],
tools:[['What does Helgrind report and what are its limits?','Data races, lock-order violations and pthread misuse, but only on the schedules it actually saw. It can miss races and give false positives.'],['"Invalid write of size 4, 0 bytes after a block of size 40": what bug?','A write one past the end of a 10-int array (off-by-one).']],
dist:[['Why can the two generals never be certain they agree?','Any last message might be lost, so it can\'t be required, and by induction no finite protocol works.'],['Byzantine generals: how many generals to tolerate m traitors without signatures?','n ≥ 3m + 1.']],
fs:[['Atomic lock file in C?','open(path, O_CREAT | O_EXCL | O_WRONLY, 0644). It fails with EEXIST if someone else holds it. Release with close + unlink.'],['Why doesn\'t flock leave stale locks after a crash?','The kernel releases flock locks when the file is closed or the process dies.'],['Journalling on crash: what happens to committed vs uncommitted entries?','Committed entries are replayed. Uncommitted ones are discarded.']],
sel:[['Three things every select loop must do.','Rebuild the fd_sets every iteration, pass maxfd + 1, and check every fd with FD_ISSET (several can be ready).'],['recv returns 0 on a socket. Meaning?','The peer closed the connection: close the fd and free its slot.'],['poll vs select: two advantages of poll.','No FD_SETSIZE limit, and no rebuilding: events stay put and only revents changes.']],
curl:[['Order of calls for cURL multi.','multi_init → easy_init + setopt + multi_add_handle → loop { multi_perform, multi_wait } → info_read (CURLMSG_DONE) → remove_handle → easy_cleanup → multi_cleanup.'],['What must a curl write callback return?','size × nmemb (the bytes it handled). Anything else aborts the transfer.'],['How do you keep exactly K transfers running?','Add K at the start. Each time info_read reports one done, clean it up and add the next URL.']],
aio:[['AIO sequence.','memset the aiocb, fill fd/buf/nbytes/offset → aio_read → while aio_error == EINPROGRESS do other work → aio_return once.'],['Biggest AIO bug?','The buffer or aiocb goes out of scope (stack) while the kernel is still using it.'],['Readiness vs completion I/O: which is libevent and which is AIO?','libevent (select/poll/epoll) is readiness: "you can read now". AIO is completion: "your read is done".']]
};
POST.units.forEach(function(u){if(OE[u.id])u.oe=OE[u.id]});
})();
