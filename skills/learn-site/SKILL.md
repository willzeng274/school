---
name: learn-site
description: Build the "learn the content first" path for a course on its study site — units with readings (rendered PDF notes/slides), short lessons with checks, embedded lecture videos, problems on paper, Grind and Recall. Use when the student needs to learn a topic before practising, or asks to add notes/slides/videos to a unit.
---

# Learn site (engine)

Content lives in `engine/content/`:
- `<n>.js` → `window.POST = {course, key, scope, units:[{id, title, sub, steps:[html...], qs:[MCQ]}]}`
- `learn<n>.js` → richer lesson steps per unit id (replaces `steps`).
- `prob<n>.js` → `window.PROB.units[id] = {read, notes, pdfs, videos, probs, course, oe}` plus `extra` units.

Step helpers (in `engine/post.js`): ``h`...` `` (raw HTML/LaTeX), `walk(title,[steps])` (tap-to-reveal worked example), `check(q, options, answerIndex, why)`, `key(html)` (Remember card), `tbl(rows)`, `graph({nodes,edges})` (FSM/RAG diagrams), `code(src)`.

## Unit recipe
1. **Read**: what to note while reading, then the notes rendered inline (`pdfs: [[label, url, noCrop]]`), with Notes | Slides tabs when both exist. Openly licensed notes can be hosted on the site; copyrighted notes are served from the local tutor server (`http://127.0.0.1:8763/<COURSE>/...`, CORS for the site origin) so they never go public.
2. **Watch**: `videos: [[youtubeId, caption]]` (lazy click-to-play). Pick a respected lecture series and map lectures to units.
3. **Lesson** steps: intuition → definition/formula in the course's notation → tiny example → one check. Under ~230 words a step.
4. **Problems on paper**: exam-level, new, hidden solutions. Point to the matching course questions ("PS7 Q2, A6 Q13").
5. **Grind** (MCQs) and **Recall** prompts (`oe: [[prompt, answer]]`).

Tag content beyond the course with `<span class="xtra">beyond the course</span>`.
