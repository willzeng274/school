// Models served by codex-mixed-router (127.0.0.1:3468), reached through the Codex Responses API.
// pi-ai posts to `<baseUrl>/codex/responses`; server.ts forwards that path to the router's /v1/responses.
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { openAICodexResponsesApi } from "@earendil-works/pi-ai/api/openai-codex-responses.lazy";
import { createModels, createProvider } from "@earendil-works/pi-ai/models";

export const PROVIDER = "router";
export const ROUTER_BASE = "http://127.0.0.1:8765/router";
const CATALOG = join(homedir(), "Library/Application Support/codex-claude/models.json");
const CODEX_AUTH = join(homedir(), ".codex/auth.json");

type Entry = { slug: string; display_name?: string; visibility?: string; context_window?: number };

export function catalog(): { id: string; name: string }[] {
  const d = JSON.parse(readFileSync(CATALOG, "utf8")) as { models: Entry[] };
  return d.models.filter((m) => m.visibility === "list").map((m) => ({ id: m.slug, name: m.display_name ?? m.slug }));
}

export const WORK = /^(whop|fastwhop|poly|cursor)-/;

function model(id: string, name: string) {
  const claude = id.includes("claude");
  return {
    id, name, api: "openai-codex-responses" as const, provider: PROVIDER, baseUrl: ROUTER_BASE,
    reasoning: true, input: ["text", "image"] as ("text" | "image")[],
    // Subscription use: no per-token price. Token counts are still recorded.
    cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
    contextWindow: claude ? 200_000 : 272_000, maxTokens: 64_000,
    thinkingLevelMap: { off: "low", minimal: "low" } as never,
    inputLimits: { images: { resize: { maxWidth: 2000, maxHeight: 2000, maxBytes: 4_718_592, jpegQuality: 80 } } },
    type: "chat" as const,
  };
}

export function routerModels() {
  const models = createModels();
  models.setProvider(
    createProvider({
      id: PROVIDER,
      name: "Codex router",
      baseUrl: ROUTER_BASE,
      auth: {
        apiKey: {
          name: "Codex sign-in (~/.codex/auth.json)",
          // Read fresh every request: Codex refreshes this token on its own.
          resolve: async () => ({ auth: { apiKey: JSON.parse(readFileSync(CODEX_AUTH, "utf8")).tokens.access_token }, source: "~/.codex/auth.json" }),
        },
      },
      models: catalog().map((m) => model(m.id, m.name)),
      api: openAICodexResponsesApi(),
    } as never),
  );
  return models;
}
