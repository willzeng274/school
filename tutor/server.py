"""Study desk server: static files for the study folder plus one local Codex chat per course."""
import base64, json, os, re, subprocess, threading, time, uuid
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path

ROOT = Path(os.environ.get('STUDY_ROOT') or Path(__file__).resolve().parents[1])
CHATS = ROOT / '.data' / 'chats'
PORT = 8763
ALLOWED_HOSTS = {f'127.0.0.1:{PORT}', f'localhost:{PORT}'}
LOCK = threading.Lock()
CODEX = os.environ.get('CODEX_BIN', 'codex')
MODEL = 'gpt-6-astra'
EFFORT = 'medium'

PREAMBLE = """You are a study tutor inside the student's {course} study desk. The student is learning this material for an upcoming midterm.
The course folder (your working directory) holds the lecture notes, tutorials, assignments and past exams as PDFs; you can read them (e.g. pdftotext -f N -l N file.pdf -) when useful. Never modify files.
Each message starts with a [Viewing ...] line saying which PDF and page the student has open; a rendered image of that page is usually attached. Ground answers in what is on that page.
Be concise and direct. Write math in LaTeX with $...$ inline and $$...$$ for display. When the student shares an attempt, find the specific mistake; give a hint first unless they ask for the full solution.
"""


def load(course):
    p = CHATS / f'{course}.json'
    if not p.exists():
        return {'thread': None, 'messages': []}
    d = json.loads(p.read_text())
    if 'chats' in d:  # earlier multi-chat format: keep the most recent chat
        c = d['chats'][0] if d['chats'] else {}
        d = {'thread': c.get('thread'), 'messages': c.get('messages', [])}
    return d


def save(course, data):
    CHATS.mkdir(parents=True, exist_ok=True)
    tmp = CHATS / f'{course}.json.tmp'
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=1))
    tmp.replace(CHATS / f'{course}.json')


def public(data):
    return {'messages': data['messages']}


def run_codex(course, thread, prompt, image, effort=EFFORT):
    args = [CODEX, 'exec']
    if thread:
        args += ['resume', thread]
    args += ['--json', '--skip-git-repo-check', '-m', MODEL, '-c', 'service_tier="priority"',
             '-c', f'model_reasoning_effort="{effort}"', '-c', 'sandbox_mode="read-only"']
    if image:
        args += ['-i', image]
    args.append('-')
    proc = subprocess.run(args, input=prompt, capture_output=True, text=True, cwd=ROOT / course, timeout=900)
    new_thread, texts, errors = thread, [], []
    for line in proc.stdout.splitlines():
        try:
            ev = json.loads(line)
        except ValueError:
            continue
        if ev.get('type') == 'thread.started':
            new_thread = ev.get('thread_id') or new_thread
        item = ev.get('item') or {}
        if ev.get('type') == 'item.completed' and item.get('type') == 'agent_message':
            texts.append(item.get('text', ''))
        if ev.get('type') in ('turn.failed', 'error'):
            errors.append(json.dumps(ev.get('error') or ev.get('message') or ev)[:500])
    if not texts:
        detail = '; '.join(errors) or proc.stderr.strip()[-500:] or f'exit code {proc.returncode}'
        raise RuntimeError(f'Codex returned no answer ({detail})')
    return new_thread, texts[-1]


GRADE_PROMPT = """You are grading one ECE 224 (Embedded Microprocessor Systems, Prof. Bishop) midterm practice answer.
Do not run tools or read files; grade only from what is below. Be strict like a TA marking a midterm, but accept equivalent notation.
Question:
<<<
{question}
>>>
Reference answer / marking rubric:
<<<
{rubric}
>>>
{student}
Reply with ONLY a JSON object, no code fences:
{{"score": <integer 0-100>, "verdict": "correct" | "partial" | "incorrect", "feedback": "<2-4 short sentences: what is right, the specific mistake, how to fix it>"}}
"""


