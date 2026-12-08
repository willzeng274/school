// The durable tutor harness: one pi-durable conversation per (person, course), on SQLite.
import { BACKGROUND_CONTEXT as ctx } from "@earendil-works/chord/context";
import { createHash } from "node:crypto";
import { join } from "node:path";
import {
  createRegistry, defineExtension, GenerationTask, Harness, hook, LiveDoc, section, type Conversation, type EntryRecord,
} from "@earendil-works/pi-durable";
import { openNodeSqliteStorage } from "@earendil-works/pi-durable/storage/sqlite/node";
import { COURSES, DATA, course as findCourse, type Course } from "./config";
import { routerModels, PROVIDER, WORK } from "./models";
import { ASSISTANT, CONTEXT, CORE, DIAGRAMS, IDENTITY, MATH, MEMORY, SAFETY, SKILLS, SYLLABUS, TEACHING, TOOLS } from "./prompt";
import { appendHistory, convs, facts } from "./store";
import { TutorTools } from "./tools";

const courseOf = (conversationId: any): Course | undefined => {
  const row = convs.byConv(conversationId);
  return row ? findCourse(row.course) : undefined;
};

/* Fast mode is a per-request choice; it is applied to the provider body of that conversation's requests. */
const fast = new Map<number, boolean>();

const Tutor = defineExtension({
  name: "tutor",
  sections: [
    section("identity", (i) => { const c = courseOf(i.conversationId); return c ? IDENTITY(c, convs.byConv(i.conversationId)?.owner) : undefined; }, { tag: false }),
    section("syllabus", (i) => { const c = courseOf(i.conversationId); return c ? SYLLABUS(c) : undefined; }, { tag: false }),
    section("core", () => CORE, { tag: false }),
    section("assistant", () => ASSISTANT, { tag: false }),
    section("teaching", () => TEACHING, { tag: false }),
    section("context", () => CONTEXT, { tag: false }),
    section("math", () => MATH, { tag: false }),
    section("diagrams", () => DIAGRAMS, { tag: false }),
    section("memory", () => MEMORY, { tag: false }),
    section("tools", () => TOOLS, { tag: false }),
    section("skills", () => SKILLS, { tag: false }),
    section("safety", () => SAFETY, { tag: false }),
  ],
  hooks: [
    hook(GenerationTask, {
      beforeProviderRequest: (req, api) => {
        if (typeof req.payload !== "object" || req.payload === null) return undefined;
        // Cursor's SDK rejects an output-token cap, so drop it for cursor-* models.
        if (/^cursor-/.test(req.model.id)) { const { max_output_tokens: _, ...rest } = req.payload as Record<string, unknown>; return { payload: rest }; }
        if (!fast.get(api.conversationId) || !/^gpt-/.test(req.model.id)) return undefined;
        return { payload: { ...(req.payload as object), service_tier: "priority" } };
      },
    }),
  ],
});

const registry = createRegistry();
registry.install(TutorTools);
registry.install(Tutor);

export const harness = await Harness.open(await openNodeSqliteStorage(join(DATA, "harness.sqlite")), {
  models: routerModels(),
  registry,
  identity: { attribution: null },
  onReport: (r) => console.error("[harness]", r.kind, (r as any).reason ?? "", String((r as any).error ?? "").slice(0, 300)),
  settings: {
    retry: { maxRetries: 2 },
    compaction: { enabled: true, reserveTokens: 16384, keepRecentTokens: 24000, backgroundTokens: 32768 },
    afterFailedRun: "continue",
  },
}, ctx);
harness.resume();

export const DEFAULT_MODEL = "gpt-6.2-astra";

export async function conversation(owner: string, c: Course): Promise<Conversation> {
  const row = convs.get(owner, c.id);
  if (row) { const conv = await harness.conversation(Number(row.conv) as never, ctx); if (conv) return conv; }
  const conv = await harness.createConversation({
    ownership: { kind: "ownerless" },
    agent: { model: { provider: PROVIDER, modelId: DEFAULT_MODEL }, thinkingLevel: "medium" },
  }, ctx);
  convs.put(owner, c.id, conv.id);
  return conv;
}

