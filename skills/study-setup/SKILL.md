---
name: study-setup
description: Gather and organize every resource for a term of courses (LEARN/D2L, Discord class server, Crowdmark, course git repos, Piazza/Ed, OneNote, Outlook, Downloads) into a clean per-course folder, and re-sync later. Use at the start of a term, when asked to "sync everything", or when a resource seems missing.
---

# Study setup and sync

## Folder contract
- `<COURSE>/` top-level = real resources only, named for humans:
  `Lecture Notes/`, `Tutorials/`, `Assignments/Assignment 6 - Analog Interfacing - Solutions.pdf`,
  `Past Finals/2025 Fall - Questions.pdf`, `Past Midterms/...`, `Home Assignments/...`.
- Scratch (JSON dumps, cookies, extracted text, venvs) → `.data/`. Nothing else.
- Never copy a classmate's notes into anything public. Course folders are gitignored.

## Sources and how to read them (read-only, using the student's own sessions)
| Source | Method |
|---|---|
| LEARN (D2L) | Open any LEARN page in the student's Chrome, take its cookies with CDP `Network.getCookies` into `.data/.learn-cookie` (mode 600), then call `/d2l/api/le/1.75/<orgUnit>/content/toc` and download topic URLs with curl. `tools/learn/toc.py` lists new files, `tools/learn/pull.py` maps them to clean names. Delete the cookie file after. |
| Discord class server | `tools/discord/discord_read.py` reads the student's **own** Discord desktop session (local keychain) and does GET-only calls scoped to one guild (`DISCORD_GUILD`). Pull pins per course channel, new messages since the last saved id, and attachments (needs a browser User-Agent). Never post. |
| Crowdmark | Open each assessment in Chrome and `Page.printToPDF` it (hide feedback first). Due dates come from the course page. |
| Course git repo (GitLab) | Download the archive zip with the browser session cookie, diff against the local copy, rsync in. |
| Piazza / Ed / Outlook | Read through the browser or Outlook skill; quote the exact post or email when answering "is X on the exam". |
| OneNote | Upload PDFs into the course's section through the browser when asked; keep names short. |
| Downloads | Look for recent course PDFs/screenshots and file them. |

Office files (pptx) → convert with `soffice --headless --convert-to pdf` so tools can read them.

## "Sync everything" checklist
1. Discord: new messages + pins per course channel; download new PDFs.
2. LEARN: TOC diff; download new notes, assignments, solutions, exams.
3. Crowdmark: print any new assignment.
4. Course repos: pull, ignore build outputs.
5. Downloads from the last few weeks.
6. Fix any links in study pages that pointed at moved files.
7. Report a table: course → what's new. Mention anything missing (e.g. "solutions not posted yet").
