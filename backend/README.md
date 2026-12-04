# Backend — Express API (`backend/`)

The API half of the NEET-PG / INI-CET study platform. Deployed on **Render**
(Root Directory: `backend`, health check `/api/health`). It is self-contained: its own
`package.json`, lockfile and copy of the knowledge base, and no import reaching outside
this folder.

## Stack

| Layer | Choice |
| --- | --- |
| Runtime | Node.js 20+ (Render pins 22.11.0) |
| Framework | Express 4 |
| Language | TypeScript, bundled by esbuild to `dist/server.js` (CJS) |
| AI | Google Gemini (`gemini-2.5-flash`, `gemini-embedding-001`) with deterministic fallbacks |
| Data | Knowledge base compiled into the bundle; Postgres/Prisma optional and unused at runtime |

## Layout

```
src/
  server.ts          middleware chain, routers, startup validation, shutdown
  routes/            health, topics, videos, pyq, describe, mcq, viva, embed
  middleware/        cors, rateLimit, validate, logger
  llm/               describe, mcqExplain, viva (Gemini + offline fallbacks)
  rag/               cache, embed, retrieve (JSON vector store, fingerprint-invalidated)
prisma/              optional PostgreSQL schema, push/seed/studio scripts
shared/data/kb/      identical copy of the front-end knowledge base (see check:kb)
tests/api.test.mjs   HTTP test suite (node:test, no extra dependencies)
```

## Scripts

```bash
npm ci
npm run dev       # tsx watch src/server.ts  (needs .env.local)
npm run build     # esbuild -> dist/server.js
npm start         # node dist/server.js
npm run typecheck # tsc --noEmit
npm test          # builds, then runs tests/api.test.mjs on a spare port
npm run db:push   # optional Postgres schema push
npm run db:seed   # optional knowledge-base seed
```

## Environment

Copy `.env.example` to `.env.local` for local development. On Render, set the same names
in the service's Environment tab.

| Variable | Required | Purpose |
| --- | --- | --- |
| `PORT` | no (Render injects) | Listen port, default 4000. Binds `0.0.0.0`. |
| `GOOGLE_GENERATIVE_AI_API_KEY` | for AI features | Without it, `/describe`, `/mcq/explain` and `/viva` answer from static/deterministic fallbacks and `/health` reports `llm.degraded: true`. |
| `CORS_ORIGINS` | only for direct browser calls | Comma-separated allowlist. Unset in production means no cross-origin browser access. Wildcards are rejected. |
| `DATABASE_URL` | no | Optional Postgres connection for the Prisma schema. Never required at runtime. |
| `CACHE_TTL` | no | LLM cache TTL in seconds (default 86400). |
| `LLM_MAX_OUTPUT_TOKENS` | no | Max tokens per generated response (default 1024). |
| `RAG_TOP_K` | no | Chunks per retrieval (default 4). |

Never commit `.env` / `.env.local`; `dist/`, `node_modules/` and `.cache/` are ignored.

## API

Full reference: [`../docs/API.md`](../docs/API.md).

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/health`, `/health` | Real dependency state; 503 if the knowledge base is broken. Not rate limited. |
| GET | `/api/topics` | `?subjectId=`, `?topicId=` |
| GET | `/api/videos` | `?topicId=`, `?subjectId=`, `?q=` |
| GET | `/api/pyq` | `?subjectId=`, `?topicId=`, `?exam=`, `?year=`, `?q=` |
| GET | `/api/describe` | `?topicId=` (LLM, cached) |
| GET | `/api/mcq/explain` | `?questionId=&selectedOptionId=` |
| POST | `/api/viva` | `{ topicId, action: "start" \| "continue", history?, studentAnswer? }` |
| POST | `/api/embed` | `{ query, subjectId?, topicId?, topK? }` |

Every response carries `X-Request-Id` (echoed back in error bodies) and one JSON log line is
written per request with method, path, status and duration — never the body, query values or
secrets.

## Operational behaviour

- **Startup validation.** The process exits non-zero if the compiled knowledge base does not
  hold 19 subjects with topics, instead of serving 200s from an empty API.
- **Rate limits.** 120 req/min per IP on read routes, 20 req/min per IP on LLM routes. In
  memory, per instance.
- **Graceful shutdown.** `SIGTERM`/`SIGINT` stops accepting connections, drains in-flight
  requests and exits; a 10 s timer forces exit if a socket hangs.
- **CORS.** Allowlist only, credentials enabled, `OPTIONS` preflight answered for allowed
  origins. No wildcard path exists in the code.
- **Body limit.** 64 kB, so a caller cannot push a large prompt into a Gemini request.

## Deployment (Render)

`render.yaml` at the repository root already declares the service:

- Root Directory: `backend`
- Build: `npm ci --include=dev && npm run build`
- Start: `npm start`
- Health check: `/api/health`

The backend must be deployed before the front end, because Vercel compiles `BACKEND_URL`
into its build. See [`../frontend/docs/DEPLOYMENT-VERCEL-RENDER.md`](../frontend/docs/DEPLOYMENT-VERCEL-RENDER.md).

## Limits worth knowing

- The rate limiter and LLM cache are per instance and in-memory / `cwd/.cache`. Render's
  disk is ephemeral, so caches reset on redeploy. Regenerating them is free (deterministic
  fallbacks) but costs latency.
- No user accounts: the API is read-mostly and stateless, and nothing is written per user.
- `prisma/` is present for future persistence work; the running server does not query it.
