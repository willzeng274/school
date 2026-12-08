#!/usr/bin/env python3
"""Copy every course PDF the study sites reference into study-site/f/<course path> (served behind the key check in middleware.js)."""
import glob, os, re, shutil, sys, urllib.parse
H = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(H); OUT = os.path.join(H, 'study-site', 'f')
refs = set()
for c in ['203', '207', '208', '224', '252']:
    for f in glob.glob(f'{H}/ECE{c}/site/*.js') + glob.glob(f'{H}/ECE{c}/site/*.html'):
        s = open(f, errors='ignore').read()
        refs.update(urllib.parse.unquote(m) for m in re.findall(r"127\.0\.0\.1:8763/(ECE\d{3}/[^'\"\s)<>]+?\.pdf)", s))
    for name in ('pre-units.js', 'exam-info.js'):
        p = f'{H}/ECE{c}/site/{name}'
        if os.path.exists(p):
            refs.update(f'ECE{c}/' + m for m in re.findall(r"[\"']([^\"']+?\.pdf)[\"']", open(p).read()) if not m.startswith('http'))
n = size = 0; missing = []
for r in sorted(refs):
    src = os.path.join(ROOT, r)
    if not os.path.exists(src): missing.append(r); continue
    dst = os.path.join(OUT, r); os.makedirs(os.path.dirname(dst), exist_ok=True); shutil.copy2(src, dst); n += 1; size += os.path.getsize(src)
print(f'hosted {n} files, {size/1e6:.0f} MB' + (f'; missing {len(missing)}: ' + ', '.join(missing[:5]) if missing else ''))
