# NEET-PG / INI-CET Visual Study Workspace

A study platform for NEET-PG and INI-CET aspirants: a 19-subject syllabus, verified lecture
links, PYQ diagnostics, an AI viva simulator, an interactive cardiac anatomy laboratory,
and a visual-asset governance dashboard.

## Two folders, two deployments

```
frontend/   Next.js UI      → Vercel   (Root Directory: frontend)
backend/    Express API     → Render   (Root Directory: backend)
```

Each folder is self-contained: its own `package.json` and lockfile, its own copy of the
knowledge base, and no import that reaches outside the folder. Point either platform at its
folder and it builds on its own.

Netlify is supported for the UI as well: [`docs/DEPLOY_NETLIFY.md`](docs/DEPLOY_NETLIFY.md)
explains the Git/CLI build (the app is server-rendered, so a plain zip upload will not work)
and the `BACKEND_URL` setting. The API still runs on Render.

```bash
# 1. API — http://127.0.0.1:4000
cd backend && npm ci && cp .env.example .env.local && npm run dev

# 2. UI — http://127.0.0.1:3000
cd frontend && npm ci && cp .env.example .env.local && npm run dev
```

`frontend/.env.local` needs `BACKEND_URL=http://127.0.0.1:4000`: the UI calls `/api/*` and
proxies it there. Without that variable the UI serves no API at all.

Optional convenience wrappers run at the repository root and only delegate into the two
folders: `npm run install:all`, `npm run dev:backend`, `npm run dev:frontend`,
`npm run build`, `npm run typecheck`, `npm run check:kb`, `npm test`. Each folder's own
scripts work on their own (`npm run dev`, `npm run build`, `npm start`, `npm run typecheck`, `npm run lint`).

Step-by-step instructions for running either service on its own — ports, env vars,
production mode, troubleshooting: [`frontend/docs/RUNNING-SERVICES-SEPARATELY.md`](frontend/docs/RUNNING-SERVICES-SEPARATELY.md).

## Features

- **Student accounts** — register/sign in at `/login`, guest mode, and saved topics, quiz
  scores, mock tests and revision schedule that follow the account. See
  [`docs/STUDENT_ACCOUNTS.md`](docs/STUDENT_ACCOUNTS.md).
- **Paid full access** — one-time ₹4,999 plan at `/pricing`; mark a registered
  student paid and assign their Gemini key from the secret `/admin` panel, or use
  the optional Google Sheet / Razorpay flows. Every feature opens only for an
  account with an active plan. See [`docs/PAYMENTS.md`](docs/PAYMENTS.md).
- **3-zone study workspace** — syllabus rail, lecture player with topic descriptions, and a
  dual-mode right panel (whiteboard + notes).
- **19-subject taxonomy** — pre-clinical, para-clinical and clinical phases.
- **Segmented cadaveric heart dataset** — 18 real structures from Z-Anatomy with selection,
  isolation and labels, at `/library/heart-dataset` (CC BY-SA 4.0, attributed).
- **Visual library dashboard** — `/library` reports coverage across 494 inventoried topics,
  licence positions for every heart candidate, and the 25-structure audit.
- **PYQ diagnostic engine** and **LLM viva simulator** with caching and graceful fallbacks.
- **Token-conscious AI** — cached descriptions, top-K retrieval, static fallbacks on 429.

## Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 15 App Router, React 19, TypeScript |
| Styling | Tailwind CSS |
| State | Zustand (localStorage-persisted) |
| 3D | three.js 0.187, React Three Fiber 9, drei 10 |
| API | Express 4 on Node, bundled with esbuild |
| Auth | scrypt password hashes, HMAC session tokens; JSON store or Postgres |
| Payments | In-app admin panel, Razorpay Checkout, or Google Sheet; server-verified entitlement |
| AI | Google Gemini (descriptions, MCQ explain, viva); optional per-student key |
| Data | Typed TS knowledge base; PostgreSQL via Prisma is optional |

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Redirects to `/dashboard` |
| `/login` | Student sign in / create account / guest entry |
| `/pricing` | One-time ₹4,999 plan and payment steps (admin panel or Razorpay) |
| `/admin` | Secret admin console: mark students paid, assign Gemini keys |
| `/dashboard` | Progress, scores and study history |
| `/study` | Main study workspace |
| `/pyq` | Past-year question bank |
| `/viva` | AI viva interview |
| `/library` | Coverage, licence register, asset comparison |
| `/library/heart-dataset` | Segmented 18-structure heart viewer |
| `/api/*` | Served by `backend/`, proxied to `BACKEND_URL` |

