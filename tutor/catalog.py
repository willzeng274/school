"""Builds catalog.json: every practice document per course, paired with its solution, in study-priority order."""
import json, re, subprocess
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]

def pages(p):
    try:
        out = subprocess.run(['pdfinfo', str(p)], capture_output=True, text=True).stdout
        return int(re.search(r'Pages:\s+(\d+)', out).group(1))
    except Exception:
        return 1

def item(course, group, title, q, sol=None):
    qp = ROOT / course / q
    if not qp.exists():
        return None
    if sol and not (ROOT / course / sol).exists():
        sol = None
    return {'id': re.sub(r'[^a-z0-9]+', '-', (group + ' ' + title).lower()).strip('-'), 'group': group, 'title': title,
            'q': q, 'sol': sol, 'pages': pages(qp)}

def sem_key(name):
    m = re.match(r'(\d{4}) (\w+)', name)
    order = {'Fall': 3, 'Spring': 2, 'Winter': 1}
    return (-int(m.group(1)), -order.get(m.group(2), 0)) if m else (0, 0)

C = {}
# ---------------- ECE 252
L = []
d = ROOT / 'ECE252/Past Exams/Finals'
for q in sorted(d.glob('* - Questions.pdf'), key=lambda p: sem_key(p.name)):
    s = q.name.replace('Questions', 'Solutions')
    L.append(item('ECE252', 'Past finals', q.name.replace(' - Questions.pdf', ''), f'Past Exams/Finals/{q.name}', f'Past Exams/Finals/{s}'))
d = ROOT / 'ECE252/Past Exams/Midterms'
for q in sorted(d.glob('* - Questions.pdf'), key=lambda p: sem_key(p.name)):
    s = q.name.replace('Questions', 'Solutions')
    L.append(item('ECE252', 'Past midterms', q.name.replace(' - Questions.pdf', ''), f'Past Exams/Midterms/{q.name}', f'Past Exams/Midterms/{s}'))
L.append(item('ECE252', 'Practice', 'Practice Questions', 'Practice Questions.pdf', 'Practice Questions - Solutions.pdf'))
for q in sorted((ROOT / 'ECE252/Practice Lab Tests').glob('*.pdf')):
    L.append(item('ECE252', 'Lab tests (code)', q.stem, f'Practice Lab Tests/{q.name}'))
C['ECE252'] = L
# ---------------- ECE 208
cc = 'Current Course'
L = []
for t, lab in [('2026t2', 'Spring 2026'), ('2026t0', 'Winter 2026')]:
    L.append(item('ECE208', 'Past finals', lab, f'{cc}/exams-old/final/final-{t}-raw.pdf', f'{cc}/exams-old/final/final-{t}-sol.pdf'))
for f in sorted((ROOT / 'ECE208' / cc / 'prob').glob('prob*-raw.pdf'), reverse=True):
    n = f.name.replace('-raw.pdf', '')
    L.append(item('ECE208', 'Problem sets', n.replace('prob', 'Prob').replace('-', ' · ', 1), f'{cc}/prob/{f.name}', f'{cc}/prob/{n}-sol.pdf'))
for f in sorted((ROOT / 'ECE208' / cc / 'asn').glob('asn*-raw.pdf'), reverse=True):
    n = f.name.replace('-raw.pdf', '')
    L.append(item('ECE208', 'Assignments', n.replace('asn', 'Asn').replace('-', ' · ', 1), f'{cc}/asn/{f.name}', f'{cc}/asn/{n}-sol.pdf'))
L.append(item('ECE208', 'Past midterms', 'Fall 2026', f'{cc}/exams/midterm-raw.pdf', f'{cc}/exams/midterm-sol.pdf'))
for t, lab in [('2026t2', 'Spring 2026'), ('2026t0', 'Winter 2026')]:
    L.append(item('ECE208', 'Past midterms', lab, f'{cc}/exams-old/midterm/midterm-{t}-raw.pdf', f'{cc}/exams-old/midterm/midterm-{t}-sol.pdf'))
C['ECE208'] = L
# ---------------- ECE 203
L = []
for y, sol in [('2025', 'final_fall2025_sol'), ('2024', 'final_fall2024_2sol'), ('2023', 'final_fall2023_sol'), ('2021', 'final_fall2021_sol'), ('2020', 'final_fall2020_sol')]:
    L.append(item('ECE203', 'Past finals', f'Fall {y}', f'past_tests_v2/final_fall{y}.pdf', f'past_tests_v2/{sol}.pdf'))
