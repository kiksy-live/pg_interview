# QA report

Date: 2026-12-02. Only checks actually executed are listed as passing.

## Executed

| Check | Command | Result |
|---|---|---|
| Frontend typecheck | `npm run typecheck` (in `frontend/`) | **pass**, exit 0 |
| KB frontend/backend parity | `npm run check:kb` (root) | **pass** — 3 files identical |
| Coverage + integrity audit | `node scripts/audit/topic-coverage.mjs` | **pass** — 0 errors, 0 warnings; writes `TOPIC_VISUALIZATION_MAP.md` |
| Backend typecheck | `npm run typecheck` (in `backend/`) | **pass**, exit 0 |
| Topic visualization routing | browser pass over all 13 mapped topics + one unavailable topic | **pass** — see below |
| Platform audit | `npm run audit:platform` | **pass** — 0 structural errors, 5 warnings (4 missing features + curricula mismatch) |
| Timed mock test | browser run at 430 px and 1282 px | **pass** — setup, negative marking, keyboard answering/navigation, auto-submit at expiry, analytics, review, persisted attempt |
| Dashboard | browser run at 1282 px | **pass** — real totals, continue learning, weak topics, attempts, 19 subject rows |
| Spaced revision | browser run at 1282 px | **pass** — reveal, mouse rating, keyboard rating, due count 29→27, next-due persisted |
| Backend build + start | `npm run build` then `PORT=… node dist/server.js`, `GET /api/health` | **pass** — 200 `{"status":"ok"}` |
| Lecture URL verification (video batch) | YouTube `oEmbed` per URL | 58/58 entries with a direct YouTube URL; every new 2026-12-02 entry returned 200 with title+channel |
| Dev server | `npm run dev` on 127.0.0.1:3100 | **pass** — answers HTTP 307 → `/study` |

### What the audit script enforces

- every `video.topicId` exists, and its `subjectId` matches that topic's subject;
- no duplicate URLs, no search-result or channel URLs used as lectures;
- every topic resolves through the same registry the app uses
  (`shared/data/kb/visualizations.ts`) — no duplicated renderer logic;
- per-topic-exclusive renderers stay on their own topic (heart dataset, TOF,
  cardiac cycle, skull, apoptosis, spine, retina);
- any configured topic that resolves to `unavailable` is an error;
- every file-backed asset exists under `frontend/public`;
- every atlas structure is a real node in `anatomy-male.glb`;
- no two topics show an identical structure set from the shared atlas, and the
  heart mesh is never shared;
- for real-anatomy configs without a procedural model, every `partNotes.partId`
  and stage `presetKey` is present in `anatomyKeys`;
- warnings for a visualization with no stages or no part notes.

Exit code is non-zero on any error, so it can gate CI later.

## Browser check (2026-12-02): topic routing

Executed at 1440×900 in the dev server: every mapped topic was selected from the
syllabus, the Interactive Visual tab opened, and the rendered text/structures
checked, including subject switches. Heart dataset (18 structures), Liver,
Kidney, Lung, Eye, Vertebral column, Perineum, Skull (diagram + 3D schematic),
Cardiac cycle (Wiggers + 3D), Apoptosis, TOF, Thoracolumbar spine and Retina all
showed their own resource. `physiology-action-potential` showed the labelled
unavailable panel with no canvas. Switching back to Heart left no previous organ
behind. Console had no React errors; all `/api/describe` calls returned 200; the
only failed requests were cancelled (`net::ERR_ABORTED`) by fast topic switches.
Details and screenshots: `docs/TOPIC_VISUALIZATION_MAPPING_FIX.md`.

Also found and fixed this pass: the old `ThreeDScene` catch-all rendered the
TOF heart for any topic without a model (the reported Liver screenshot), and
`InteractiveVisuals` defaulted to the cardiac-cycle diagram. Both catch-alls are
gone. The audit also caught `anatomy-perineum` declaring uterus/vagina, which do
not exist in the male atlas model; the topic now says so instead.

