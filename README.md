# school

My study setup for a term of ECE courses, built with Codex. It turns a pile of course PDFs into:

- **Study sites** per course (`sites/ECE###/`): a Learn path (readings rendered inline, lecture videos, short lessons with checks), problems on paper with hidden solutions, MCQ **Grind**, spaced **Recall**, plus older drills (short answer with AI grading, drawing with AI vision grading, code templates).
- A **local Socratic tutor** (`tutor/`): learn a topic from the real lecture notes, then practise on fresh variants of past-exam questions one step at a time. Paste a photo of your work and it finds the mistake.
- **Workflow skills** (`skills/`) and an agent brief (`AGENTS.md`) so Codex can redo all of this for different courses.

Course PDFs, exams, assignments, chats and anything personal are **not** in this repo (see `.gitignore`). You bring your own.

## Replicate it for your courses

1. **Clone as your study folder** and install tools:
   ```sh
   git clone https://github.com/willzeng274/school.git && cd school
   brew install poppler node graphviz   # pdftotext, pdf rendering
   npm i -g @openai/codex vercel         # agent + deploys
   for s in skills/*; do ln -s "$PWD/$s" ~/.codex/skills/; done
   ```
2. **Open Codex in this folder** (it reads `AGENTS.md`) and say what you take, e.g.
   *"I'm taking MATH 239, CS 341 and ECE 222. Gather everything from LEARN, our Discord server and Crowdmark into course folders."*
   It follows `skills/study-setup`.
3. **Plan**: *"Read every past exam for each course, tell me what will be on the final, and make a plan to my exam dates."* (`skills/exam-strategy`)
4. **Sites**: *"Build a learn site for CS 341 with readings, videos and MCQs, deploy it to cs341.mydomain.dev."* (`skills/learn-site`, `skills/drill-site`). Engine: `engine/build.sh <n> deploy`.
5. **Tutor**: *"Set up the tutor for my courses."* Codex edits `tutor/catalog.py`, `tutor/topics.py` and `EXAM_STYLE`, then:
   ```sh
   python3 tutor/catalog.py && python3 tutor/topics.py && tutor/start.sh
   ```
   Open http://127.0.0.1:8763/tutor/tutor.html.

## Prompts that worked well

| Want | Say |
|---|---|
| Learn from zero | "I haven't learned X. Teach me step by step with visuals, then give me problems." |
| Not a wall of text | "Show me, don't tell me" / "draw it" / "render actual LaTeX" |
| Better practice | "Make it similar to the past exams but not identical; keep the originals as my test." |
| Fix bad questions | "These questions are too short / no context. Rewrite them with a real example and proper explanations." |
| Scope | "Is X on the exam? Check Piazza / the pinned messages." |
| Stay current | "Sync everything." |
| UI | "Make it minimal and smooth, mobile-friendly, not like a SaaS." |

## Why Study mode works this way

See [research/study-method.md](research/study-method.md): each rule (retrieval practice, spaced repetition, interleaving, feedback, distributed practice), the papers behind it, and what it doesn't cover.

## Layout

```
AGENTS.md        how the agent should work (read first)
skills/          study-setup, exam-strategy, learn-site, drill-site, socratic-tutor, socrates
engine/          site engine + content/<n>.js, learn<n>.js, prob<n>.js
sites/ECE###/    deployable static sites (built from engine/)
tutor/           local tutor server + UI + plan
tools/           LEARN fetcher (read-only, your own session)
courses/         small extras (ESBMC playground runner)
ECE###/          your course resources (gitignored)
.data/           scratch, chats, cookies, logs (gitignored)
```

Notes: the ECE 252 lecture notes/slides (Jeff Zarnett, openly licensed) are served by that site from `sites/ECE252/notes/`, which you fill from the course repo (`github.com/jzarnett/ece252`). Other courses' notes load from your laptop via the tutor server, so they never go public.
