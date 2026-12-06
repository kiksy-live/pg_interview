# API reference

Base URL: the Render service origin, e.g. `https://pg-interview-api.onrender.com`.
The Vercel front end never calls it from the browser: `next.config.ts` proxies `/api/*`
server-side, so front-end code calls relative paths (`fetch("/api/viva")`).

All responses are JSON. Every response carries `X-Request-Id`; error bodies repeat it.

## Conventions

| Concern | Behaviour |
| --- | --- |
| Auth | None. The API is read-mostly; the LLM routes are rate limited per IP. |
| Errors | `{ "error": "message" }`, 400 invalid input, 404 unknown resource, 413 body too large, 429 rate limited, 500 unexpected. |
| Rate limits | 120 req/min per IP for read routes (`/topics`, `/videos`, `/pyq`); 20 req/min per IP for LLM routes (`/describe`, `/mcq/explain`, `/viva`, `/embed`). Headers: `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`; 429 adds `Retry-After`. |
| Body limit | 64 kB JSON. |
| Caching | Only `/health` sets `Cache-Control: no-store`. LLM answers are cached server-side by topic/question fingerprint. |

---

## `GET /api/health` (alias `GET /health`)

Real dependency state. **Not** rate limited (Render probes it).

```json
{
  "status": "ok",
  "service": "pg-interview-api",
  "version": "0.1.0",
  "timestamp": "2026-12-04T09:27:05.542Z",
  "uptimeSeconds": 11,
  "checks": {
    "knowledgeBase": { "ok": true, "subjects": 19, "topics": 116, "videos": 58, "pyqs": 29 },
    "llm": { "ok": true, "configured": false, "degraded": true },
    "database": { "ok": true, "configured": false, "readPath": "bank", "fallback": "bundled knowledge base" }
  }
}
```

`200` when `status` is `ok`; `503` when the compiled knowledge base is missing or does not
hold 19 subjects. A missing Gemini key sets `llm.degraded` but does not fail the probe,
because every AI route has a deterministic fallback.

---

## `GET /api/topics`

| Query | Type | Notes |
| --- | --- | --- |
| `subjectId` | string, ≤120 | Returns one subject with its topics. |
| `topicId` | string, ≤120 | Returns `{ subject, topic }`. Takes precedence. |

- No params → `{ totalSubjects, subjects: [...] }`.
- Unknown id → `404 { "error": "Subject not found" }` / `"Topic not found"`.

---

## `GET /api/videos`

| Query | Type | Notes |
| --- | --- | --- |
| `topicId` | string, ≤120 | Lectures linked to that topic. |
| `subjectId` | string, ≤120 | All lectures for the subject. |
| `q` | string, ≤200 | Exact YouTube URL/ID match first, then RAG retrieval over video metadata. |

Response: `{ videos: [...], references: [...] }`, plus `mode: "url_match" | "rag_match"` for
`q` searches. Videos always come from the curated list — the endpoint never invents a link.

---

## `GET /api/pyq`

| Query | Type | Notes |
| --- | --- | --- |
| `subjectId`, `topicId`, `exam`, `year` | string | `all` or omitted disables the filter. |
| `q` | string, ≤200 | Case-insensitive match on question, options, explanation and tags. |

Response: `{ count, verifiedPyq, source, questions: [...] }` where each question carries `options`,
`correctOptionId`, `correctExplanation`, `distractorReasons`, `exam`, `year`, `topicId`,
`subjectId`, plus its provenance:

**Source.** When `DATABASE_URL` is set, questions are read from the Prisma `Pyq` table
(provenance columns included) and `source` is `"database"`. Otherwise — or when the
table is empty, a stored row is structurally unusable, or the database is unreachable —
the bundled bank answers and `source` is `"bank"`. Both paths emit the same shape, so
labels cannot depend on which store answered. `skipped` rows are logged, never served.

```json
{
  "provenance": {
    "category": "unverified",
    "source": null,
    "verified": false,
    "confidence": "low",
    "label": "Unverified — source not recorded",
    "shortLabel": "Unverified",
    "description": "No source is recorded for this question, ..."
  },
  "isVerifiedPyq": false,
  "examYearLabel": "NEET PG '24 (unconfirmed)"
}
```

The labels and the `isVerifiedPyq` gate come from `shared/data/kb/pyqProvenance.ts`,
the same file the web UI imports, so the API cannot describe a question as more
confirmed than the bank records. `verifiedPyq` is the number of returned questions
that may honestly be called previous-year questions (currently 0).

---

## `GET /api/describe?topicId=...`

## `GET /api/pyq/trends`

Repeated-question trend analysis and high-yield ranking, computed from the bank on
every request. No parameters.

