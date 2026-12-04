# tutor-app

The Ask panel's backend: one durable tutor conversation per course (pi-durable on SQLite), shared by all your devices.

- Models: your Codex router (codex-mixed-router on 127.0.0.1:3468), so GPT and Claude run on your own subscriptions.
- Memory (after Kap): facts (`remember`), the working conversation with automatic compaction, and append-only history (`grep_history`). Each course tutor sees what you recently asked the others.
- Course files: read-only full-text PDF search, page text, and page images from your study folder (`config.ts`).
- Skill: Socratic tutor only (`~/.codex/skills/socrates/SKILL.md`).
- Per-message context goes in a `<system_reminder>` on the user message, so the system prompt stays cacheable.

Run: `bun install && bun run src/server.ts` (port 8765). Expose `/app/*` through your tunnel; keys come from the gateway's `keys.json`.
