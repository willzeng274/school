import re, html, subprocess, os
HERE = os.path.dirname(os.path.abspath(__file__))
CH = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
OUT = os.path.join(HERE, "cheatsheet_words.pdf")
exec(open(os.path.join(HERE, 'cheatsheet_build.py')).read().split('def code(')[0].split('# ----')[1].split('\n', 1)[1])  # KW, TY, TOK, hl
TY.add('CURLOPT_URL')

def render(text):
    out = []; box = False
    for l in text.strip('\n').split('\n'):
        if l.startswith('//['):
            cls = 'box new' if 'CHANGES' in l else 'box old'; box = 'CHANGES' not in l
            out.append('<div class="%s"><div class="tag">%s</div>' % (cls, html.escape(l[3:].strip()))); continue
        if l.startswith('//]'):
            out.append('</div>'); box = False; continue
        if not l.strip(): continue
        out.append('<div class="ln">' + hl(l[8:] if box else l) + '</div>')
    return '<div class="code">' + ''.join(out) + '</div>'

CSS = '''
@font-face { font-family: "Inter"; src: url("../../lab1/Inter.ttf") format("truetype"); }
@page { size: A4 portrait; margin: 0; }
html, body { margin: 0; padding: 0; background: #fff; }
body { font-family: "Inter", sans-serif; color: #1f2328; font-feature-settings: "calt" 0, "liga" 0, "tnum" 1; }
.page { width: 210mm; height: 297mm; box-sizing: border-box; padding: 7mm 8mm; overflow: hidden; }
.code { font-size: {{S}}pt; line-height: 1.24; white-space: pre; tab-size: 4; }
.box { border: 1.5pt solid; border-radius: 3pt; margin: 2pt 0; padding: 1pt 0 2pt 0; }
.box.new { border-color: #cf222e; background: #fff4f4; }
.box.old { border-color: #8c959f; background: #f6f8fa; position: absolute; top: 0; right: 0; padding: 1pt 6pt 2pt 4pt; }
.code { position: relative; }
.tag { font-weight: 700; font-size: 0.8em; padding-left: 4pt; }
.new .tag { color: #cf222e; } .old .tag { color: #57606a; }
.pp { color: #8250df; } .c { color: #6e7781; } .s { color: #0a7a3e; } .n { color: #953800; }
.k { color: #0550ae; } .t { color: #116329; }
'''
JS = '''
document.fonts.ready.then(function(){
  var pg=document.querySelector(".page"), c=document.querySelector(".code");
  document.title="FIT "+(c.scrollHeight/(pg.clientHeight-2*26)).toFixed(3)+" "+(c.scrollWidth/(pg.clientWidth-2*30)).toFixed(3);
});
'''
body = render(open(os.path.join(HERE, 'sheet_words.c')).read())
def build(s):
    open(os.path.join(HERE, 'words.html'), 'w').write('<!doctype html><html><head><meta charset="utf-8"><title>x</title><style>'
        + CSS.replace('{{S}}', f'{s:.2f}') + '</style><script>' + JS + '</script></head><body><div class="page">' + body + '</div></body></html>')
def measure():
    r = subprocess.run([CH, "--headless=new", "--disable-gpu", "--allow-file-access-from-files", "--virtual-time-budget=4000",
                        "--dump-dom", f"file://{HERE}/words.html"], capture_output=True, text=True)
    return [float(x) for x in re.search(r'<title>FIT ([\d.]+) ([\d.]+)</title>', r.stdout).groups()]
s = 14.0
while True:
    build(s); h, w = measure(); print(f"{s:.2f}pt h={h} w={w}")
    if h <= 1.0 and w <= 1.0: break
    s -= 0.1
subprocess.run([CH, "--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--allow-file-access-from-files",
                "--virtual-time-budget=5000", f"--print-to-pdf={OUT}", f"file://{HERE}/words.html"], capture_output=True)
print("done")
