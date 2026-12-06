# PYQ authenticity rules and current bank state

This file is the reference for how questions are classified, what the interface
is allowed to call them, and what the bank actually contains today. It is kept
next to the data so an audit never has to trust a UI label.

## 1. The rule

A question may be presented as an **actual previous-year question** only when

1. its `provenance.category` is `official` or `verified-source`, **and**
2. `provenance.verified` is `true`, **and**
3. `provenance.source` records where it came from.

Everything else is labelled with what it is: recalled, reconstructed,
PYQ-inspired practice, AI practice, or **unverified**. Nothing in this project may
invent a question, an examination year or a source, and no AI-generated question
may enter the bank already labelled as a PYQ.

`shared/data/kb/pyqProvenance.ts` (identical in `frontend/` and `backend/`) is the
single dictionary of labels and the `isVerifiedPyq()` gate. The web UI and
`GET /api/pyq` both import it, so neither can describe a question as more
confirmed than the bank records; the audit script is the enforcement.

## 2. Categories

| Category | Meaning | Called a PYQ? |
| --- | --- | --- |
| `official` | Released by the conducting body, checked against the paper and key | Yes |
| `verified-source` | Reliable traceable non-official source | Yes |
| `recalled` | Student-recalled; wording may be inexact | No |
| `reconstructed` | Documented concept, original wording uncertain | No |
| `pyq-inspired` | Original practice modelled on a real question | No |
| `ai-practice` | Generated practice, not medically reviewed | No |
| `unverified` | No source recorded; exam/year unconfirmable | No |

## 3. What the bank contains right now

Measured with `npm run audit:pyq` (do not edit these numbers by hand):

- 29 questions in `PYQ_BANK`.
- 19 of 19 subjects represented, 28 distinct topics.
- **0 verified PYQs. 0 recorded sources.** Every entry is `unverified` with
  `source: null`, because the bank was authored without traceable references and
  the exam/year labels were curator-supplied.
- No image-based questions, no viva questions in this bank.

The consequence is deliberate and visible: the PYQ page states that no question
is a confirmed previous-year question, and every card carries an `Unverified`
badge with an `(unconfirmed)` exam/year.

### Trend analysis and high-yield ranking

`shared/data/kb/pyqTrends.ts` builds the repeated-question report that `/pyq/trends`
and `GET /api/pyq/trends` display. Its rules are in the data, not in a component:

- Only a question that passes `isVerifiedPyq()` (PYQ category, verified, recorded
  source) counts as evidence. Recalled, reconstructed, inspired, AI and unverified
  questions are counted in an exclusion bucket and never contribute a year.
- Concepts are grouped by the recorded `topicId`. Free-text tags are not counted:
  two questions sharing a word are not evidence of repetition.
- A topic is `repeated` at 2+ distinct examination years, and only 3+ years earns
  the `very-high` (P1) tier. A single-year topic is returned as `unranked` with the
  reason, never assigned a priority.
- A topic with no questions is reported as `no-questions`; a topic whose questions
  have no source is reported as `no-verified-source`. Neither is omitted.
- No output may claim a question is guaranteed or will be asked. The ranking states
  that historical frequency guides revision and does not predict repetition.

With the current bank (0 verified, 0 recorded sources) the report returns
`insufficientEvidence: true`, `ranked: []` and 29 questions in the `noSource`
bucket. The page says so instead of showing an empty ranking that looks computed.

## 4. How to make an entry a real PYQ

1. Obtain the paper or a reliable traceable source and confirm the wording.
2. Set `category` to `official` or `verified-source`.
3. Set `source: { label: "NBEMS NEET-PG 2024 paper, Q.42", url: "…" }`.
4. Set `verified: true` and a justified `confidence`.
5. Run `npm run audit:pyq` — it fails if a verified entry has no source, so the
   claim cannot be made by accident.

## 5. Enforcement

`scripts/audit/pyq-provenance.mjs` fails the build-level checks when:

- an entry has no provenance record;
- an entry is `verified: true` but has no recorded source;
- an entry claims `official`/`verified-source` without verification;
- the frontend and backend copies of the bank disagree on which questions exist.

`npm run check:kb` keeps `frontend/shared/data/kb` and `backend/shared/data/kb`
byte-identical, so a question cannot be fixed in only one deployable folder.

## 6. Known gaps (not yet built)

- `GET /api/pyq` and `GET /api/pyq/trends` read the Prisma `Pyq` table when
  `DATABASE_URL` is configured and reachable, and report `source: "database"`;
  otherwise they serve the bundled bank (`source: "bank"`). The read path maps the
  stored provenance columns back to the shared `PyqProvenance` shape and downgrades
  any row that claims verification without a recorded source, so the database
  cannot make a question look more confirmed than its columns support. The seed
  writes the bank into that table, so a seeded database and the bank agree.
- Trend analysis and high-yield ranking are implemented, but they have no evidence
  to rank until sourced questions are added (see section 4). Mocks, the viva
  examiner and image-based practice do not exist yet, and nothing in the UI claims
  they do.
- Import tooling (CSV/JSON) and review workflow are not built; questions are
  added by editing the bank and recording provenance.
