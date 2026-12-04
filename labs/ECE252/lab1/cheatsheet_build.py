import json, re, html, subprocess, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
S = json.load(open(os.path.join(HERE, '..', 'sheettest', 'snippets.json')))
CH = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
OUT = "/Users/user/Desktop/school/2B Fall 2026/ECE250/Labs/lab1/cheatsheet.pdf"

# ---------------------------------------------------------------- content
HEAD = r"""
#define _DEFAULT_SOURCE   // first line of the file: lets -std=c99 see lstat and realpath
#define PNG_SIG_SIZE 8   typedef unsigned char U8;   unsigned int U32;   unsigned long U64;
static const U8 PNG_SIG[PNG_SIG_SIZE] = {0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A};

chunk = len(4) type(4) data(len) crc(4)   crc → crc(type + data)   u32 in file big endian: ntohl on read, htonl on write
IHDR   len 13, at offset 8, data at 16: width(4) height(4) depth=8 colour=6 comp=0 filter=0 interlace=0, crc at 29
IDAT   at 33.  inflated = h*(w*4+1) bytes: row = filter byte + w × RGBA, still filtered.  pixel(x,y) → raw[y*(w*4+1)+1+x*4]
IEND   12 bytes, always  00 00 00 00 (len)  49 45 4E 44 ("IEND")  AE 42 60 82 (crc)
"""

INCLUDES = r"""
#include <stdio.h> <stdlib.h> <string.h> <errno.h>   fopen fread fwrite fseek ftell fclose printf perror malloc memcmp errno
#include <arpa/inet.h>   ntohl(x)  htonl(x)   #include <limits.h>   PATH_MAX   #include <unistd.h>   posix misc
#include <dirent.h>   DIR *d = opendir(path)   struct dirent *e = readdir(d)   e->d_name   closedir(d)
#include <sys/stat.h>   struct stat st;  lstat(path, &st)   S_ISREG(st.st_mode)   S_ISDIR(st.st_mode)
"""

RETURNS = r"""
malloc(n) → ptr or NULL   realloc(p, n) → new ptr (p is dead)   free(p)   fopen → FILE* or NULL   fclose → 0 ok
fread(buf, size, n, fp) → items read (< n at EOF/error)   fwrite(buf, size, n, fp) → items written   printf → chars written
fseek → 0 ok, -1 fail   ftell → offset or -1   perror(msg) prints "msg: <errno text>"   exit(1)   return 1 from main = error
memcmp(a, b, n) → 0 if equal   strcmp(a, b) → 0 if equal   strlen(s) → length   memcpy(dst, src, n)   strcpy   strcat
snprintf(buf, size, fmt, ...) → chars it wanted (≥ size: cut off, < 0: error)   strtoul(s, NULL, 10) → number   atoi(s) → int
opendir → DIR* or NULL   readdir → dirent* or NULL when done   lstat → 0 ok, -1 fail   realpath(p, full) → full or NULL
%u unsigned   %d int   %s string   %p pointer   %08x 8-digit hex   %lu unsigned long (U64)   %zu size_t   %ld long   %.4s 4 chars
"""



ZLIB = r"""
crc(buf, len) → U32, run over type + data   (crc.h)
mem_inf(dst, &dlen, src, slen)   inflate: src = IDAT data → dst = raw rows, dlen = bytes written.  dst = malloc(h*(w*4+1))
mem_def(dst, &dlen, src, slen, Z_DEFAULT_COMPRESSION)   deflate: raw rows → new IDAT data.  dst = malloc(compressBound(slen))
"""

COMMANDS = r"""
gcc -Wall -g -std=c99 -o lab1 lab1.c -lz   gdb ./lab1 → run <args>  where  print <var>  quit   valgrind --leak-check=full ./lab1
xxd f (hex dump)   cmp -l a b (differing bytes)   pngcheck f (verify chunks)   file f (type, w x h)   find . -name "*.png"
"""

MAKEFILE = r"""
# Makefile (recipe line starts with a TAB)
CC = gcc
CFLAGS = -Wall -g -std=c99
LDLIBS = -lz          # only when using zutil (zlib compression)
lab1: lab1.c          # $@ = target (lab1), $^ = all dependencies (lab1.c)
	$(CC) $(CFLAGS) -o $@ $^ $(LDLIBS)
"""

def strip_includes(t):
    return '\n'.join(l for l in t.strip('\n').split('\n')
                     if not l.startswith('#include') and l.strip() != '')

lab = strip_includes(S['LAB_PNG']).replace('static const U8 SIG[8] = {0x89,0x50,0x4E,0x47,0x0D,0x0A,0x1A,0x0A};\n', '')
lab = lab.replace('memcmp(buf, SIG, 8)', 'memcmp(buf, PNG_SIG, 8)').replace('fwrite(SIG, 1, 8, fp)', 'fwrite(PNG_SIG, 1, 8, fp)')
lab = lab.replace('// lab_png.c', '// lab_png functions')
pnginfo = S['PNGINFO'].strip('\n').replace('// pnginfo.c  (stdio.h stdlib.h lab_png.h)', '// pnginfo')
findpng = S['FINDPNG'].strip('\n').replace('// findpng.c  (+ string.h dirent.h sys/stat.h limits.h)', '// findpng')
findpng = findpng.replace('        lstat(p, &st);  // lstat: skip symlinks\n',
                          '        lstat(p, &st);  // lstat: skip symlinks\n        // absolute path: char full[PATH_MAX]; realpath(p, full);\n')
assert 'realpath' in findpng
catpng = S['CATPNG'].strip('\n').replace('// catpng.c  (+ string.h arpa/inet.h zutil.h)', '// catpng')
extra = S['EXTRA'].strip('\n')
basics = S['BASICS'].strip('\n')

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
         'compressBound').split()
SHELL = 'gcc gdb valgrind xxd cmp pngcheck file find run where print quit'.split()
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
         + note(HEAD) + note(INCLUDES) + note(RETURNS) + note(ZLIB) + '<hr>'
         + '</div><div class="cols">' + code(basics) + code(lab) + '</div></div>')
page2 = ('<div class="page"><div class="head">' + note(COMMANDS, shell=True) + code(MAKEFILE) + '<hr></div><div class="cols">'
         + code(pnginfo) + code(findpng) + code(catpng) + code(extra) + '</div></div>')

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

s = 1.12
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