## Project structure

```
frontend/                  Next.js app — Vercel, Root Directory = frontend
  app/                     routes
  components/              study workspace, anatomy, MCQ, layout
  lib/                     heart geometry, coverage engine, store
  data/curriculum/         typed curriculum inventory (19 subjects)
  data/assets/             licence register and candidate assets
  shared/data/kb/          this folder's copy of the syllabus, video and PYQ data
  public/models/           GLB assets served by the CDN
  scripts/                 smoke test, GLB inspector, curriculum report
  docs/                    architecture, coverage, licensing, deployment, roadmap
  next.config.ts           security headers, model caching, /api/* proxy
  vercel.json              Vercel build and region settings
backend/                   Express API — Render, rootDir = backend
  src/routes/              topics, videos, pyq, describe, mcq, viva, embed, auth, payments, admin, health
  src/llm/                 Gemini calls with static fallbacks
  src/rag/                 cache, embeddings, retrieval
  shared/data/kb/          this folder's copy of the syllabus, video and PYQ data
  prisma/                  optional schema, push and seed
render.yaml                Render Blueprint (repository root; service rootDir = backend)
```

`frontend/shared/data/kb/` and `backend/shared/data/kb/` hold the same seven files
(`subjects.ts`, `videos.ts`, `pyqs.ts`, `diagrams.ts`, `spineAnatomy.ts`,
`structureRegistry.ts`, `visualizations.ts`). They are duplicated on purpose so neither
folder depends on the other; edit both when curriculum content changes. `npm run check:kb`
fails if the two copies ever differ (content, or a file present on only one side).

## Repository

The git repository root is **this directory**, so one push delivers both deployables:

```
.git/
frontend/     <- Vercel Root Directory
backend/      <- Render rootDir
render.yaml
```

There must be no `backend/.git`: a nested repository is recorded as a gitlink and Render
then builds an empty folder. Both `node_modules/`, `.next/`, `.cache/`, `dist/` and all
`.env*` files are ignored; only the `.env.example` templates are tracked.

## Environment

| Variable | Read by | Needed |
| --- | --- | --- |
| `BACKEND_URL` | frontend | Origin of the API. Enables the `/api/*` proxy. Resolved at build time. |
| `NEXT_PUBLIC_APP_URL` | frontend | Canonical origin for metadata. |
| `GOOGLE_GENERATIVE_AI_API_KEY` | backend | AI features; without either this or a student's personal key those routes return static fallbacks. |
| `PAYMENTS_MODE` / `ADMIN_SECRET` | backend | `admin` + a long secret enables the in-app `/admin` panel. `sheet`, `razorpay` and `disabled` are also available; `auto` picks whichever is configured. |
| `CORS_ORIGINS` | backend | Only for direct browser calls (custom domain, preview). Comma-separated allowlist, no wildcards. Unset in production = no cross-origin browser access. |
| `DATABASE_URL` | backend | Optional for a free preview, but required for durable accounts, paid access and admin-assigned Gemini keys. |
| `PORT`, `CACHE_TTL`, `LLM_MAX_OUTPUT_TOKENS`, `RAG_TOP_K` | backend | Defaults are fine. |

Templates: `frontend/.env.example`, `backend/.env.example`. Real values belong in
`.env.local` or the platform's secret settings — never in git.

## Deployment

| Half | Platform | Setup |
| --- | --- | --- |
| Back end | Render | New → Blueprint, reads `render.yaml` at the repository root (`rootDir: backend`) |
| Front end | Vercel | Import the repo, **Root Directory = `frontend`**, add `BACKEND_URL` |
| Front end | Netlify | Import the repo; `netlify.toml` at the root sets `base = "frontend"`, the Next.js build and `BACKEND_URL` (`https://pg-interview.onrender.com`). Add `NEXT_PUBLIC_APP_URL` if you want a custom site origin. |

### Netlify (front end)

1. Deploy the API first (Render, above) and copy its origin.
2. In Netlify: **Add new site → Import an existing project**, pick this repo.
   Build settings come from `netlify.toml`, so do not fill them in by hand.
3. `BACKEND_URL` is already set to `https://pg-interview.onrender.com` in
   `netlify.toml`, so the `/api/*` proxy has a target on the first build. Optionally
   add `NEXT_PUBLIC_APP_URL` (the Netlify site origin) for **Production** and
   **Deploy Previews**.
4. Deploy. Netlify detects Next.js and creates the server function, the image function
   and the edge middleware on its own. Do not pin the Next.js adapter version.
