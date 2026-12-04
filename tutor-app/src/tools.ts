// Tutor tools. Memory and history follow Kap's three tiers; course files are read-only.
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { extname, join, relative, resolve, sep } from "node:path";
import { defineExtension, defineTool } from "@earendil-works/pi-durable";
import { int, obj, opt, str } from "@earendil-works/pi-schema";
import { COURSES, DATA, SOCRATES, STUDY, course as findCourse, type Course } from "./config";
import { convs, facts, historyDir } from "./store";

const text = (t: string, isError = false) => ({ output: [{ type: "text" as const, text: t }], isError });
const RG = Bun.which("rg") ?? "/opt/homebrew/bin/rg";

function who(conversationId: any) {
  const row = convs.byConv(conversationId);
  if (!row) throw new Error("unknown conversation");
  return { owner: row.owner, course: findCourse(row.course)! };
}
function pickCourse(name: string | undefined, fallback: Course): Course {
  if (!name) return fallback;
  const c = findCourse(name.toUpperCase().startsWith("ECE") ? name.toUpperCase().replace(/^ECE\s*/, "ECE ") : `ECE ${name}`);
  if (!c) throw new Error(`unknown course ${name}; use one of ${COURSES.map((x) => x.id).join(", ")}`);
  return c;
}

/* ---------- Tier 1: facts ---------- */
const remember = defineTool({
  name: "remember",
  description: "Save a durable fact about William with a short key/value (shared by all his course tutors). Extend related facts without losing useful details; revise changed parts and avoid overlap. Empty value deletes.",
  parameters: obj({ key: str({ description: "Short key, e.g. weak_topic:bayes, prefers, finished:ece252_l14" }), value: str({ description: "Terse value. Empty deletes." }) }),
  execute: async (args, api) => {
    const { owner } = who(api.conversationId);
    if (args.value === "") { facts.remove(owner, args.key); return text(`removed ${args.key}`); }
    facts.set(owner, args.key, args.value);
    return text(`stored ${args.key}`);
  },
});
const recall = defineTool({
  name: "recall_facts",
  description: "List everything remembered about William (the reminder already shows these; use when you need to double-check).",
  parameters: obj({}),
  execute: async (_a, api) => {
    const rows = facts.list(who(api.conversationId).owner);
    return text(rows.length ? rows.map((r) => `- ${r.key}: ${r.value}`).join("\n") : "nothing stored yet");
  },
});

/* ---------- Tier 3: cold history, every course ---------- */
const grepHistory = defineTool({
  name: "grep_history",
  description: "Search William's older messages with a ripgrep regex. Plain keywords work; prefix (?i) for case-insensitive. course: this course (default), another one (e.g. \"252\"), or \"all\".",
  parameters: obj({ pattern: str(), course: opt(str()), maxResults: opt(int({ minimum: 1, maximum: 60 })) }),
  execute: async (args, api) => {
    const { owner, course } = who(api.conversationId);
    const dirs = args.course === "all" ? COURSES.map((c) => historyDir(owner, c.dir)) : [historyDir(owner, pickCourse(args.course, course).dir)];
    const live = dirs.filter(existsSync);
    if (!live.length) return text("no history yet");
    const p = Bun.spawnSync([RG, "-n", "--no-heading", "-m", "200", args.pattern, ...live]);
    const lines = p.stdout.toString().split("\n").filter(Boolean).slice(0, args.maxResults ?? 20).map((l) => {
      const at = l.indexOf("{"), file = l.slice(0, at).replace(join(DATA, "history", owner) + sep, "");
      try { const r = JSON.parse(l.slice(at)); return `${file.split(sep)[0]} ${r.t.slice(0, 16)} ${r.role}: ${String(r.text).replace(/\s+/g, " ").slice(0, 300)}`; } catch { return l.slice(0, 300); }
    });
    return text(lines.length ? lines.join("\n") : "no matches");
  },
});
export function recentChat(owner: string, c: Course, n: number) {
  const dir = historyDir(owner, c.dir);
  if (!existsSync(dir)) return [] as { t: string; role: string; text: string; tag?: string }[];
  const files = readdirSync(dir).filter((f) => f.endsWith(".jsonl")).sort();
  const rows: any[] = [];
  for (let i = files.length - 1; i >= 0 && rows.length < n; i--) {
    const lines = readFileSync(join(dir, files[i]!), "utf8").trim().split("\n").filter(Boolean);
    for (let j = lines.length - 1; j >= 0 && rows.length < n; j--) { try { rows.unshift(JSON.parse(lines[j]!)); } catch {} }
  }
  return rows;
}
const readCourseChat = defineTool({
  name: "read_course_chat",
  description: "Read the recent conversation William had with another course's tutor (or this one), newest last.",
  parameters: obj({ course: str({ description: "e.g. 203, ECE 252" }), messages: opt(int({ minimum: 1, maximum: 40 })) }),
  execute: async (args, api) => {
    const { owner, course } = who(api.conversationId);
    const c = pickCourse(args.course, course);
    const rows = recentChat(owner, c, args.messages ?? 12);
    return text(rows.length ? rows.map((r) => `[${r.t.slice(0, 16)}${r.tag ? " · " + r.tag : ""}] ${r.role === "user" ? "William" : "Tutor"}: ${String(r.text).slice(0, 1200)}`).join("\n\n") : `no ${c.id} conversation yet`);
  },
});

