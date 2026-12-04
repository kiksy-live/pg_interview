# Deployment guide

Date: 1 December 2026
Target: the two services in this repository, each on any platform that can run a Node
server (Vercel, Render, Fly.io, a VM, or `frontend/Dockerfile`). No database is required
for the core experience.

| Service | Folder | Runtime | Start |
| --- | --- | --- | --- |
| Front end | `frontend/` | Next.js 15 Node server | `npm start` (port 3000) |
| Back end | `backend/` | Express, esbuild bundle | `npm start` (port from `PORT`) |

The front end calls `/api/*`, which it proxies to `BACKEND_URL`. Set that variable on the
front end and the two halves can live on different platforms. The split Vercel + Render
walkthrough is in [`DEPLOYMENT-VERCEL-RENDER.md`](./DEPLOYMENT-VERCEL-RENDER.md).

---

## 1. Requirements

| Item | Value |
| --- | --- |
| Node | 20 LTS or newer (local development used Node 24) |
| Package manager | npm with the committed lockfiles in `frontend/` and `backend/` |
| Install | `npm run install:all` (or `npm ci` inside each folder) |
| Build | `npm run build` at the root, or `npm ci && npm run build` per folder |
| Start (front end) | `npm start` — Next.js server, port 3000 |
| Start (back end) | `npm start` — Express server on `PORT` (default 4000) |
| Health check | `GET /api/health` on the back end → `{ status: "ok", … }` |

## 2. Environment variables

Set these in the platform's environment settings. Never commit real values.

| Variable | Required | Purpose |
| --- | --- | --- |
| `GOOGLE_GENERATIVE_AI_API_KEY` | For AI features | Topic descriptions, MCQ explanations, viva. Without it those endpoints degrade; the rest of the app still runs. |
| `DATABASE_URL` | No | PostgreSQL for the Prisma models. Without it the app uses the JSON/file store and stays fully usable for study content. |
| `NEXT_PUBLIC_APP_URL` | Recommended (frontend) | Canonical origin, used for metadata/links. |
| `BACKEND_URL` | For the split deploy (frontend) | Origin of the Express API. Enables the `/api/*` proxy in `frontend/next.config.ts`. No trailing slash. |
| `PORT` | No (backend) | Port the API listens on. Render injects it. |
| `CACHE_TTL` | No | LLM cache lifetime in seconds (default 86400). |
| `LLM_MAX_OUTPUT_TOKENS` | No | Token budget per response (default 1024). |
| `RAG_TOP_K` | No | Chunks retrieved per query (default 4). |
| `NEXT_DIST_DIR` | No | Override the build output directory. |

Templates: `frontend/.env.example` and `backend/.env.example`. `.env`, `.env.local` and
`.env.*.local` are git-ignored.

`GOOGLE_GENERATIVE_AI_API_KEY`, `CACHE_TTL`, `LLM_MAX_OUTPUT_TOKENS` and `RAG_TOP_K` are
read by the back end; `NEXT_PUBLIC_APP_URL` and `BACKEND_URL` by the front end.

> Splitting the UI (Vercel) and the API (Render)? Use
> [`DEPLOYMENT-VERCEL-RENDER.md`](./DEPLOYMENT-VERCEL-RENDER.md) instead — it covers
> `vercel.json`, `render.yaml` and the `BACKEND_URL` `/api/*` proxy. The sections below
> deploy everything as one service.

## 3. Vercel (front end)

1. Import the repository and set **Root Directory = `frontend`**. The Next.js preset is
   detected; `frontend/vercel.json` pins `npm ci` + `npm run build`.
2. Leave **Include files outside the Root Directory in the Build Step** at its default — the
   app reads only files inside `frontend/`, including its own `shared/data/kb` copy.
3. Add `BACKEND_URL` (the deployed API origin) and `NEXT_PUBLIC_APP_URL` under Project →
   Settings → Environment Variables. Keep the Gemini key on the API service only.
4. Deploy, then verify `/api/health` (proxied), `/study`, `/library` and
   `/library/heart-dataset`.

The 7.6 MB whole-body GLB and 4.9 MB heart GLB are served as static assets; they are
cached for one day by the header rule in `next.config.ts`.

## 4. Docker

```bash
cd frontend
docker build -t pg-interview .
docker run --rm -p 3000:3000 -e BACKEND_URL=http://host.docker.internal:4000 pg-interview
```

The image runs the standard Next.js server (not `output: "standalone"`), so the full
`node_modules` and `.next` are present. `.dockerignore` excludes caches, docs and models
that are not needed for the build; `public/models` is required at runtime.

## 5. Database (optional)

```bash
cd backend
npm run db:push     # apply prisma/schema.prisma
npm run db:seed     # seed subjects, topics, videos, PYQs
```

The visual asset governance models (`MedicalAsset`, `AnatomicalStructure`,
`ClinicalReview`, `AssetSource`) validate but are not yet populated by a seed or admin UI.
The running app reads `data/assets/registry.ts` and `data/curriculum/inventory.ts`.

## 6. Pre-flight checks

```bash
npm run install:all
npm run lint
npm run typecheck
npm run build
npm test          # starts backend (:4101) + frontend (:3098) and smoke-tests both
```

All five must pass before promoting a deployment. `npm test` needs the build output from
the previous step; it does not build for you.

## 7. Production configuration already applied

- `poweredByHeader: false`.
- Security headers: `X-Content-Type-Options`, `X-Frame-Options: SAMEORIGIN`,
  `Referrer-Policy`, `Permissions-Policy`.
- Static model caching: `Cache-Control: public, max-age=86400` for `/models/*`.
- Health endpoint with no sensitive values.
- The unverified third-party Sketchfab embed was removed from the orthopaedics topic.
- AI routes return cached or static fallbacks when the API key is missing or rate-limited.

## 8. Known production limitations

| Limitation | Impact |
| --- | --- |
| AI API routes are unauthenticated | Anyone with the URL can spend the owner's Gemini quota. Add auth or a rate limiter before a public launch. |
| No user accounts or server-side progress | Bookmarks, notes and progress are browser-local only. |
| No clinical verification | Every medical visualisation is labelled as unreviewed. |
| Z-Anatomy mesh is CC BY-SA 4.0 | The mesh must remain attributed and share-alike; the app code is separate. Legal review is recommended before a paid launch. |
| 481 of 494 topics have no visual resource | Product completeness is partial; see `/library`. |
| No automated mesh/asset pipeline beyond GLB inspection | New organs need manual Blender preparation. |

## 9. Post-deploy verification

1. `GET /api/health` returns 200 with `status: "ok"`.
2. `/study` loads and the heart topic renders the parametric lab.
3. `/library` shows 19 subjects / 99 chapters / 494 topics, 12 live topics and 14 resources.
4. `/library/heart-dataset` loads the 4.9 MB GLB, selection highlights, isolate works,
   and the attribution block is visible.
5. No console errors; `/models/*` responses carry `model/gltf-binary` and the cache header.
