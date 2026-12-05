// App state next to the harness: which conversation is whose, Tier 1 facts, Tier 3 cold history.
import { Database } from "bun:sqlite";
import { appendFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { DATA } from "./config";

mkdirSync(DATA, { recursive: true });
const db = new Database(join(DATA, "app.db"), { create: true });
db.exec("PRAGMA journal_mode = WAL;");
db.exec(`
CREATE TABLE IF NOT EXISTS convs (owner TEXT, course TEXT, conv TEXT, page_hash TEXT, PRIMARY KEY(owner, course));
CREATE TABLE IF NOT EXISTS state (owner TEXT, key TEXT, value TEXT, t INTEGER, PRIMARY KEY(owner, key));
CREATE TABLE IF NOT EXISTS facts (owner TEXT, key TEXT, value TEXT, updated_at INTEGER, PRIMARY KEY(owner, key));
`);

export type ConvRow = { owner: string; course: string; conv: number; page_hash: string | null };
export const convs = {
  get: (owner: string, course: string) => db.query<ConvRow, [string, string]>("SELECT * FROM convs WHERE owner=? AND course=?").get(owner, course),
  byConv: (conv: any) => db.query<ConvRow, [number]>("SELECT * FROM convs WHERE conv=?").get(Number(conv)),
  all: (owner: string) => db.query<ConvRow, [string]>("SELECT * FROM convs WHERE owner=?").all(owner),
  put: (owner: string, course: string, conv: any) => db.run("INSERT OR REPLACE INTO convs(owner,course,conv,page_hash) VALUES (?,?,?,NULL)", [owner, course, Number(conv)]),
  setPage: (conv: any, hash: string | null) => db.run("UPDATE convs SET page_hash=? WHERE conv=?", [hash, Number(conv)]),
};

export const facts = {
  list: (owner: string) => db.query<{ key: string; value: string }, [string]>("SELECT key, value FROM facts WHERE owner=? ORDER BY key").all(owner),
  set: (owner: string, key: string, value: string) => db.run("INSERT OR REPLACE INTO facts(owner,key,value,updated_at) VALUES (?,?,?,?)", [owner, key, value, Date.now()]),
  remove: (owner: string, key: string) => db.run("DELETE FROM facts WHERE owner=? AND key=?", [owner, key]),
};

/** Tier 3: append-only monthly JSONL per owner and course, searched by grep_history. */
export function historyDir(owner: string, courseDir: string) { return join(DATA, "history", owner, courseDir); }
export function appendHistory(owner: string, courseDir: string, row: { role: string; text: string; tag?: string }) {
  const dir = historyDir(owner, courseDir);
  mkdirSync(dir, { recursive: true });
  const month = new Date().toISOString().slice(0, 7);
  appendFileSync(join(dir, `${month}.jsonl`), JSON.stringify({ t: new Date().toISOString(), ...row }) + "\n");
}

/* Browser progress synced between devices: per key, the newest write wins. value NULL = deleted. */
export const state = {
  all: (owner: string) => db.query<{ key: string; value: string | null; t: number }, [string]>("SELECT key, value, t FROM state WHERE owner=?").all(owner),
  put: (owner: string, items: Record<string, { v: string | null; t: number }>) => {
    const get = db.query<{ t: number }, [string, string]>("SELECT t FROM state WHERE owner=? AND key=?");
    const up = db.query("INSERT OR REPLACE INTO state(owner,key,value,t) VALUES (?,?,?,?)");
    let n = 0;
    db.transaction(() => {
      for (const [k, it] of Object.entries(items)) {
        if (typeof it?.t !== "number" || (it.v !== null && typeof it.v !== "string")) continue;
        const cur = get.get(owner, k);
        if (!cur || it.t > cur.t) { up.run(owner, k, it.v, it.t); n++; }
      }
    })();
    return n;
  },
};