## Platform audit (2026-12-02)

The audit in `scripts/audit/platform-audit.mjs` reads the live knowledge base,
not the planning inventory, and writes `docs/PLATFORM_AUDIT.md` and
`docs/TOPIC_READINESS.md`. Measured state (0 errors):

- 19 subjects, **116 study topics**; `/library` instead reports a separate
  **494-topic planning inventory** with only **17 titles matching** the study
  KB. The two lists are not reconciled; the coverage page is not a progress
  measure for the study workspace.
- 13 topics have a visualization, 50 a mapped lecture, 28 an MCQ, and **58 have
  none of the three**. 29 PYQs exist in total.
- **0 curated study notes** in the KB. Topic text is 3D summaries, structure
  notes and LLM-derived descriptions.
- 0 assets or explanations are clinically reviewed.
- Missing features: study planner, bookmarks, clinical case library, radiology
  viewer, accounts. (Timed tests, dashboard and spaced repetition now exist.)

## Timed mock test (new)

`/exam` draws a random test from the question bank, with configurable subject,
question count, duration and negative marking (0 / 0.25 / 0.33 / 1). It has a
timer with auto-submit, question palette, mark-for-review, submit confirmation,
score/accuracy/subject/difficulty analytics and a per-question review with
distractor reasons. Attempt history is stored locally (last 10). The setup
screen states that exam/year tags are curator-supplied and unverified, and that
official marking rules must be confirmed. Verified in the browser: answered 2
of 20, submitted, got 0.75/20 (1 correct, 1 wrong), accuracy 50%, subject and
difficulty breakdowns, review, and a persisted attempt. A 1-minute test was
then run to expiry: it auto-submitted once at 1:00, recorded the 1 correct
answer, and showed the result screen. Keyboard 1–4 selection and arrow
navigation were exercised in that run.

Found and fixed while testing: the countdown used a decrementing counter, so a
throttled tab drifted and could submit with a wrong elapsed time. It now uses a
wall-clock deadline plus an explicit start timestamp; elapsed time is measured
from the real start.

## Dashboard and revision (2026-12-02)

`/dashboard` (new landing route) reports real numbers from the KB and local
storage: 116 topics, topics opened, 13/116 visual resources, cards due, continue
learning, weak topics (topic quizzes under 60%), weak mock-test subjects, recent
attempts and a 19-row subject table. Every control navigates or opens a topic.

`/revision` (new) builds its deck only from the 29 bank questions, schedules with
a simplified SM-2 (Again 10 min, Hard/Good/Easy increasing intervals), and keeps
state in this browser. Verified: due 29→27 after two ratings, one card scheduled
for the next day, keyboard rating worked. No content is invented for the deck.

`/library` now states that its 494-topic planning inventory is separate from the
116-topic study KB and is not study-workspace progress.

## Not executed (do not read as passing)

- **No mobile/touch testing** beyond one narrow (430 px) viewport check of
  `/exam`; no tablet/landscape pass, no touch gestures.
- **No Lighthouse/a11y/performance run.**
- **No visual check of the 58 videos** beyond oEmbed metadata; oEmbed does not
  prove the content matches the topic or that playback is permitted in every
  region.
- **No clinical accuracy review of any model or teaching note** — all panels are
  marked *anatomical review pending* in `docs/MEDICAL_ANATOMICAL_REVIEW.md`.
- Backend `npm test` (smoke suite) was not run: it needs both servers plus the
  live API and is not required by these edits.

## Known risks

- `scripts/audit/topic-coverage.mjs` relies on Node type stripping, so it needs
  Node ≥ 22.6 (Node 24 here). The deployed app still targets Node 20+.
- `anatomy-male.glb` is one male whole-body atlas shared by six anatomy topics;
  each isolates its own structures, but it is not a bespoke organ scan, and
  female pelvic viscera are absent from it (stated in the perineum topic).
- 103 of 116 topics have no visualization and now show an unavailable state;
  they are not marked complete.
