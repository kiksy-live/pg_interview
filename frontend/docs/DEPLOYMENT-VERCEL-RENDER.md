# Split deployment: Vercel (front end) + Render (back end)

Date: 1 December 2026

Two separate services, one repository:

```
browser ──▶ Vercel    frontend/  Next.js UI, static assets, CDN
              │
              └─ /api/:path* proxied by next.config.ts (BACKEND_URL)
                        │
                        ▼
                  Render   backend/   Express API, Gemini calls, cache
```

| Half | Platform | Folder | Config file | Serves |
| --- | --- | --- | --- | --- |
| Front end | Vercel | `frontend/` | `frontend/vercel.json` | `/`, `/study`, `/pyq`, `/viva`, `/library`, `/library/heart-dataset`, `/models/*` |
| Back end | Render | `backend/` | `render.yaml` (repo root) | `/api/health`, `/api/topics`, `/api/videos`, `/api/pyq`, `/api/describe`, `/api/mcq/explain`, `/api/viva`, `/api/embed` |
| Knowledge base | both | `frontend/shared/data/kb/`, `backend/shared/data/kb/` | — | Identical copies of the syllabus, video and PYQ files, one per folder |

Each folder carries its own copy of `shared/data/kb/` (7 files: `subjects.ts`, `videos.ts`,
`pyqs.ts`, `diagrams.ts`, `spineAnatomy.ts`, `structureRegistry.ts`, `visualizations.ts`)
and reads nothing outside itself. The front end imports its copy through the
`@pg/shared/*` path alias in `frontend/tsconfig.json`; the back end imports its copy
relatively, and esbuild inlines it into `backend/dist/server.js` at build time. The two
copies are byte-identical, so a curriculum change means editing both files. Neither service
reads the content over the network at runtime.

Because Vercel proxies `/api/*` server-side, the browser still makes same-origin requests.
No CORS configuration, no `NEXT_PUBLIC_API_URL`, and no client component changes are
needed. The existing `fetch("/api/viva")`, `fetch("/api/describe")` and
`fetch("/api/videos")` calls work unchanged.

## 0. Repository layout prerequisite

Both platforms point at **one** repository whose root holds the two folders:

```
<repo root>/frontend/     <- Vercel Root Directory
<repo root>/backend/      <- Render rootDir
<repo root>/render.yaml
```

If the connected repository has the backend at its root (no `backend/` folder), then
`rootDir: backend` resolves to nothing and the Render build fails with "directory not
found". Fix the repository first:

```bash
# from the project root, with the repository root already here
git rm -r --cached . >/dev/null 2>&1 || true
git add -A
git commit -m "Restructure: frontend/ and backend/ in one repository"
git push
```

A nested `backend/.git` must not exist: Git would record `backend` as a gitlink (a broken
submodule pointer) instead of its files. This project's `.git` lives at the repository root.

## 1. Deploy the back end on Render

1. Push this repository to GitHub (the Blueprint needs a connected repo).
2. Render Dashboard → **New → Blueprint** → select the repository.
3. Render reads `render.yaml` at the repo root and proposes the `pg-interview` web
   service with `rootDir: backend`. The name matches the live Render service, so a
   sync updates it in place instead of creating a second one:
   - Build: `npm ci --include=dev && npm run build` (`NODE_ENV=production` makes a plain
     `npm ci` skip devDependencies, and esbuild/typescript are devDependencies)
   - Start: `npm start` (`node dist/server.js`)
   - Health check: `/api/health`
   - Plan: free, region: Singapore, Node 22.11.0
4. Fill the secrets Render prompts for (`sync: false`):
   - `GOOGLE_GENERATIVE_AI_API_KEY` — required for AI features; without it those
     endpoints return their static/deterministic fallbacks.
   - `DATABASE_URL` — optional; unused by the current runtime code.
   - `CORS_ORIGINS` — optional. Only needed when a browser calls Render directly
     (custom domain, preview deployment). The Vercel proxy is same-origin and needs none.
     Format: `https://your-app.vercel.app,https://your-domain.com`. Wildcards are rejected.
5. Deploy and wait for the health check. Confirm the public origin returns:

   ```json
   {
     "status": "ok",
     "service": "pg-interview-api",
     "checks": {
       "knowledgeBase": { "ok": true, "subjects": 19, "topics": 116 },
       "llm": { "ok": true, "configured": true, "degraded": false },
       "database": { "ok": true, "configured": false, "readPath": "bank", "fallback": "bundled knowledge base" }
     }
   }
   ```

   The probe returns **503** when the knowledge base is missing or incomplete, so a broken
   build is reported as unhealthy instead of answering 200.

   ```bash
   curl -s https://pg-interview.onrender.com/api/health
   ```

The server binds `0.0.0.0` and reads `PORT`, both of which Render injects/expects.
Do **not** set `BACKEND_URL` on this service — that variable belongs to Vercel, and
setting it here makes the API proxy `/api/*` to itself.

## 2. Deploy the front end on Vercel

1. Vercel → **Add New → Project** → import the same repository.
2. **Set Root Directory to `frontend`.** This is required: the Next.js app lives there and
   the folder is self-contained — nothing above it is needed to build.