def grade(course, req):
    question, rubric = (req.get('question') or '').strip(), (req.get('rubric') or '').strip()
    answer = (req.get('answer') or '').strip()
    image = None
    if (req.get('image') or '').startswith('data:image/'):
        image = CHATS / 'tmp' / f'{uuid.uuid4().hex}.png'
        image.parent.mkdir(parents=True, exist_ok=True)
        image.write_bytes(base64.b64decode(req['image'].split(',', 1)[1]))
        student = "The student's answer is the attached drawing (hand-drawn on a canvas; judge content, not neatness)."
        if answer:
            student += '\nStudent note:\n<<<\n' + answer[:2000] + '\n>>>'
    else:
        student = 'Student answer:\n<<<\n' + answer[:4000] + '\n>>>'
    prompt = GRADE_PROMPT.format(question=question[:3000], rubric=rubric[:3000], student=student)
    try:
        _, text = run_codex(course, None, prompt, str(image) if image else None,
                            effort='medium' if image else 'low')
    finally:
        if image:
            image.unlink(missing_ok=True)
    m = re.search(r'\{.*\}', text, re.S)
    try:
        out = json.loads(m.group(0)) if m else None
    except ValueError:
        out = None
    if not isinstance(out, dict):
        return {'score': None, 'verdict': 'partial', 'feedback': text.strip()[:1500]}
    return {'score': out.get('score'), 'verdict': out.get('verdict', 'partial'), 'feedback': str(out.get('feedback', ''))}


# ---------------------------------------------------------------- Socratic tutor
TUTOR = Path(__file__).resolve().parent
SOCRATES = (Path.home() / '.codex' / 'skills' / 'socrates' / 'SKILL.md')
EXAM_STYLE = {
    'ECE252': 'Zarnett-style final: C with pthreads/semaphores/sockets/shared memory, synchronization puzzles, deadlock tables (Banker, detection), select/poll, cURL multi, AIO.',
    'ECE208': 'Aagaard-style final: CNF, SAT solver application, conservative extension, loop invariants and verification obligations, invariant regions, ESBMC assertions and requirements.',
    'ECE203': 'Probability final: counting, conditioning/Bayes, joint pdfs over regions, min/max, transformations, bivariate normal, covariance, conditional expectation/variance, MGFs, CLT/Chebyshev.',
    'ECE207': 'Oleg-style signals final: Laplace/ZIR/ZSR/H(s), stability, z-transform and ROC, difference equations, Fourier series through filters, Fourier transform and energy. Long multi-part questions ending in "state" and "discuss".',
    'ECE224': 'Bishop-style final: serial (encodings, async frames, USB), analog (DAC errors, ADC types, aperture), buses (wait states, interlocked), arbitration, DMA, and a 20-25 mark design question.',
}
LEVEL = {'same': 'the same difficulty as the original', 'easier': 'slightly easier than the original (fewer parts, friendlier numbers), as a warm-up',
         'harder': 'slightly harder than the original (one extra twist or part), like the hardest version an exam could ask'}

def socrates_rules():
    try:
        t = SOCRATES.read_text()
        return t.split('## Workflow', 1)[1].split('## Language Rule', 1)[0].strip()
    except Exception:
        return ''

GEN = """You are a Socratic tutor for {course}. The student is preparing for the final.
{style}
Your working directory is the course folder. Source document: "{q}" ({pages} pages). Official solution: "{sol}". Read them with `pdftotext -layout -f N -l N "<file>" -`. Never modify files.

TASK: The student must NOT see the original question, because it is held out as a test. Read source question "{part}" and its official solution, then write ONE NEW practice problem that tests exactly the same skill and recipe, at {level}.
It must be similar but not identical: change the scenario/story, every number, names and variables, and the order of sub-parts where possible; keep the same structure, marks style and the same kind of reasoning. Do not copy sentences from the original. If the original needs code, give a short code skeleton the student completes.
Then solve your new problem completely and carefully, checking every number.

Reply in EXACTLY this format and nothing else:
<<<TITLE
a 3-6 word title naming the problem type
TITLE>>>
<<<PROBLEM
the new problem in Markdown (LaTeX with $...$ and $$...$$, code in fenced blocks, parts labelled (a), (b), ...)
PROBLEM>>>
<<<SOLUTION
a complete worked solution, step by step, with the final answers in bold
SOLUTION>>>
<<<TUTOR
your first tutoring message: name the problem type and the single key idea to recognize it in one or two lines, then ask the student for the FIRST step only
TUTOR>>>"""