/* ---------- course files (read-only) ---------- */
const TEXT_EXT = new Set([".txt", ".md", ".c", ".h", ".py", ".tex", ".csv", ".s", ".v", ".sv", ".json", ".yaml", ".yml"]);
function courseRoot(c: Course) { return join(STUDY, c.dir); }
function safePath(c: Course, p: string) {
  const root = courseRoot(c), full = resolve(root, p.replace(/^\/+/, ""));
  if (full !== root && !full.startsWith(root + sep)) throw new Error("path is outside the course folder");
  if (!existsSync(full)) throw new Error(`not found: ${p}`);
  return full;
}
function walk(dir: string, out: string[] = []) {
  for (const name of readdirSync(dir)) {
    if (name.startsWith(".") || name === "node_modules") continue;
    const full = join(dir, name), s = statSync(full);
    if (s.isDirectory()) walk(full, out); else out.push(full);
  }
  return out;
}
/** PDF text per page, cached by mtime under data/text. */
function pdfPages(full: string): string[] {
  const key = full.replace(STUDY, "").replace(/[^\w.-]+/g, "_");
  const cache = join(DATA, "text", key + ".json"), m = statSync(full).mtimeMs;
  if (existsSync(cache)) { try { const c = JSON.parse(readFileSync(cache, "utf8")); if (c.m === m) return c.pages; } catch {} }
  const p = Bun.spawnSync(["pdftotext", "-layout", "-enc", "UTF-8", full, "-"]);
  const pages = p.stdout.toString().split("\f").map((s) => s.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim());
  if (pages.length && !pages.at(-1)) pages.pop();
  mkdirSync(join(DATA, "text"), { recursive: true });
  writeFileSync(cache, JSON.stringify({ m, pages }));
  return pages;
}
export function warmCourse(c: Course) { for (const f of walk(courseRoot(c))) if (extname(f).toLowerCase() === ".pdf") { try { pdfPages(f); } catch {} } }

