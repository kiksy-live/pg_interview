# Running the frontend and the backend separately

The repository holds two independent services. Each folder has its own `package.json`,
lockfile and copy of the knowledge base, and neither reads anything outside itself — so you
can run, test or move either folder on its own.

| Folder | Service | Dev URL | Stack |
| --- | --- | --- | --- |
| `backend/` | Express API (`/api/*`) | http://127.0.0.1:4000 | Node, TypeScript, esbuild |
| `frontend/` | Next.js UI | http://127.0.0.1:3000 | Next.js 15, React 19 |

**Requirements:** Node 20.9 or newer (`node -v`), npm 10 or newer (`npm -v`). Ports 4000
and 3000 free.

---

## 1. Backend only

```bash
cd backend
npm ci                                  # installs from backend/package-lock.json
cp .env.example .env.local              # optional: add GOOGLE_GENERATIVE_AI_API_KEY
npm run dev                             # tsx watch → http://127.0.0.1:4000
```

Nothing from `frontend/` is needed, and no database is required — the API serves its
knowledge base from `backend/shared/data/kb/`.

Prove it is alive:

```bash
curl -s http://127.0.0.1:4000/api/health
curl -s "http://127.0.0.1:4000/api/topics" | head -c 300
```

| Endpoint | What it returns |
| --- | --- |
| `GET /api/health` | `status`, service name, whether the LLM key is configured |
| `GET /api/topics` | 19 subjects with their topics (`?topicId=` for one) |
| `GET /api/videos` | verified videos (`?topicId=` or free-text `?q=` search) |
| `GET /api/pyq` | question bank (`?subjectId=`, `?topicId=`, `?q=`) |
| `GET /api/describe` | topic summary, key points, clinical pearls |
| `GET /api/mcq/explain` | right/wrong answer diagnostics |
| `POST /api/viva` | viva examiner turn |
| `POST /api/embed` | RAG retrieval |

Production mode (what Render runs):

```bash
npm run build        # esbuild → dist/server.js
npm start            # node dist/server.js, honours PORT
PORT=4100 npm start  # different port
```

---

## 2. Frontend only

```bash
cd frontend
npm ci                                  # installs from frontend/package-lock.json
cp .env.example .env.local              # then set BACKEND_URL, see below
npm run dev                             # next dev --turbopack → http://127.0.0.1:3000
```

`frontend/.env.local` must point at the API, because the UI calls `/api/*` and Next proxies
it server-side:

```
BACKEND_URL=http://127.0.0.1:4000
```

Without `BACKEND_URL` the UI still renders every page, but `/api/*` has no target: AI
features and the API-backed panels fail while static content keeps working.

Production mode (what Vercel runs):

```bash
npm run build
BACKEND_URL=http://127.0.0.1:4000 npm start
```

`BACKEND_URL` is **resolved during `next build`** and baked into `.next`, so changing the API
origin means rebuilding. `npm run build` first deletes `.next` (`prebuild`), so stale output
never survives a rebuild. `next start` fails with "Could not find a production build" until
`npm run build` has run once.

---

## 3. Both at once (two terminals)

```bash
# terminal 1
cd backend && npm run dev      # http://127.0.0.1:4000

# terminal 2
cd frontend && npm run dev     # http://127.0.0.1:3000
```

Then open http://127.0.0.1:3000. Requests to `/api/*` leave the browser same-origin, and the
Next server forwards them to `BACKEND_URL`; there is no CORS setup and no public API URL.

Optional shortcuts from the repository root (they only delegate into the folders):

```bash
npm run dev:backend
npm run dev:frontend
npm run install:all         # npm ci in both folders
```

---

## 4. Environment variables per service

Backend (`backend/.env.local` for development, the Render dashboard in production):

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4000` | Listen port |
| `GOOGLE_GENERATIVE_AI_API_KEY` | — | Gemini calls; without it the AI routes return static fallbacks |
| `DATABASE_URL` | — | Optional; the runtime does not require a database |
| `CACHE_TTL` | `86400` | LLM cache lifetime (seconds) |
| `LLM_MAX_OUTPUT_TOKENS` | `1024` | Token budget per response |
| `RAG_TOP_K` | `4` | Chunks retrieved per query |

Frontend (`frontend/.env.local` for development, the Vercel dashboard in production):

| Variable | Default | Purpose |
| --- | --- | --- |
| `BACKEND_URL` | — | API origin for the `/api/*` proxy. No trailing slash. Build-time. |
| `NEXT_PUBLIC_APP_URL` | — | Canonical origin for metadata |
| `NEXT_DIST_DIR` | `.next` / `.next-dev` | Override the build output directory |

Never put `BACKEND_URL` on the API service, and never put the Gemini key in the frontend:
a `NEXT_PUBLIC_*` value ships to the browser.

---

## 5. Checks you can run per folder

```bash
cd backend
npx tsc --noEmit            # typecheck
npm run build               # bundle to dist/server.js
npm run db:seed:check       # validate the KB → Prisma mapping (no database needed)

cd frontend
npx tsc --noEmit            # typecheck
npm run lint                # ESLint
npm run build               # production build
```

Both services together (needs both build outputs first):

```bash
npm test                    # from the repository root: boots the built API and UI,
                            # exercises every page and /api/* route, then exits
```

`npm test` first runs `npm run check:kb`. The two folders each carry a copy of the knowledge
base (`shared/data/kb`), and that check fails when the copies differ in content or when a
file exists on only one side. It needs both folders present, so it is a repository-level
guard, not something either service depends on at build time.

---

## 6. Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| `/api/*` returns 500 or `ECONNREFUSED` | The API is not running, or `BACKEND_URL` was missing when `frontend/.next` was built. Start the API, set the variable, rebuild. |
| UI works but AI panels do nothing | `GOOGLE_GENERATIVE_AI_API_KEY` is unset on the API — those routes fall back to static text. |
| `Could not find a production build` | Run `npm run build` in `frontend/` before `npm start`. |
| `EADDRINUSE` | `PORT=4100 npm run dev` (backend); `npm run dev -- -p 3001` (frontend). |
| `npm ci` fails with a lockfile error | Run it inside `frontend/` or `backend/`, not at the repository root. |
| Stale behaviour after changing config | Rebuild: `prebuild` clears `.next`; the backend bundle must be rebuilt too (`npm run build`). |

---

## 7. Each folder is portable

Because nothing points above its own folder, a copy builds elsewhere:

```bash
cp -r frontend /tmp/app-ui && cd /tmp/app-ui && npm ci && npm run build
cp -r backend  /tmp/app-api && cd /tmp/app-api && npm ci && npm run build
```

That is the property Vercel and Render rely on: point each platform at its folder and it
builds without its sibling present.