5. Check `/api/health` (proxied to the API), `/study` and `/library/heart-dataset`.

`BACKEND_URL` is compiled in at build time, so change it with a new deploy, not a restart.
Without it the pages still render, but every `/api/*` call returns 404.

Deploy Render first, then Vercel, so the proxy target already exists when the UI build
compiles `BACKEND_URL` into `.next`.

Per-half documentation: [`frontend/README.md`](frontend/README.md),
[`backend/README.md`](backend/README.md), API reference: [`docs/API.md`](docs/API.md).
Full walkthrough:
[`frontend/docs/DEPLOYMENT-VERCEL-RENDER.md`](frontend/docs/DEPLOYMENT-VERCEL-RENDER.md);
other hosting options: [`frontend/docs/DEPLOYMENT.md`](frontend/docs/DEPLOYMENT.md).

Pre-flight:

```bash
npm run install:all
npm run typecheck     # frontend + backend
npm run lint          # frontend ESLint
npm run build         # backend bundle + frontend production build
npm test              # KB sync, backend API tests, frontend smoke test
npm run audit:anatomy # no procedural 3D anatomy may return
npm run audit:coverage
npm run audit:syllabus
```

`npm test` runs three things: the knowledge-base sync check, the backend test
suite (HTTP, sheets, payments and unit tests) and `frontend/scripts/smoke.mjs`
(serves the built UI and API and checks every route).

Before a public launch, complete clinical review. In admin mode the administrator
assigns each paid student a Gemini key from `/admin`; sheet mode lets the student save
one from `/pricing`. AI requests use that personal key, while guests still share the
server's `GOOGLE_GENERATIVE_AI_API_KEY`. The AI routes do not require a login, so keep
the Render URL semi-private and set a server key with a budget.

## 3D assets and licensing

| Asset | Licence | Status |
| --- | --- | --- |
| Whole-body anatomy `public/models/anatomy-male.glb` | CC BY 4.0 (BodyParts3D via `open-anatomy-3d`) | Live |
| Segmented heart `public/models/heart-zanatomy.glb` | **CC BY-SA 4.0** (Z-Anatomy / BodyParts3D) | Live with attribution; mesh remains CC BY-SA, licence text and NOTICE shipped alongside |
| Visible Heart Lab scans | CC BY-NC 4.0 | Excluded — non-commercial |
| NIH Visible Human heart | CC BY 4.0 | Excluded — one fused mesh |

No asset is clinically verified. Medical accuracy is never claimed from successful
rendering. See `frontend/docs/MEDICAL_ASSET_LICENSE_REGISTER.md` and
`frontend/docs/CLINICAL_REVIEW_WORKFLOW.md`.

## Curriculum coverage

**19 subjects, 116 topics.** Measured from the knowledge base by
`npm run audit:syllabus` (output: [`docs/SYLLABUS_COVERAGE.md`](docs/SYLLABUS_COVERAGE.md)):

| Resource | Coverage |
| --- | --- |
| A visual resource (real mesh or teaching diagram) | 114 / 116 topics |
| At least one verified lecture | 50 / 116 topics (58 lectures) |
| At least one PYQ | 28 / 116 topics (29 questions) |
| Real anatomical mesh (atlas / heart dataset / spine) | 16 topics |
| Structured 3D notes (structures with clinical tips) | 13 topics |

**0 resources are clinically verified.** NEET-PG and INI-CET publish no single official
topic list, so this taxonomy is a study scaffold, not an official syllabus.

## Known limitations

- 66 topics have no linked lecture and 88 have no PYQ. These are content gaps, reported per
topic in `docs/SYLLABUS_COVERAGE.md`; nothing was invented to fill them.
- `fmt-mcq` and `surg-marathon` are MCQ collections with no anatomical model, so they show
  the explicit "model not available" state rather than a placeholder.
- No user accounts, so progress, notes and quiz scores live in `localStorage` only and do not
  sync between devices. No server-side progress storage.
- The AI routes are rate limited per IP and spend the owner's quota unless a paid
  student has a personal key. They do not require a login.
- No admin CRUD over the Prisma asset models, and no automated mesh repair/segmentation.
- Intra-node structures (foramina inside the skull mesh, individual valve leaflets, retinal
  layers) are not separately selectable in the atlas asset; those are taught through the
  teaching diagram beside the mesh.
- The Z-Anatomy heart lacks chordae tendineae, separate septa, two valve leaflets,
  endocardial/epicardial layers, pericardium and the conduction system.