3. Leave **Include files outside the Root Directory in the Build Step** at its default. The
   build imports nothing from outside `frontend/`; if a future import reaches above the
   folder, the build fails unless that option is enabled.
4. The Next.js preset is detected. `frontend/vercel.json` pins `npm ci` + `npm run build`
   and the `bom1` (Mumbai) function region; delete `regions` if your plan rejects it.
5. Add environment variables (Project → Settings → Environment Variables):

   | Variable | Value | Notes |
   | --- | --- | --- |
   | `BACKEND_URL` | `https://pg-interview.onrender.com` | **No trailing slash.** Turns on the `/api/*` proxy. |
   | `NEXT_PUBLIC_APP_URL` | `https://your-app.vercel.app` | Canonical origin for metadata. |
   | `GOOGLE_GENERATIVE_AI_API_KEY` | — | Omit. The key belongs on Render only. |

6. Deploy.
7. `BACKEND_URL` is **compiled into the build**: Next.js resolves `rewrites()` during
   `next build` and writes the result into `.next`. Changing the value later requires a
   redeploy, and a local `next build` run with `BACKEND_URL` set will make *that* build
   proxy its own `/api` calls. Keep it out of `frontend/.env.local` unless you are
   deliberately testing against a real backend.

## 3. Verification

Run against the deployed origins:

| Check | Expected |
| --- | --- |
| `GET <render>/api/health` | 200, `status: "ok"`, `checks.llm.configured` reflects Render's env |
| `GET <vercel>/api/health` | same body apart from `uptimeSeconds` — the proxy reaches Render |
| `GET <vercel>/study` | loads; the heart topic renders the real segmented heart mesh |
| `GET <vercel>/library` | 19 subjects / 116 topics / 114 with a visual resource |
| `GET <vercel>/library/heart-dataset` | GLB loads, selection highlights, attribution visible |
| `GET <vercel>/models/heart-zanatomy.glb` | 200, `model/gltf-binary`, `Cache-Control: public, max-age=86400` |
| Browser console | no errors |

`/api/health` is the cleanest proof of the split: `uptimeSeconds` is the Render process
uptime, not a Vercel function's, and `llmConfigured` changes only when you set the key on
Render.

## 4. Local parity

Run the two halves as they are deployed:

```bash
npm run install:all

# terminal 1 — back end on :4000
npm run dev:backend

# terminal 2 — front end on :3000, proxying /api to :4000
# requires BACKEND_URL=http://127.0.0.1:4000 in frontend/.env.local
npm run dev:frontend
```

Without `BACKEND_URL`, the front end serves no `/api/*` routes at all (the API lives in
`backend/` only), so AI features and video search return 404 in the browser. That is
expected: set the variable in `frontend/.env.local` for multi-service development.

To exercise the production artifacts the way each platform does:

```bash
npm run build

# back end
cd backend && PORT=4000 npm start

# front end, with the proxy compiled in
cd frontend && BACKEND_URL=http://127.0.0.1:4000 npm start
```

`npm test` at the repo root runs the knowledge-base sync check, the backend HTTP test suite
(`backend/tests/api.test.mjs`, which starts the built server on a spare port) and the
front-end smoke test against prebuilt artifacts. `npm run typecheck` covers both halves.

## 5. Platform limits that affect this split

| Item | Effect |
| --- | --- |
| Render free plan | The service spins down after ~15 minutes idle; the first request afterwards takes 30–60 s. Use a paid instance or a keep-alive ping for a live demo. |
| Render free plan memory | 512 MB; the esbuild bundle and runtime fit comfortably. |
| Vercel Hobby regions | One function region only. `bom1` alone is allowed; listing more fails before the build step. |
| `public/models/*` | 7.6 MB whole-body + 4.9 MB heart GLB are served by Vercel's CDN, not Render, so the free API instance serves no mesh bandwidth. |
| Proxy hop | Every API call costs one extra network hop (Vercel → Render). Fine for these low-frequency endpoints. |
| `BACKEND_URL` is build-time | It is resolved during `next build`, so changing the backend origin needs a Vercel redeploy. |
| AI routes are unauthenticated | Rate limited (20 requests/minute per IP) but still unauthenticated: anyone who finds the Render URL can spend the owner's Gemini quota. Add accounts before a public launch. |
| Rate limiting is per instance | The limiter is in-memory, so limits hold per Render instance. Horizontal scaling needs a shared store. |

## 6. Cautions

- Never set `BACKEND_URL` on Render; it would make the service proxy `/api` to itself.
- Keep the Render URL out of `NEXT_PUBLIC_*` variables. It is a server-side proxy target,
  not a public API base URL.
- Deploy Render first, then Vercel. A UI that expects a new API shape breaks against an
  older backend build, and content changes have to be applied to both `shared/data/kb`
  copies.
- The Vercel Root Directory is `frontend`, so the repository-root `render.yaml` is invisible
  to Vercel and `frontend/vercel.json` is invisible to Render. Keep each config with its
  platform.
- `.env.local` must not contain `BACKEND_URL` in a deploy-bound checkout unless you want
  local `/api/*` calls forwarded; a stale value is the most likely cause of "API returns
  500 locally".
