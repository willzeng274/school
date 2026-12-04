import json, re, html, subprocess, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
CH = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
OUT = "/Users/user/Desktop/school/2B Fall 2026/ECE252/Labs/lab3/cheatsheet.pdf"

CURL = r"""
#include <curl/curl.h>  (-lcurl)   curl_global_init(CURL_GLOBAL_DEFAULT) once   CURL *c = curl_easy_init()  1 per thread
curl_easy_setopt(c, CURLOPT_URL, url)  CURLOPT_WRITEFUNCTION, cb  CURLOPT_WRITEDATA, &buf  HEADERFUNCTION / HEADERDATA same
curl_easy_perform(c) → CURLE_OK (0) else curl_easy_strerror(rc)   curl_easy_cleanup(c)   curl_global_cleanup()
size_t cb(char *p, size_t size, size_t nmemb, void *ud)  gets size*nmemb bytes, MUST return that count, called repeatedly
curl_easy_getinfo(c, CURLINFO_RESPONSE_CODE, &long_var)  CURLINFO_CONTENT_TYPE, &char_ptr  CURLOPT_FOLLOWLOCATION, 1L
server http://ece252-N.uwaterloo.ca:2520/image?img=N  N = 1..3  random 400×6 strip < 10 KB  "X-Ece252-Fragment: M"  M 0..49
"""
FORK = r"""
#include <unistd.h> <sys/wait.h>   pid_t pid = fork() → 0 in child, child's pid in parent, -1 on error   getpid()  getppid()
child gets a COPY of memory: globals / malloc are not shared.  child must exit(0) when done or it keeps running parent code
waitpid(pid, &status, 0) → waits for that child   WIFEXITED(status)  WEXITSTATUS(status) → its exit code   wait(NULL) → any child
never waited for = zombie.  fflush(stdout) BEFORE fork, else buffered output prints twice when stdout is a file or pipe
"""
SEM = r"""
#include <semaphore.h>  (-lpthread)   sem_t lives INSIDE the shared struct   sem_init(&s, 1, value)   1 = shared across processes
sem_wait(&s) → value - 1, blocks while it is 0      sem_post(&s) → value + 1, wakes one waiter      sem_destroy(&s) after all children exit
mutex = sem_init(.., 1)   items = sem_init(.., 0)   spaces = sem_init(.., B)      macOS can't sem_init: test on the server or Linux
"""
MISC = r"""
rand: srand(seed) in the collector, r = rand() % 100: 0-59 INFO, 60-89 WARNING, 90-99 ERROR   usleep(2000) = 2 ms (#define _DEFAULT_SOURCE)
time: struct timeval tv; gettimeofday(&tv, NULL); tv.tv_sec + tv.tv_usec / 1e6   print "paster2 execution time: %.6f seconds"
"""
MAKEFILE = r"""
# Makefile (recipe line starts with a TAB)
CC = gcc
CFLAGS = -Wall -g -std=c99
lab3: lab3.c
	$(CC) $(CFLAGS) -o $@ $^ -lpthread
"""

IPC = r"""
#include <sys/shm.h> <sys/stat.h>   IPC_PRIVATE = new private key   IPC_CREAT = create   IPC_EXCL = fail if it exists   IPC_RMID = delete
S_IRUSR | S_IWUSR = 0600 (owner rw)   0666 = everyone rw   shmat flags: 0 = read+write, SHM_RDONLY   pshared 1 = between processes
int id = shmget(IPC_PRIVATE, size, IPC_CREAT | S_IRUSR | S_IWUSR) → id or -1      size = sizeof(Shared) + n * sizeof(double)
Shared *p = shmat(id, NULL, 0) → addr or (void *)-1    shmdt(p) → 0    shmctl(id, IPC_RMID, NULL) → 0   (parent, after waitpid)
"""
FORK = r"""
#include <unistd.h> <sys/wait.h>   pid_t pid = fork() → 0 in child, child pid in parent, -1 error   attach shm BEFORE fork
child gets a COPY of memory (only shm is shared), and must exit(0) or it runs the parent's code   fflush(stdout) before fork
waitpid(pid, &status, 0)  WIFEXITED(status)  WEXITSTATUS(status)   wait(NULL) any child   not waited for = zombie
"""
SEM = r"""
#include <semaphore.h>  (-lpthread)   sem_t goes INSIDE the shared struct   sem_init(&s, 1, value) → 0   sem_destroy(&s) at the end
sem_wait(&s): value - 1, blocks at 0     sem_post(&s): value + 1, wakes a waiter     full = 0 (items ready)   empty = B (free slots)
1 producer + 1 consumer: full + empty is enough, no mutex   (only producer moves tail, only consumer moves head)   more of either: add mutex
"""
BUFFER = r"""
produce:  sem_wait(&empty);  buf[tail] = x;  tail = (tail + 1) % B;  sem_post(&full);     consumer loops exactly n times, no done flag
consume:  sem_wait(&full);  x = buf[head];  head = (head + 1) % B;  sem_post(&empty);    with a mutex: wait(empty/full) FIRST, then mutex
window of last 10:  w[next] = x;  next = (next + 1) % 10;  if (filled < 10) filled++;   avg = sum of w[0..filled-1] / filled
"""
FLOAT = r"""
double: rand() / (double)RAND_MAX → 0..1    lo + (hi - lo) * that → lo..hi    (rand() % 2001) / 100.0 → 0.00..20.00    write .0 or int / int truncates
printf("%.2f\n", x) → 2 decimals   %f double   %d int   %ld long   addition order changes the last digit: sum EXACTLY like the pseudocode
srand(seed) once, in the producer, before its loop   usleep(2000) = 2 ms (needs #define _DEFAULT_SOURCE)   -lm only if you use math.h
"""
COMMANDS = r"""
gcc -Wall -g -std=c99 -o lab3 lab3.c -lpthread   ipcs -m  ipcs -s  list leftover segments   ipcrm -m <id>  remove one   ps -ef  children
valgrind --leak-check=full --trace-children=yes ./lab3 3 20 99      gdb: set follow-fork-mode child  then  run <args>
"""
MAKEFILE = r"""
# Makefile (recipe line starts with a TAB)
CC = gcc
CFLAGS = -Wall -g -std=c99
lab3: lab3.c
	$(CC) $(CFLAGS) -o $@ $^ -lpthread
"""

