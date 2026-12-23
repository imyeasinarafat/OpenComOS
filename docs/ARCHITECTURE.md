# OpenComOS Architecture

## Layers

1. **Company OS shell** (`app/`, `components/`, `lib/`) — original code, Apache-2.0.
   - Editorial serif design system: Newsreader for headings/brand, Inter for body. Both self-hosted at build time via `next/font` (no runtime CDN calls, no licensing risk).
   - Server-side API routes are the only place that talks to the agent runtime. The browser never touches OpenBot directly.

2. **Bridge** (`lib/openbot.ts`) — MCP JSON-RPC client + optional OpenAI-compatible chat adapter.
   - `OPENBOT_MCP_URL` → JSON-RPC `tools/list` / `tools/call`.
   - `OPENBOT_CHAT_URL` → `/v1/chat/completions` style endpoint with the roster injected as a system prompt (group-chat framing).
   - Every request and reply is written to the audit log before the response is returned.

3. **Agent runtime** (`vendor/openbot`, git submodule) — OpenBot, unchanged.
   - Runs as its own container (`docker compose --profile agents`).
   - Holds all LLM provider credentials in its own config volume; OpenComOS never sees provider keys.

4. **Audit trail** (`lib/audit.ts`, `data/audit.jsonl`) — append-only JSONL, volume-persisted, exposed read-only at `GET /api/audit`. Every chat request, reply, and error is recorded with a timestamp and actor.

## Honest degradation

When the runtime is not configured, `/api/chat` returns **503** with setup instructions and `/api/agents` reports `status: "disconnected"`. There are no mocked agent responses anywhere in this codebase.

## Roadmap (post-MVP, gated on approval)

- Code editor + GitHub PR flow (real GitHub API; execution in an isolated sandbox container only)
- Wallet ledger with Stripe **test mode** + human approval gates
- Read-only customer support widget (draft replies, no public write path)
