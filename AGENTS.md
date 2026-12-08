# Study workspace — agent brief

This repo is a student's study setup for a term of courses. The agent (Codex) gathers
course resources, builds per-course study sites, and runs a tutor for each course.
Read this file, then the relevant skill in `skills/` before doing a task.

## Layout

| Path | What | In git? |
|---|---|---|
| `ECE203/`, `ECE207/`, … | Real course resources: lecture notes, slides, past exams, assignments, tutorials. Neatly named, e.g. `Past Finals/2025 Fall - Questions.pdf`. | **No** (copyrighted / personal) |
| `sites/ECE###/` | Deployable static study site per course (Learn, Grind, Recall, Review). | Yes |
| `engine/` | Shared site engine + per-course content in `engine/content/`. `engine/build.sh 203 [deploy]`. | Yes |
| `tutor-app/` | The Ask panel's backend: one tutor per course with course-file search, memory and diagrams. | Yes |
| `research/` | Why Study mode works the way it does, with sources. | Yes |
| `labs/` | Lab code and answers. | Yes |
| `tools/` | Resource fetchers (LEARN). | Yes |
| `courses/` | Small per-course extras (e.g. ESBMC playground). | Yes |
| `skills/` | Workflow skills. Symlink into `~/.codex/skills/` (see README). | Yes |
| `.data/` | Scratch: chats, logs, cookies, scraped JSON, venvs. Never put working files anywhere else. | **No** |

## How this student wants you to work

These came from a whole term of prompting. Follow them by default.

**Talking**
- Casual, short, direct. Lead with the answer. Lists/tables over walls of text.
- When explaining a concept, **show it**: a worked example, a drawn diagram/SVG, an animation, rendered LaTeX. "Don't tell me in text" is a common ask.
- Explain intuition first ("how do I recognize this problem?"), then the formula, then a tiny example.
- If asked "is X on the exam", check the actual source (prof announcement, Piazza/Ed, Discord pins, outline) and cite it.
- Never send emails/messages. Draft only (e.g. an Outlook draft), the student sends.

**Files**
- Real resources go top-level in the course folder, organized and named cleanly. Scratch goes in `.data/`. No stray files.
- Never put someone else's notes or private files anywhere public.
- Keep past exams **held out** when the student asks: practise on new variants, not the originals.

**Doing**
- Use the student's real browser (Chrome extension / computer use) for LEARN, Crowdmark, OneNote, Outlook, Piazza, Ed, GitLab. Prefer raw API calls with the browser's session over clicking.
- Verify every UI change in a browser (desktop and mobile width) before saying it's done. Screenshot it.
- Deploy sites yourself (Vercel, custom subdomain). Old `*.vercel.app` aliases removed.
- "Sync everything" = Discord new messages + LEARN new files + Crowdmark + course git repo + Downloads, filed into the right folders, then report what's new.

**UI taste**
- Minimal and calm. Reading-first. Warm paper background, serif for reading, no SaaS cards/dashboards.
- Mobile-first for quizzes (thumb-reachable buttons, 1–4 keys + Enter on desktop).
- Tablet-friendly means: the student writes with an Apple Pencil on paper/iPad. Show the problem, hide the solution until asked.
- Render math with KaTeX and diagrams as SVG. Never leave raw `$...$` or ASCII art.
- Content beyond the course is flagged subtly (a small "beyond the course" pill), not deleted.

## Question types (see `skills/drill-site`)
MCQ (Grind) · Short answer with AI grading · Draw with AI vision grading · Type (code muscle memory) · Recall (spaced, open-ended) · Problems on paper (hidden worked solution) · Tutor variants (new problem modelled on a past-exam question).

## Course notes from the last term (examples of per-course strategy)
- Probability (203): procedural; hard part is picking the model. Learn → many problem-set/past-final variants.
- Signals (207): prof writes long multi-part "compute, state, discuss" questions; drill circuit→ODE, Laplace, z, Fourier.
- Logic/verification (208): ESBMC playground + invariant regions/obligations; past finals are ~70% of that.
- Embedded (224): tutorials with worked steps were the best resource; past finals have a fixed shape (serial/analog/bus/DMA + a design question).
- Systems programming (252): past exams + writing code by hand; templates and code-signature drills.
