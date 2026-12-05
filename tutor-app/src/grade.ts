// One-shot answer judging for the study sites: text answers, photos of paper work, and canvas drawings.
// A single Responses call through the Codex router, priority tier, with a strict JSON reply.
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { course as findCourse } from "./config";

const ROUTER = "http://127.0.0.1:3468/v1/responses";
const AUTH = join(homedir(), ".codex/auth.json");
export const GRADE_MODEL = { text: "gpt-6.2-sol", image: "gpt-6.2-astra" };

const STYLE: Record<string, string> = {
  "ECE 252": "Zarnett's ECE 252 (Systems Programming and Concurrency): C with pthreads, semaphores, sockets, shared memory, processes, synchronization patterns, deadlock (Banker's, detection), select/poll, cURL multi, AIO.",
  "ECE 208": "Aagaard's ECE 208 (Logic and Computation): CNF/Tseitin, SAT, conservative extension, model checking, Kripke structures and FSMs, loop invariants, ESBMC assertions.",
  "ECE 203": "ECE 203 Probability: counting, conditioning and Bayes, joint distributions over regions, transformations, covariance, conditional expectation, MGFs, limit theorems.",
  "ECE 207": "Oleg's ECE 207 Signals and Systems: Laplace, ZIR/ZSR, transfer functions, stability, block diagrams, frequency response, z-transform, Fourier series and transform.",
  "ECE 224": "Bishop's ECE 224 Embedded Microprocessor Systems: parallel I/O and synchronization, interrupts, timing, serial (encodings, UART, USB), DAC/ADC, buses, arbitration, DMA, design questions.",
};

const SYSTEM = (course: string) => `You are a strict but fair TA marking one exam practice answer for ${STYLE[course] ?? course}.
Grade only from the question, the reference answer and the student's work. Accept equivalent notation, algebraically equivalent forms, different but valid methods, and correct answers with different variable names. Do not reward length or restating the question.

How to judge:
1. Work out what a full-marks answer must contain from the reference (the key results, steps or structural elements). For multi-part questions, judge each part.
2. Check the student's work against each element. A correct final value with no supporting work is fine unless the question asks to show work or the reference requires a derivation.
3. If the work is an image (a photo of paper or a canvas drawing), first read it carefully: transcribe the relevant handwriting, labels and numbers, and for diagrams identify every component and connection (circuit elements and wiring, timing-diagram edges and their order, state machines' states, transitions and labels, block diagrams, graphs and axes, tables). Judge content, not neatness. If something is genuinely unreadable, say which part, and do not guess in the student's favour.
4. Score 0-100: correct = all essential elements right (minor slips allowed, score >= 85); partial = right approach with a real error or a missing part; incorrect = wrong approach, wrong answer, or blank/off-topic.

Reply with ONLY one JSON object, no code fences:
{"score": <0-100>, "verdict": "correct" | "partial" | "incorrect", "feedback": "<2-4 short sentences: what is right, the exact mistake (quote the line or describe the part of the drawing), and how to fix it>", "missing": ["<short name of each essential element that is missing or wrong>"]}
Use LaTeX with $...$ for any math in feedback.`;

export type GradeReq = { course?: string; question?: string; rubric?: string; answer?: string; image?: string; images?: string[] };
export type GradeRes = { score: number | null; verdict: "correct" | "partial" | "incorrect"; feedback: string; missing?: string[]; model: string; ms: number };

const strip = (s: string) => s.replace(/<(script|style)[\s\S]*?<\/\1>/gi, "").replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|li|tr|h\d)>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/\n{3,}/g, "\n\n").trim();

export async function grade(req: GradeReq): Promise<GradeRes> {
  const t0 = Date.now();
  const c = findCourse(req.course ?? "")?.id ?? req.course ?? "ECE";
  const imgs = [...(req.images ?? []), ...(req.image ? [req.image] : [])].filter((u) => /^data:image\/(png|jpe?g|webp|gif);base64,/.test(u)).slice(0, 4);
  const answer = (req.answer ?? "").trim();
  if (!answer && !imgs.length) return { score: 0, verdict: "incorrect", feedback: "No answer given.", model: "", ms: 0 };
  const model = imgs.length ? GRADE_MODEL.image : GRADE_MODEL.text;
  const text = `Question:\n<<<\n${strip(req.question ?? "").slice(0, 6000)}\n>>>\n\nReference answer / marking rubric:\n<<<\n${strip(req.rubric ?? "").slice(0, 8000)}\n>>>\n\n` +
    (imgs.length ? `The student's work is in the attached image${imgs.length > 1 ? "s" : ""}.${answer ? `\nStudent's typed note:\n<<<\n${answer.slice(0, 3000)}\n>>>` : ""}` : `Student answer:\n<<<\n${answer.slice(0, 6000)}\n>>>`);
  const tok = JSON.parse(readFileSync(AUTH, "utf8")).tokens;
  const body = {
    model, instructions: SYSTEM(c), stream: true, store: false, service_tier: "priority",
    reasoning: { effort: imgs.length ? "medium" : "low" },
    input: [{ role: "user", content: [{ type: "input_text", text }, ...imgs.map((u) => ({ type: "input_image", image_url: u }))] }],
  };
  const r = await fetch(ROUTER, { method: "POST", headers: { Authorization: "Bearer " + tok.access_token, "chatgpt-account-id": tok.account_id, "Content-Type": "application/json", Accept: "text/event-stream" }, body: JSON.stringify(body) });
  if (!r.ok || !r.body) throw new Error(`grader ${r.status}`);
  let out = "", buf = "";
  const dec = new TextDecoder();
  for await (const chunk of r.body as any) {
    buf += dec.decode(chunk, { stream: true });
    let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!line.startsWith("data:")) continue;
      try {
        const ev = JSON.parse(line.slice(5));
        if (ev.type === "response.output_text.delta") out += ev.delta;
        if (ev.type === "response.failed" || ev.type === "error") throw new Error(ev.response?.error?.message ?? ev.error?.message ?? "grader failed");
      } catch (e) { if ((e as Error).message?.startsWith("grader") || (e as Error).message?.includes("fail")) throw e; }
    }
  }
  const m = /\{[\s\S]*\}/.exec(out);
  let j: any = null; try { j = m ? JSON.parse(m[0]) : null; } catch {}
  const ms = Date.now() - t0;
  if (!j) return { score: null, verdict: "partial", feedback: out.trim().slice(0, 1500), model, ms };
  const v = ["correct", "partial", "incorrect"].includes(j.verdict) ? j.verdict : "partial";
  return { score: typeof j.score === "number" ? Math.round(j.score) : null, verdict: v, feedback: String(j.feedback ?? ""), missing: Array.isArray(j.missing) ? j.missing.slice(0, 8).map(String) : [], model, ms };
}
