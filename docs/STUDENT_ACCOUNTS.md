# Student accounts and saved learning

The app now has student sign-in, guest mode, and per-account learning history.
This document covers how it works, what to configure, and the honest limits.

## What the student sees

- `/login` — sign in, create an account, or continue as guest.
- When the deployment sells access, a signed-in account without the plan is sent to
  `/pricing` (₹4,999 one-time). See [`PAYMENTS.md`](PAYMENTS.md).
- After signing in, the account menu in the top bar shows **My learning** and **Sign out**.
- `/dashboard` — adds **Recently studied** (most recent first, with visit count) and
  greets the signed-in student. Viewed topics, quiz scores, mock-test attempts and the
  spaced-revision schedule all follow the active account.
- Guest progress is merged into the account on every sign-in (a union merge), and the guest
  copy is kept, so a student who studies as guest between sessions keeps those topics and
  can still use the guest record after signing out.

## Backend

### Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register` | `{ name, email, password }` → token + public student |
| `POST` | `/api/auth/login` | `{ email, password }` → token + public student |
| `POST` | `/api/auth/logout` | Increment the account's token version; every old token stops working |
| `GET` | `/api/auth/me` | Restore a session from `Authorization: Bearer <token>` |
| `GET` | `/api/me/progress` | Saved learning document |
| `PUT` | `/api/me/progress` | Replace it with the merged browser document |

Authentication is a stateless HMAC-SHA256 token in
`Authorization: Bearer <token>`. The token contains the student id, the account's
`tokenVersion` and an expiry (30 days). Signing out increments `tokenVersion`, so
existing tokens are rejected immediately.

Passwords use Node's `scrypt` (N=16384, r=8, p=1) with a random 16-byte salt and a
constant-time comparison. Password hashes are never returned by the API.

### Storage

`AUTH_STORE` controls the store:

| Value | Behaviour |
| --- | --- |
| `auto` (default) | Postgres when `DATABASE_URL` is set, otherwise a JSON file |
| `file` | Always the JSON file at `AUTH_STORE_PATH`, or `backend/data/students.json` |
| `postgres` | Always Prisma/Postgres; requires the generated client and schema |

The file store is atomic (write temp file, rename) and survives local restarts. On an
ephemeral host such as Render's free plan it lasts only for the life of the container.
For real account durability, set `DATABASE_URL`, run `npm run db:push`, and use
`AUTH_STORE=auto` (the default). `render.yaml` sets `AUTH_SECRET` with
`generateValue: true`.

### Durable accounts on Render (Postgres from Neon)

`render.yaml` does not create a database. A free Render Postgres expires 30 days
after creation, so use a Postgres you keep. The free Neon plan has no time limit
and 1 GB of storage.

The tables are not created automatically. Push the schema once:

1. Sign up at <https://neon.com>, create a project, and copy its connection
   string (it starts with `postgresql://`).
2. Render Dashboard → your API service → **Environment** → edit `DATABASE_URL`.
   Paste the string. Save. The service restarts.
3. In `backend/`, put the same string in `.env.local`:

   ```dotenv
   DATABASE_URL=postgresql://...
   ```

   If the push fails with an SSL error, add `?sslmode=require` to the end.
4. Run `npm run db:push`. This creates the tables from `prisma/schema.prisma` and
   needs no migration files.
5. Check `https://<api>/api/health`: `checks.databaseConfigured` must be `true` and
   `accounts.storage` must be `postgres`.

Notes:
- A free Neon database goes to sleep after 5 minutes without use. The first
  request after that takes a few seconds.
- Set `DATABASE_URL` only on the API service. Never put it in the front end.
- Existing accounts in the JSON file are not moved. Students must sign up again.

Environment variables:

```dotenv
AUTH_SECRET=long-random-string-at-least-16-chars
AUTH_STORE=auto
AUTH_STORE_PATH=            # optional; defaults to backend/data/students.json for file mode
DATABASE_URL=postgresql://...
```

Without `AUTH_SECRET`, the API generates a random secret at boot: local sessions work,
but a restart signs everyone out. Production logs a warning when it is missing.

### Progress document

`PUT /api/me/progress` accepts:

```json
{
  "progress": {
    "viewed": ["anatomy-heart"],
    "scores": { "anatomy-heart": { "correct": 3, "total": 4 } },
    "attempts": [],
    "history": [
      { "topicId": "anatomy-heart", "subjectId": "anatomy", "at": 1760000000000, "opens": 2 }
    ],
    "revision": {},
    "updatedAt": 1760000000000
  }
}
```

The server rebuilds the document from known fields, drops unknown topic ids, caps every
list and rejects anything over 64 KB. It never stores an arbitrary client blob.

## Frontend

- `frontend/lib/learning-progress.ts` — one namespaced document per learner under
  `pg-progress-v2:<learnerId>`; the active learner is `guest` or the student id.
  Legacy `viewed_*`, `quiz_score_*`, `exam_attempts_v1` and `revision_state_v1` keys are
  migrated once for the guest.
- `frontend/lib/auth.tsx` — session restore, sign-in/up/out, guest mode, and the merge:
  server copy + this browser's account copy + the guest copy. The merged document
  is saved locally and PUT to the API. Edits made later sync after a short debounce.
- `frontend/components/layout/AppShell.tsx` — sends a signed-out visitor to `/login`
  (unless they chose guest). `/login` is exempt.
- `frontend/components/layout/TopBar.tsx` — account menu / sign-in shortcut.
- `frontend/app/study/page.tsx`, `SyllabusRail`, `MCQRunner`, `ExamRunner` — record topic
  opens, quiz scores and mock attempts through the progress store.
- `frontend/lib/revision.ts` — the scheduler reads and writes the same per-student document.

The token and public profile are cached in `localStorage` so a refresh works offline.
The browser keeps the authoritative copy while offline; the next edit retries the sync.

## Limitations

- There is no email verification, password-reset email, or account deletion flow yet.
- A bearer token in `localStorage` is readable by any script that achieves XSS. The app
  ships no third-party scripts and escapes React content, but a strict CSP and httpOnly
  cookie session would be the next hardening step.
- Progress sync is last-writer-wins with a union merge on sign-in; two devices editing
  simultaneously can still overwrite a later change from the other. It is not real-time.
- The JSON file store is single-instance. Multiple API replicas need Postgres.
- Notes and whiteboard strokes in the Zustand store still use their existing local keys;
  only viewed topics, scores, mock tests, history and revision scheduling are per-account.

## Tests

`backend/tests/api.test.mjs` exercises register, duplicate email, wrong password, session
restore, progress save/restore, validation of unknown topics, and logout invalidation.
The suite runs against a temporary `AUTH_STORE_PATH`, so it never touches the local
account file.

`frontend/scripts/smoke.mjs` checks that `/login` renders its form and guest entry, then
registers a throwaway student against a temporary store, saves a progress document
(including an unknown topic that must be dropped), reads it back, and confirms that the
token stops working after logout.

```powershell
cd backend
npm test
```
