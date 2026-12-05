// ai.wzeng.dev application layer: chats saved on this laptop, served to the study sites.
//   GET    /app/me                     who the key belongs to
//   GET    /app/models                 models this key may use
//   GET    /app/chats/:course          the saved chat
//   POST   /app/chats/:course          send {text, page?, images?, model?, fast?, effort?, tag?} -> SSE events
//   POST   /app/chats/:course/stop     stop the running answer
//   DELETE /app/chats/:course          clear the chat (the model starts fresh; history stays searchable)
//   POST   /router/codex/responses     internal: pi-ai's Codex path -> codex-mixed-router /v1/responses
import { BACKGROUND_CONTEXT as ctx } from "@earendil-works/chord/context";
import { lookup } from "./auth";
import { COURSES, PORT, course as findCourse } from "./config";
import { catalog, WORK } from "./models";
import { conversation, DEFAULT_MODEL, harness, messages, send } from "./harness";
import { state } from "./store";
import { grade } from "./grade";
import { warmCourse } from "./tools";

const ORIGIN = /^(https:\/\/([a-z0-9-]+\.)*wzeng\.dev|http:\/\/(127\.0\.0\.1|localhost)(:\d+)?)$/;
function cors(req: Request, h: Headers = new Headers()) {
  const o = req.headers.get("origin") ?? "";
  if (ORIGIN.test(o)) { h.set("Access-Control-Allow-Origin", o); h.set("Vary", "Origin"); h.set("Access-Control-Allow-Headers", "Authorization, Content-Type"); h.set("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS"); h.set("Access-Control-Max-Age", "600"); }
  return h;
}
const json = (req: Request, body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: cors(req, new Headers({ "Content-Type": "application/json", "Cache-Control": "no-store" })) });
const running = new Map<string, AbortController>();

Bun.serve({
  port: PORT, hostname: "127.0.0.1", idleTimeout: 255,
  async fetch(req) {
    const url = new URL(req.url), path = url.pathname.replace(/\/+$/, "");
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });

    if (path === "/router/codex/responses") {
      if (req.headers.get("cf-connecting-ip")) return new Response("not found", { status: 404 }); // never reachable from outside
      const h = new Headers(req.headers); h.delete("host"); h.delete("origin");
      return fetch("http://127.0.0.1:3468/v1/responses", { method: "POST", headers: h, body: req.body, duplex: "half" } as RequestInit);
    }
    if (path === "/app/health") return json(req, { ok: true });
    if (!path.startsWith("/app/")) return json(req, { error: "not found" }, 404);

    const who = lookup(req.headers.get("authorization"));
    if (!who) return json(req, { error: "invalid API key" }, 401);
    if (path === "/app/me") return json(req, { name: who.name, owner: who.owner, scope: who.scope, courses: COURSES.map((c) => c.id) });
    if (path === "/app/models") {
      const list = catalog().filter((m) => who.scope === "all" || !WORK.test(m.id));
      return json(req, { default: DEFAULT_MODEL, models: list.map((m) => ({ ...m, fast: /^gpt-/.test(m.id) })) });
    }
    if (path === "/app/grade" && req.method === "POST") {
      let b: any; try { b = await req.json(); } catch { return json(req, { error: "bad json" }, 400); }
      try { const r = await grade(b); console.log(`${new Date().toISOString()} grade ${who.keyId} ${b.course} ${r.model} ${r.verdict} ${r.ms}ms`); return json(req, r); }
      catch (e) { return json(req, { error: String((e as Error).message).slice(0, 200) }, 502); }
    }
    if (path === "/app/state") {
      if (req.method === "GET") {
        const items: Record<string, { v: string | null; t: number }> = {};
        for (const r of state.all(who.owner)) items[r.key] = { v: r.value, t: r.t };
        return json(req, { items });
      }
      if (req.method === "POST") {
        let b: any; try { b = await req.json(); } catch { return json(req, { error: "bad json" }, 400); }
        if (!b || typeof b.items !== "object") return json(req, { error: "items required" }, 400);
        return json(req, { stored: state.put(who.owner, b.items) });
      }
    }
    const m = /^\/app\/chats\/([^/]+)(\/stop)?$/.exec(path);
    const c = m && findCourse(decodeURIComponent(m[1]!));
    if (!m || !c) return json(req, { error: "unknown course" }, 404);
    const runKey = `${who.owner}:${c.id}`;

    if (req.method === "GET") {
      const conv = await conversation(who.owner, c);
      return json(req, { course: c.id, messages: await messages(conv), busy: running.has(runKey) });
    }
    if (req.method === "DELETE") {
      const conv = await conversation(who.owner, c);
      await conv.abort(ctx).catch(() => {});
      await conv.reset(undefined, ctx);
      return json(req, { ok: true });
    }
    if (m[2]) {
      const conv = await conversation(who.owner, c);
      running.get(runKey)?.abort();
      await conv.abort(ctx).catch(() => {});
      return json(req, { ok: true });
    }
    if (req.method !== "POST") return json(req, { error: "method" }, 405);
    let body: any; try { body = await req.json(); } catch { return json(req, { error: "bad json" }, 400); }
    if (typeof body?.text !== "string" || (!body.text.trim() && !body.images?.length)) return json(req, { error: "text required" }, 400);
    if (running.has(runKey)) return json(req, { error: "already answering in this course" }, 409);

    const ac = new AbortController(); running.set(runKey, ac);
    const enc = new TextEncoder(), t0 = Date.now();
    const stream = new ReadableStream({
      async start(ctrl) {
        const out = (o: unknown) => { try { ctrl.enqueue(enc.encode(`data: ${JSON.stringify(o)}\n\n`)); } catch {} };
        const ping = setInterval(() => { try { ctrl.enqueue(enc.encode(": ping\n\n")); } catch {} }, 15000);
        try {
          for await (const ev of send(who.owner, who.scope, c, body)) { out(ev); if (ac.signal.aborted) break; }
        } catch (e) { out({ t: "error", error: String((e as Error).message ?? e).slice(0, 300) }); }
        clearInterval(ping); running.delete(runKey);
        console.log(`${new Date().toISOString()} ${who.keyId} ${c.id} ${body.model ?? DEFAULT_MODEL} ${((Date.now() - t0) / 1000).toFixed(1)}s`);
        try { ctrl.close(); } catch {}
      },
      cancel() { /* the answer keeps going and is saved; the page reloads it */ },
    });
    return new Response(stream, { headers: cors(req, new Headers({ "Content-Type": "text/event-stream", "Cache-Control": "no-store", "X-Accel-Buffering": "no" })) });
  },
});
console.log(`tutor app on http://127.0.0.1:${PORT}`);
// Index course PDFs in the background so the first search is fast.
setTimeout(() => { for (const c of COURSES) { try { warmCourse(c); } catch {} } }, 2000);
