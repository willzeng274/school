---
name: socratic-tutor
description: Run and extend the local Socratic tutor (learn a topic from the lecture notes, then practise on fresh variants of past-exam questions, step by step, with photo grading). Use when the student wants to be walked through problems, wants practice "similar but not identical" to past exams, or needs the tutor set up for new courses.
---

# Socratic tutor

The tutor is the **Ask** panel on every course site, backed by `tutor-app/` (one durable conversation per course; see `tutor-app/README.md`). It can search and read the course's PDFs, see the page the student is on, draw diagrams, and grade photos of handwritten work.

## Per-course setup
1. Add the course to `COURSES` in `tutor-app/src/config.ts` (id, folder, exam date).
2. Run `engine/build-syllabus.mjs` so the tutor gets the course map (units, files, past midterms, the instructor's notes about the final).
3. Socratic rules come from `skills/socrates` (github.com/bevibing/socrates-skill), loaded with the `load_skill` tool.

## Behaviour contract
- **Learn**: map of 3–6 ideas, then one idea at a time (intuition, notes' formula, tiny example, one check question). Ends with a cheat card.
- **Practice**: find a real past-exam question on the topic, then write a NEW problem testing the same skill (new story, every number, names, part order; same structure and marks). Solve it privately; never show the original. Warm-up / Exam / Harder levels.
- **Coaching**: ask for one step at a time; on a wrong step point at the exact mistake with a question; after two misses show that step; full solution only on request. Accept photos of handwritten work. End with Recipe / Trap / Try next.
- Chats persist per course in the tutor-app database and sync across devices.