logs = open(os.path.join(HERE, 'sheet_logs.c')).read().strip('\n')
temp = open(os.path.join(HERE, 'sheet_temp.c')).read().strip('\n')


# ---------------------------------------------------------------- highlighter
KW = {'int','return','if','else','for','while','static','const','struct','void','char',
      'unsigned','long','sizeof','break','continue','typedef'}
TY = {'U8','U32','U64','FILE','DIR','size_t','chunk_p','simple_PNG_p','data_IHDR_p','NULL',
      'SEEK_SET','SEEK_CUR','SEEK_END','PATH_MAX','PNG_SIG_SIZE','Z_DEFAULT_COMPRESSION'}
TOK = re.compile(r'(//.*$)|("(?:\\.|[^"\\])*")|(\'(?:\\.|[^\'\\])\')|(\b0x[0-9A-Fa-f]+\b|\b\d+\b)|([A-Za-z_]\w*)')

def hl(line):
    if line.startswith('#'):
        return '<span class="pp">' + html.escape(line) + '</span>'
    out = []; pos = 0
    for m in TOK.finditer(line):
        out.append(html.escape(line[pos:m.start()])); pos = m.end()
        t = m.group(0); e = html.escape(t)
        if m.group(1):   out.append('<span class="c">' + e + '</span>')
        elif m.group(2) or m.group(3): out.append('<span class="s">' + e + '</span>')
        elif m.group(4): out.append('<span class="n">' + e + '</span>')
        elif t in KW:    out.append('<span class="k">' + e + '</span>')
        elif t in TY:    out.append('<span class="t">' + e + '</span>')
        else:            out.append(e)
    out.append(html.escape(line[pos:]))
    return ''.join(out)

def code(text, cls='code'):
    lines = text.strip('\n').split('\n')
    body = ''.join('<span class="ln">' + (hl(l) if l.strip() else ' ') + '</span>' for l in lines)
    return '<pre class="%s">%s</pre>' % (cls, body)

NAMES = ('fopen fclose fread fwrite fseek ftell printf fprintf perror malloc realloc free memcmp memcpy strcmp strlen '
         'strcpy strcat snprintf strtoul atoi exit opendir readdir closedir lstat realpath ntohl htonl crc mem_inf mem_def '
         'compressBound pthread_create pthread_join pthread_mutex_lock pthread_mutex_unlock pthread_mutex_destroy '
         'curl_global_init curl_easy_init curl_easy_setopt curl_easy_perform curl_easy_cleanup curl_global_cleanup curl_easy_getinfo curl_easy_strerror '
         'getopt srand rand usleep sleep gettimeofday be32 fork getpid getppid waitpid wait exit fflush shmget shmat shmdt shmctl '
         'sem_init sem_wait sem_post sem_destroy WIFEXITED WEXITSTATUS atoi').split()
SHELL = 'gcc gdb valgrind ipcs ipcrm ps run where print quit'.split()
def name_re(names): return re.compile(r'(?<![\w>])(' + '|'.join(names) + r')(?![\w<]|\.h)|(%[0-9.]*[a-z]+)')
NAME_RE = name_re(NAMES); SHELL_RE = name_re(NAMES + SHELL)
def hl_note(esc, rx=None):
    # esc is already html-escaped text; colour function names and % specifiers
    return (rx or NAME_RE).sub(lambda m: '<span class="cmd">' + m.group(0) + '</span>', esc)
def note(text, cls='note', shell=False):
    rx = SHELL_RE if shell else NAME_RE
    lines = text.strip('\n').split('\n')
    def one(l):
        if not l.strip(): return ' '
        if l.startswith('#define'): return '<span class="pp">' + html.escape(l) + '</span>'
        if l.startswith('#include'):
            return re.sub(r'(#include(?: &lt;[\w/.]+&gt;)+)', r'<span class="pp">\1</span>', hl_note(html.escape(l)))
        if l.startswith('static const'): return hl(l)
        m = re.match(r'^(IHDR|IDAT|IEND|chunk)(\s+)(.*)$', l)
        if m: return '<span class="lbl">' + m.group(1) + '</span>' + m.group(2) + hl_note(html.escape(m.group(3)))
        return hl_note(html.escape(l), rx)
    body = ''.join('<span class="ln">' + one(l).replace('→', '<span class="ar">→</span>') + '</span>' for l in lines)
    return '<pre class="%s">%s</pre>' % (cls, body)