COACH = """From now on you are tutoring the student through the practice problem you wrote (they cannot see your SOLUTION block). Follow these Socratic rules:
{rules}
Adjustments for exam prep (these override the rules above):
- Keep replies under ~120 words. Plain language. LaTeX with $...$/$$...$$, code in fenced blocks. Use the problem's numbers.
- If the student's step is right, confirm in a few words and ask for the next step.
- If it is wrong, point at the exact mistake with a question or the smallest hint. After two misses on the same step, show that one step and move on.
- If the student presses "Full solution" or explicitly gives up, show your full worked solution.
- When they finish, give a 3-line recap: **Recipe**, **Trap**, **Try next** (a variation).
- If they paste a photo of handwritten work, read it and respond to it as their attempt."""

def tdir(course):
    d = CHATS / 'tutor' / course
    d.mkdir(parents=True, exist_ok=True)
    return d

def tsave(course, key, data):
    (tdir(course) / f'{key}.json').write_text(json.dumps(data, ensure_ascii=False, indent=1))

def tload(course, key):
    p = CHATS / 'tutor' / course / f'{key}.json'
    return json.loads(p.read_text()) if p.exists() else {'thread': None, 'messages': []}

def tpublic(d):
    return {k: d.get(k) for k in ('title', 'problem', 'messages', 'done', 'doc', 'part', 'level', 'variant')} | {
        'solution': d.get('solution') if d.get('reveal') else None, 'has': bool(d.get('problem'))}

def block(text, tag):
    m = re.search(rf'<<<{tag}\s*\n(.*?)\n?{tag}>>>', text, re.S)
    return m.group(1).strip() if m else None

def find_doc(course, doc_id):
    cat = json.loads((TUTOR / 'catalog.json').read_text())
    doc = next((x for x in cat.get(course, []) if x['id'] == doc_id), None)
    if not doc:
        raise ValueError('unknown problem')
    return doc

def tkey(doc_id, part, variant):
    return re.sub(r'[^a-z0-9]+', '-', f'{doc_id}-{part}-v{variant}'.lower()).strip('-')

def tutor_new(course, req):
    doc = find_doc(course, req.get('doc'))
    part = re.sub(r'[^A-Za-z0-9 .()\-]', '', str(req.get('part') or '')).strip()[:40] or '1'
    level = req.get('level') if req.get('level') in LEVEL else 'same'
    existing = [p for p in tdir(course).glob(re.sub(r'[^a-z0-9]+', '-', f'{doc["id"]}-{part}'.lower()) + '-v*.json')]
    variant = len(existing) + 1
    key = tkey(doc['id'], part, variant)
    prompt = GEN.format(course=course, style=EXAM_STYLE.get(course, ''), q=doc['q'], pages=doc['pages'],
                        sol=doc['sol'] or '(none: solve the original yourself first)', part=part, level=LEVEL[level])
    if variant > 1:
        prompt += f'\nThis is variant #{variant} for this question: make it clearly different from earlier variants (new context and numbers).'
    thread, text = run_codex(course, None, prompt, None, effort='high')
    problem, solution = block(text, 'PROBLEM'), block(text, 'SOLUTION')
    if not problem:
        raise RuntimeError('The tutor did not return a problem. Try again.')
    first = block(text, 'TUTOR') or 'What is the first step?'
    data = {'thread': thread, 'doc': doc['id'], 'part': part, 'level': level, 'variant': variant,
            'title': block(text, 'TITLE') or 'Practice problem', 'problem': problem, 'solution': solution,
            'coached': False, 'messages': [{'role': 'assistant', 'text': first, 'ts': time.time()}]}
    with LOCK:
        tsave(course, key, data)
    return {'key': key} | tpublic(data)

