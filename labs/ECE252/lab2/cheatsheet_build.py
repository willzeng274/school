import json, re, html, subprocess, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
CH = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
OUT = "/Users/user/Desktop/school/2B Fall 2026/ECE252/Labs/lab2/cheatsheet.pdf"

THREADS = r"""
#include <pthread.h>   gcc -Wall -g -std=c99 -o lab2 lab2.c -lpthread   ./lab2 4 1 3 5 7
pthread_t tid[T];   void *work(void *arg) { ...; return ptr_or_NULL; }   cast arg back: Job *j = arg;
pthread_create(&tid[i], NULL, work, &job[i]) → 0 ok   one struct per thread, never a shared loop variable
pthread_join(tid[i], (void **)&ret) → 0 ok, ret = what work returned   pthread_join(tid[i], NULL) to ignore
join in creation order and print in main → output order is fixed.  print inside work → order = scheduling
mutex: static pthread_mutex_t m = PTHREAD_MUTEX_INITIALIZER;   pthread_mutex_lock(&m); ... pthread_mutex_unlock(&m);
"""
COMMANDS = r"""
gdb ./lab2 → run <args>  where  info threads  thread <n>  print <var>  quit   valgrind --leak-check=full ./lab2 <args>   curl -I <url>
"""
MISC = r"""
args: T = atoi(argv[1]); values atoi(argv[i + 2]); check argc == T + 2   on error: printf("Error!\n"); return 0;
srand(S); rand() % 101 → 0..100 inclusive   rand() % 100 → 0..99   int n[T]; is fine in C99 (VLA)
printf %d int  %ld long  %u unsigned  %zu size_t  %.2f double  %s string     long for sums, they overflow int fast
#define _DEFAULT_SOURCE as first line if you use usleep / getopt with -std=c99      free every malloc after join
"""
CURL = r"""
#include <curl/curl.h>  (-lcurl)   curl_global_init(CURL_GLOBAL_DEFAULT) once   CURL *c = curl_easy_init()  1 per thread
curl_easy_setopt(c, CURLOPT_URL, url)  CURLOPT_WRITEFUNCTION, cb  CURLOPT_WRITEDATA, &buf  HEADERFUNCTION / HEADERDATA same
curl_easy_perform(c) → CURLE_OK (0) else curl_easy_strerror(rc)   curl_easy_cleanup(c)   curl_global_cleanup()
size_t cb(char *p, size_t size, size_t nmemb, void *ud)  gets size*nmemb bytes, MUST return that count, called repeatedly
curl_easy_getinfo(c, CURLINFO_RESPONSE_CODE, &long_var)  CURLINFO_CONTENT_TYPE, &char_ptr  CURLOPT_FOLLOWLOCATION, 1L
server http://ece252-N.uwaterloo.ca:2520/image?img=N  N = 1..3  random 400×6 strip < 10 KB  "X-Ece252-Fragment: M"  M 0..49
"""
PNG = r"""
PNG in buffer b: b[0..7] = 89 50 4E 47 0D 0A 1A 0A   chunk = len(4) type(4) data(len) crc(4)   u32 big endian → ntohl
width = be32(b+16)  height = be32(b+20)  depth b[24]  colour b[25]   IDAT len = be32(b+33), data at b+41   IEND = last 12
"""
MAKEFILE = r"""
# Makefile (recipe line starts with a TAB)
CC = gcc
CFLAGS = -Wall -g -std=c99
lab2: lab2.c
	$(CC) $(CFLAGS) -o $@ $^ -lpthread    # + -lcurl for curl
"""
odd = open(os.path.join(HERE, 'lab2_odd.c')).read().strip('\n')
sumc = open(os.path.join(HERE, 'lab2_sum.c')).read().strip('\n')
minc = open(os.path.join(HERE, 'lab2_min.c')).read().strip('\n')
tmpl = open(os.path.join(HERE, 'lab2_template.c')).read().strip('\n')
fetchc = open(os.path.join(HERE, 'fetch.c')).read().strip('\n')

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
         'getopt srand rand usleep sleep gettimeofday be32').split()
SHELL = 'gcc gdb valgrind xxd cmp pngcheck file find run where print quit curl md5sum info thread'.split()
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
@font-face { font-family: "Inter"; src: url("fonts/Inter.ttf") format("truetype"); }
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
         + note(THREADS) + note(MISC) + note(CURL) + note(PNG) + note(COMMANDS, shell=True) + code(MAKEFILE) + '<hr>'
         + '</div><div class="cols">' + code(odd) + code(sumc) + '</div></div>')
page2 = ('<div class="page"><div class="head"></div><div class="cols">' + code(tmpl) + code(fetchc) + code(minc) + '</div></div>')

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
