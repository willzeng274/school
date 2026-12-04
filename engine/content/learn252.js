(function(){
var AR='<defs><marker id="q5" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8z" fill="#333"/></marker></defs>';
function svg(w,hh,body){return '<svg viewBox="0 0 '+w+' '+hh+'" width="'+w+'" height="'+hh+'">'+AR+body+'</svg>'}
function bx(x,y,w,hh,t,c){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+hh+'" rx="8" fill="'+(c||'#e8eefb')+'" stroke="#888"/><text x="'+(x+w/2)+'" y="'+(y+hh/2+5)+'" font-size="13" text-anchor="middle">'+t+'</text>'}
function ln(x1,y1,x2,y2,c){return '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+(c||'#333')+'" stroke-width="2" marker-end="url(#q5)"/>'}
function tx(x,y,t,c,s){return '<text x="'+x+'" y="'+y+'" font-size="'+(s||12)+'" text-anchor="middle" fill="'+(c||'#444')+'">'+t+'</text>'}

var L={
pat:[
h`<h3>What a semaphore actually is</h3><p class="big">A semaphore is an integer you can only touch two ways: <b>wait</b> (decrement, block if it would go below 0) and <b>post</b> (increment, wake one waiter).</p><p>Think of it as a bowl of tokens. <code>sem_wait</code> takes a token, or sleeps until one appears. <code>sem_post</code> drops a token in. The <b>initial value</b> is how many tokens start in the bowl, and that single number decides which pattern you've built.</p>`+fig(svg(460,110,bx(10,35,110,44,'sem_wait')+bx(340,35,110,44,'sem_post')+'<circle cx="230" cy="57" r="38" fill="#fff6d8" stroke="#b08a20"/>'+tx(230,52,'tokens',null,13)+tx(230,70,'(the int)',null,11)+ln(122,57,190,57)+ln(338,57,270,57)+tx(156,48,'take 1')+tx(304,48,'add 1')))+code(h`
sem_t s;
sem_init(&s, 0, INIT);   /* 0 = shared between threads, not processes */
sem_wait(&s);            /* P / down / acquire */
sem_post(&s);            /* V / up / release   */
sem_destroy(&s);`),
h`<h3>The init value tells you the pattern</h3>`+tbl([['Init','Pattern','Meaning'],['0','Signalling','"Wait until someone tells me it happened"'],['1','Mutex','At most 1 thread inside'],['n','Multiplex','At most n threads inside'],['0 + 0','Rendezvous','Two threads each wait for the other']])+h`<p>Reading exam code: find every <code>sem_init</code> first. The numbers explain most of the code before you read any further.</p>`+check(h`A semaphore starts at 0. Thread A calls <code>sem_wait</code> and thread B later calls <code>sem_post</code>. What does this guarantee?`,['A\'s code after the wait runs after B\'s code before the post','Only one thread is in the critical section at a time','A and B run in parallel','Nothing: posts before waits are lost'],0,h`Init 0 is signalling: it orders an event. Semaphores also remember posts, so if B posts first, A just doesn't block.`),
h`<h3>Rendezvous: both wait for each other</h3><p>A must not pass point 2 until B reaches point 1, and the other way round. Use two semaphores at 0. Each thread <b>posts its own arrival first, then waits</b> for the other's.</p>`+code(h`
/* aArrived = 0, bArrived = 0 */
/* Thread A */            /* Thread B */
a1();                     b1();
sem_post(&aArrived);      sem_post(&bArrived);
sem_wait(&bArrived);      sem_wait(&aArrived);
a2();                     b2();`)+check(h`What happens if both threads <b>wait first, then post</b>?`,['Deadlock: both sleep forever','Still correct, just slower','Only A gets through','Undefined behaviour'],0,h`Each one waits for a post the other will never reach. Post first, then wait.`),
h`<h3>Barrier: n threads wait for everyone</h3><p>The rendezvous generalised. A count (protected by a mutex) tracks arrivals. The last thread to arrive opens the barrier. The <b>turnstile</b> trick is wait-then-post right away, so each thread lets the next one through.</p>`+code(h`
/* count = 0, mutex = 1, barrier = 0 */
sem_wait(&mutex);
count++;
if (count == n) sem_post(&barrier);   /* last one opens the gate */
sem_post(&mutex);

sem_wait(&barrier);   /* turnstile: */
sem_post(&barrier);   /*  pass and hold the door for the next thread */
critical_point();`)+walk(h`Why the turnstile works (n = 3)`,[h`T1 and T2 arrive. count = 1, then 2. Both block on <code>barrier</code> (value 0).`,h`T3 arrives. count = 3 = n, so it posts: barrier = 1.`,h`One sleeper, say T1, wakes and takes the token (barrier = 0), then posts it straight back (barrier = 1).`,h`That wakes T2, which does the same, and so on. Everyone passes. Afterwards barrier is left at 1, so this barrier <b>isn't reusable</b>. A reusable one needs two turnstiles.`]),
h`<h3>How a semaphore sleeps <span class="xtra">beyond the course</span></h3><p>On Linux, glibc builds <code>sem_wait</code> and <code>pthread_mutex_lock</code> on a <b>futex</b> ("fast userspace mutex"):</p><ul><li><b>Fast path:</b> an atomic decrement in user space. If the token was there, you're done with <b>no system call</b>.</li><li><b>Slow path:</b> if it wasn't, call <code>futex(FUTEX_WAIT)</code> so the kernel puts the thread to sleep on that address.</li><li><code>post</code> does an atomic increment and calls <code>FUTEX_WAKE</code> only if someone is sleeping.</li></ul><p>That's why an uncontended lock costs about as much as a few atomic instructions, while a contended one costs context switches.</p>`+check(h`When does an uncontended <code>pthread_mutex_lock</code> enter the kernel?`,['Never: the atomic fast path succeeds in user space','Every call','Only on the first call','Only for process-shared mutexes'],0,h`The futex design means the kernel is only involved when someone has to sleep or be woken.`),
key(h`<ul><li>Init value is the pattern: 0 signal, 1 mutex, n multiplex.</li><li>Rendezvous: post your own arrival, then wait for theirs.</li><li>Barrier = count + mutex + turnstile (wait; post).</li><li>Futex: user-space fast path, kernel only on contention.</li></ul>`)],

pc:[
h`<h3>The setup</h3><p class="big">Producers put items into a buffer of size N. Consumers take them out. Three rules: never overfill, never take from empty, never corrupt the buffer.</p><p>Each rule gets its own semaphore:</p>`+tbl([['Semaphore','Init','Counts'],['spaces','N','free slots: producers wait on it'],['items','0','filled slots: consumers wait on it'],['mutex','1','protects the buffer indices']])+fig(svg(460,110,bx(10,35,100,44,'Producer')+bx(350,35,100,44,'Consumer')+'<rect x="150" y="38" width="160" height="38" fill="#fff" stroke="#888"/>'+[0,1,2,3].map(function(i){return '<rect x="'+(150+i*40)+'" y="38" width="40" height="38" fill="'+(i<2?'#cfe3cf':'#fff')+'" stroke="#888"/>'}).join('')+ln(112,57,148,57)+ln(312,57,348,57)+tx(230,96,'items = 2, spaces = 2'))),
h`<h3>The code</h3>`+code(h`
/* Producer */                    /* Consumer */
item = produce();                 sem_wait(&items);
sem_wait(&spaces);                sem_wait(&mutex);
sem_wait(&mutex);                 item = buf[out]; out = (out+1) % N;
buf[in] = item; in = (in+1) % N;  sem_post(&mutex);
sem_post(&mutex);                 sem_post(&spaces);
sem_post(&items);                 consume(item);`)+h`<p>The pattern: <b>wait on the counting semaphore, then lock</b>. <b>Unlock, then post</b> the other counting semaphore. Do the slow work (<code>produce</code>/<code>consume</code>) outside the lock.</p>`,
walk(h`Why swapping the waits deadlocks`,[h`Change the producer to <code>sem_wait(&mutex); sem_wait(&spaces);</code>, so it locks first.`,h`The buffer is full: spaces = 0. The producer takes the mutex, then blocks on spaces <b>while holding the mutex</b>.`,h`A consumer comes to free a slot. Its first step is fine (items &gt; 0), but then it blocks on the mutex the producer holds.`,h`The producer waits for the consumer and the consumer waits for the producer. Deadlock. <b>Rule: never block on a counting semaphore while holding the lock.</b>`])+check(h`Swapping the order of the two <b>posts</b> at the end (post items, then post mutex)?`,['Safe: posts never block','Deadlock','Lost items','Buffer overflow'],0,h`Posting never sleeps, so its order can't create a wait cycle. At worst a woken thread briefly waits on the mutex.`),
h`<h3>Same thing with a mutex and condition variables</h3><p>Real code often uses pthread condvars instead of counting semaphores. You hold the lock, check the condition in a <b>while</b> loop, and wait. <code>pthread_cond_wait</code> unlocks, sleeps, and relocks in one atomic step.</p>`+code(h`
pthread_mutex_lock(&m);
while (count == N)               /* while, not if */
    pthread_cond_wait(&notFull, &m);
put(item); count++;
pthread_cond_signal(&notEmpty);
pthread_mutex_unlock(&m);`)+check(h`Why <code>while</code> instead of <code>if</code>?`,['Spurious wakeups, plus another thread may grab the slot first','Compilers require it','if would deadlock immediately','Condvars count signals like semaphores'],0,h`Waking up only means "maybe". Always re-check the condition. Unlike a semaphore, a condvar has no memory, so a signal sent with no waiter is lost.`),
h`<h3>Lock-free single producer, single consumer <span class="xtra">beyond the course</span></h3><p>With exactly one producer and one consumer you can drop the lock. Each side writes only its own index. The catch is <b>memory ordering</b>: the CPU or compiler may reorder "write data" and "publish index".</p>`+code(h`
/* producer */
buf[head % N] = item;
atomic_store_explicit(&head, head + 1, memory_order_release);
/* consumer */
size_t h = atomic_load_explicit(&head, memory_order_acquire);
if (tail != h) item = buf[tail++ % N];`)+h`<p><b>Release</b> means "all my earlier writes become visible before this store". <b>Acquire</b> means "I see everything written before the matching release". This pairing is the core idea behind every lock implementation.</p>`,
key(h`<ul><li>spaces = N, items = 0, mutex = 1.</li><li>Wait on the counter <b>before</b> the lock, or you deadlock.</li><li>Condvars: while loop, signal after the state change.</li><li class="xl">Lock-free SPSC needs release/acquire ordering.</li></ul>`)],

rw:[
h`<h3>The problem</h3><p class="big">Many readers may read at the same time. A writer needs the place to itself.</p><p>A plain mutex works but wastes the parallelism readers could have. The goal is to let readers share while writers stay exclusive.</p>`+tbl([['Already inside','Reader may enter?','Writer may enter?'],['nobody','yes','yes'],['readers','yes','no'],['a writer','no','no']]),
h`<h3>The lightswitch</h3><p>Like the last person out of a room turning off the light. The <b>first reader in</b> locks <code>roomEmpty</code> on behalf of all readers. The <b>last reader out</b> unlocks it. Writers just wait on <code>roomEmpty</code>.</p>`+code(h`
/* readers = 0, mutex = 1, roomEmpty = 1 */
/* Reader */                           /* Writer */
sem_wait(&mutex);                      sem_wait(&roomEmpty);
if (++readers == 1) sem_wait(&roomEmpty);  write();
sem_post(&mutex);                      sem_post(&roomEmpty);
read();
sem_wait(&mutex);
if (--readers == 0) sem_post(&roomEmpty);
sem_post(&mutex);`)+check(h`What's wrong with this solution?`,['Writers can starve if readers keep arriving','Two writers can enter together','Readers can’t share','It deadlocks with one reader'],0,h`readers never drops to 0 while new readers keep coming in, so roomEmpty is never posted.`),
h`<h3>Fix 1: the turnstile (no starvation)</h3><p>Add <code>turnstile = 1</code>. Readers pass through it (wait; post). A writer <b>holds</b> it while it waits for the room. New readers pile up at the turnstile, the current readers drain out, and the writer gets in.</p>`+code(h`
/* Writer */                    /* Reader: add at the top */
sem_wait(&turnstile);           sem_wait(&turnstile);
sem_wait(&roomEmpty);           sem_post(&turnstile);
write();                        ... lightswitch as before ...
sem_post(&turnstile);
sem_post(&roomEmpty);`)+h`<p><b>Fix 2, writer priority:</b> use two lightswitches (<code>noReaders</code>, <code>noWriters</code>). Once one writer is waiting, no new reader can start until <b>every</b> waiting writer is done. Now readers can starve instead. Every policy trades one kind of starvation for another.</p>`,
h`<h3>Search-Insert-Delete</h3><p>A three-way version on a linked list:</p><ul><li><b>Searchers</b> share with each other and with one inserter.</li><li><b>Inserters</b> exclude each other, so they need an insert mutex.</li><li><b>Deleters</b> need everything to themselves.</li></ul><p>Solution: searchers use a lightswitch on <code>noSearcher</code>, inserters use a lightswitch on <code>noInserter</code> plus <code>insertMutex</code>, and a deleter waits on <b>both</b> <code>noSearcher</code> and <code>noInserter</code>.</p>`+check(h`A deleter is inside. A searcher arrives. What happens?`,['It blocks: the deleter holds noSearcher','It enters: searchers share with everyone','It enters if no inserter is active','The deleter is cancelled'],0,h`Deleters exclude all.`),
h`<h3>In real code</h3>`+code(h`
pthread_rwlock_t rw = PTHREAD_RWLOCK_INITIALIZER;
pthread_rwlock_rdlock(&rw);  /* shared */
pthread_rwlock_wrlock(&rw);  /* exclusive */
pthread_rwlock_unlock(&rw);`)+h`<p class="aside"><span class="xtra">beyond the course</span> rwlocks only win when the reads are long and frequent. For tiny critical sections, the shared reader counter bounces between cores' caches and can make them <b>slower</b> than a plain mutex. The Linux kernel uses <b>RCU</b> and <b>seqlocks</b> for read-heavy data: readers take no lock at all.</p>`,
key(h`<ul><li>Lightswitch: first in locks, last out unlocks.</li><li>Plain readers-writers starves writers. A turnstile fixes it.</li><li>Writer priority starves readers.</li><li>SID: a deleter waits on both noSearcher and noInserter.</li></ul>`)],

dl:[
h`<h3>What deadlock is</h3><p class="big">A set of threads where each one waits for something only another member of the set can give. Nobody ever moves again.</p>`+fig(svg(460,150,bx(30,20,90,40,'T1')+bx(340,20,90,40,'T2')+bx(30,95,90,40,'Lock A','#fff6d8')+bx(340,95,90,40,'Lock B','#fff6d8')+ln(75,93,75,62)+ln(385,93,385,62)+ln(122,48,338,108,'#c03030')+ln(338,40,122,105,'#c03030')+tx(75,80,'held')+tx(385,80,'held')+tx(230,60,'wants',"#c03030")))+h`<p>Dining philosophers is the classic picture: each takes their left chopstick, then waits forever for the right one.</p>`,
h`<h3>Resource types</h3><ul><li><b>Reusable:</b> you hold it, then give it back (locks, devices, memory). This is where deadlock usually comes from.</li><li><b>Consumable:</b> created and destroyed (messages, signals). Deadlock is possible here too, e.g. two processes that each <code>recv</code> before they <code>send</code>.</li><li><b>Preemptable:</b> can be taken away safely (CPU, memory pages). <b>Non-preemptable:</b> taking it breaks things (a printer halfway through a job, a mutex).</li></ul>`,
h`<h3>The four conditions (Coffman)</h3><p>Deadlock needs <b>all four</b>. Break any one and it can't happen.</p>`+tbl([['Condition','Meaning','Break it by'],['Mutual exclusion','resource has one user at a time','sharing it (read-only data, spooling)'],['Hold and wait','hold one, wait for another','taking everything at once, or releasing before requesting'],['No preemption','can\'t take it away','trylock and back off; let the OS reclaim'],['Circular wait','a cycle of waiting','a global lock order']])+check(h`<code>trylock(B)</code> fails, so the thread unlocks A, sleeps briefly and retries. Which condition is broken?`,['No preemption (it gives up what it holds)','Mutual exclusion','Circular wait','None'],0,h`It effectively preempts itself. Mind the risk of livelock.`),
h`<h3>Breaking circular wait with lock ordering</h3><p>Number every lock. Always take them in increasing order. A cycle would need someone to hold a high lock and wait for a lower one, which the rule forbids.</p>`+code(h`
void transfer(acct *a, acct *b, int amt) {
    acct *first  = a->id < b->id ? a : b;   /* order by id */
    acct *second = a->id < b->id ? b : a;
    pthread_mutex_lock(&first->m);
    pthread_mutex_lock(&second->m);
    a->bal -= amt; b->bal += amt;
    pthread_mutex_unlock(&second->m);
    pthread_mutex_unlock(&first->m);
}`)+walk(h`Philosophers with ordering`,[h`Chopsticks are numbered 0 to 4. Philosopher i normally wants i, then i+1.`,h`Philosopher 4 would want 4, then 0. That breaks the ascending rule, so they take <b>0 first, then 4</b>.`,h`Philosophers 4 and 0 now compete for chopstick 0. Whoever loses blocks <b>holding nothing</b>, so chopstick 4 stays free for philosopher 3.`,h`The chain is broken and someone can always eat.`]),
h`<h3>Strategy menu</h3><ul><li><b>Ignore it</b> (the "ostrich algorithm"). Most OSes do this for user locks. Deadlock is rare and fixing it is expensive.</li><li><b>Prevent:</b> break a condition by design. Lock ordering is the common one.</li><li><b>Avoid:</b> check every request at run time (Banker's).</li><li><b>Detect and recover:</b> let it happen, find the cycle, kill something.</li></ul><p class="aside"><span class="xtra">beyond the course</span> real tools enforce ordering. Linux <b>lockdep</b> records every lock order it observes and warns the first time it sees A→B and B→A, even if they never actually deadlocked.</p>`,
key(h`<ul><li>Four conditions: mutual exclusion, hold and wait, no preemption, circular wait. All needed.</li><li>Lock ordering kills circular wait.</li><li>trylock + backoff kills no preemption (risk: livelock).</li><li>Ignore / prevent / avoid / detect.</li></ul>`)],

avoid:[
h`<h3>The idea</h3><p class="big">Before granting a request, ask: "If I say yes, can everyone still finish in the worst case?" If not, make the requester wait.</p><p>This needs each process to declare its <b>maximum</b> need up front. That's the big practical weakness.</p>`,
h`<h3>Safe vs unsafe</h3><p>A state is <b>safe</b> if there is some order in which every process can finish, even if each one immediately asks for its full maximum.</p><ul><li>Safe means no deadlock is possible.</li><li>Unsafe means deadlock is <b>possible</b>, not certain. The analysis is worst case.</li></ul>`+check(h`The system is in an unsafe state. Is it deadlocked?`,['Not necessarily: deadlock is possible','Yes, always','Only with 2+ resource types','Only if a cycle exists in the graph'],0,h`Processes may never actually ask for their max.`),
h`<h3>One resource type: worked</h3>`+tbl([['Proc','Has','Max','Still needs'],['A','3','9','6'],['B','2','4','2'],['C','2','7','5']])+h`<p>Total 10, so free = 10 − 7 = <b>3</b>.</p>`+walk(h`Is it safe?`,[h`Who can finish with 3 free? A needs 6 (no), B needs 2 (<b>yes</b>), C needs 5 (no).`,h`Run B to completion. It returns everything it has: free = 3 + 2 = <b>5</b>.`,h`C needs 5. It finishes and returns its 2 + 5... in total free goes back up to <b>7</b>.`,h`A needs 6 and 7 are free. It finishes. Sequence B, C, A works, so the state is <b>safe</b>.`,h`Now suppose A had been granted one more first (A has 4, free = 2). Only B can finish, which leaves free = 4. A needs 5 and C needs 5. Stuck, so that grant leads to an <b>unsafe</b> state. Banker's says <b>no</b> to it.`]),
h`<h3>Banker's with several resource types</h3><p>Same idea using vectors. <b>Need = Max − Allocation</b> for each row. Compare a whole row against Available, item by item.</p>`+code(h`
work = Available; finish[] = false
repeat:
  find i with !finish[i] and Need[i] <= work   (every entry)
  if found: work += Alloc[i]; finish[i] = true
  else break
safe = all finish[i]`)+check(h`Available = (1,0,2). Need of P1 = (1,0,1), Need of P2 = (0,1,0). Who can run first?`,['P1','P2','Both','Neither'],0,h`P2 needs 1 of resource 2 and 0 are free.`)+h`<p>To decide on a <b>request</b>: pretend to grant it (Alloc += req, Avail −= req, Need −= req), run the safety check, and roll back if the result is unsafe.</p>`,
h`<h3>Resource-allocation graph version</h3><p>With one instance per resource, draw <b>claim edges</b> (dashed: might request), request edges and assignment edges. Grant a request only if turning it into an assignment edge creates <b>no cycle</b>.</p><p>Why nobody really uses avoidance: max needs are unknown, the number of processes changes, and the check runs on every request. It survives mostly in schedulers for real-time and embedded systems.</p>`,
key(h`<ul><li>Safe = some order lets everyone finish at max demand.</li><li>Unsafe ≠ deadlocked.</li><li>Need = Max − Alloc. Find a row ≤ Available, add its Alloc back, repeat.</li><li>Grant only if the resulting state is safe.</li></ul>`)],

detect:[
h`<h3>Detection: let it happen, then find it</h3><p class="big">Single instance of each resource: a deadlock exists <b>if and only if</b> the wait-for graph has a cycle.</p>`+fig(svg(460,130,bx(40,45,70,40,'P1')+bx(195,10,70,40,'P2')+bx(350,45,70,40,'P3')+bx(195,85,70,40,'P4')+ln(110,55,193,35)+ln(265,35,348,55)+ln(350,80,267,103)+ln(195,103,112,80)+tx(230,72,'cycle → deadlock',"#c03030")))+h`<p>With several instances of each resource a cycle isn't enough. You need the matrix algorithm.</p>`,
h`<h3>The general algorithm</h3><ul><li><b>E</b>: existing amount of each resource. <b>A</b>: available right now.</li><li><b>C</b>: current allocation, one row per process. <b>R</b>: what each process is requesting now.</li></ul>`+code(h`
unmark all processes
loop:
  find unmarked Pi with R[i] <= A
  if found: A = A + C[i]; mark Pi
  else stop
unmarked processes = deadlocked`)+h`<p>It looks like Banker's, but it uses <b>current requests</b> instead of maximums. It answers "is this stuck <b>now</b>?", not "could it get stuck?".</p>`,
walk(h`Worked (Zarnett / MOS example)`,[h`A = [2,1,0,0]. P1 requests [2,0,0,1], P2 requests [1,0,1,0], P3 requests [2,1,0,0].`,h`P1 needs resource 4 and 0 are free. P2 needs resource 3 and 0 are free. P3: [2,1,0,0] ≤ A, so <b>P3 runs</b>. Add its allocation: A = [2,2,2,0].`,h`P1 still can't (needs resource 4). P2 can, so mark it. A = [4,2,2,1].`,h`P1 now fits and gets marked. Everyone is marked, so there's <b>no deadlock</b>. Final A should equal E.`])+check(h`At the end, P2 and P4 are unmarked. Conclusion?`,['P2 and P4 are deadlocked','Only P2 is deadlocked','The system is unsafe but fine','Rerun with maximums'],0,h`Unmarked processes are deadlocked, and there are always at least two.`),
h`<h3>When to run it</h3><p>It costs Θ(m·n²), so don't run it on every request. Options: whenever a request blocks, periodically, or <b>when CPU utilisation drops</b> (deadlocked processes don't use the CPU, so a dip is a clue).</p><h3>Recovery (Zarnett's names)</h3>`+tbl([['Name','What it does'],['Robbery','preempt a resource from a process'],['Mass murder','kill every deadlocked process'],['Murder','kill one at a time until the cycle breaks'],['Time travel','roll back to a checkpoint'],['Armageddon','reboot']])+h`<p><b>Victim selection:</b> lowest priority, least work done (cheapest to redo), most resources held, or fewest needed to finish. Avoid always picking the same victim, which is starvation.</p>`,
h`<h3>Livelock</h3><p>Threads are busy and changing state, but none of them make progress. Picture two people in a hallway both stepping aside the same way, again and again. A common cause is trylock with a fixed backoff.</p><p>Fix: <b>randomised</b> (and growing) backoff, the same reason Ethernet uses random exponential backoff.</p>`+check(h`Deadlock vs livelock: what do you see in <code>top</code>?`,['Deadlock: ~0% CPU. Livelock: high CPU.','Both 0%','Both 100%','Deadlock high, livelock 0%'],0,h`Deadlocked threads sleep. Livelocked ones spin.`),
key(h`<ul><li>Single instances: a cycle means deadlock.</li><li>Multiple: find R[i] ≤ A, add C[i] back, repeat. Unmarked = deadlocked.</li><li>Recover by preempting, killing, rolling back or rebooting. Pick victims fairly.</li><li>Livelock = busy, no progress. Fix with random backoff.</li></ul>`)],

classic:[
h`<h3>How to attack any synchronisation puzzle</h3><ol><li>List the <b>actors</b> (threads) and what each one loops doing.</li><li>For each "must wait until…", add a semaphore initialised to 0 (signalling).</li><li>For each "at most k", add a semaphore initialised to k.</li><li>Any shared counter gets a mutex.</li><li>Check whether a thread ever waits while holding the mutex. If so, rethink.</li></ol>`,
h`<h3>Pizza (the "dining savages")</h3><p>Students eat slices from a tray. When it's empty, the student who notices calls the pizza place <b>once</b>, then everyone waits for the delivery.</p>`+code(h`
/* slices = 0 (counter), mutex = 1, empty = 0, full = 0 */
/* Student */
sem_wait(&mutex);
if (slices == 0) {
    sem_post(&empty);   /* order */
    sem_wait(&full);    /* wait for delivery, still holding mutex on purpose */
    slices = M;
}
slices--;
sem_post(&mutex);
eat();
/* Pizza place */
while (1) { sem_wait(&empty); bake(); sem_post(&full); }`)+check(h`Why is it OK to wait on <code>full</code> while holding <code>mutex</code> here?`,['The pizza place never needs the mutex, so no cycle forms','It isn\'t OK. It deadlocks','Mutexes are released on wait','full is a mutex too'],0,h`Holding a lock while waiting only deadlocks if whoever must wake you needs that lock. Here holding it also stops a second student from ordering.`),
h`<h3>Barbershop</h3><p>One barber, n waiting chairs. A customer leaves if every chair is full. The barber sleeps when nobody is there.</p>`+code(h`
/* customers = 0, mutex = 1, barber = 0, done = 0; waiting = 0 */
/* Customer */
sem_wait(&mutex);
if (waiting == n) { sem_post(&mutex); return; }   /* balk */
waiting++;
sem_post(&mutex);
sem_post(&customers);   /* wake barber */
sem_wait(&barber);      /* wait for chair */
getHaircut();
/* Barber */
sem_wait(&customers);
sem_wait(&mutex); waiting--; sem_post(&mutex);
sem_post(&barber);
cutHair();`)+h`<p>Two signalling pairs (customer→barber, barber→customer) make a rendezvous. A counter under the mutex enforces the chair limit.</p>`,
h`<h3>H₂O</h3><p>Hydrogen and oxygen threads arrive randomly. They must leave in groups of exactly <b>2 H + 1 O</b>.</p>`+code(h`
/* mutex = 1, oxyQ = 0, hydroQ = 0, oxygen = 0, hydrogen = 0, barrier(3) */
/* Oxygen */
sem_wait(&mutex);
oxygen++;
if (hydrogen >= 2) {
    sem_post(&hydroQ); sem_post(&hydroQ); hydrogen -= 2;
    sem_post(&oxyQ); oxygen--;
} else sem_post(&mutex);
sem_wait(&oxyQ);
bond();
barrier_wait(&b);
sem_post(&mutex);   /* the oxygen releases the mutex after the molecule */`)+walk(h`Why the mutex passes along`,[h`The thread that completes a molecule keeps the mutex. That blocks every other arrival while the three bond.`,h`All three meet at a barrier of 3, so nobody from a later molecule mixes in.`,h`Only after the barrier does the oxygen release the mutex. It's like handing the baton to the next group.`]),
key(h`<ul><li>Recipe: actors → "wait until" sems at 0 → "at most k" sems at k → mutex on counters.</li><li>Holding a lock while waiting is fine only if the waker never needs it.</li><li>Group formation = queue sems + counter + barrier.</li></ul>`)],

cv:[
h`<h3>Condition variables</h3><p class="big">A condvar is a place to sleep until some condition about shared state <b>might</b> be true. It always comes with a mutex.</p>`+code(h`
pthread_mutex_lock(&m);
while (!ready)                 /* 1. check under lock */
    pthread_cond_wait(&c, &m); /* 2. unlock + sleep + relock, atomically */
use_state();
pthread_mutex_unlock(&m);

/* other thread */
pthread_mutex_lock(&m);
ready = 1;
pthread_cond_signal(&c);       /* or broadcast */
pthread_mutex_unlock(&m);`),
h`<h3>The three classic bugs</h3>`+tbl([['Bug','Why'],['<code>if</code> instead of <code>while</code>','spurious wakeups; another thread changed the state first'],['signal without setting state under the lock','lost wakeup: the waiter checked, then you signalled before it slept'],['signal vs broadcast mixup','signal wakes one; if waiters wait on different conditions, use broadcast']])+check(h`How does a condvar differ from a semaphore when nobody is waiting?`,['A condvar signal is lost; a semaphore post is remembered','Both remember it','Both lose it','The semaphore loses it'],0,h`That's why condvars always pair with a state variable you check.`),
h`<h3>Monitors</h3><p>A monitor is an object where every method automatically holds one lock, plus condvars for waiting. Java's <code>synchronized</code> with <code>wait()</code>/<code>notify()</code> is a monitor. C makes you build one by hand from a mutex and condvars.</p><p><b>Mesa semantics</b> (what pthreads and Java use): the signalled thread just becomes runnable and must re-acquire the lock, so the state may have changed by then. Hence <code>while</code>. <b>Hoare semantics</b> hands the lock over immediately, so <code>if</code> would work, but almost nothing implements it.</p>`,
h`<h3>Atomics and compare-and-swap</h3><p>Hardware gives you one-instruction read-modify-write operations. The most important is <b>CAS</b>: "if the value is still X, set it to Y; tell me whether it worked".</p>`+code(h`
#include <stdatomic.h>
atomic_int counter = 0;
atomic_fetch_add(&counter, 1);          /* lock-free ++ */

int old = atomic_load(&x), new;
do { new = old * 2; }
while (!atomic_compare_exchange_weak(&x, &old, new)); /* retry if someone raced */`)+h`<p><b>Spinlock</b> = CAS in a loop until you win. Great when the hold time is shorter than a context switch. Terrible on one core, or if the holder gets preempted.</p>`,
h`<h3>Things that bite in production <span class="xtra">beyond the course</span></h3><ul><li><b>ABA:</b> you read A, someone changes it to B and back to A, and your CAS succeeds on stale assumptions. Classic in lock-free stacks. Fix with tagged pointers or hazard pointers.</li><li><b>False sharing:</b> two threads update different variables on the same 64-byte cache line, so the line ping-pongs between cores. Pad or align hot counters.</li><li><b>Priority inversion:</b> low priority L holds a lock, high priority H waits, medium M preempts L, so H waits on M. It famously hit the Mars Pathfinder. Fix: <b>priority inheritance</b> (<code>PTHREAD_PRIO_INHERIT</code>).</li><li><b>Memory ordering:</b> <code>seq_cst</code> is the default and safest. <code>acquire</code>/<code>release</code> are enough for handoffs. <code>relaxed</code> is only for counters nobody synchronises on.</li></ul>`+check(h`H waits for a lock held by L, and M keeps running instead of L. Name and fix?`,['Priority inversion; priority inheritance','Deadlock; lock ordering','Livelock; random backoff','Starvation; FIFO queue'],0,h`L temporarily gets H's priority so it can finish and release.`),
key(h`<ul><li>Condvar: lock → while(!cond) wait → act → unlock.</li><li>Signals are lost if nobody waits; set state under the lock.</li><li>CAS loop = the base of lock-free code; watch for ABA.</li><li>Priority inversion → inheritance.</li></ul>`)],

tools:[
h`<h3>Why tools</h3><p class="big">Memory and concurrency bugs often don't crash where they happen. They corrupt something and crash later, or only under a rare interleaving. Tools catch them at the moment they occur.</p>`+code(h`
gcc -g -O0 prog.c -o prog -lpthread
valgrind --leak-check=full ./prog      # memcheck (default tool)
valgrind --tool=helgrind ./prog        # threading errors`),
h`<h3>Memcheck: what it reports</h3>`+tbl([['Message','Means'],['Invalid read/write of size N','out-of-bounds or use after free'],['Conditional jump depends on uninitialised value','you branched on garbage'],['Invalid free / mismatched free','double free, or new/free mix'],['definitely lost','leaked: no pointer to it remains'],['indirectly lost','leaked through a lost block (e.g. list nodes)'],['still reachable','not freed but still pointed to at exit; usually OK']])+check(h`You free a linked list's head but not its nodes. What does Valgrind say about the nodes?`,['indirectly lost','definitely lost','still reachable','invalid write'],0,h`The head is definitely lost, and everything reachable only through it is indirectly lost.`),
h`<h3>Helgrind: what it reports</h3><ul><li><b>Possible data race:</b> two threads access the same memory, at least one writes, and no lock orders them. It shows both stacks.</li><li><b>Lock order violation:</b> it saw A then B somewhere and B then A elsewhere. That's a potential deadlock, even if this run didn't hang.</li><li><b>API misuse:</b> unlocking a mutex you don't own, destroying a locked mutex, waiting on a condvar with the wrong mutex.</li></ul>`+check(h`Helgrind flags a lock order violation but the program ran fine 1000 times. Is it a real bug?`,['Yes: a different interleaving can deadlock','No, it\'s a false positive','Only on single core','Only with -O2'],0,h`Order inversions are latent deadlocks.`),
h`<h3>Reading a report</h3>`+code(h`
==123== Invalid write of size 4
==123==    at 0x4005F4: fill (prog.c:12)
==123==    by 0x400630: main (prog.c:20)
==123==  Address 0x5204068 is 0 bytes after a block of size 40 alloc'd
==123==    at 0x4C2DB8F: malloc (vg_replace_malloc.c:299)
==123==    by 0x400620: main (prog.c:18)`)+walk(h`Decode it`,[h`"Invalid write of size 4": wrote an int somewhere you shouldn't.`,h`Top of the stack: <code>fill</code> at line 12 did it.`,h`"0 bytes after a block of size 40": 40 bytes = 10 ints, and you wrote index 10. That's an <b>off-by-one</b>.`,h`The second stack shows where that block came from: malloc at line 18.`]),
h`<h3>What industry uses <span class="xtra">beyond the course</span></h3><p>Valgrind runs the program on a simulated CPU, 20–100× slower. In practice teams compile with <b>sanitizers</b> instead:</p>`+code(h`
gcc -g -fsanitize=address prog.c     # ASan: ~2x slower, OOB/UAF
gcc -g -fsanitize=thread  prog.c     # TSan: data races`)+h`<p>There is also UBSan for UB bugs (overflow, bad shifts). ASan and TSan can’t be combined in one build, so CI usually runs separate ASan and TSan jobs.</p>`,
key(h`<ul><li>memcheck: invalid read/write, uninitialised, double free, leaks (definitely / indirectly / reachable).</li><li>helgrind: races, lock order, API misuse.</li><li>Compile with -g, read the top frame, then the alloc stack.</li><li>Industry: ASan/TSan.</li></ul>`)],

dist:[
h`<h3>Why distributed agreement is hard</h3><p class="big">There's no shared memory and no shared clock. Messages can be lost or delayed, and nodes can crash or lie.</p><p><b>Two generals:</b> over a channel that can lose messages, two parties can <b>never</b> be sure they agree. Every acknowledgement needs its own acknowledgement. TCP handshakes simply accept that risk.</p>`,
h`<h3>Byzantine generals</h3><p>A commanding general sends an order (attack or retreat) to lieutenants. Some participants, the general included, may be <b>traitors</b> who send different messages to different people. Goals:</p><ul><li>All loyal lieutenants decide the <b>same</b> thing.</li><li>If the general is loyal, they decide <b>the general's order</b>.</li></ul><div class="rule">With m traitors you need at least 3m + 1 participants</div>`+check(h`How many participants are needed to tolerate 2 traitors?`,['7','5','6','4'],0,h`3·2 + 1.`),
walk(h`The algorithm with m = 1 (4 participants)`,[h`<b>Round 1:</b> the general sends its order to L1, L2 and L3.`,h`<b>Round 2:</b> each lieutenant forwards what it received to the other lieutenants.`,h`Each lieutenant now has 3 values: one from the general, two forwarded. It takes the <b>majority</b>.`,h`If the general is the traitor (says A, A, R), every lieutenant sees {A, A, R} and picks A. They agree. If a lieutenant is the traitor, the loyal ones still have 2 honest copies of the general's order, which outvote 1 lie.`])+h`<p>With 3 participants and 1 traitor, a loyal lieutenant gets one "attack" and one "retreat" and can't tell who's lying. That's why 3m isn't enough.</p>`,
h`<h3>Bigger m: recursion</h3><p>For m traitors you run m + 1 rounds. In each round every participant re-forwards everything it has heard ("L2 told me that L3 told them…"), then takes majorities from the bottom up. The message count blows up roughly as n^(m+1), so it's mostly theory.</p><p>On exams: build the table for each lieutenant (what each other participant reported), mark the traitors' entries as <b>?</b> since they can say anything, then take the majority of each column.</p>`,
h`<h3>What real systems do <span class="xtra">beyond the course</span></h3><ul><li><b>Crash faults</b> (nodes stop, but never lie) are the normal case in datacenters. <b>Paxos</b> and <b>Raft</b> tolerate f crashes with <b>2f + 1</b> nodes: a majority quorum. etcd, Consul and Kafka's KRaft use Raft.</li><li><b>Byzantine faults</b> (3f + 1, PBFT and similar) show up in blockchains and aerospace, where you can't trust every node.</li><li><b>FLP result:</b> in a fully asynchronous network with even one crash, no deterministic algorithm can guarantee consensus. Real systems get around it with timeouts.</li></ul>`+check(h`Raft cluster of 5 nodes. How many crashes can it survive?`,['2','1','3','4'],0,h`2f + 1 = 5 gives f = 2. A majority of 3 is still alive.`),
key(h`<ul><li>Two generals: no certainty over a lossy channel.</li><li>Byzantine: 3m + 1 participants, m + 1 rounds, majority vote.</li><li>Crash-only consensus (Raft/Paxos): 2f + 1.</li></ul>`)],

fs:[
h`<h3>Files are shared state too</h3><p class="big">Two processes writing the same file is a data race with persistent results.</p><p><b>A file as a lock:</b> create a lockfile atomically. Whoever creates it owns the lock.</p>`+code(h`
int fd = open("app.lock", O_CREAT | O_EXCL | O_WRONLY, 0644);
if (fd == -1 && errno == EEXIST) { /* someone else holds it */ }
/* ... critical section ... */
close(fd); unlink("app.lock");`)+check(h`Why <code>O_EXCL</code>?`,['It makes "check it doesn\'t exist + create it" one atomic step','It locks the file contents','It deletes the file on exit','It makes writes atomic'],0,h`Without it there's a TOCTOU race: two processes both see "no file" and both create it.`),
h`<h3>Problems with lockfiles, and real locks</h3><ul><li>If the process crashes, the stale lockfile stays forever. People write the PID into it and check whether that PID is alive.</li><li><code>flock(fd, LOCK_EX)</code> and <code>fcntl(F_SETLK)</code> are kernel locks that are <b>released automatically</b> when the process dies. <code>fcntl</code> can lock byte ranges.</li><li>Both are <b>advisory</b>: they only work if every program agrees to check them.</li></ul>`,
h`<h3>Collaboration: two models</h3>`+tbl([['Model','How','Example'],['Lock-modify-unlock','take an exclusive lock on the file, edit, release','old SVN locking, checking out a book'],['Copy-modify-merge','everyone edits a copy, merge later, resolve conflicts','Git, Google Docs (with OT/CRDTs)']])+h`<p>Copy-modify-merge has more concurrency but needs <b>conflict resolution</b>. Locking is simpler but blocks people. Notifications ("15 unread") are the same problem: every client needs an eventually consistent view.</p>`,
h`<h3>Crash consistency: journalling</h3><p>Appending to a file touches several blocks: data, inode and free bitmap. A crash midway leaves them disagreeing.</p>`+walk(h`Write-ahead journal`,[h`Write the intended changes to the <b>journal</b> first (a log area on disk).`,h`Write a <b>commit</b> record. Once it's on disk, the transaction counts as done.`,h`<b>Checkpoint:</b> apply the changes to their real locations.`,h`Crash before the commit? Ignore the partial entry. Crash after? <b>Replay</b> the journal at boot. Either way the filesystem is consistent.`])+h`<p>ext4 by default journals <b>metadata only</b> (ordered mode). File contents could be stale, but the structure is always valid.</p>`,
h`<h3>ZFS / APFS / NTFS</h3><ul><li><b>ZFS and APFS: copy-on-write.</b> They never overwrite in place. New blocks are written, then a single root pointer is swapped atomically. That gives snapshots almost for free. ZFS also checksums every block.</li><li><b>NTFS:</b> journals metadata in <code>$LogFile</code>, much like ext4.</li></ul><p class="aside"><span class="xtra">beyond the course</span> <code>write()</code> returning doesn't mean the data is on disk. It's in the page cache. Durability needs <code>fsync(fd)</code>, plus fsync on the <b>directory</b> after creating or renaming a file. The safe atomic-update recipe: write a temp file, fsync it, <code>rename()</code> over the original, fsync the directory.</p>`+check(h`Atomically replace config.json without readers ever seeing a half-written file?`,['Write tmp, fsync, rename(tmp, config.json)','Open with O_TRUNC and write','flock then write in place','O_APPEND'],0,h`rename is atomic within a filesystem.`),
key(h`<ul><li>Lockfile: O_CREAT|O_EXCL (atomic). flock/fcntl are released on death, advisory.</li><li>Lock-modify-unlock vs copy-modify-merge.</li><li>Journal: log → commit → checkpoint; replay on crash.</li><li>COW (ZFS/APFS): swap a root pointer.</li><li class="xl">fsync for durability.</li></ul>`)],

sel:[
h`<h3>The problem</h3><p class="big">A server with 1000 sockets. <code>recv()</code> on one of them blocks, and meanwhile the other 999 wait.</p>`+tbl([['Option','Downside'],['One thread per socket','memory per thread, context switches; doesn\'t scale to 10k+'],['Non-blocking + poll every socket in a loop','busy loop burns CPU'],['<b>select/poll</b>: ask the kernel which ones are ready','one blocking call watches all of them']]),
h`<h3>select</h3>`+code(h`
fd_set readfds;
FD_ZERO(&readfds);
FD_SET(sock1, &readfds);
FD_SET(sock2, &readfds);
int maxfd = sock1 > sock2 ? sock1 : sock2;
struct timeval tv = { .tv_sec = 5, .tv_usec = 0 };

int n = select(maxfd + 1, &readfds, NULL, NULL, &tv);
if (n == -1) perror("select");
else if (n == 0) /* timeout */;
else {
    if (FD_ISSET(sock1, &readfds)) recv(sock1, ...);
    if (FD_ISSET(sock2, &readfds)) recv(sock2, ...);
}`)+walk(h`The gotchas`,[h`The first argument is <b>highest fd + 1</b>, not the number of fds.`,h`select <b>overwrites</b> the sets with only the ready fds, so rebuild them every loop iteration.`,h`It may modify the timeout too (on Linux). Reset that every loop as well.`,h`An fd_set has a fixed size (<code>FD_SETSIZE</code>, usually 1024). fds above that can't be used at all.`])+check(h`select returns 0. Meaning?`,['Timeout: nothing became ready','Error','fd 0 is ready','The connection closed'],0,h`−1 is an error. A positive value is the number of ready fds.`),
h`<h3>poll</h3><p>Same idea, nicer interface: an array of structs, no fd limit, and inputs (<code>events</code>) kept separate from outputs (<code>revents</code>), so nothing needs rebuilding.</p>`+code(h`
struct pollfd fds[2];
fds[0].fd = sock1; fds[0].events = POLLIN;
fds[1].fd = sock2; fds[1].events = POLLIN;
int n = poll(fds, 2, 5000);          /* timeout in ms; -1 = forever */
for (int i = 0; i < 2; i++)
    if (fds[i].revents & POLLIN) recv(fds[i].fd, ...);`),
h`<h3>Epoll and io_uring <span class="xtra">beyond the course</span></h3><p>select and poll are <b>O(n) per call</b>: you hand the kernel the whole list every time and it scans all of it. At 100k connections that dominates.</p><ul><li><b>epoll</b> (Linux): register fds once with <code>epoll_ctl</code>. <code>epoll_wait</code> returns <b>only</b> the ready ones, so the cost is O(ready). nginx, Node.js (libuv) and Redis are built on it. macOS/BSD have <b>kqueue</b>.</li><li><b>Level vs edge triggered:</b> level keeps reporting while data remains. Edge reports only the transition, so you must read until <code>EAGAIN</code> or you'll never hear about that fd again.</li><li><b>io_uring:</b> shared ring buffers between user space and the kernel. You submit operations (read, write, accept) and collect completions, often with zero syscalls per I/O. It's completion based, where epoll is readiness based.</li></ul>`+check(h`Edge-triggered epoll says a socket is readable. You read 100 of the 4000 available bytes and go back to epoll_wait. What happens?`,['You may never be notified again for the remaining 3900','You\'re notified again immediately','The kernel drops the rest','epoll_wait errors'],0,h`Edge-triggered = only on new arrivals. Drain until EAGAIN.`),
key(h`<ul><li>select: FD_ZERO/SET/ISSET, maxfd + 1, rebuild every loop, 1024 limit.</li><li>poll: pollfd array, events vs revents, timeout in ms.</li><li>Both are O(n). epoll/kqueue are O(ready). Edge-triggered: drain to EAGAIN.</li><li>io_uring: completion-based rings.</li></ul>`)],

curl:[
h`<h3>Easy vs multi</h3><p class="big"><code>curl_easy_perform</code> does one transfer and blocks until it's done. The <b>multi</b> interface drives many transfers at once from <b>one thread</b>.</p><p>Under the hood it's select/poll: libcurl owns the sockets and you keep "pumping" it.</p>`+fig(svg(460,120,bx(170,10,120,40,'multi handle','#fff6d8')+bx(20,75,110,36,'easy 1')+bx(175,75,110,36,'easy 2')+bx(330,75,110,36,'easy 3')+ln(200,52,90,73)+ln(230,52,230,73)+ln(260,52,370,73))),
h`<h3>The skeleton</h3>`+code(h`
curl_global_init(CURL_GLOBAL_DEFAULT);
CURLM *cm = curl_multi_init();
for (int i = 0; i < N; i++) {
    CURL *eh = curl_easy_init();
    curl_easy_setopt(eh, CURLOPT_URL, urls[i]);
    curl_easy_setopt(eh, CURLOPT_WRITEFUNCTION, write_cb);
    curl_easy_setopt(eh, CURLOPT_PRIVATE, urls[i]);
    curl_multi_add_handle(cm, eh);
}
int still_running = 0;
do {
    curl_multi_perform(cm, &still_running);       /* make progress, never blocks long */
    int numfds;
    curl_multi_wait(cm, NULL, 0, 1000, &numfds);  /* sleep until a socket is ready */
} while (still_running);`),
h`<h3>Collecting results</h3>`+code(h`
CURLMsg *msg; int msgs_left;
while ((msg = curl_multi_info_read(cm, &msgs_left))) {
    if (msg->msg == CURLMSG_DONE) {
        CURL *eh = msg->easy_handle;
        long code; char *url;
        curl_easy_getinfo(eh, CURLINFO_RESPONSE_CODE, &code);
        curl_easy_getinfo(eh, CURLINFO_PRIVATE, &url);
        printf("%s -> %ld (%s)\n", url, code, curl_easy_strerror(msg->data.result));
        curl_multi_remove_handle(cm, eh);
        curl_easy_cleanup(eh);
    }
}
curl_multi_cleanup(cm);
curl_global_cleanup();`)+check(h`What does <code>curl_multi_wait</code> do that <code>curl_multi_perform</code> doesn't?`,['Sleeps until there\'s socket activity (or a timeout), avoiding a busy loop','Starts the transfers','Reads the response bodies','Removes finished handles'],0,h`Calling perform in a tight loop without wait would spin the CPU at 100%.`),
walk(h`Keeping a cap of K in flight (assignment pattern)`,[h`Add K easy handles at the start.`,h`Loop: perform, wait, then info_read.`,h`For each DONE message: handle the result, remove and clean up that handle, and <b>add a new one</b> if URLs remain.`,h`Stop when still_running == 0 and no URLs are left. This is a multiplex (at most K) built without semaphores.`]),
key(h`<ul><li>multi_init → easy handles → multi_add_handle.</li><li>Loop: multi_perform + multi_wait until still_running = 0.</li><li>multi_info_read → CURLMSG_DONE → remove + cleanup (+ add the next one).</li><li>CURLOPT_PRIVATE tags each handle.</li></ul>`)],

aio:[
h`<h3>Readiness vs completion</h3><p class="big">select/epoll tell you <b>"you can read now without blocking"</b>, and then you do the read. AIO says <b>"start this read and tell me when it's done"</b>.</p>`+tbl([['Model','You get notified when…','Examples'],['Readiness','an fd can be read/written','select, poll, epoll, kqueue'],['Completion','the I/O has finished','POSIX AIO, io_uring, Windows IOCP']]),
h`<h3>POSIX AIO</h3>`+code(h`
struct aiocb cb;
memset(&cb, 0, sizeof(cb));
cb.aio_fildes = fd;
cb.aio_buf    = buf;
cb.aio_nbytes = BUF_SIZE;
cb.aio_offset = 0;

if (aio_read(&cb) == -1) perror("aio_read");   /* returns immediately */
while (aio_error(&cb) == EINPROGRESS) {
    do_other_work();
}
int err = aio_error(&cb);
ssize_t n = aio_return(&cb);   /* call exactly once, like read()'s result */`)+walk(h`Rules`,[h`The <code>aiocb</code> and the buffer must stay alive and untouched until the operation finishes. Don't put them on a stack frame that returns.`,h`<code>aio_error</code> returns <code>EINPROGRESS</code> while it's running, 0 on success, or an errno value.`,h`<code>aio_return</code> gives the byte count. Call it once, after it's done.`,h`Instead of polling you can block with <code>aio_suspend</code> or get a signal or thread callback through <code>aio_sigevent</code>.`])+check(h`What does <code>aio_error(&cb)</code> return while the read is still running?`,['EINPROGRESS','0','-1','EAGAIN'],0,h`0 means it finished successfully.`),
h`<h3>libevent: event-driven callbacks</h3><p>A portable wrapper around epoll/kqueue/select. You register "when this fd is readable, call this function" and hand control to the <b>event loop</b>.</p>`+code(h`
void on_read(evutil_socket_t fd, short what, void *arg) {
    char buf[512];
    ssize_t n = recv(fd, buf, sizeof(buf), 0);
    if (n <= 0) { /* closed or error */ event_free(arg); close(fd); return; }
    /* handle data; never block in here */
}
struct event_base *base = event_base_new();
struct event *ev = event_new(base, sock, EV_READ | EV_PERSIST, on_read, NULL);
event_add(ev, NULL);          /* NULL = no timeout */
event_base_dispatch(base);    /* runs until no events remain */`)+check(h`A callback calls <code>sleep(2)</code>. What happens?`,['Every other connection stalls for 2 s: one thread runs all the callbacks','Only that connection waits','libevent spawns a thread','The callback is cancelled'],0,h`The golden rule of event loops: never block. Push slow work to a thread pool. Node.js has exactly the same rule.`),
h`<h3>Why AIO lost and what won <span class="xtra">beyond the course</span></h3><ul><li>glibc's POSIX AIO is implemented with <b>user-space threads</b> doing blocking I/O, so it isn't true kernel async.</li><li>Linux native AIO (<code>io_submit</code>) only worked well with <code>O_DIRECT</code> files.</li><li><b>io_uring</b> (2019+) fixed this: a submission queue and a completion queue in shared memory, for any operation (files, sockets, accept, even fsync), batched with few or zero syscalls.</li><li>Modern async runtimes (Tokio, libuv, Go's netpoller) put an event loop or io_uring underneath and expose async/await or goroutines on top. That's the same model you just learned, made comfortable.</li></ul>`,
key(h`<ul><li>Readiness (epoll) vs completion (AIO/io_uring).</li><li>AIO: fill aiocb → aio_read → aio_error == EINPROGRESS → aio_return once.</li><li>libevent: event_base_new → event_new(EV_READ|EV_PERSIST, cb) → event_add → dispatch.</li><li>Never block in a callback.</li></ul>`)]
};
POST.units.forEach(function(u){if(L[u.id])u.steps=L[u.id]});
})();
