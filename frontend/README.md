# Frontend — Next.js study app (`frontend/`)

The UI half of the NEET-PG / INI-CET study platform. Deployed on **Vercel**
(Root Directory: `frontend`). Self-contained: own `package.json`, lockfile and copy of the
knowledge base, and no import reaching outside this folder.

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15.1.3 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS, Radix primitives, lucide icons |
| State | Zustand with `localStorage` persistence (notes, progress, selections) |
| 3D | three.js 0.187, React Three Fiber 9, drei 10 |
| Data | Typed knowledge base in `shared/data/kb/`, PYQs, verified lecture links |

## Layout

```
app/                 routes: /, /login, /pricing, /study, /dashboard, /exam, /pyq, /revision, /viva, /library
components/          study workspace, anatomy (3D), MCQ, notes, whiteboard, layout
lib/                 store, progress, revision scheduler, spotter, coverage engine
shared/data/kb/      syllabus, videos, PYQs, diagrams, visualisation registry
public/models/       GLB assets (whole-body atlas, segmented heart) + licence texts
scripts/             smoke test, KB sync check, GLB inspector, curriculum report
docs/                architecture, deployment, asset licensing, coverage
next.config.ts       security headers, model caching, /api/* proxy to BACKEND_URL
vercel.json          install/build commands and function region
```

## Scripts

```bash
npm ci
npm run dev        # next dev --turbopack  (http://127.0.0.1:3000)
npm run build      # production build
npm start          # serve the production build
npm run lint       # next lint
npm run typecheck  # tsc --noEmit
```

## Environment

Copy `.env.example` to `.env.local`. On Vercel, set the same names in Project → Settings →
Environment Variables.

| Variable | Required | Purpose |
| --- | --- | --- |
| `BACKEND_URL` | for any `/api/*` call | Origin of the Express API, no trailing slash (local `http://127.0.0.1:4000`, Render `https://your-service.onrender.com`). `next.config.ts` proxies `/api/:path*` here, so the browser stays same-origin and no CORS setup is needed. **Resolved at build time** — changing it needs a redeploy. |
| `NEXT_PUBLIC_APP_URL` | optional | Canonical origin used in metadata and links. |

No secret ever belongs in this app: the Gemini key lives only on Render, and
`NEXT_PUBLIC_*` values are shipped to the browser.

Without `BACKEND_URL` the UI still renders every page and every 3D/diagram visual; only
`/api/*` (AI descriptions, video search, viva) returns 404. Those calls also degrade
gracefully in the UI.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Redirects to `/dashboard` |
| `/login` | Student sign in, create account, or continue as guest |
| `/pricing` | One-time ₹4,999 plan; Razorpay checkout and receipt |
| `/study` | 3-zone workspace: syllabus rail, lecture player, notes/whiteboard panel |
| `/dashboard` | Progress, quiz scores, study history, recently studied topics |
| `/exam` | Timed mock test |
| `/pyq` | Past-year question bank with filters |
| `/revision` | Spaced-repetition deck |
| `/viva` | AI viva simulator |
| `/library` | Visual coverage and licence register |
| `/library/heart-dataset` | Segmented 18-structure heart viewer |

## 3D anatomy

Real meshes only; the viewer shows an explicit "model not available" panel rather than
primitive placeholders.

| Asset | Topics | Licence |
| --- | --- | --- |
| `public/models/anatomy-male.glb` (BodyParts3D via `open-anatomy-3d`) | 14 anatomy topics, selected by node name | CC BY 4.0 |
| `public/models/heart-zanatomy.glb` (Z-Anatomy) | heart topic, 18 segmented structures | CC BY-SA 4.0, attribution required |
| Per-vertebra reconstruction (`components/anatomy/SpineLab.tsx`) | vertebral column / thoracolumbar | Project-owned |

Two topics (`fmt-mcq`, `surg-marathon`) are MCQ collections with no anatomical model and
show the unavailable state by design. `npm run audit:anatomy` (repository root) enforces the
policy: no procedural renderer may return, and no topic may point at a non-GLB structure.

## Development against the API

```bash
# terminal 1 — backend
cd ../backend && npm run dev

# terminal 2 — frontend, with BACKEND_URL=http://127.0.0.1:4000 in .env.local
npm run dev
```

Both halves run independently; see [`docs/RUNNING-SERVICES-SEPARATELY.md`](docs/RUNNING-SERVICES-SEPARATELY.md).

## Deployment (Vercel)

1. Import the repository, set **Root Directory** to `frontend`.
2. Framework preset: Next.js (auto-detected). `vercel.json` pins `npm ci` and `npm run build`.
3. Add `BACKEND_URL` = your Render origin, and `NEXT_PUBLIC_APP_URL` = your Vercel origin.
4. Deploy after the backend is live.

Full walkthrough: [`docs/DEPLOYMENT-VERCEL-RENDER.md`](docs/DEPLOYMENT-VERCEL-RENDER.md).

## Deployment (Netlify)

The repository root holds `netlify.toml`. It sets `base = "frontend"`, runs `npm run build`
and publishes `.next`. Netlify detects Next.js and adds the server, image and edge
functions itself.

1. Import the repository in Netlify. Keep the build settings from `netlify.toml`.
2. `netlify.toml` sets `BACKEND_URL = "https://pg-interview.onrender.com"`, so the
   `/api/*` proxy works on the first build. Optionally add `NEXT_PUBLIC_APP_URL`
   (Netlify site origin) for Production and Deploy Previews.
3. Deploy, then check `/api/health`.

`BACKEND_URL` is read at build time: change it and redeploy to take effect.

## Performance notes

- Routes are statically rendered; the heaviest page is `/dashboard` (chart + revision data).
- 3D scenes load behind `next/dynamic` with `ssr: false`, so no WebGL is touched during
  prerender and no model is fetched until the 3D tab is opened.
- `public/models/*` is served with `Cache-Control: public, max-age=86400` and cached by the
  Vercel CDN.
