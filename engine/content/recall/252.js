(function(){
var C=function(s){return code(s)};
var rag='<svg viewBox="0 0 360 200" width="360" height="200"><defs><marker id="r5" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8z" fill="#333"/></marker></defs><circle cx="70" cy="50" r="24" fill="#e8eefb" stroke="#2f5fd0"/><text x="70" y="55" text-anchor="middle" font-size="14">P1</text><circle cx="290" cy="150" r="24" fill="#e8eefb" stroke="#2f5fd0"/><text x="290" y="155" text-anchor="middle" font-size="14">P2</text><rect x="266" y="26" width="48" height="48" fill="#fdf3e3" stroke="#c98a1a"/><text x="290" y="55" text-anchor="middle" font-size="14">R1</text><rect x="46" y="126" width="48" height="48" fill="#fdf3e3" stroke="#c98a1a"/><text x="70" y="155" text-anchor="middle" font-size="14">R2</text><line x1="264" y1="50" x2="96" y2="50" stroke="#2a8a4a" stroke-width="2" marker-end="url(#r5)"/><text x="150" y="42" font-size="11" fill="#2a8a4a">R1 held by P1</text><line x1="70" y1="76" x2="70" y2="122" stroke="#c03030" stroke-width="2" stroke-dasharray="5 3" marker-end="url(#r5)"/><text x="78" y="104" font-size="11" fill="#c03030">P1 wants R2</text><line x1="96" y1="150" x2="264" y2="150" stroke="#2a8a4a" stroke-width="2" marker-end="url(#r5)"/><text x="130" y="168" font-size="11" fill="#2a8a4a">R2 held by P2</text><line x1="290" y1="124" x2="290" y2="78" stroke="#c03030" stroke-width="2" stroke-dasharray="5 3" marker-end="url(#r5)"/><text x="196" y="104" font-size="11" fill="#c03030">P2 wants R1</text></svg>';

window.POST={course:'ECE 252',key:'ece252-post',scope:'L14–L29: sync patterns → deadlock → condvars → file & async I/O',units:[
{id:'pat',title:'Semaphore patterns',sub:'Signal, rendezvous, mutex, multiplex, barrier',
steps:[
h`<h3>The toolkit</h3>`+tbl([['Pattern','Init','Idea'],['Signalling','sem = 0','A posts after its statement; B waits before its statement → A runs first'],['Mutex','sem = 1','wait … critical … post'],['Multiplex','sem = n','at most n threads inside'],['Rendezvous','aArrived = bArrived = 0','each posts its own, then waits the other']]),
h`<h3>Rendezvous: order matters</h3>`+C(h`
/* Thread A */            /* Thread B */
statement a1;             statement b1;
sem_post(&aArrived);      sem_post(&bArrived);
sem_wait(&bArrived);      sem_wait(&aArrived);
statement a2;             statement b2;
`)+h`<div class="warn">If both <b>wait first</b>, each waits for a post the other never reaches: deadlock. Post-then-wait on one side and wait-then-post on the other works but adds a context switch.</div>`,
h`<h3>Barrier (one-shot)</h3>`+C(h`
pthread_mutex_lock(&m);
count++;
pthread_mutex_unlock(&m);
if (count == n) sem_post(&barrier);   /* last one opens it */
sem_wait(&barrier);                   /* turnstile:         */
sem_post(&barrier);                   /*   pass and reopen  */
`)+h`<p>The <b>turnstile</b> wait;post lets threads through one at a time. Reusable barriers need <b>two</b> turnstiles (one to enter, one to leave), otherwise a fast thread laps the others and passes the next round early.</p>`],
qs:[
{q:h`You need statement a1 in thread A to run before b2 in thread B. Minimal tool?`,o:['Signalling semaphore init 0','Mutex init 1','Multiplex init 2','Barrier'],a:0,w:h`A posts after a1; B waits before b2.`},
{q:h`Rendezvous where both threads call sem_wait on the other before sem_post. Result?`,o:['Deadlock','Works, slightly slower','Race condition only','Livelock'],a:0,w:h`Both block waiting for a post that comes after the other's wait.`},
{q:h`Limit a database to 5 concurrent connections. Semaphore init?`,o:['5','1','0','6'],a:0,w:h`Multiplex: n permits.`},
{q:h`Why the turnstile <code>sem_wait; sem_post</code> in a barrier?`,o:['Each thread passes, then lets the next through','To decrement count','To lock the mutex','To reset for reuse'],a:0,w:h`The nth thread's post opens it; each passer re-posts for the next.`},
{q:h`Why can't a one-turnstile barrier be reused in a loop?`,o:['A fast thread can loop around and slip through the still-open turnstile','count overflows','Mutex is held forever','sem_post is not atomic'],a:0,w:h`Need a second phase to close the first turnstile before anyone re-enters.`},
{q:h`In the barrier, reading count outside the mutex (if count == n). Risk?`,o:['Two threads may both see n and post twice; harmless here but racy in general','Deadlock','Count can go negative','None ever'],a:0,w:h`Lecture version tolerates it; a stricter version checks inside the lock.`},
{q:h`Semaphore value can be inspected safely with sem_getvalue to make decisions?`,o:['No, it can change right after you read it','Yes, it is atomic so the decision is safe','Only for binary semaphores','Only with a mutex held by any thread'],a:0,w:h`Time-of-check vs time-of-use: the value is stale immediately.`}]},

{id:'pc',title:'Producer–consumer',sub:'Bounded buffer, the ordering trap',
steps:[
h`<h3>Bounded buffer</h3>`+C(h`
sem_t spaces;  /* init N   */
sem_t items;   /* init 0   */
pthread_mutex_t m;

void produce(item x) {          void consume(void) {
  sem_wait(&spaces);              sem_wait(&items);
  pthread_mutex_lock(&m);         pthread_mutex_lock(&m);
  add(x);                         item y = take();
  pthread_mutex_unlock(&m);       pthread_mutex_unlock(&m);
  sem_post(&items);               sem_post(&spaces);
}                                 consume_item(y); }
`),
h`<h3>The trap</h3><div class="warn">Swap to lock(m) then wait(spaces): a producer with a full buffer blocks <b>while holding m</b>. Consumers can't get m to free a space → deadlock.</div><div class="rule">Wait on the counting semaphore first, lock the mutex second. Do slow work (consume_item) outside the lock.</div><p>Unbounded buffer: drop <code>spaces</code>. Posts can go in either order; only the waits are dangerous.</p>`],
qs:[
{q:h`Initial values of spaces and items for buffer size N?`,o:['N and 0','0 and N','1 and 1','N and N'],a:0,w:h`All slots empty, no items.`},
{q:h`Producer locks mutex then waits on spaces. When does it break?`,o:['Buffer full: producer sleeps holding the mutex, consumers can’t enter','Buffer empty','Never','Only with 1 producer'],a:0,w:h`Classic deadlock from wrong order.`},
{q:h`Swapping the two posts at the end of produce (post items before unlock). Problem?`,o:['None for correctness; maybe an extra context switch','Deadlock','Lost items','Buffer overflow'],a:0,w:h`Posts never block, so order only affects performance.`},
{q:h`Why call consume_item(y) after releasing the mutex?`,o:['Keep the critical section short so others aren’t blocked','It must be atomic','It frees the slot','Required by POSIX'],a:0,w:h`Hold locks only while touching shared state.`},
{q:h`What does the mutex protect that the semaphores don't?`,o:['The buffer data structure (indices) from concurrent modification','The count of items','The order of producers','Nothing; it is optional'],a:0,w:h`Semaphores count; mutex protects the actual add/take.`},
{q:h`Single producer, single consumer, circular buffer with separate head/tail. Is the mutex strictly needed?`,o:['Not strictly, since each index is written by one side — but memory ordering must be handled','Yes, always','Only if N > 1000','Only with condvars'],a:0,w:h`SPSC rings can be lock-free with proper atomics; the course default still uses the mutex.`}]},

{id:'rw',title:'Readers–writers & SID',sub:'Lightswitch, starvation, rwlock',
steps:[
h`<h3>Lightswitch</h3><p>First reader in turns the "light" on (locks roomEmpty); last reader out turns it off.</p>`+C(h`
void lock_ls(ls *l, sem_t *s) {      void unlock_ls(ls *l, sem_t *s) {
  pthread_mutex_lock(&l->m);           pthread_mutex_lock(&l->m);
  if (++l->count == 1)                 if (--l->count == 0)
    sem_wait(s);                         sem_post(s);
  pthread_mutex_unlock(&l->m);         pthread_mutex_unlock(&l->m);
}                                    }
/* reader */ lock_ls(&rd, &roomEmpty); read(); unlock_ls(&rd, &roomEmpty);
/* writer */ sem_wait(&roomEmpty); write(); sem_post(&roomEmpty);
`),
h`<h3>Starvation and fixes</h3>`+tbl([['Version','Behaviour'],['Plain lightswitch','readers keep arriving → writer starves'],['+ turnstile','writer holds the turnstile; new readers queue behind it'],['Writer priority','noReaders / noWriters: once a writer waits, new readers are blocked'],['pthread_rwlock_t','library version: rdlock / wrlock / unlock']]),
h`<h3>Search–insert–delete</h3>`+tbl([['Role','Exclusion'],['Searcher','lightswitch on noSearcher; runs with anyone except deleter'],['Inserter','lightswitch on noInserter + insertMutex (one inserter at a time); runs with searchers'],['Deleter','waits noSearcher <b>and</b> noInserter: fully alone']])],
qs:[
{q:h`In the lightswitch, who waits on roomEmpty?`,o:['Only the first reader in','Every reader','Only the last reader','Writers only'],a:0,w:h`count goes 0→1 → wait; others just bump the count.`},
{q:h`Why can a writer starve with the plain lightswitch?`,o:['A continuous stream of readers keeps count > 0, so roomEmpty is never posted','Writers have lower priority in the scheduler','sem_wait is unfair','The mutex is never released'],a:0,w:h`Light never turns off.`},
{q:h`How does the turnstile fix writer starvation?`,o:['Writer grabs the turnstile first, so newly arriving readers block behind it','Readers skip the turnstile','It counts writers','It gives readers priority'],a:0,w:h`Existing readers drain, writer goes, then readers continue.`},
{q:h`SID: which pairs may run concurrently?`,o:['Searcher + inserter','Two inserters','Deleter + searcher','Deleter + inserter'],a:0,w:h`Inserts don't break concurrent reads (list stays valid); only one inserter at a time; deleter is exclusive.`},
{q:h`Deleter must wait on…`,o:['noSearcher and noInserter','insertMutex only','noSearcher only','nothing'],a:0,w:h`Excludes everyone.`},
{q:h`A thread holds a pthread_rwlock read lock and calls wrlock. Result (default)?`,o:['Deadlock (it waits for readers, including itself)','Upgrade to write','Error-free downgrade','Undefined but works'],a:0,w:h`No upgrade in POSIX rwlocks.`},
{q:h`Lightswitch count protected by its own mutex because…`,o:['Increment-and-test must be atomic or two "first" readers could both wait','sem_wait requires it','Writers read it','It isn’t needed'],a:0,w:h`Race on count breaks the first/last detection.`}]},

{id:'dl',title:'Deadlock: conditions & prevention',sub:'The four conditions and how to break each',
steps:[
h`<h3>Deadlock</h3>`+fig(rag)+h`<p>Cycle in the resource allocation graph with single-instance resources = deadlock.</p>`+tbl([['Condition','Break it by'],['Mutual exclusion','make the resource shareable (spooling, read-only) — often impossible'],['Hold and wait','request everything up front (or release all, then re-request)'],['No preemption','allow taking resources away (trylock; on failure release what you hold)'],['Circular wait','<b>global ordering</b>: always lock lower-numbered resource first']]),
h`<h3>In practice</h3><ul><li><b>Ostrich</b>: ignore it; reboot when it happens (most OSes for user locks).</li><li>Resource ordering is the go-to for code you write. Dining philosophers: the last philosopher picks up the forks in reverse order → no cycle.</li><li>Reusable resources (locks, devices) vs consumable (messages, signals) — consumable deadlocks come from waiting for a message that never arrives.</li></ul>`+C(h`
/* trylock pattern breaks hold-and-wait/no-preemption */
pthread_mutex_lock(&a);
while (pthread_mutex_trylock(&b) != 0) {
    pthread_mutex_unlock(&a);   /* back off */
    sched_yield();
    pthread_mutex_lock(&a);
}
`)],
qs:[
{q:h`Thread 1 locks A then B; thread 2 locks B then A. Which condition does fixed ordering break?`,o:['Circular wait','Mutual exclusion','No preemption','Hold and wait'],a:0,w:h`If both lock A first, no cycle can form.`},
{q:h`"Request all resources at once before starting." Breaks…`,o:['Hold and wait','Circular wait','Mutual exclusion','No preemption'],a:0,w:h`You never hold some while waiting for others.`},
{q:h`trylock + release on failure breaks…`,o:['No preemption (you voluntarily give up held resources)','Mutual exclusion','Circular wait','None'],a:0,w:h`Effectively preempts yourself. Watch for livelock.`},
{q:h`Dining philosophers: simplest fix?`,o:['One philosopher picks forks in opposite order','Add a fork mutex per philosopher','Use sem_trywait for everyone','Make forks shareable'],a:0,w:h`Breaks circular wait.`},
{q:h`Why is breaking mutual exclusion usually not an option?`,o:['Many resources (printer, lock-protected data) are inherently exclusive','It causes livelock','POSIX forbids it','It’s slower'],a:0,w:h`Spooling works for printers, but not for general data.`},
{q:h`A process waits for a message from another that is waiting for its message. Resource type?`,o:['Consumable','Reusable','Preemptable','Shareable'],a:0,w:h`Messages are created and consumed.`},
{q:h`The "ostrich algorithm" means…`,o:['Ignore deadlock; it’s rare and recovery is cheaper than prevention','Detect every cycle','Order all locks','Kill the youngest process'],a:0,w:h`Pragmatic default for many systems.`}]},

{id:'avoid',title:'Avoidance & Banker’s',sub:'Safe states, claim edges',
steps:[
h`<h3>Safe state</h3><div class="rule">Safe = there is some order where every process can get its <b>max</b> need, finish, and return everything. Unsafe ≠ deadlocked; it means deadlock is <b>possible</b>.</div>`+tbl([['Proc','Has','Max','Needs'],['A','3','9','6'],['B','2','4','2'],['C','2','7','5']])+h`<p>10 total, 7 used → 3 free. B (needs 2) finishes → 5 free. C (needs 5) → 7 free. A (6) → done. <b>Safe</b>: B, C, A.</p><p>Give A one more (4 held, 2 free): B finishes → 4 free; C needs 5, A needs 5 → stuck. <b>Unsafe</b>, so deny the request.</p>`,
h`<h3>Banker’s algorithm</h3><p>On each request: pretend to grant it, check if the state is safe, grant only if it is. Single-instance resources can use a RAG with <b>claim edges</b> (dashed: may request later) and refuse any grant that would create a cycle.</p><div class="warn">Impractical in real OSes: processes rarely know their max, and the process set changes.</div>`],
qs:[
{q:h`Unsafe state means…`,o:['Deadlock might happen; it is not guaranteed','The system is deadlocked','Some process crashed','Avoidance failed permanently'],a:0,w:h`Safe ⊂ no-deadlock; unsafe allows a bad interleaving.`},
{q:h`8 units. P1 has 2/max 6, P2 has 3/max 4, P3 has 1/max 5. Safe?`,o:['Yes: P2, P1, P3','No','Yes: P1, P2, P3','Can’t tell'],a:0,w:h`Free = 2. P2 needs 1 → 5 free. P1 needs 4 → 7 free. P3 needs 4 → ok. P1 first fails (needs 4 > 2).`},
{q:h`What does Banker's do with a request that leads to an unsafe state?`,o:['Makes the process wait','Grants it and watches','Kills the process','Preempts another process'],a:0,w:h`The request is delayed until granting is safe.`},
{q:h`Claim edges in a RAG are used for…`,o:['Single-instance avoidance: future requests are known','Multi-instance detection','Recovery','Ordering locks'],a:0,w:h`Converting a claim to a grant must not form a cycle.`},
{q:h`Biggest reason Banker's isn't used in general OSes?`,o:['Max needs are unknown in advance','It’s NP-hard','It needs hardware support','It causes starvation always'],a:0,w:h`Also process count varies and it's O(m·n²) per request.`},
{q:h`In the slide example, why does giving A one more unit make it unsafe?`,o:['After B finishes only 4 are free; A and C each need 5','A exceeds its max','C finishes first','Total exceeds 10'],a:0,w:h`No process can then complete.`}]},

{id:'detect',title:'Detection & recovery',sub:'E/A/C/R, wait-for graph, the five recoveries',
steps:[
h`<h3>Detection algorithm</h3><p>E = existing, A = available, C = current allocation (rows), R = still requested. Repeatedly find a process whose R row ≤ A; pretend it finishes: A += its C row. Any process never marked is deadlocked. Cost \(\Theta(m n^2)\).</p>`+tbl([['','C (has)','R (wants)'],['P1','0 0 1 0','2 0 0 1'],['P2','2 0 0 1','1 0 1 0'],['P3','0 1 2 0','2 1 0 0']])+h`<p>A = [2 1 0 0]. P3 fits → A = [2 2 2 0]. P2 fits → A = [4 2 2 1]. P1 fits → done, <b>no deadlock</b>.</p>`,
h`<h3>Single instance</h3><p>Collapse the RAG into a <b>wait-for graph</b> (P→P). Cycle = deadlock. Real systems often use a <b>watchdog</b>: if a thread hasn't checked in for a while, assume it's stuck.</p>`,
h`<h3>Recovery (slide names)</h3>`+tbl([['Name','What'],['Robbery','preempt a resource from someone'],['Mass murder','kill every deadlocked process'],['Murder','kill one victim at a time, re-check'],['Time travel','roll back to a checkpoint'],['Armageddon','reboot']])+h`<div class="warn">Recovery can cause <b>livelock</b>: processes keep backing off and retrying in sync, doing no useful work. Add randomized backoff.</div>`],
qs:[
{q:h`In detection, a process can be marked finished when…`,o:['Its request row ≤ available','Its allocation row ≤ available','Its max ≤ existing','It has the lowest PID'],a:0,w:h`It could get everything it is waiting for.`},
{q:h`After a process is marked, A becomes…`,o:['A + its allocation row','A − its request row','A + its request row','unchanged'],a:0,w:h`It finishes and releases what it holds.`},
{q:h`Detection says P2 and P4 are unmarked at the end. Meaning?`,o:['P2 and P4 are deadlocked','Only P2 is','The system is safe','Rerun needed'],a:0,w:h`Unmarked = can never proceed.`},
{q:h`Rolling back to a checkpoint is which recovery?`,o:['Time travel','Robbery','Murder','Armageddon'],a:0,w:h`Lecture naming.`},
{q:h`Two threads keep releasing and retrying their locks in lockstep forever. This is…`,o:['Livelock','Deadlock','Starvation by priority','A race condition'],a:0,w:h`Active but no progress. Random backoff fixes it.`},
{q:h`Wait-for graph cycle detection is enough when…`,o:['Every resource has a single instance','Resources have many instances','Processes declare max','Always'],a:0,w:h`Multi-instance needs the matrix algorithm.`},
{q:h`Detection cost?`,o:[h`\(\Theta(m n^2)\)`,h`\(\Theta(n)\)`,h`\(\Theta(m+n)\)`,h`\(\Theta(2^n)\)`],a:0,w:h`Up to n passes, each scanning n processes over m resources.`}]},

{id:'classic',title:'Classic problems',sub:'Pizza, barbershop, H₂O',
steps:[
h`<h3>Cigarette smokers</h3><p>Agent puts out 2 of 3 ingredients; the smoker with the third should take them. Naive: each smoker waits on two ingredient semaphores → two smokers each grab one → deadlock.</p><div class="rule">Fix: <b>pusher</b> threads, one per ingredient. Pushers update shared booleans under a mutex and post the right smoker's semaphore. Smokers wait on exactly one semaphore.</div>`,
h`<h3>Barbershop</h3>`+C(h`
/* customer */                       /* barber */
lock(m);                             sem_wait(&customer);
if (waiting == N) { unlock(m); return; }   /* full: leave */
waiting++; unlock(m);                sem_post(&barber);
sem_post(&customer);                 cut_hair();
sem_wait(&barber);                   
get_haircut();                       
lock(m); waiting--; unlock(m);       
`)+h`<p>Rendezvous between customer and barber, plus a count to turn customers away when full.</p>`,
h`<h3>H₂O</h3><p>Need 2 H + 1 O to bond. Track counts under a mutex; when a full set exists, post hQueue twice and oQueue once; then a barrier of 3 so the molecule finishes bonding before the next set.</p>`],
qs:[
{q:h`Role of pushers?`,o:['Track which ingredients are on the table and wake exactly the right smoker','Replace the agent','Lock the table','Act as a barrier'],a:0,w:h`Decision is made in one place, under a mutex.`},
{q:h`Barbershop: shop is full. Customer…`,o:['Leaves (balks) after releasing the mutex','Waits on barber','Blocks forever','Decrements waiting'],a:0,w:h`Unlock before returning or everyone deadlocks.`},
{q:h`H₂O: why a barrier after the queues?`,o:['So the 3 atoms of one molecule finish bonding before the next group starts','To count oxygen','To avoid starvation of H','Not needed'],a:0,w:h`Otherwise atoms from different molecules interleave.`},
{q:h`In barbershop, which pattern pairs customer and barber?`,o:['Rendezvous','Multiplex','Lightswitch','Turnstile'],a:0,w:h`Each signals the other then waits.`}]},

{id:'cv',title:'Condition variables & atomics',sub:'wait in a while loop, monitors, CAS',
steps:[
h`<h3>Condvar rules</h3>`+C(h`
pthread_mutex_lock(&m);
while (!ready)                    /* WHILE, not if */
    pthread_cond_wait(&cv, &m);   /* atomically unlocks m and sleeps;
                                     relocks m before returning */
use_shared_state();
pthread_mutex_unlock(&m);

/* other thread */
pthread_mutex_lock(&m);
ready = 1;
pthread_cond_signal(&cv);         /* or broadcast */
pthread_mutex_unlock(&m);
`)+h`<div class="rule">Use <b>while</b>: spurious wakeups exist, and another thread may grab the state between signal and your return.</div>`+tbl([['','Semaphore','Condvar'],['Memory','has a count; post with no waiter is remembered','no memory; signal with no waiter is <b>lost</b>'],['Needs mutex','no','yes'],['Wake all','no','broadcast']]),
h`<h3>Monitors & atomics</h3><p><b>Monitor</b>: an object whose methods run under one lock, with condvars inside (Java synchronized + wait/notify). <b>Atomics</b>: hardware read-modify-write, no lock.</p>`+C(h`
atomic_int counter = 0;
atomic_fetch_add(&counter, 1);

/* compare-and-swap: lock-free update */
int old, new;
do { old = atomic_load(&x); new = f(old); }
while (!atomic_compare_exchange_weak(&x, &old, new));
`)+h`<p>Atomics fit a single variable. For invariants across several variables you still need a lock.</p>`],
qs:[
{q:h`Why <code>while(!ready)</code> instead of <code>if</code>?`,o:['Spurious wakeups and other threads may change the state before you run','if doesn’t compile','To spin efficiently','To release the mutex'],a:0,w:h`Always re-check the predicate after waking.`},
{q:h`pthread_cond_wait does what with the mutex?`,o:['Atomically releases it while sleeping and reacquires before returning','Nothing','Releases it permanently','Requires it to be unlocked'],a:0,w:h`Atomic release avoids a missed wakeup.`},
{q:h`Thread calls cond_signal; no thread is waiting. Then a thread calls cond_wait. It…`,o:['Sleeps; the signal was lost','Returns immediately','Errors','Deadlocks the signaller'],a:0,w:h`That's why the predicate (ready) is stored separately.`},
{q:h`When to prefer broadcast?`,o:['Several waiters may be able to proceed, or waiters wait on different predicates','Exactly one waiter','Never','To save CPU'],a:0,w:h`E.g. state change that frees many slots.`},
{q:h`compare_exchange fails. What happens in the loop?`,o:['old is updated to the current value and you retry','The thread blocks','x is overwritten anyway','Undefined behaviour'],a:0,w:h`CAS writes the observed value back into old.`},
{q:h`Two counters must always sum to 100. Can two separate atomics enforce this?`,o:['No, the invariant spans two variables; use a lock','Yes, atomics are enough','Yes with relaxed ordering','Only on x86'],a:0,w:h`Each update is atomic but the pair isn't.`},
{q:h`count++ on a plain int from two threads, 1000 times each. Possible final values?`,o:['Anything from as low as 2 up to 2000','Always 2000','Always 1000','Only 1000 or 2000'],a:0,w:h`Read-modify-write races lose updates.`}]},

{id:'tools',title:'Valgrind & Helgrind',sub:'Finding memory and race bugs',
steps:[
h`<h3>Memcheck</h3>`+tbl([['Report','Means'],['Invalid read/write of size N','out of bounds or use-after-free'],['Conditional jump depends on uninitialised value','used memory never written'],['definitely lost','no pointer left to a malloc block: leak'],['indirectly lost','leaked via a block that is itself lost'],['still reachable','pointer exists at exit; usually ok']])+h`<p>Run <code>valgrind --leak-check=full ./prog</code>. Programs run ~20–50× slower.</p>`,
h`<h3>Helgrind</h3><p><code>valgrind --tool=helgrind ./prog</code> reports <b>possible data races</b> (two threads touch the same memory, at least one writes, no common lock) and <b>lock order violations</b> (A→B in one place, B→A in another: potential deadlock even if it didn't happen this run).</p><div class="warn">Dynamic tools only see paths that actually executed. Clean output ≠ bug-free.</div>`],
qs:[
{q:h`Memcheck: "definitely lost 64 bytes". Fix?`,o:['A malloc result was never freed and no pointer remains: add free','Initialise the variable','Add a lock','Nothing'],a:0,w:h`True leak.`},
{q:h`"Invalid read of size 4" right after free(p). Bug?`,o:['Use after free','Leak','Uninitialised read','Double lock'],a:0,w:h`Reading freed memory.`},
{q:h`Helgrind flags lock order A→B and B→A but the program never hung. Should you care?`,o:['Yes, it’s a potential deadlock under another interleaving','No, it ran fine','Only on multicore','Only if A == B'],a:0,w:h`Helgrind detects the hazard, not the hang.`},
{q:h`Helgrind "possible data race" requires…`,o:['Two threads access the same location, one writes, no shared lock/happens-before','Two reads','Any global variable','A semaphore'],a:0,w:h`Definition of a data race.`},
{q:h`Clean Valgrind run guarantees…`,o:['Only that the executed paths had no detected errors','The program is correct','No races ever','No leaks on any input'],a:0,w:h`Dynamic analysis is input-dependent.`}]},

{id:'dist',title:'Distributed agreement',sub:'Two generals, Byzantine generals',
steps:[
h`<h3>Two generals</h3><p>Two armies must attack together; messengers can be captured. Every ack needs its own ack, forever.</p><div class="rule">No protocol over an unreliable channel guarantees agreement. Real systems (TCP) accept probabilistic certainty with retries and timeouts.</div>`,
h`<h3>Byzantine generals</h3><p>Some generals are traitors and lie. With oral messages, agreement is possible only if <b>n ≥ 3f + 1</b> (f traitors). 3 generals with 1 traitor: impossible. 4 with 1: possible.</p>`],
qs:[
{q:h`Two generals problem shows…`,o:['Guaranteed agreement over a lossy channel is impossible','Agreement needs 3f+1 nodes','TCP is broken','Locks are needed'],a:0,w:h`Infinite ack regress.`},
{q:h`Byzantine: how many generals to tolerate 2 traitors?`,o:['7','5','6','3'],a:0,w:h`Oral-message Byzantine agreement needs n ≥ 3m + 1 generals for m traitors: 3·2 + 1 = 7.`},
{q:h`3 generals, 1 traitor. Agreement possible?`,o:['No','Yes','Only if the traitor stays silent','Only if the traitor is the commander'],a:0,w:h`Need 4 for f = 1 with oral messages.`},
{q:h`How does TCP live with the two generals problem?`,o:['Retries/timeouts give high but not absolute confidence','It solves it with 3-way handshake','It uses Byzantine voting','It ignores loss'],a:0,w:h`Practical, not perfect.`}]},

{id:'fs',title:'Filesystem concurrency',sub:'Lock files, flock, journalling, CoW',
steps:[
h`<h3>Locking files</h3>`+C(h`
/* lock file: atomic create-if-absent */
int fd = open("app.lock", O_CREAT | O_EXCL | O_WRONLY, 0644);
if (fd == -1 && errno == EEXIST) { /* someone else has it */ }

/* advisory lock on an open file */
flock(fd, LOCK_EX);    /* LOCK_SH for shared, LOCK_NB for non-blocking */
/* ... */
flock(fd, LOCK_UN);
`)+h`<div class="warn">flock is <b>advisory</b>: a process that doesn't call flock can still write. Stale lock files remain if the holder crashes.</div><p>Version control alternative: <b>copy-modify-merge</b> (git) instead of lock-modify-unlock.</p><p><b>inotify</b>: kernel notifies you of file events (create/modify/delete) instead of polling.</p>`,
h`<h3>Crash consistency</h3>`+tbl([['Technique','Idea'],['Journalling','write intent to a log first; after crash replay or discard incomplete entries'],['Copy-on-write (ZFS, APFS, Btrfs)','never overwrite; write new blocks then atomically flip the root pointer'],['Snapshots','CoW makes them nearly free: keep the old root']])],
qs:[
{q:h`Why O_CREAT | O_EXCL for a lock file?`,o:['Create-if-not-exists is atomic, so only one process succeeds','It makes the file read-only','It locks the directory','It deletes stale locks'],a:0,w:h`Check-then-create would race.`},
{q:h`flock is advisory. Meaning?`,o:['Only processes that also call flock are blocked','The kernel blocks all writes','It is optional to unlock','It only works on NFS'],a:0,w:h`Cooperative locking.`},
{q:h`Program crashes holding a lock file. Problem?`,o:['Stale lock: file remains and blocks others until removed','Kernel frees it','Nothing','File is corrupted'],a:0,w:h`flock locks release on close/exit; lock files don't.`},
{q:h`Journalling protects against…`,o:['Half-finished metadata updates after a crash','Concurrent readers','Disk failure','Data races in memory'],a:0,w:h`Replay or discard the log.`},
{q:h`Why are snapshots cheap on a CoW filesystem?`,o:['Old blocks are never overwritten; keep the old root pointer','They compress data','They’re stored in RAM','They skip metadata'],a:0,w:h`Shared blocks until modified.`},
]},

{id:'sel',title:'select & poll',sub:'One thread, many file descriptors',
steps:[
h`<h3>select</h3>`+C(h`
fd_set readfds;
int maxfd = 0;
FD_ZERO(&readfds);
for (int i = 0; i < n; i++) {
    FD_SET(fds[i], &readfds);
    if (fds[i] > maxfd) maxfd = fds[i];
}
struct timeval tv = { .tv_sec = 5, .tv_usec = 0 };
int r = select(maxfd + 1, &readfds, NULL, NULL, &tv);
if (r == -1) { perror("select"); }
else if (r == 0) { /* timeout */ }
else for (int i = 0; i < n; i++)
    if (FD_ISSET(fds[i], &readfds)) handle(fds[i]);
`)+h`<div class="warn">select <b>modifies</b> the sets: rebuild them every loop. First arg is <b>max fd + 1</b>. FD_SETSIZE (1024) limits it.</div>`,
h`<h3>poll</h3>`+C(h`
struct pollfd pfds[2];
pfds[0].fd = sock;  pfds[0].events = POLLIN;
pfds[1].fd = pipe0; pfds[1].events = POLLIN;
int r = poll(pfds, 2, 5000);          /* timeout in ms; -1 = forever */
for (int i = 0; i < 2; i++)
    if (pfds[i].revents & POLLIN) handle(pfds[i].fd);
`)+tbl([['','select','poll'],['Limit','FD_SETSIZE','none'],['Reuse','rebuild sets','events kept; kernel writes revents'],['Timeout','struct timeval','int ms'],['Scale','O(maxfd)','O(n); epoll is O(ready)']])],
qs:[
{q:h`Watching fds 3, 7, 4. First argument to select?`,o:['8','7','3','4'],a:0,w:h`max fd + 1.`},
{q:h`Why rebuild fd_sets each loop?`,o:['select overwrites them with only the ready fds','They expire','FD_ZERO is required by the kernel each time only','To change the timeout'],a:0,w:h`In-place modification.`},
{q:h`select returns 0. Meaning?`,o:['Timeout, nothing ready','Error','fd 0 is ready','All ready'],a:0,w:h`−1 error, >0 ready count.`},
{q:h`poll's per-fd output field?`,o:['revents','events','fd','ready'],a:0,w:h`You set events, kernel sets revents.`},
{q:h`poll timeout −1 means…`,o:['Block forever','Return immediately','Error','1 ms'],a:0,w:h`0 = non-blocking check.`},
{q:h`Why is select/poll better than one thread per connection for 10,000 idle clients?`,o:['One thread waits on all; no 10,000 stacks and context switches','It’s parallel','It never blocks','Sockets require it'],a:0,w:h`Event-driven I/O multiplexing.`},
{q:h`Main scaling problem of select?`,o:['Linear scan up to maxfd each call and the 1024 fd limit','It can’t time out','It only reads','It needs threads'],a:0,w:h`epoll/kqueue fix it.`}]},

{id:'curl',title:'cURL multi',sub:'Many transfers, one thread. Combining it with select/poll is likely not on the final',
steps:[
h`<h3>The loop</h3>`+C(h`
CURLM *cm = curl_multi_init();
for (int i = 0; i < N; i++) {
    CURL *eh = curl_easy_init();
    curl_easy_setopt(eh, CURLOPT_URL, urls[i]);
    curl_easy_setopt(eh, CURLOPT_PRIVATE, urls[i]);
    curl_multi_add_handle(cm, eh);
}
int still_running = 0;
do {
    curl_multi_perform(cm, &still_running);       /* do some work */
    curl_multi_wait(cm, NULL, 0, 1000, NULL);     /* sleep until activity */
    CURLMsg *msg; int q;
    while ((msg = curl_multi_info_read(cm, &q))) {
        if (msg->msg == CURLMSG_DONE) {
            CURL *eh = msg->easy_handle;
            /* msg->data.result is the CURLcode */
            curl_multi_remove_handle(cm, eh);
            curl_easy_cleanup(eh);
        }
    }
} while (still_running);
curl_multi_cleanup(cm);
`)+h`<p>perform never blocks; wait is the select/poll inside. info_read drains completion messages.</p>`],
qs:[
{q:h`Which call blocks until a transfer has activity (or timeout)?`,o:['curl_multi_wait','curl_multi_perform','curl_multi_info_read','curl_multi_add_handle'],a:0,w:h`perform does non-blocking work only.`},
{q:h`How do you learn a transfer finished?`,o:['curl_multi_info_read returns CURLMSG_DONE','still_running hits 0 only','perform returns the handle','a signal'],a:0,w:h`Per-handle completion messages.`},
{q:h`After DONE you should…`,o:['remove_handle then easy_cleanup','just easy_cleanup','multi_cleanup','nothing'],a:0,w:h`Remove from multi before freeing the easy handle.`},
{q:h`Purpose of CURLOPT_PRIVATE?`,o:['Attach your own pointer to identify which transfer finished','Hide the URL','Enable HTTPS','Set a timeout'],a:0,w:h`Retrieve with CURLINFO_PRIVATE.`},
{q:h`Why use multi instead of N threads each with easy_perform?`,o:['One thread, no locks, scales to many transfers','It’s parallel on multiple cores','Easy handles can’t do HTTP','Threads can’t use cURL'],a:0,w:h`Async I/O instead of concurrency via threads.`}]},

{id:'aio',title:'POSIX AIO & libevent',sub:'Submit now, collect later',
steps:[
h`<h3>AIO</h3>`+C(h`
struct aiocb cb;
memset(&cb, 0, sizeof(cb));
cb.aio_fildes = fd;
cb.aio_buf    = buf;
cb.aio_nbytes = BUF_SIZE;
cb.aio_offset = 0;
if (aio_read(&cb) == -1) { perror("aio_read"); }

while (aio_error(&cb) == EINPROGRESS) {
    do_other_work();          /* or block with aio_suspend */
}
ssize_t n = aio_return(&cb);  /* call exactly once */
`)+h`<div class="warn">Don't touch buf or reuse cb until done. aio_return once per request. aio_suspend(list, n, timeout) blocks until one completes.</div>`,
h`<h3>libevent</h3>`+C(h`
struct event_base *base = event_base_new();
struct event *ev = event_new(base, fd, EV_READ | EV_PERSIST, on_read, arg);
event_add(ev, NULL);            /* NULL = no timeout */
event_base_dispatch(base);      /* loop, calling callbacks */
event_free(ev);
event_base_free(base);
`)+h`<p>Callback style: you register handlers; the library runs the select/poll/epoll loop. Without EV_PERSIST an event fires once and must be re-added.</p>`],
qs:[
{q:h`aio_error returns EINPROGRESS. Meaning?`,o:['Still running','Failed','Done','Cancelled'],a:0,w:h`0 means done successfully.`},
{q:h`How many bytes did the AIO read get?`,o:['aio_return(&cb)','aio_error(&cb)','cb.aio_nbytes','aio_suspend'],a:0,w:h`Call it once after completion.`},
{q:h`Freeing buf while the aio_read is in progress causes…`,o:['Undefined behaviour: kernel may write into freed memory','A clean error','Nothing','Automatic cancel'],a:0,w:h`Buffer must outlive the request.`},
{q:h`Block until any of several AIO requests completes?`,o:['aio_suspend','aio_return','aio_error','sleep'],a:0,w:h`Takes a list of aiocb pointers.`},
{q:h`libevent: event fires once and never again. Likely missing?`,o:['EV_PERSIST','event_base_new','EV_READ','event_free'],a:0,w:h`Non-persistent events are one-shot.`},
{q:h`What runs the loop in libevent?`,o:['event_base_dispatch','event_add','event_new','event_loopexit'],a:0,w:h`Blocks and calls callbacks until no events remain.`}]}
]};
})();
/* Drawn resource-allocation / wait-for graph questions (Zarnett L17–L19 notation:
   circle = process, box = resource with one dot per instance, P→R request, R→P held, dashed = claim edge). */
