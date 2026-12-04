import json, re, html, subprocess, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
CH = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
OUT = "/Users/user/Desktop/school/2B Fall 2026/ECE252/Labs/lab5/test/cheatsheet.pdf"

EASY = r"""
#include <curl/curl.h>   curl_global_init(CURL_GLOBAL_ALL) once   CURL *eh = curl_easy_init()   curl_easy_setopt(eh, OPT, value)   curl_easy_cleanup(eh)
CURLOPT_URL url   CURLOPT_WRITEFUNCTION write_cb   CURLOPT_WRITEDATA &page (4th arg of write_cb)   CURLOPT_PRIVATE ptr   CURLOPT_FOLLOWLOCATION 1L
size_t write_cb(char *data, size_t size, size_t nmemb, void *p): n = size * nmemb, append with realloc + memcpy (binary data), return n
"""
MULTI = r"""
CURLM *cm = curl_multi_init()   curl_multi_add_handle(cm, eh) for every URL first = concurrent   curl_multi_perform(cm, &running): returns at once
curl_multi_wait(cm, NULL, 0, ms, &numfds): sleeps until a socket is ready   loop: perform → while (running) { wait; perform }   curl_multi_cleanup(cm)
curl_multi_info_read(cm, &left) → msg   msg->msg == CURLMSG_DONE   msg->easy_handle   msg->data.result == CURLE_OK   curl_easy_strerror(result)
curl_easy_getinfo(eh, CURLINFO_PRIVATE, &ptr)   curl_easy_getinfo(eh, CURLINFO_RESPONSE_CODE, &code) (long code)   curl_multi_remove_handle → curl_easy_cleanup
"""
SHA = r"""
#include <openssl/sha.h>   unsigned char h[SHA256_DIGEST_LENGTH] (32)   SHA256(buf, len, h)   for 32 bytes: printf("%02x", h[j]) → 64 hex chars, then "\n"
#include <openssl/evp.h>   unsigned char md[EVP_MAX_MD_SIZE]; unsigned int len;   EVP_Digest(buf, size, md, &len, EVP_sha256(), NULL)   EVP_md5()
empty page: e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
"""
ORDER = r"""
argument order: one buffer per URL, hash all after the loop   finish order: hash inside the info_read loop (CURLOPT_PRIVATE → its Page)
max K at once: add the first K, on each CURLMSG_DONE remove it and add the next URL, set running = 1
"""
GRADER = r"""
gcc -o lab5 lab5.c -lcurl -lssl -lcrypto   exact output   1 to 5 URLs, else printf("Usage Error!\n")   concurrent: total time ≈ slowest URL
valgrind: free every buffer, remove + cleanup every handle, curl_multi_cleanup, curl_global_cleanup
"""
COMMANDS = r"""
curl -s URL | sha256sum  compare one hash   ./lab5 $(cat test0.in) | diff - test0.out   valgrind --leak-check=full ./lab5 URL   course server: campus / VPN
"""
MAKEFILE = r"""
# Makefile (recipe line starts with a TAB)
CC = gcc
CFLAGS = -Wall -g
lab5: lab5.c
	$(CC) $(CFLAGS) -o $@ $^ -lcurl -lssl -lcrypto
"""

main5 = open(os.path.join(HERE, 'sheet_lab5.c')).read().strip('\n')
max5 = open(os.path.join(HERE, 'sheet_max.c')).read().strip('\n')
mods5 = open(os.path.join(HERE, 'sheet_mods.c')).read().strip('\n')
easy5 = open(os.path.join(HERE, 'sheet_easy.c')).read().strip('\n')



# ---------------------------------------------------------------- highlighter
KW = {'int','return','if','else','for','while','static','const','struct','void','char',
      'unsigned','long','sizeof','break','continue','typedef'}
TY = {'CURL','CURLM','CURLMsg','Page','pthread_t','pthread_mutex_t','pthread_cond_t','sem_t','U8','U32','U64','FILE','DIR','size_t','chunk_p','simple_PNG_p','data_IHDR_p','NULL',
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
         'sem_init sem_wait sem_post sem_destroy WIFEXITED WEXITSTATUS atoi pthread_mutex_init pthread_cond_init pthread_cond_wait '
         'pthread_cond_signal pthread_cond_broadcast pthread_cond_destroy rand_r calloc '
         'curl_multi_init curl_multi_add_handle curl_multi_remove_handle curl_multi_perform curl_multi_wait curl_multi_info_read curl_multi_cleanup '
         'SHA256 EVP_Digest EVP_sha256 EVP_sha1 EVP_md5').split()
SHELL = 'gcc gdb valgrind ps run bt thread info curl sha256sum diff'.split()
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
.cols > pre { break-inside: avoid; }
.cols { flex: 1; min-height: 0; column-count: 2; column-gap: 5mm; column-fill: auto; }
pre { font-family: inherit; font-size: calc({{S}} * 8pt); line-height: 1.22; margin: 0 0 5pt 0;
      white-space: pre-wrap; overflow-wrap: anywhere; tab-size: 4; }
pre .ln { display: block; white-space: pre-wrap; padding-left: 12pt; text-indent: -12pt; }
pre.note { font-size: calc(0.82 * 8.5pt); line-height: 1.32; margin-bottom: 5pt; }
.ar  { color: #bc4c00; font-weight: 600; }
.head pre.code { margin-bottom: 4pt; font-size: calc(0.82 * 8pt); }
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
         + note(EASY) + note(MULTI) + note(SHA) + note(ORDER) + note(GRADER) + note(COMMANDS, shell=True) + code(MAKEFILE) + '<hr>'
         + '</div><div class="cols">' + code(main5) + code(mods5) + '</div></div>')
page2 = ('<div class="page"><div class="head"></div><div class="cols">' + code(max5) + code(easy5) + '</div></div>')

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

s = 1.60
for i in range(24):
    build(s); need, w = measure()
    print(f"size={s*8:.2f}pt fill={need} wraps={w}")
    if w == 0 and max(need) <= 1.98: break
    s *= 0.965
subprocess.run([CH, "--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--allow-file-access-from-files",
                "--virtual-time-budget=5000", "--run-all-compositor-stages-before-draw",
                f"--print-to-pdf={OUT}", f"file://{HERE}/color.html"], capture_output=True)
print("done")
