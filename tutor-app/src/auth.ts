// Same keys as the OpenAI-compatible gateway: ~/.ai-proxy/key (admin) and ~/.ai-proxy/keys.json (sha256 hashes).
import { createHash, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { HOME } from "./config";

export type Caller = { keyId: string; name: string; scope: "personal" | "all"; owner: string };

const eq = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const now = () => {
  const d = new Date(), p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

export function lookup(header: string | null): Caller | null {
  if (!header?.startsWith("Bearer ")) return null;
  const token = header.slice(7).trim();
  const admin = readFileSync(join(HOME, "key"), "utf8").trim();
  if (eq(token, admin)) return { keyId: "admin", name: "admin", scope: "all", owner: "william" };
  const m = /^wz_([a-z0-9]{6})_[\w-]{20,}$/.exec(token);
  if (!m) return null;
  let keys: Record<string, any> = {};
  try { keys = JSON.parse(readFileSync(join(HOME, "keys.json"), "utf8")); } catch { return null; }
  const rec = keys[m[1]!];
  if (!rec || rec.revoked) return null;
  if (!eq(createHash("sha256").update(token).digest("hex"), rec.hash)) return null;
  if (rec.expires && rec.expires < now()) return null;
  // Chats and memory belong to a person, so every device's key sees the same ones.
  return { keyId: m[1]!, name: rec.name, scope: rec.scope, owner: rec.owner ?? "william" };
}
