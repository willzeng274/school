---
name: socratic-tutor
description: Run and extend the local Socratic tutor (learn a topic from the lecture notes, then practise on fresh variants of past-exam questions, step by step, with photo grading). Use when the student wants to be walked through problems, wants practice "similar but not identical" to past exams, or needs the tutor set up for new courses.
---

# Socratic tutor

`tutor/start.sh` → http://127.0.0.1:8763/tutor/tutor.html. Backend: `tutor/server.py` (calls the Codex CLI `codex exec`, read-only sandbox, working directory = the course folder so it can `pdftotext` the real notes and solutions).

## Per-course setup
1. `tutor/catalog.py` — list every practice document with its official solution, in priority order (past finals → problem sets → tutorials → midterms). Run it to write `catalog.json`.
2. `tutor/topics.py` — the learning path: topics grouped Before/After the midterm, each pointing at lecture-note files (and page ranges for one big slide deck). Run it to write `topics.json`.
3. `EXAM_STYLE` in `server.py` — one line per course describing how its exams are written.
4. Install the Socratic rules: `skills/socrates` (from github.com/bevibing/socrates-skill), loaded into the coaching prompt.

## Behaviour contract
- **Learn**: map of 3–6 ideas, then one idea at a time (intuition, notes' formula, tiny example, one check question). Ends with a cheat card.
- **Practice**: find a real past-exam question on the topic, then write a NEW problem testing the same skill (new story, every number, names, part order; same structure and marks). Solve it privately; never show the original. Warm-up / Exam / Harder levels.
- **Coaching**: ask for one step at a time; on a wrong step point at the exact mistake with a question; after two misses show that step; full solution only on request. Accept photos of handwritten work. End with Recipe / Trap / Try next.
- Chats persist per topic in `.data/chats/`.
