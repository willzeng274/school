import json,subprocess,os,sys
CK=open('.data/.learn-cookie').read().strip()
t=json.load(open('.data/learn/toc.json'))
def find(c,title):
    for x in t[c]:
        if x['t']==title: return x['u']
    raise KeyError(title)
M=[('ECE203','lecture_notes_v3','.data/learn/lecture_notes_v3.zip')]
for n in (6,7,8): M.append(('ECE203',f'PS{n}',f'ECE203/Problem Sets/Problem Set {n}.pdf'))
for n in (6,7): M.append(('ECE203',f'PS{n}_sol',f'ECE203/Problem Sets/Problem Set {n} - Solutions.pdf'))
M.append(('ECE203','PS9_v3','ECE203/Problem Sets/Problem Set 9.pdf'))
M+= [('ECE203','midterm_sol_v2','ECE203/past_tests_v2/midterm_fall2026_sol.pdf'),('ECE203','formula_sheet','ECE203/Formula Sheet.pdf')]
for n in (2,3,4): M.append(('ECE207',f'Solutions{n}',f'ECE207/Home Assignments/Home Assignment {n} - Solutions.pdf'))
M.append(('ECE207','Solutions1','ECE207/Home Assignments/Home Assignment 1 - Solutions.pdf'))
for n in (6,7,8,9):
    M.append(('ECE207',f'Tutorial {n}_inclass',f'ECE207/Tutorials/Tutorial {n}_inclass.pdf')); M.append(('ECE207',f'Tutorial {n}_sol',f'ECE207/Tutorials/Tutorial {n}_sol.pdf'))
M.append(('ECE207','midterm2026','ECE207/.midterm2026-learn.pdf'))
for n in range(6,11): M.append(('ECE224',[x['t'] for x in t['ECE224'] if x['u'].endswith(f't{n:02d}.pptx')][0],f'ECE224/Tutorials/ece224-tutorials-f2026-t{n:02d}.pptx'))
names={5:'Serial Interfacing',6:'Analog Interfacing',7:'Data Transfer',8:'Bus Arbitration',9:'Direct Memory Access'}
for n,nm in names.items():
    M.append(('ECE224',f'Assignment {n}: {nm}',f'ECE224/Assignments/Assignment {n} - {nm}.pdf'))
    if n<8: M.append(('ECE224',f'Assignment {n}: {nm} - Solutions',f'ECE224/Assignments/Assignment {n} - {nm} - Solutions.pdf'))
M+= [('ECE224','Lab_Manual_ECE224_v6_1','ECE224/Labs/Lab Manual v6.1.pdf'),('ECE224','Lab_2_Slides_Fall_2026','ECE224/Labs/Lab 2 Slides.pdf')]
for x in t['ECE224']:
    p,ti=x['p'],x['t']
    if p.endswith('Midterms/Recent Exam Questions') and ti.startswith('Fall 2026'): M.append(('ECE224',ti,'ECE224/Past Midterms/Questions/2026 Fall - Questions.pdf'))
    if p.endswith('Midterms/Recent Exam Solutions') and ti.startswith('Fall 2026'): M.append(('ECE224',ti,'ECE224/Past Midterms/Solutions/2026 Fall - Solutions.pdf'))
    if p.endswith('Finals/Recent Exam Questions'):
        sem,yr=ti.split(' - ')[0].split(); M.append(('ECE224',ti,f'ECE224/Past Finals/{yr} {sem} - Questions.pdf'))
M+= [('ECE252','ECE 252 Fall 2026 Midterm','ECE252/Past Exams/Midterms/2026 Fall - Questions.pdf'),('ECE252','ece252-f26-midterm-solutions','ECE252/Past Exams/Midterms/2026 Fall - Solutions.pdf')]
seen=set()
for c,title,dest in M:
    u=None
    for x in t[c]:
        if x['t']==title and (c!='ECE224' or 'Finals' not in dest or 'Finals' in x['p']) and (c!='ECE224' or 'Midterms' not in dest or 'Midterms' in x['p']): u=x['u']; break
    if os.path.exists(dest) and 'Home Assignment 1' not in dest and 'Problem Set' not in dest: print('skip',dest); continue
    os.makedirs(os.path.dirname(dest),exist_ok=True)
    r=subprocess.run(['curl','-sfL','-H','Cookie: '+CK,'-o',dest,'https://learn.uwaterloo.ca'+u.replace(' ','%20')])
    print('OK ' if r.returncode==0 else 'ERR',dest)
