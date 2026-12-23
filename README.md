# OpenComOS

**A personal Company OS** — a left-panel workspace where a team of AI agents runs your company: group-chat collaboration, GitHub operations, business launch planning, and a full audit trail of everything they do.

> Built for the TechEx Global London hackathon. All original UI/UX, branding, and architecture. The agent runtime is powered by [OpenBot](https://github.com/openbot-hub/openbot) as an external engine — no agent logic is duplicated here.

## Architecture

```
┌──────────────────────────────────────────────┐
│  OpenComOS (Next.js, left-panel shell)       │
│  - Overview dashboard (editorial serif UI)   │
│  - Multi-agent group chat                    │
│  - GitHub panel (REST API: list, create,     │
│    browse repositories)                      │
│  - Business launch workspace (real LLM       │
│    research → domains, stack, hosting,       │
│    checklist, phases)                        │
│  - Audit log viewer (JSONL, append-only)     │
│  - Settings (honest config status)           │
└──────────────────┬───────────────────────────┘
                   │ MCP (JSON-RPC) / HTTP
┌──────────────────▼───────────────────────────┐
│  OpenBot runtime (Docker container)          │
│  multi-agent sessions, provider connectors   │
└──────────────────────────────────────────────┘
```

- **OpenComOS app** — original Next.js 15 + Tailwind 4 + TypeScript code in this repo (Apache-2.0).
- **OpenBot engine** — vendored as a git submodule at `vendor/openbot` (PolyForm Noncommercial 1.0.0 — its `LICENSE` and `NOTICE` files are preserved untouched inside the submodule; do not remove them).
- The bridge (`lib/openbot.ts`) speaks MCP JSON-RPC to the OpenBot runtime. When the runtime is not configured, the app degrades honestly: API routes return `503` with setup instructions instead of faking responses.
- GitHub integration (`lib/github.ts`) uses one server-side `GITHUB_TOKEN`; it never reaches the browser.

## Quickstart

```bash
# 1. Pull the OpenBot engine (one-time)
./scripts/setup-openbot.sh

# 2. Configure
cp .env.example .env
# edit .env: set OPENBOT_MCP_URL / OPENBOT_API_KEY (or OPENBOT_CHAT_URL),
# your provider keys, and GITHUB_TOKEN for the GitHub panel

# 3. Run locally
npm install
npm run dev

# or run the full stack in Docker (web + openbot)
docker compose --profile agents up --build
```

Open http://localhost:3000

## Routes

| Route | Purpose |
|---|---|
| `/` | Overview — live status of agents, GitHub, plans, audit |
| `/agents` | Multi-agent group chat (real OpenBot bridge) |
| `/github` | Connect GitHub: list, create and browse repositories |
| `/business` | Launch workspace: describe an idea, get research, domains, stack, hosting, checklist |
| `/audit` | Live append-only audit trail of every action |
| `/settings` | Configuration status — only what is really set, no mocks |
| `GET /api/health` | Healthcheck endpoint (used by Docker) |
| `GET /api/agents` | Agent roster + OpenBot connectivity status |
| `POST /api/chat` | Send a message to the agent team |
| `GET /api/audit` | Read the audit log (newest first) |
| `GET /api/github/status` | GitHub connection status |
| `GET/POST /api/github/repos` | List / create repositories |
| `GET /api/github/tree` | Browse a repository tree |
| `GET/POST /api/business` | List / generate business launch plans |

## Environment

See `.env.example`. Required for real agent runs: `OPENBOT_MCP_URL` (+ `OPENBOT_API_KEY` if auth is enabled) or an OpenAI-compatible `OPENBOT_CHAT_URL`. For the GitHub panel: `GITHUB_TOKEN` (fine-grained, repo scope). LLM provider credentials belong to the OpenBot runtime, not this app.

## Safety boundaries

- No live payments: any wallet/billing feature is test-mode only and requires explicit human approval.
- No shell execution on the host; any code execution happens in an isolated container only.
- Secrets are never committed; `.env` is git-ignored.

## Licenses

- OpenComOS original code: Apache License 2.0 (see `LICENSE`).
- OpenBot engine: PolyForm Noncommercial 1.0.0 — permitted for hackathon/personal use; commercial use requires a license from `licenses@openbot.run` (see `vendor/openbot/LICENSE` after setup).
- Fonts: Newsreader + Inter via `next/font` — self-hosted at build time, SIL Open Font License.