Only a question that passes the same gate as the UI (`isVerifiedPyq`: `official`
or `verified-source`, `verified`, with a recorded `source`) counts as evidence, and
concepts are grouped by the recorded `topicId`. Questions that fail the gate are
reported in `excluded` and never contribute a year. With no eligible questions the
report returns `insufficientEvidence: true` and ranks nothing.

```json
{
  "source": "bank",
  "bankQuestions": 29,
  "eligibleQuestions": 0,
  "excluded": { "noProvenance": 0, "noSource": 29, "notVerified": 0, "notPyqCategory": 0 },
  "topics": [
    { "subjectId": "anatomy", "topicId": "anatomy-skull", "topicTitle": "Skull",
      "bankQuestions": 1, "eligibleQuestions": 0, "years": [], "exams": [],
      "state": "no-verified-source", "note": "1 question in the bank, but none has a verified source. ..." }
  ],
  "highYield": { "ranked": [], "unranked": [], "caveat": "..." },
  "unmappedTopicIds": [],
  "insufficientEvidence": true,
  "headline": "0 of 29 questions have a verified recorded source, so no repetition trend or high-yield priority can be computed."
}
```

`state` is `no-questions` | `no-verified-source` | `single-year` | `repeated`.
`source` is `database` or `bank`, resolved exactly as for `GET /api/pyq`, so the
report always describes the questions the list endpoint would serve.
High-yield tiers: `very-high` (P1) at 3+ distinct examination years, `high` (P2) at
2. A single-year topic is returned in `unranked` with `priority: null` and its
reason; it is never assigned a priority. The sum of `excluded` values plus
`eligibleQuestions` always equals `bankQuestions`.

Eligibility and grouping rules, and the list of claims this project refuses to
print, are internal to `shared/data/kb/pyqTrends.ts` and are not part of the
response. Only the computed `highYield.caveat` is served.

---

LLM topic description, RAG-grounded and cached (keyed on a hash of the topic record, so an
edited topic cannot serve a stale answer).

```json
{
  "topicId": "anatomy-heart",
  "subjectName": "Anatomy",
  "topicTitle": "Heart — Chambers & Valves",
  "summary": "...",
  "keyPoints": ["..."],
  "examTraps": ["..."],
  "clinicalPearls": ["..."],
  "generatedAt": 1764834000000,
  "fromCache": false
}
```

`400` without `topicId`; `404` for an unknown topic. Without a Gemini key the body is built
deterministically from the knowledge base (3D summary, structures, linked lectures, PYQs).

---

## `GET /api/mcq/explain`

| Query | Type | Notes |
| --- | --- | --- |
| `questionId` | string, ≤120 | Required. |
| `selectedOptionId` | string, ≤8 | Required; must differ from the correct option. |

```json
{
  "questionId": "pyq-...",
  "selectedOptionId": "B",
  "whyWrong": "...",
  "correctOptionId": "C",
  "whyCorrect": "...",
  "pinnable": "...",
  "fromCache": false
}
```

`400` missing params; `404` unknown question or the selected option is the correct one.
Pre-stored `distractorReasons` are used before any Gemini call, so the common path costs no
tokens.

---

## `POST /api/viva`

```json
{
  "topicId": "obgyn-labour",
  "action": "start" | "continue",
  "history": [{ "role": "examiner", "content": "..." }],
  "studentAnswer": "..."
}
```

- `action: "start"` → `{ examinerQuestion, fromCache }`.
- `action: "continue"` requires `studentAnswer` (≤2000 chars) and returns
  `{ examinerQuestion, feedback, score (0–10), missedPoints[], fromCache }`.
- `history` is capped at the last 20 turns, each ≤2000 chars, and entries with an unknown
  role or non-string content are dropped before the prompt is built.
- `400` missing `topicId`/`action`, missing `studentAnswer`, or an unknown action.

Without a Gemini key the endpoint runs a deterministic examiner over the knowledge base and
PYQs: it matches keywords, scores coverage, lists missed points and advances through the
topic's question deck.

---

## `POST /api/embed`

```json
{ "query": "heart valves", "subjectId": "anatomy", "topicId": "anatomy-heart", "topK": 5 }
```

`topK` is clamped to 1–20. Response: `{ indexed: true, returned, chunks: [{ id, type,
subjectId, topicId, text }] }`. Chunks come from topic summaries, 3D summaries, video
metadata and PYQs, so the endpoint is a debugging/inspection view of RAG retrieval, not a
public search index.

---

## Unknown paths

`404 { "error": "Not found" }` for anything under `/api/*` and for any other path.
Malformed JSON returns `400`, an oversized body `413`, never a 500.