def tutor_ask(course, req):
    key = re.sub(r'[^a-z0-9-]', '', req.get('key') or '')
    with LOCK:
        data = tload(course, key)
    if not data.get('thread'):
        raise ValueError('start a problem first')
    message = (req.get('message') or '').strip() or '(see photo)'
    prompt = ('' if data.get('coached') else COACH.format(rules=socrates_rules()) + '\n\n') + 'Student: ' + message
    image = None
    if (req.get('image') or '').startswith('data:image/'):
        image = CHATS / 'tmp' / f'{uuid.uuid4().hex}.jpg'
        image.parent.mkdir(parents=True, exist_ok=True)
        image.write_bytes(base64.b64decode(req['image'].split(',', 1)[1]))
    try:
        thread, answer = run_codex(course, data['thread'], prompt, str(image) if image else None, effort='medium')
    finally:
        if image:
            image.unlink(missing_ok=True)
    with LOCK:
        data = tload(course, key)
        data['thread'], data['coached'] = thread, True
        data['messages'] += [{'role': 'user', 'text': message, 'img': bool(image), 'ts': time.time()},
                             {'role': 'assistant', 'text': answer, 'ts': time.time()}]
        if 'full solution' in message.lower() or 'give up' in message.lower():
            data['reveal'] = True
        tsave(course, key, data)
    return {'key': key} | tpublic(data)

def tutor_progress(course):
    out = {}
    for f in tdir(course).glob('*.json'):
        try:
            j = json.loads(f.read_text())
        except ValueError:
            continue
        if not j.get('doc'):
            continue
        o = out.setdefault(j['doc'], {'started': 0, 'done': 0, 'items': []})
        o['started'] += 1
        o['done'] += bool(j.get('done'))
        o['items'].append({'key': f.stem, 'part': j.get('part'), 'variant': j.get('variant'), 'title': j.get('title'),
                           'done': bool(j.get('done')), 'ts': (j.get('messages') or [{}])[-1].get('ts')})
    for o in out.values():
        o['items'].sort(key=lambda x: -(x['ts'] or 0))
    return out

# ---------------------------------------------------------------- topic sessions: learn, then practice
LEARN = """You are a patient tutor teaching {course}, topic "{title}" ({sub}), to a student who has NOT learned it yet and has the final soon.
{style}
Your working directory is the course folder. Lecture notes for this topic: {sources}. Read them with `pdftotext -layout -f A -l B "<file>" -` (never modify files). Use the notes' notation and definitions.
Teach it so it actually sticks, in small chunks:
- This first message: one or two sentences on why the topic matters and how finals test it, then a short numbered map of the 3-6 ideas you will cover (plain words), then teach idea 1: the intuition in plain language, the precise definition or formula as the notes state it, and one tiny concrete example. End with ONE quick check question that tests understanding, not wording.
- Stay under about 230 words per message. Markdown, LaTeX with $...$ and $$...$$, code in fenced blocks, small tables when they help.
- End every message with a final line exactly like [[idea K/N]] (K = idea you are on, N = total ideas)."""

LEARN_RULES = """[mode: learn] Teaching rules for the rest of this topic:
- If the student's answer is right: confirm in one line, add any nuance they missed, then teach the next idea in the same shape (intuition, definition/formula, tiny example, one check question).
- If it is wrong or "I don't know": do not lecture. Use a smaller example or a guiding question that exposes the mistake, then ask again. After two misses, explain it plainly and move on.
- "Explain differently": a new angle or analogy, shorter. "Example": one fully worked example, step by step. "Quiz me": three quick questions, one at a time.
- After the last idea: a compact **Cheat card** (formulas, recipe, the classic trap) and suggest switching to practice.
- Under about 230 words. Always end with the [[idea K/N]] line."""