for n in range(6, 10):
    L.append(item('ECE203', 'Problem sets (post-midterm)', f'PS{n}', f'Problem Sets/Problem Set {n}.pdf', f'Problem Sets/Problem Set {n} - Solutions.pdf'))
for y in ('2021', '2020'):
    L.append(item('ECE203', 'Tests 2 (second half)', f'Test 2 · Fall {y}', f'past_tests_v2/test2_fall{y}.pdf', f'past_tests_v2/test2_fall{y}_sol.pdf'))
for n in range(1, 6):
    L.append(item('ECE203', 'Problem sets (pre-midterm)', f'PS{n}', f'Problem Sets/Problem Set {n}.pdf', f'Problem Sets/Problem Set {n} - Solutions.pdf'))
for y in ('2025', '2024', '2023'):
    L.append(item('ECE203', 'Past midterms', f'Fall {y}', f'past_tests_v2/midterm_fall{y}.pdf', f'past_tests_v2/midterm_fall{y}_sol.pdf'))
C['ECE203'] = L
# ---------------- ECE 207
L = []
for n in range(5, 0, -1):
    L.append(item('ECE207', 'Home assignments', f'HA{n}', f'Home Assignments/Home Assignment {n}.pdf', f'Home Assignments/Home Assignment {n} - Solutions.pdf'))
for n in range(9, 2, -1):
    L.append(item('ECE207', 'Tutorials', f'Tutorial {n}', f'Tutorials/Tutorial {n}_inclass.pdf', f'Tutorials/Tutorial {n}_sol.pdf'))
L.append(item('ECE207', 'Past midterms', 'Oleg · Fall 2026', 'ECE207 - Oleg Midterm - Fall 2026.pdf', 'ECE207 - Oleg Midterm - Fall 2026 - Worked Solutions (student).pdf'))
L.append(item('ECE207', 'Past midterms', 'Oleg · Fall 2025', 'ECE207 - Oleg Midterm - Fall 2025.pdf'))
sp = ROOT / 'ECE207/Spring 2026 Practice'
L.append(item('ECE207', 'Spring 2026', 'Midterm', 'Spring 2026 Practice/Sample Midterm.pdf', 'Spring 2026 Practice/Spring 2026 Midterm - Solutions.pdf'))
for f in sorted((ROOT / 'ECE207/MIT Practice').glob('MIT - Problem Set ??.pdf')):
    L.append(item('ECE207', 'MIT problem sets', f.stem.replace('MIT - ', ''), f'MIT Practice/{f.name}', f'MIT Practice/{f.stem} - Solutions.pdf'))
C['ECE207'] = L
# ---------------- ECE 224
L = []
for n in range(10, 0, -1):
    L.append(item('ECE224', 'Tutorials (worked)', f'Tutorial {n}', f'Tutorials/ece224-tutorials-f2026-t{n:02d}.pdf', f'Tutorials/ece224-tutorials-f2026-t{n:02d}.pdf'))
for f in sorted((ROOT / 'ECE224/Assignments').glob('Assignment *.pdf'), key=lambda p: -int(p.name.split()[1])):
    if 'Solutions' in f.name:
        continue
    L.append(item('ECE224', 'Assignments', f.stem.replace('Assignment ', 'A'), f'Assignments/{f.name}', f'Assignments/{f.stem} - Solutions.pdf'))
d = ROOT / 'ECE224/Past Finals'
for q in sorted(d.glob('* - Questions.pdf'), key=lambda p: sem_key(p.name)):
    L.append(item('ECE224', 'Past finals', q.name.replace(' - Questions.pdf', ''), f'Past Finals/{q.name}', f'Past Finals/{q.name.replace("Questions", "Solutions")}'))
d = ROOT / 'ECE224/Past Midterms'
for q in sorted((d / 'Questions').glob('*.pdf'), key=lambda p: sem_key(p.name)):
    L.append(item('ECE224', 'Past midterms', q.name.replace(' - Questions.pdf', ''), f'Past Midterms/Questions/{q.name}', f'Past Midterms/Solutions/{q.name.replace("Questions", "Solutions")}'))
C['ECE224'] = L

C = {k: [x for x in v if x] for k, v in C.items()}
(Path(__file__).parent / 'catalog.json').write_text(json.dumps(C, indent=1))
for k, v in C.items():
    print(k, len(v), 'docs,', sum(1 for x in v if x['sol']), 'with solutions')