(function(){
var U=function(id){return window.POST.units.find(function(u){return u.id===id})};
var P=function(x,y,l,c){return [x,y,l,c||'']},R=function(x,y,l,n,c){return [x,y,l,'sq '+(c||''),'●'.repeat(n)]};
var KEY='<p class="sub">Circle = process, box = resource (one dot per instance). P → R: request. R → P: held.</p>';
U('dl').qs.push(
{q:h`Every resource has one instance. Is anyone deadlocked?`+KEY+graph({w:360,h:228,nodes:{P1:P(60,100,'P1'),R1:R(180,40,'R1',1),P2:P(300,100,'P2'),R2:R(180,165,'R2',1)},edges:[['P1','R1'],['R1','P2'],['P2','R2'],['R2','P1']]}),
 o:['Yes: P1 and P2','No: the cycle can still resolve','Only P1','Can\'t tell without knowing the order of requests'],a:0,
 w:h`P1 waits for R1, held by P2; P2 waits for R2, held by P1. With <b>single-instance</b> resources a cycle means deadlock, guaranteed.`},
{q:h`Is there a deadlock? If not, in what order can the processes finish?`+KEY+graph({w:470,h:150,nodes:{P1:P(50,75,'P1'),R1:R(150,75,'R1',1),P2:P(250,75,'P2'),R2:R(350,75,'R2',1),P3:P(440,75,'P3')},edges:[['P1','R1'],['R1','P2'],['P2','R2'],['R2','P3']]}),
 o:['No deadlock: P3, then P2, then P1','Deadlock: P1, P2 and P3','No deadlock: P1, then P2, then P3','Deadlock: P1 and P2 only'],a:0,
 w:h`There is no cycle, so nobody is deadlocked. P3 requests nothing, so it finishes and releases R2; P2 gets R2, finishes and releases R1; then P1 runs. It's a chain of waiting, not a loop.`},
{q:h`R2 has two instances. Which processes are deadlocked?`+KEY+graph({w:440,h:262,nodes:{R1:R(100,40,'R1',1),R3:R(320,40,'R3',1),P1:P(40,130,'P1'),P2:P(210,130,'P2'),P3:P(400,130,'P3'),R2:R(210,205,'R2',2)},edges:[['P1','R1'],['R1','P2'],['P2','R3'],['R3','P3'],['P3','R2'],['R2','P1'],['R2','P2']]}),
 o:['P1, P2 and P3','Nobody: R2 has two instances','Only P3','Only P1 and P2'],a:0,
 w:h`Both R2 instances are held, by P1 and P2, and both of them are waiting too (P1 for R1, P2 for R3). Nobody can ever release an R2 instance, so P3 waits forever, so R3 is never freed, so P2 waits, so R1 is never freed, so P1 waits. Every process is stuck: deadlock, even with a multi-instance resource.`},
{q:h`R1 has two instances. There is a cycle. Is there a deadlock?`+KEY+graph({w:440,h:240,nodes:{P1:P(60,60,'P1'),R1:R(220,60,'R1',2),P2:P(380,60,'P2'),R2:R(220,180,'R2',1),P3:P(380,180,'P3')},edges:[['P1','R1'],['R1','P2'],['R1','P3'],['P2','R2'],['R2','P1']]}),
 o:['No: P3 isn\'t waiting, so it will free an R1 instance','Yes: there is a cycle','Yes, but only P1 and P2','Only if P3 requests R2'],a:0,
 w:h`Cycle P1 → R1 → P2 → R2 → P1 exists, but R1 has a second instance held by P3, which requests nothing. P3 finishes and releases it, P1 gets R1, finishes and releases R2, then P2 runs. <b>With multiple instances a cycle is necessary but not sufficient</b> for deadlock.`},
{q:h`Three philosophers each grabbed their left fork and now want their right one. Which single change makes this deadlock impossible?`+graph({w:430,h:255,nodes:{A:P(215,35,'A'),F1:R(330,95,'F1',0),B:P(330,195,'B'),F2:R(215,195,'F2',0),C:P(100,195,'C'),F3:R(100,95,'F3',0)},edges:[['F3','A'],['A','F1'],['F1','B'],['B','F2'],['F2','C'],['C','F3']]}),
 o:['One philosopher picks up the right fork first','Add a fourth philosopher','Let philosophers hold a fork while thinking','Check for the cycle after it forms'],a:0,
 w:h`Reversing one philosopher's order is resource ordering: everyone now takes the lower-numbered fork first, so a circular wait can't form (Zarnett's proof by contradiction, L18). More philosophers with as many forks still allow the cycle, and detecting it afterwards is recovery, not prevention.`}
);
U('avoid').qs.push(
{q:h`Avoidance with claim edges (dashed = may request later). P2 now requests R2. Should the OS grant it?`+graph({w:380,h:240,nodes:{R1:R(190,40,'R1',1),P1:P(60,105,'P1'),P2:P(320,105,'P2'),R2:R(190,175,'R2',1)},edges:[['R1','P1'],['P2','R1'],['P1','R2','','dash'],['P2','R2','','dash']]}),
 o:['No: R2 → P2 would complete a cycle with the claim edge, an unsafe state','Yes: R2 is free right now','Yes: P1 hasn\'t requested R2 yet','No: P2 already has a request pending'],a:0,
 w:h`Pretend to grant it: R2 → P2. Now P1 ⇢ R2 → P2 → R1 → P1 is a cycle once claim edges count. If P1 later asks for R2, both wait forever, so the state is unsafe and the request waits. (Single-instance RAG algorithm, L18.)`},
{q:h`Same system as before. This time <b>P1</b> requests R2. Grant it?`+graph({w:380,h:240,nodes:{R1:R(190,40,'R1',1),P1:P(60,105,'P1'),P2:P(320,105,'P2'),R2:R(190,175,'R2',1)},edges:[['R1','P1'],['P2','R1'],['P1','R2','','dash'],['P2','R2','','dash']]}),
 o:['Yes: no cycle forms','No: P2 also has a claim on R2','No: P1 already holds a resource','Only if P2 releases its claim'],a:0,
 w:h`After R2 → P1, P1 holds both and has no outgoing edges, so there's no path back to P1: no cycle, safe. P1 finishes, releases both, and P2 can then get R1 and R2.`},
{q:h`Why does the claim-edge algorithm only work when every resource has one instance?`,o:['With several instances a cycle no longer guarantees an unsafe state, so you need the banker\'s algorithm','Graphs can\'t draw multiple dots','Claim edges can\'t point at multi-instance resources','It works, it is just slower'],a:0,
 w:h`The test is "would this create a cycle?" With single instances a cycle means deadlock is possible, so that's exactly the unsafe condition. With multiple instances a cycle can be harmless (as in the R1-with-two-instances question), so you count resources with the banker's algorithm instead.`}
);
U('detect').qs.push(
{q:h`Single-instance resources. Which is the matching wait-for graph?`+KEY+graph({w:470,h:232,nodes:{P1:P(50,60,'P1'),R1:R(160,60,'R1',1),P2:P(270,60,'P2'),R2:R(380,60,'R2',1),P3:P(380,170,'P3'),R3:R(160,170,'R3',1)},edges:[['P1','R1'],['R1','P2'],['P2','R2'],['R2','P3'],['P3','R3'],['R3','P1']]}),
 o:['P1 → P2 → P3 → P1','P1 → P3 → P2 → P1','P2 → P1, P3 → P2, P1 → P3','P1 → P2 and P2 → P3 only'],a:0,
 w:h`Collapse each "P<sub>i</sub> → R → P<sub>j</sub>" into P<sub>i</sub> → P<sub>j</sub> (P<sub>i</sub> waits for whoever holds R). P1 waits for P2 (R1), P2 for P3 (R2), P3 for P1 (R3). The cycle means deadlock.`},
{q:h`Wait-for graph. Will killing P4 end the deadlock?`+graph({w:420,h:210,nodes:{P1:P(150,50,'P1'),P2:P(300,110,'P2'),P3:P(150,170,'P3'),P4:P(40,110,'P4','dim')},edges:[['P1','P2'],['P2','P3'],['P3','P1'],['P4','P1']]}),
 o:['No: P4 isn\'t on the cycle P1 → P2 → P3 → P1','Yes: it removes an edge','Yes: P1 then has fewer waiters','There is no deadlock'],a:0,
 w:h`P4 is waiting on a deadlocked process, but nothing waits on P4, so removing it leaves the cycle intact. Kill one of P1, P2, P3 (whichever is cheapest) and P4 can eventually run too.`},
{q:h`Wait-for graph. Fewest processes to kill to end every deadlock?`+graph({w:430,h:140,nodes:{P1:P(60,70,'P1'),P2:P(215,70,'P2'),P3:P(370,70,'P3')},edges:[['P1','P2','','',-28],['P2','P1','','',-28],['P2','P3','','',-28],['P3','P2','','',-28]]}),
 o:['1: kill P2','2: one from each cycle','3: everyone involved','0: the cycles cancel'],a:0,
 w:h`There are two cycles, P1 ⇄ P2 and P2 ⇄ P3, and P2 is on both. Killing P2 breaks them together. Picking the victim on the most cycles is one of the victim-selection ideas in L19.`},
{q:h`Detection says P1, P2 and P3 are deadlocked. Which recovery picks a victim most carefully?`,o:['Kill one at a time, choosing by cost (e.g. least work done, fewest resources held), and rerun detection','Kill all three at once','Kill the youngest process in the whole system','Reboot'],a:0,
 w:h`Killing all deadlocked processes always works but wastes the most work. Killing one at a time by a cost function loses less, at the price of rerunning detection after each kill. Track how often a process is picked so it doesn't starve (L19).`}
);
})();