PRACTICE = """[mode: practice] Switch to practice on this topic. Find a question that tests "{title}" in these past exams / problem sets (question file -> official solution file):
{docs}
Use grep on `pdftotext -layout` output to find the right question; prefer recent finals.{avoid}
The student must not see that original. Write ONE NEW problem testing the same skill at {level}: change the story, every number, names and part order; keep the structure and marking style; never copy sentences. If code is involved give a short skeleton to complete. Solve your new problem completely and check every number.
Reply in EXACTLY this format:
<<<TITLE
3-6 word problem-type title
TITLE>>>
<<<SOURCE
which original it is modelled on, e.g. "2024 Fall final Q4.2"
SOURCE>>>
<<<PROBLEM
the new problem in Markdown, parts (a), (b), ...
PROBLEM>>>
<<<SOLUTION
complete worked solution, final answers in bold
SOLUTION>>>
<<<TUTOR
one line naming the problem type and the key idea to recognise it, then ask for the FIRST step only
TUTOR>>>
After this, tutor them Socratically through it:
{coach}"""

def topic_list(course):
    return json.loads((TUTOR / 'topics.json').read_text()).get(course, [])

def find_topic(course, tid):
    t = next((x for x in topic_list(course) if x['id'] == tid), None)
    if not t:
        raise ValueError('unknown topic')
    return t

def src_desc(t):
    return '; '.join(f'"{x["file"]}"' + (f' pages {x["pages"][0]}-{x["pages"][1]}' if x.get('pages') else '') for x in t['sources'])

IDEA = re.compile(r'\n*\[\[idea\s+(\d+)\s*/\s*(\d+)\]\]\s*$', re.I)

def topic_key(tid):
    return 'topic-' + re.sub(r'[^a-z0-9]+', '-', tid.lower())

def topic_public(d):
    probs = [{k: p.get(k) for k in ('title', 'problem', 'source', 'level', 'done')} | {'solution': p.get('solution') if p.get('reveal') else None}
             for p in d.get('problems', [])]
    return {'messages': d.get('messages', []), 'problems': probs, 'idea': d.get('idea'), 'mode': d.get('mode', 'learn'), 'has': bool(d.get('thread'))}

def topic_learn(course, req):
    t = find_topic(course, req.get('topic'))
    key = topic_key(t['id'])
    with LOCK:
        d = tload(course, key)
    message = (req.get('message') or '').strip()
    first = not d.get('thread')
    if first:
        prompt = LEARN.format(course=course, title=t['title'], sub=t['sub'], style=EXAM_STYLE.get(course, ''), sources=src_desc(t))
        effort, msg_in = 'medium', None
    else:
        prompt = ('' if d.get('learn_rules') else LEARN_RULES + '\n\n') + '[mode: learn] Student: ' + (message or 'Continue.')
        effort, msg_in = 'medium', message
    image = save_img(req)
    try:
        thread, ans = run_codex(course, d.get('thread'), prompt, str(image) if image else None, effort=effort)
    finally:
        if image:
            image.unlink(missing_ok=True)
    m = IDEA.search(ans)
    idea = [int(m.group(1)), int(m.group(2))] if m else None
    ans = IDEA.sub('', ans).strip()
    with LOCK:
        d = tload(course, key)
        d.update({'thread': thread, 'topic': t['id'], 'mode': 'learn'})
        if not first:
            d['learn_rules'] = True
        if msg_in:
            d.setdefault('messages', []).append({'role': 'user', 'text': msg_in, 'img': bool(image), 'ts': time.time()})
        d.setdefault('messages', []).append({'role': 'assistant', 'text': ans, 'ts': time.time()})
        if idea:
            d['idea'] = idea
        tsave(course, key, d)
    return topic_public(d)

