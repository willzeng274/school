---
name: drill-site
description: Build or extend a per-course quiz/drill website (MCQ grind, short answer with AI grading, drawing with AI vision grading, code typing, recall) with saved progress, and deploy it. Use when asked for MCQs, practice questions, a quiz site, "more questions", or fixing bad questions.
---

# Drill site

Sites live in `sites/<COURSE>/`; the shared engine in `engine/`. Deploy with `engine/build.sh <n> deploy` (Vercel, custom subdomain like `ece224.example.dev`).

## Question types and how to write each

**MCQ (Grind)** — `{q, o:[4 options], a: index, w: explanation}`.
- Short enough to read on a phone; solvable in under a minute ("mental-mathable" when asked).
- Test understanding, not wording: scenario → which model/recipe/behaviour. Never "change the numbers" filler.
- Every question needs real context. No "pmf has unknown c, first move?" — give the actual pmf.
- Distractors are the real mistakes students make. The explanation **teaches** (why right, why the trap is wrong), with a worked line or a small SVG.
- Cover every exam topic; tag each with its unit. Out-of-scope items are tagged subtly, not removed.

**Short answer** — question + reference answer/rubric. Graded by the local tutor server `POST /api/grade` (strict-TA prompt, returns score/verdict/feedback). On the public site, fall back to "compare with the reference".

**Draw** — canvas + reference diagram (SVG) + rubric. Graded by AI vision through `/api/grade` with the canvas PNG. Always show the actual reference diagram with an explanation, never just text.

**Type** — code muscle memory. Plain "monkeytype the whole file" was not effective; prefer short fill-in templates: signatures, parameter order, types, init + `memset`, error handling, cleanup order. Few, high-yield items.

**Recall** — open-ended prompts with spaced repetition (1, 3, 7, 16, 35 days). The student answers first, then reveals; "Got it" / "Not yet".

**Problems on paper** — exam-level, new (not copied) problems with a hidden worked solution in `<details>`.

## Must-haves
- KaTeX rendering, SVG figures. Check that `<` inside math is escaped (`\lt`).
- localStorage progress, a **Reset** button, and a short **copy code** to move progress phone → laptop.
- Mobile layout first; keyboard shortcuts on desktop (1–4, Enter).
- Verify in a browser at desktop and 390px width before deploying.