# ---------------------------------------------------------------- page
CSS = '''
@font-face { font-family: "Inter"; src: url("../lab1/Inter.ttf") format("truetype"); }
@page { size: A4 portrait; margin: 0; }
html, body { margin: 0; padding: 0; background: #fff; }
body { font-family: "Inter", sans-serif; color: #1f2328; font-variant-ligatures: none;
       font-feature-settings: "calt" 0, "liga" 0, "dlig" 0, "tnum" 1; }
.page { width: 210mm; height: 297mm; box-sizing: border-box; padding: 6mm 6mm; overflow: hidden;
        break-after: page; display: flex; flex-direction: column; }
.page:last-child { break-after: auto; }
.head { flex: none; }
.row { display: flex; gap: 6mm; }
.row > pre { flex: 1; }
.cols { flex: 1; min-height: 0; column-count: 2; column-gap: 5mm; column-fill: auto; }
pre { font-family: inherit; font-size: calc({{S}} * 8pt); line-height: 1.22; margin: 0 0 5pt 0;
      white-space: pre-wrap; overflow-wrap: anywhere; tab-size: 4; }
pre .ln { display: block; white-space: pre-wrap; padding-left: 12pt; text-indent: -12pt; }
pre.note { font-size: calc({{S}} * 8.5pt); line-height: 1.32; margin-bottom: 5pt; }
.ar  { color: #bc4c00; font-weight: 600; }
.head pre.code { margin-bottom: 4pt; }
.pp  { color: #8250df; }
.c   { color: #6e7781; }
.s   { color: #0a7a3e; }
.n   { color: #953800; }
.k   { color: #0550ae; }
.t   { color: #116329; }
.lbl { color: #cf222e; font-weight: 600; }
.cmd { color: #0550ae; font-weight: 500; }
hr { border: 0; border-top: 1px solid #d0d7de; margin: 0 0 6pt 0; }
'''

JS = '''
document.fonts.ready.then(function(){
  var res=[];
  document.querySelectorAll(".page").forEach(function(pg){
    var cols=pg.querySelector(".cols"); var cr=cols.getBoundingClientRect();
    var spans=cols.querySelectorAll("pre .ln"); var last=spans[spans.length-1]; var lr=last.getBoundingClientRect();
    var gap=parseFloat(getComputedStyle(cols).columnGap); var colW=(cr.width+gap)/2;
    var ci=Math.floor((lr.left-cr.left+3)/colW); var frac=(lr.bottom-cr.top)/cr.height;
    res.push((ci+frac).toFixed(3));
  });
  var wraps=0; document.querySelectorAll("pre .ln").forEach(function(sp){
    var fs=parseFloat(getComputedStyle(sp).fontSize); if(sp.getBoundingClientRect().height>fs*1.45*1.6) wraps++; });
  document.title="FIT "+res.join(" ")+" W"+wraps;
});
'''


page1 = ('<div class="page"><div class="head">'
         + note(IPC) + note(FORK) + note(SEM) + note(BUFFER) + note(FLOAT) + note(COMMANDS, shell=True) + code(MAKEFILE) + '<hr>'
         + '</div><div class="cols">' + code(temp) + '</div></div>')
page2 = ('<div class="page"><div class="head"></div><div class="cols">' + code(logs) + '</div></div>')

def build(s):
    doc = ('<!doctype html><html><head><meta charset="utf-8"><title>sheet</title><style>'
           + CSS.replace('{{S}}', f'{s:.4f}') + '</style><script>' + JS + '</script></head><body>'
           + page1 + page2 + '</body></html>')
    open(os.path.join(HERE, 'color.html'), 'w').write(doc)

def measure():
    r = subprocess.run([CH, "--headless=new", "--disable-gpu", "--allow-file-access-from-files",
                        "--virtual-time-budget=4000", "--dump-dom", f"file://{HERE}/color.html"],
                       capture_output=True, text=True)
    m = re.search(r'<title>FIT ([\d. ]+) W(\d+)</title>', r.stdout)
    return [float(x) for x in m.group(1).split()], int(m.group(2))

s = 1.30
for i in range(14):
    build(s); need, w = measure()
    print(f"size={s*8:.2f}pt fill={need} wraps={w}")
    if w == 0 and max(need) <= 1.98: break
    s *= 0.965
subprocess.run([CH, "--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--allow-file-access-from-files",
                "--virtual-time-budget=5000", "--run-all-compositor-stages-before-draw",
                f"--print-to-pdf={OUT}", f"file://{HERE}/color.html"], capture_output=True)
subprocess.run(["pdftoppm", "-r", "100", "-png", OUT, os.path.join(HERE, "color")])
print("done")