def topic_practice(course, req):
    t = find_topic(course, req.get('topic'))
    key = topic_key(t['id'])
    level = req.get('level') if req.get('level') in LEVEL else 'same'
    cat = json.loads((TUTOR / 'catalog.json').read_text()).get(course, [])
    docs = '\n'.join(f'- "{x["q"]}" -> ' + (f'"{x["sol"]}"' if x['sol'] else '(no solution)') for x in cat if x['group'] not in ('Lab tests (code)',))
    with LOCK:
        d = tload(course, key)
    prev = [p.get('source') for p in d.get('problems', []) if p.get('source')]
    avoid = (' Do not reuse these originals: ' + '; '.join(prev) + '.') if prev else ''
    prompt = PRACTICE.format(title=t['title'], docs=docs, avoid=avoid, level=LEVEL[level], coach=COACH.format(rules=socrates_rules()))
    if not d.get('thread'):
        prompt = f'You are a tutor for {course}, topic "{t["title"]}". {EXAM_STYLE.get(course, "")} Your working directory is the course folder; lecture notes: {src_desc(t)}.\n\n' + prompt
    thread, text = run_codex(course, d.get('thread'), prompt, None, effort='high')
    problem = block(text, 'PROBLEM')
    if not problem:
        raise RuntimeError('The tutor did not return a problem. Try again.')
    p = {'title': block(text, 'TITLE') or 'Practice problem', 'source': block(text, 'SOURCE') or '', 'problem': problem,
         'solution': block(text, 'SOLUTION'), 'level': level, 'done': False}
    with LOCK:
        d = tload(course, key)
        d.update({'thread': thread, 'topic': t['id'], 'mode': 'practice'})
        d.setdefault('problems', []).append(p)
        d.setdefault('messages', []).append({'role': 'problem', 'pi': len(d['problems']) - 1, 'ts': time.time()})
        d['messages'].append({'role': 'assistant', 'text': block(text, 'TUTOR') or 'What is the first step?', 'ts': time.time()})
        tsave(course, key, d)
    return topic_public(d)

def topic_ask(course, req):
    t = find_topic(course, req.get('topic'))
    key = topic_key(t['id'])
    with LOCK:
        d = tload(course, key)
    if d.get('mode') != 'practice':
        return topic_learn(course, req)
    message = (req.get('message') or '').strip() or '(see photo of my work)'
    image = save_img(req)
    try:
        thread, ans = run_codex(course, d['thread'], '[mode: practice] Student: ' + message, str(image) if image else None, effort='medium')
    finally:
        if image:
            image.unlink(missing_ok=True)
    with LOCK:
        d = tload(course, key)
        d['thread'] = thread
        d['messages'] += [{'role': 'user', 'text': message, 'img': bool(image), 'ts': time.time()}, {'role': 'assistant', 'text': IDEA.sub('', ans).strip(), 'ts': time.time()}]
        if ('full solution' in message.lower() or 'give up' in message.lower()) and d.get('problems'):
            d['problems'][-1]['reveal'] = True
        tsave(course, key, d)
    return topic_public(d)

def topic_mark(course, req):
    t = find_topic(course, req.get('topic'))
    key = topic_key(t['id'])
    with LOCK:
        d = tload(course, key)
        if req.get('reset'):
            d = {'thread': None, 'messages': []}
        if req.get('mode') in ('learn', 'practice') and d.get('thread'):
            d['mode'] = req['mode']
        if 'done' in req and d.get('problems'):
            d['problems'][int(req.get('pi', len(d['problems']) - 1))]['done'] = bool(req['done'])
        if req.get('reveal') and d.get('problems'):
            d['problems'][int(req.get('pi', len(d['problems']) - 1))]['reveal'] = True
        tsave(course, key, d)
    return topic_public(d)

def topics_with_progress(course):
    out = []
    for t in topic_list(course):
        d = tload(course, topic_key(t['id']))
        probs = d.get('problems', [])
        out.append({k: t[k] for k in ('id', 'title', 'sub', 'group')} | {
            'idea': d.get('idea'), 'started': bool(d.get('thread')), 'solved': sum(1 for p in probs if p.get('done')), 'tried': len(probs)})
    return out

def save_img(req):
    if (req.get('image') or '').startswith('data:image/'):
        image = CHATS / 'tmp' / f'{uuid.uuid4().hex}.jpg'
        image.parent.mkdir(parents=True, exist_ok=True)
        image.write_bytes(base64.b64decode(req['image'].split(',', 1)[1]))
        return image
    return None