/* ---------- per-message context: Kap's <system_reminder> ---------- */
export type Page = { title?: string; url?: string; text?: string; pdf?: { file: string; page: number; pages: number; text?: string }; selection?: string };

function torontoNow() {
  return new Date().toLocaleString("en-CA", { timeZone: "America/Toronto", weekday: "short", year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}
function reminder(owner: string, c: Course, conv: Conversation, page: Page | undefined) {
  const parts = [`# currentTime\n${torontoNow()} (Toronto)`];
  if (page) {
    const body = [page.text ?? "", page.pdf?.text ?? ""].join("\n");
    const hash = createHash("sha1").update((page.url ?? "") + body).digest("hex").slice(0, 16);
    const same = convs.byConv(conv.id)?.page_hash === hash;
    convs.setPage(conv.id, hash);
    let p = `# page\n${c.id} site · ${page.title ?? "?"}${page.url ? ` (${page.url})` : ""}`;
    if (page.pdf) p += `\nPDF in view: ${page.pdf.file}, page ${page.pdf.page} of ${page.pdf.pages}`;
    if (same) p += "\n(page unchanged since his previous message)";
    else {
      if (page.text) p += `\n<page_text>\n${page.text.slice(0, 7000)}\n</page_text>`;
      if (page.pdf?.text) p += `\n<pdf_page_text>\n${page.pdf.text.slice(0, 4500)}\n</pdf_page_text>`;
    }
    if (page.selection) p += `\n<highlighted>\n${page.selection.slice(0, 4000)}\n</highlighted>\n(his question is about the highlighted text)`;
    parts.push(p);
  }
  const mem = facts.list(owner);
  if (mem.length) parts.push(`<memory>\n${mem.map((f) => `- ${f.key}: ${f.value}`).join("\n")}\n</memory>`);
  return `<system_reminder>\n${parts.join("\n\n")}\n</system_reminder>`;
}

/* ---------- reading a conversation for the UI ---------- */
export type UiMessage = { id: number; role: "user" | "assistant" | "note"; text: string; tag?: string; images?: number; tools?: string[]; quote?: string };
function assistantText(e: EntryRecord) {
  const m = e.model?.[0] as any;
  if (!m || m.role !== "assistant") return { text: "", tools: [] as string[] };
  return {
    text: (m.content ?? []).filter((b: any) => b.type === "text").map((b: any) => b.text).join(""),
    tools: (m.content ?? []).filter((b: any) => b.type === "toolCall").map((b: any) => b.name),
  };
}
export async function messages(conv: Conversation, limit = 200): Promise<UiMessage[]> {
  const page = await conv.entries({ order: "descending" }, limit, undefined, ctx);
  const out: UiMessage[] = [];
  for (const e of [...page.items].reverse()) {
    if (e.kind === "tutor.user") { const d = e.data as any; out.push({ id: e.id as number, role: "user", text: d.text, tag: d.tag, images: d.images, quote: d.quote ?? undefined }); }
    else if (e.kind === "pi.assistant") {
      const { text, tools } = assistantText(e), last = out.at(-1);
      if (last?.role === "assistant") { if (text) last.text += (last.text ? "\n\n" : "") + text; last.tools!.push(...tools); }
      else if (text || tools.length) out.push({ id: e.id as number, role: "assistant", text, tools });
    } else if (e.kind === "pi.compaction") out.push({ id: e.id as number, role: "note", text: "Earlier messages summarized" });
  }
  return out;
}

/* ---------- one exchange, streamed ---------- */
export type SendInput = { text: string; page?: Page; images?: string[]; model?: string; fast?: boolean; effort?: string; tag?: string; editOf?: number; quote?: string };

/** Edit an earlier message: continue from a fork made just before it, so everything after it is forgotten.
    The old branch stays in storage and in grep_history. */
export async function forkBefore(owner: string, c: Course, entryId: number): Promise<Conversation> {
  const conv = await conversation(owner, c);
  const page = await conv.entries({ order: "descending", maxEntryId: (entryId - 1) as never }, 1, undefined, ctx);
  const target = await conv.entries({ order: "descending", maxEntryId: entryId as never, minEntryId: entryId as never }, 1, undefined, ctx);
  if (!target.items[0] || target.items[0].kind !== "tutor.user") throw new Error("that message can't be edited");
  const prev = page.items[0];
  const fork = prev
    ? await conv.fork(prev.id, { ownership: { kind: "ownerless" } }, ctx)
    : await harness.createConversation({ ownership: { kind: "ownerless" }, agent: { model: { provider: PROVIDER, modelId: DEFAULT_MODEL }, thinkingLevel: "medium" } }, ctx);
  convs.put(owner, c.id, fork.id);
  return fork;
}
export type Ev = { t: "delta"; text: string } | { t: "tool"; name: string; status: string } | { t: "final"; text: string; model: string } | { t: "error"; error: string };

export async function* send(owner: string, scope: "personal" | "all", c: Course, input: SendInput): AsyncGenerator<Ev> {
  const conv = typeof input.editOf === "number" ? await forkBefore(owner, c, input.editOf) : await conversation(owner, c);
  let modelId = input.model ?? DEFAULT_MODEL;
  if (scope !== "all" && WORK.test(modelId)) modelId = DEFAULT_MODEL;
  const agent = await conv.agent(ctx);
  const thinking = (["low", "medium", "high", "xhigh"].includes(input.effort ?? "") ? input.effort : "medium") as never;
  if (agent.model?.modelId !== modelId || agent.thinkingLevel !== thinking) await conv.configure({ model: { provider: PROVIDER, modelId }, thinkingLevel: thinking }, ctx);
  fast.set(conv.id, input.fast !== false);

  const content: any[] = [{ type: "text", text: `${reminder(owner, c, conv, input.page)}\n\n${input.text}` }];
  for (const url of input.images ?? []) {
    const m = /^data:(image\/(?:png|jpe?g|webp|gif));base64,(.+)$/s.exec(url);
    if (m) content.push({ type: "image", mimeType: m[1], data: m[2] });
  }
  appendHistory(owner, c.dir, { role: "user", text: input.text, tag: input.tag });

  const live = (await harness.watchDoc(LiveDoc, conv.id, ctx))!;
  const queue: Ev[] = []; let wake: (() => void) | null = null;
  const push = (e: Ev) => { queue.push(e); wake?.(); };
  let printed = "", genKey = "", carried = false;
  const toolSeen = new Map<string, string>();
  live.start(async (call) => {
    if (call.kind !== "value" || !call.value) return;
    const v = call.value, msg = v.generation?.message as any;
    if (msg) {
      const key = `${v.generation!.attempt}:${msg.timestamp ?? ""}`;
      const txt = (msg.content ?? []).filter((b: any) => b.type === "text").map((b: any) => b.text).join("");
      if (key !== genKey) { genKey = key; if (printed) carried = true; printed = ""; }
      if (txt.length > printed.length && txt.startsWith(printed)) {
        const d = txt.slice(printed.length); printed = txt;
        push({ t: "delta", text: (carried ? "\n\n" : "") + d }); carried = false;
      }
    }
    for (const s of v.tools ?? []) if (toolSeen.get(s.callId) !== s.status) { toolSeen.set(s.callId, s.status); push({ t: "tool", name: s.name, status: s.status }); }
  });

  const sub = await conv.submit({ type: "input", content, entry: { kind: "tutor.user", data: { text: input.text, tag: input.tag ?? null, images: input.images?.length ?? 0, quote: input.quote ?? null } } }, ctx);
  let done = false;
  const settled = sub.wait(ctx).then((s) => { done = true; wake?.(); return s; });
  while (!done || queue.length) {
    if (queue.length) { yield queue.shift()!; continue; }
    await new Promise<void>((r) => { wake = r; }); wake = null;
  }
  await live.stop();
  const s = await settled;
  if (s.status === "done") {
    const all = await messages(conv, 40), last = all.at(-1);
    const finalText = last?.role === "assistant" ? last.text : "";
    appendHistory(owner, c.dir, { role: "assistant", text: finalText });
    yield { t: "final", text: finalText, model: modelId, messages: all } as Ev;
  } else {
    yield { t: "error", error: String((s as any).detail ?? (s as any).reason ?? "no answer") };
  }
}