const listFiles = defineTool({
  name: "list_course_files",
  description: "List files in a course folder (lecture notes, slides, problem sets, past exams, solutions). course defaults to this one; path is a subfolder.",
  parameters: obj({ course: opt(str()), path: opt(str()) }),
  execute: async (args, api) => {
    const c = pickCourse(args.course, who(api.conversationId).course);
    const dir = args.path ? safePath(c, args.path) : courseRoot(c);
    const files = walk(dir).map((f) => relative(courseRoot(c), f)).filter((f) => !/\.(html|ics|jpg|png|zip)$/i.test(f) || /\.jpg$/i.test(f));
    return text(`${c.id}/${args.path ?? ""} (${files.length} files)\n` + files.slice(0, 400).join("\n"));
  },
});
const searchFiles = defineTool({
  name: "search_course_files",
  description: "Full-text search over a course's PDFs and text files, page-accurate. query is a case-insensitive regex or plain words. Returns file, page and a snippet. course defaults to this one; \"all\" searches every course.",
  parameters: obj({ query: str(), course: opt(str()), maxResults: opt(int({ minimum: 1, maximum: 50 })) }),
  execute: async (args, api) => {
    const me = who(api.conversationId).course;
    const cs = args.course === "all" ? COURSES : [pickCourse(args.course, me)];
    let re: RegExp; try { re = new RegExp(args.query, "i"); } catch { re = new RegExp(args.query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"); }
    const hits: string[] = [], max = args.maxResults ?? 20;
    for (const c of cs) {
      for (const f of walk(courseRoot(c))) {
        if (hits.length >= max) break;
        const ext = extname(f).toLowerCase(), rel = `${c.dir}/${relative(courseRoot(c), f)}`;
        const pages = ext === ".pdf" ? pdfPages(f) : TEXT_EXT.has(ext) && statSync(f).size < 400_000 ? [readFileSync(f, "utf8")] : null;
        if (!pages) continue;
        pages.forEach((pg, i) => {
          if (hits.length >= max) return;
          const m = re.exec(pg); if (!m) return;
          const s = Math.max(0, m.index - 140), snip = pg.slice(s, m.index + 220).replace(/\s+/g, " ");
          hits.push(`${rel}${ext === ".pdf" ? ` p${i + 1}` : ""}: …${snip}…`);
        });
      }
    }
    return text(hits.length ? hits.join("\n") : "no matches");
  },
});
const readFile = defineTool({
  name: "read_course_file",
  description: "Read a course file. PDFs: text of pages from..to (max 10 pages per call). Text files: lines. path is relative to the course folder (as returned by list/search; a leading ECE### folder is fine).",
  parameters: obj({ path: str(), course: opt(str()), from: opt(int({ minimum: 1 })), to: opt(int({ minimum: 1 })) }),
  execute: async (args, api) => {
    let p = args.path, cname = args.course;
    const lead = /^(ECE\d{3})\//.exec(p); if (lead) { cname = lead[1]; p = p.slice(lead[0].length); }
    const c = pickCourse(cname, who(api.conversationId).course), full = safePath(c, p);
    if (extname(full).toLowerCase() === ".pdf") {
      const pages = pdfPages(full), from = args.from ?? 1, to = Math.min(args.to ?? from + 2, from + 9, pages.length);
      const body = pages.slice(from - 1, to).map((t, i) => `--- page ${from + i} of ${pages.length} ---\n${t}`).join("\n\n");
      return text((body || "(no text layer on these pages; use view_pdf_page)").slice(0, 60_000));
    }
    const lines = readFileSync(full, "utf8").split("\n"), from = args.from ?? 1, to = Math.min(args.to ?? from + 299, lines.length);
    return text(`${p} lines ${from}-${to} of ${lines.length}\n` + lines.slice(from - 1, to).join("\n"));
  },
});
const viewPage = defineTool({
  name: "view_pdf_page",
  description: "See one PDF page as an image: diagrams, circuits, timing diagrams, tables, handwriting, anything the text layer loses.",
  parameters: obj({ path: str(), page: int({ minimum: 1 }), course: opt(str()) }),
  execute: async (args, api) => {
    let p = args.path, cname = args.course;
    const lead = /^(ECE\d{3})\//.exec(p); if (lead) { cname = lead[1]; p = p.slice(lead[0].length); }
    const c = pickCourse(cname, who(api.conversationId).course), full = safePath(c, p);
    const out = join(DATA, "tmp"); mkdirSync(out, { recursive: true });
    const base = join(out, `pg-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    const r = Bun.spawnSync(["pdftoppm", "-png", "-r", "110", "-singlefile", "-f", String(args.page), "-l", String(args.page), full, base]);
    if (!existsSync(base + ".png")) return text(`could not render page: ${r.stderr.toString().slice(0, 200)}`, true);
    const data = readFileSync(base + ".png").toString("base64");
    Bun.spawnSync(["rm", "-f", base + ".png"]);
    return { output: [{ type: "text" as const, text: `${p} page ${args.page}` }, { type: "image" as const, data, mimeType: "image/png" }] };
  },
});

/* ---------- skills: only the Socratic tutor ---------- */
const loadSkill = defineTool({
  name: "load_skill",
  description: "Load an installed skill's instructions. Only installed skill: socratic-tutor.",
  parameters: obj({ id: str() }),
  execute: async (args) => {
    if (!/socrat/i.test(args.id)) return text("not installed. the only skill is socratic-tutor", true);
    return text(readFileSync(SOCRATES, "utf8").replace(/^---[\s\S]*?---\s*/, ""));
  },
});

export const TutorTools = defineExtension({
  name: "tutor-tools",
  tools: [remember, recall, grepHistory, readCourseChat, listFiles, searchFiles, readFile, viewPage, loadSkill],
});