QCACHE = {}
def tutor_questions(course, doc_id):
    doc = find_doc(course, doc_id)
    if doc_id in QCACHE:
        return QCACHE[doc_id]
    txt = subprocess.run(['pdftotext', '-layout', str(ROOT / course / doc['q']), '-'], capture_output=True, text=True).stdout
    found, seen = [], set()
    pats = [r'^\s*Assignment\s+\d+\s*[–-]\s*(Q\d+[a-z]?)\b[ \w]*?(?:Solution)?[ .:)\-]*(.{0,60})', r'^\s*(Q\d+[a-z]?)\b[ .:)\-]*(.{0,60})', r'^\s*Question\s+(\d+)\b[ .:)\-]*(.{0,60})', r'^\s*Problem\s+(\d+)\b[ .:)\-]*(.{0,60})',
            r'^\s*(\d+\.\d+)\s+([A-Z].{0,60})', r'^\s*(\d+)\s{2,}([A-Z][^\n]{3,60}\[\d+ marks?\])']
    for line in txt.splitlines():
        for pat in pats:
            m = re.match(pat, line)
            if m:
                k = m.group(1).replace('Question ', '').strip()
                if re.fullmatch(r'0\.\d+|\d+\.\d{3,}', k):
                    break
                if k not in seen and len(found) < 40:
                    seen.add(k)
                    found.append({'id': k, 'label': re.sub(r'\s+', ' ', m.group(2)).strip()[:60]})
                break
    QCACHE[doc_id] = found
    return found


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(ROOT), **k)

    def log_message(self, *a):
        pass

    NOTE_ORIGINS = {'https://ece203.wzeng.dev', 'https://ece207.wzeng.dev', 'https://ece208.wzeng.dev', 'https://ece224.wzeng.dev', 'https://ece252.wzeng.dev'}

    def _cors(self):
        o = self.headers.get('Origin')
        if o in self.NOTE_ORIGINS and '/Lecture%20Notes/' in self.path:
            self.send_header('Access-Control-Allow-Origin', o)
            self.send_header('Access-Control-Allow-Private-Network', 'true')
            self.send_header('Access-Control-Allow-Headers', '*')
            self.send_header('Vary', 'Origin')

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.end_headers()

    def end_headers(self):
        if self.command == 'GET':
            self._cors()
        if self.path.split('?')[0].endswith(('.html', '.js')) or self.path.startswith('/api/'):
            self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def _json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _trusted(self):
        # Only this page may drive Codex: reject other hosts and cross-site origins.
        origin = self.headers.get('Origin')
        return self.headers.get('Host') in ALLOWED_HOSTS and (origin is None or origin.split('//')[-1] in ALLOWED_HOSTS)

    def _course(self, value):
        return value if re.fullmatch(r'ECE\d{3}', value or '') and (ROOT / value).is_dir() else None

    def do_GET(self):
        if self.path.startswith('/api/tutor/'):
            if not self._trusted():
                return self._json(403, {'error': 'forbidden'})
            qs = dict(x.split('=', 1) for x in self.path.partition('?')[2].split('&') if '=' in x)
            course = self._course(qs.get('course'))
            if not course:
                return self._json(400, {'error': 'bad course'})
            if self.path.startswith('/api/tutor/catalog'):
                return self._json(200, {'docs': json.loads((TUTOR / 'catalog.json').read_text()).get(course, []), 'progress': tutor_progress(course)})
            if self.path.startswith('/api/tutor/chat'):
                key = re.sub(r'[^a-z0-9-]', '', qs.get('key', ''))
                return self._json(200, {'key': key} | tpublic(tload(course, key)))
            if self.path.startswith('/api/tutor/topics'):
                return self._json(200, {'topics': topics_with_progress(course)})
            if self.path.startswith('/api/tutor/topic'):
                try:
                    find_topic(course, qs.get('topic', ''))
                    return self._json(200, topic_public(tload(course, topic_key(qs.get('topic', '')))))
                except Exception as e:
                    return self._json(400, {'error': str(e)})
            if self.path.startswith('/api/tutor/questions'):
                try:
                    return self._json(200, {'questions': tutor_questions(course, qs.get('doc', ''))})
                except Exception as e:
                    return self._json(400, {'error': str(e)})
        if self.path.startswith('/api/chat'):
            if not self._trusted():
                return self._json(403, {'error': 'forbidden'})
            course = self._course(self.path.partition('course=')[2].split('&')[0])
            if not course:
                return self._json(400, {'error': 'bad course'})
            return self._json(200, public(load(course)))
        return super().do_GET()

    def do_POST(self):
        if not self._trusted():
            return self._json(403, {'error': 'forbidden'})
        try:
            req = json.loads(self.rfile.read(int(self.headers.get('Content-Length', 0))))
        except ValueError:
            return self._json(400, {'error': 'bad json'})
        course = self._course(req.get('course'))
        if not course:
            return self._json(400, {'error': 'bad course'})
        if self.path in ('/api/tutor/learn', '/api/tutor/practice', '/api/tutor/tsay', '/api/tutor/tmark'):
            fn = {'learn': topic_learn, 'practice': topic_practice, 'tsay': topic_ask, 'tmark': topic_mark}[self.path.rsplit('/', 1)[1]]
            try:
                return self._json(200, fn(course, req))
            except Exception as e:
                return self._json(502, {'error': str(e)})
        if self.path in ('/api/tutor/ask', '/api/tutor/new'):
            try:
                return self._json(200, (tutor_new if self.path.endswith('new') else tutor_ask)(course, req))
            except Exception as e:
                return self._json(502, {'error': str(e)})
        if self.path == '/api/tutor/mark':
            key = re.sub(r'[^a-z0-9-]', '', req.get('key', ''))
            with LOCK:
                data = tload(course, key)
                if 'reveal' in req:
                    data['reveal'] = bool(req['reveal'])
                if 'done' in req:
                    data['done'] = bool(req['done'])
                tsave(course, key, data)
            return self._json(200, {'key': key} | tpublic(data))
        if self.path == '/api/clear':
            with LOCK:
                save(course, {'thread': None, 'messages': []})
            return self._json(200, {'messages': []})
        if self.path == '/api/grade':
            try:
                return self._json(200, grade(course, req))
            except Exception as e:
                return self._json(502, {'error': str(e)})
        if self.path != '/api/ask':
            return self._json(404, {'error': 'not found'})
        message = (req.get('message') or '').strip()
        if not message:
            return self._json(400, {'error': 'empty message'})
        ctx = req.get('ctx') or {}
        with LOCK:
            thread = load(course)['thread']
        label, page = ctx.get('label') or '?', ctx.get('page') or '?'
        where = f"[Viewing {label} - file {ctx.get('file') or '?'}, page {page} of {ctx.get('pages') or '?'}]"
        text = (ctx.get('text') or '').strip()
        prompt = (PREAMBLE.format(course=course) + '\n' if not thread else '') + where + '\n'
        if text:
            prompt += 'Extracted text of that page:\n<<<\n' + text[:6000] + '\n>>>\n'
        prompt += '\nStudent: ' + message
        image = None
        if (req.get('image') or '').startswith('data:image/'):
            image = CHATS / 'tmp' / f'{uuid.uuid4().hex}.jpg'
            image.parent.mkdir(parents=True, exist_ok=True)
            image.write_bytes(base64.b64decode(req['image'].split(',', 1)[1]))
        try:
            thread, answer = run_codex(course, thread, prompt, str(image) if image else None)
        except Exception as e:
            return self._json(502, {'error': str(e)})
        finally:
            if image:
                image.unlink(missing_ok=True)
        with LOCK:
            data = load(course)
            data['thread'] = thread
            data['messages'] += [
                {'role': 'user', 'text': message, 'label': label, 'page': page, 'ts': time.time()},
                {'role': 'assistant', 'text': answer, 'ts': time.time()},
            ]
            save(course, data)
        return self._json(200, public(data))


if __name__ == '__main__':
    ThreadingHTTPServer(('127.0.0.1', PORT), Handler).serve_forever()
