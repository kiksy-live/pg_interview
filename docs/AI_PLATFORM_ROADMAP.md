# AI Medical Platform — audit, gap analysis and delivery plan

Status of the platform against the "ultimate master prompt". This is a **programme**, not one
change: it names what already exists, what is missing, and what was actually built in this pass.
Nothing here is claimed as finished unless the "Built and verified" column says so.

---

## 1. Existing architecture (audited, not assumed)

| Layer | What exists | Reuse decision |
| --- | --- | --- |
| Frontend | Next.js (App Router), TypeScript, Tailwind, `frontend/app/*`, components in `frontend/components/*` | Extended, never forked |
| Backend | Node/Express + TypeScript in `backend/src`, mounted at `/api`, rate limiters, CORS allowlist | Extended |
| Knowledge base | `frontend/shared/data/kb/` — 19 subjects, topics with stages/notes, `DIAGRAMS` registry (nodes/edges/stages/parts/quiz), PYQ bank, videos | Single source of truth for teaching |
| RAG | `backend/src/rag/retrieve.ts` + `buildContext` over KB chunks; caches answers by fingerprint | Used by `/describe`, `/viva`, `/tutor/answer` |
| 3D anatomy | `frontend/components/anatomy/*` + `threeDConfig` per topic; model audit script `scripts/audit/anatomy-models.mjs` | Reused as-is |
| MCQs / PYQs | `shared/data/kb/pyqs.ts`, MCQ engine, `/api/mcq/explain`, provenance fields | Reused |
| Exams | `frontend/components/exam/ExamRunner.tsx` (1,069 lines), central exam patterns in `shared/data/kb/exams.ts`, localStorage attempts, timer, palette | Reused |
| Revision | `frontend/lib/revision.ts` — SM-2 style `rateCard`, due cards, `revision_state_v1` | Reused |
| Viva | `backend/src/llm/viva.ts` — RAG-grounded examiner with deterministic fallback | Reused |
| AI | Google Gemini via `@google/generative-ai`, key only on the backend (`.env.local`) | Reused |
| Auth | **None** (single-student device-local app); progress in localStorage, tutor sessions owned by an opaque `ownerToken` | No new auth invented |
| Deployment | `render.yaml` (API), Vercel (web), `.env.example` for both | Unchanged |

## 2. Gap analysis (what the prompt asks vs what exists)

| Module | Reality today |
| --- | --- |
| AI Live Faculty (voice, bilingual, barge-in, resume) | **Built** (previous pass): planner from KB, Web Speech ASR/TTS, Gemini Telugu narration + grounded answers, typed-input barge-in, session resume, notes, PDF |
| **Real stroke pen** | **Built in this pass** — see §4 |
| Topic workspace with 7 tabs | Partial: topic page has learn/explore/practice/revision surfaces but not unified as tabs |
| Clinical case simulator | Missing |
| Image-based PG lab | Missing (no licensed image assets in repo — cannot fabricate) |
| Interpretation labs (ECG/ABG/PFT…) | Missing |
| Confusion buster | Missing as a page; KB has comparison notes |
| Weakness radar / analytics | Partial: attempts exist locally; no cross-module accuracy dashboard |
| Study planner | Missing |
| Full-length mocks | Exists (NEET/INI patterns + timer); server-authoritative timing **not** implemented (browser timer) |
| Notes/revision sync with lesson | Partial: notes generated per lesson; not fed into the SM-2 deck |

## 3. Architecture for the new work

```
frontend/lib/handwriting/     pure, testable stroke engine (no React)
  glyphs.ts                   single-stroke glyph data (letters, digits, symbols)
  index.ts                    layout, wrapping, timing, replay helpers
frontend/components/tutor/
  PenText.tsx                 animated stroke renderer + pen tip
  TeachingBoard.tsx           consumes PenText for headings/explanations
backend/tests/handwriting.test.mjs   engine contract tests (11)
```

Design rules kept from the existing app: pure logic in `lib/`, React only renders; no new
dependencies; no secrets in the browser; backend validates every whiteboard event.

## 4. What this pass actually implemented (the highest-priority feature)

**Real stroke-based pen**, not a font trick:

- Glyph data is pen **stroke polylines** in a 100-unit em box (`glyphs.ts`), covering Latin upper
  and lower case, digits, and the medical/maths symbols used in lessons (`× ÷ ≈ ± → ≤ ≥ µ ° · — − &`).
- `planWriting()` turns text into strokes with: word wrap inside a width, per-glyph advance,
  deterministic jitter/tilt and baseline sway (seeded — replay is exact), pen lifts between
  strokes, and a timestamp per point.
- Pen speed is **board pixels per second** (default 760), so pace does not change with font size.
- `PenText` draws the strokes progressively with a **pen tip cursor**, honours
  `prefers-reduced-motion` (draws finished writing), and scales with lesson playback rate.
- `visiblePoints` / `strokePath` / `penTipAt` give deterministic replay data and a smooth pen tip.
- Telugu (and any uncovered character) is **typeset in place, one run at a time**: the layout
  measures it, the rest of the line is still written with the pen, and the run is reported in
  `unsupported[]` + `fallbacks[]`. No guessed or malformed shapes are ever drawn.

Tests (13, all passing) assert: every glyph is ≥2-point strokes and stays in its box; timestamps
monotonic; pen lifts between strokes; long text wraps inside the column; determinism per seed;
Telugu and other unknown characters fall back per run while the rest of the line is still written;
speed changes duration; replay reveals monotonically and ends complete.

### Not yet true (honest list)

- Letterforms are a **single-stroke teaching font**, not learned human handwriting; lowercase uses
  small-cap shapes at x-height. No handwriting dataset is bundled.
- **Telugu handwriting** does not exist: no stroke data, no dataset integrated. Telugu runs are
  typeset inside otherwise handwritten lines, not handwritten.
- Diagram **labels inside shapes** are still typeset; `add_label` text is written with the pen.
- Writing styles (cursive/neat/rapid) are not implemented beyond speed.
- Pressure variation is not available (no stylus pressure on this path); width varies slightly per stroke only.
- Student ink layer, per-stroke erase, and annotation tooling are not built (AI layer only).
- Voice/pen sync is per teaching step, not per word: the board writes a step's text while the step
  is spoken. Only the caption follows the voice word by word (see below); the pen does not.

### Classroom pass: captions, title underline, history, exports

- **Live captions** sit at the bottom centre of the board: the spoken sentence, with the current
  word highlighted. Word position comes from the speech engine's boundary events; when a browser
  does not send them, the caption advances on a timed estimate so the highlight still moves.
- The title gets the teacher's **red hand-drawn underline**, drawn after the ink with a small wobble.
- Speed control is **0.75x / 1x / 1.25x** and is now shown on small screens too.
- **Board history**: a strip above the board shows the steps already taught. Picking one shows that
  step's finished board at once (no replay) and hides the caption; **Live** returns to the lesson.
  A lesson that moves to a new step always returns to the live board.
- **PNG and PDF export** of the board, next to the existing SVG export. PDF goes through the
  browser print dialog, so no PDF library was added.
- **Pen renderer rewritten for frame cost**: one requestAnimationFrame loop writes each stroke's
  `d` attribute and moves the pen tip group by ref. A frame no longer triggers a React render, and
  finished strokes are set once and skipped. Ink is `#1b1b3a` at 2.5-3 board units with round caps
  and joins; nothing fades in any more.
- Writing fits the sentence: the board gives each written block a share of the step's estimated
  speaking time, so the ink lands with the voice. Pause freezes the pen; resume and replay restart
  it from the first stroke.
- Pace is **characters per second** (22, ±15% per letter), with a longer breath after punctuation
  and about 150 ms between lines. The old board-pixel speed is still available through `speed`.
- **Seek**: `PenText` takes `progress` (0-1) and paints that part of the writing at once. The debug
  page at `/tutor/pen` uses it for a scrub bar.
- **Pen test board** at `/tutor/pen` (linked from the tutor page): writes a sample title and
  paragraph at 0.75x / 1x / 1.25x with pause, replay and seek. Screenshot:
  `docs/screenshots/tutor-10-pen-test.png`.
- Evidence: `docs/screenshots/tutor-08-captions-underline.png` (mobile width: handwritten title
  with red underline, caption with a highlighted word, history strip, speed preset) and
  `docs/screenshots/tutor-09-pen-writing.png`.
- Not checked: the PNG/PDF downloads were not exercised in this browser, and the desktop capture
  was not usable because the screenshot tool returned a wrong page size after a viewport resize.
- The pen test board was checked only as still frames: this browser paused the tab, so
  requestAnimationFrame stopped and the writing did not move. Seek and the ink itself were checked.
- Writing time is **estimated** from the sentence's word count and the playback rate. Browser speech
  reports no audio length, so "finish with the voice" is close, not exact, until a streaming TTS
  provider returns real durations.

## 4b. Marker whiteboard demo (`/tutor/whiteboard`)

A separate component set under `frontend/components/board/`, so the lesson board is untouched:

- `ink.ts` builds **filled variable-width marker outlines** from centerlines: thin at the start and
  the lift-off, thick in the middle, with edge wobble. Text is laid out from the app's own glyph
  table with per-letter size (Â±4%), baseline drift, 4Â° slant and spacing variation, and word /
  punctuation pauses. Nothing is a constant-width line.
- `referenceLesson.ts` is the scene as data: title and red double-pass underline, two notes, crowned
  stick figure with a cup (`HUMAN DRINK`), red vessel with six circles (`ALCOHOL GO`) and a
  hand-drawn arrow, then the `blood` pop word. Timeline is built before playback; ~35 s at 1x.
- `WhiteboardDemo.tsx` draws it in one rAF loop, mutating path `d`, the marker group and the pop
  word through refs. The board has an off-white surface, grain, erasing smudges, vignette, gloss, an
  aluminium frame and a marker tray. The marker is a dry-erase pen at about 60Â°, tip on the point.
- Controls: play/pause, replay, seek, 0.75x/1x/1.25x, progress. Debug sliders: pressure, jitter,
  pen speed, texture strength. The marker and ink use `mix-blend-mode: multiply`, an feTurbulence +
  feDisplacementMap rough-edge filter and a 0.3 blur bleed.
- Evidence: `docs/screenshots/tutor-11-marker-board-final.png` (seeked to 100%).
- Not built yet in this demo: hand silhouette, marker sound, eraser and `erase_region` /
  `wipe_board`, split-board doubt panel, and TTS-duration sync (the demo runs on its own timeline).
  The lesson board keeps its own pen engine; this demo is not wired into lessons yet.

## 4c. Live Tutor reference stage (`/tutor/live`)

Phase 1 of the Live Tutor rebuild, in `frontend/components/live/`:

- `alcoholLesson.ts` is the lesson as **hardcoded JSON**: steps with `concept_id`, `concept_title`,
  `narration` and actions (`write_title`, `write_text`, `draw_icon`, `draw_shape`, `label`,
  `pop_word`, `pause`, `clear_board`).
- `engine.ts` turns the JSON into a **pen timeline**: text is wrapped and auto-shrunk before any
  timing exists, and each stroke gets a start and end time. Pace is 6-9 letters/s with ±15%
  variation, 25 ms pen lifts, 70 ms between words, 150 ms after punctuation, 140 ms between steps.
  The title's red double underline is drawn after the title, and the `blood` word pops with an
  overshoot (0.5 to 1.1 to 1) over 260 ms at -3°.
- `LiveTutorDemo.tsx` is the app shell for the scene: sidebar with the study methods (Live Tutor
  active), topic header, plain white 800x600 board, plain captions at the bottom right with the
  spoken word in `#d6e6ff`, top-right play/pause, speed, replay and seek, and the bottom bar with
  "Type instead of talking", mic and red End. Typing stops the lesson at the current stroke.
- Ink: filled outlines from a 2.7 px body pen and 3.3 px title pen, rounded joins, and a light
  edge filter only (`feTurbulence` 1.25, 1 octave, `feDisplacementMap` 0.7).
- Layout: title at x 36, y 34, 30-34 px, at most 70% of the board, shrunk to fit, with a red
  double-pass underline (3.3 and 2.7 px) drawn after it. Body text 20-26 px. The board is capped at
  960 px wide and centred.
- Letters lean by one rotation of 7°, so tall capitals lean no more than the rest of the line. One
  pen width per letter, 0.45 px edge jitter and 1.5 px baseline drift.
- The marker is 70% size at 60° from horizontal, tip on the writing point, with a soft shadow at
  the tip. Rules and underlines hide it, so it never covers the title.
- Glyphs: `&` was redrawn (the old shape read as `$`), and `t` was narrowed. Greek `α β`, `…`, `é`,
  `₹` and `³` were added. A character with no glyph is drawn as a rough placeholder box and logged
  in dev — never swapped for a lookalike. `backend/tests/live-glyphs.test.mjs` checks every
  character in every knowledge-base lesson.
- Debug sliders for letters/s, jitter, slant and pressure live under the bar, plus a lite-mode
  checkbox that drops the edge filter.
- Evidence: `docs/screenshots/tutor-14-live-tutor.png`.
- **Voice (browser)**: the teacher speaks each step's narration with `speechSynthesis` through the
  shared `lib/tutor/voice` wrapper. Speech waits for the first real tap or key (browser autoplay
  rule), follows the playback rate, and stops the moment the student types, pauses, mutes or ends.
- **Schema**: `frontend/lib/live/schema.ts` uses **Zod** to validate the lesson JSON: 20-word
  narration limit, 1-12 actions per step, board coordinates, known action types, and
  `parseLessonWithRetry` for the LLM route. Tests: `backend/tests/live-lesson.test.mjs` (5 passing).
### One stage for lessons

- The marker demo page and its scene builder are deleted. Geometry now lives once in
  `frontend/lib/pen/ink.ts`, the stroke font once in `lib/handwriting/glyphs.ts`, and the timeline
  once in `components/live/engine.ts`.
- `frontend/lib/live/fromPlan.ts` converts a knowledge-base `LessonPlan` into Live Tutor lesson
  JSON: heading to title with underline, body text wrapped and moved from the 1000-wide planner
  board to the 800-wide stage (x × 0.8), boxes/pills to rectangles, circles to circles, arrows to a
  line with a hand-drawn head, tables to written lines, highlight regions to their label. Narration
  is cut to 20 words, and every step starts with `clear_board`, so steps never stack on the board.
- `/tutor/lesson` now renders the Live Tutor stage with that converted lesson, so every topic keeps
  its content, its captions and its voice. Example checked: *Skull Bones & Foramina* (191 strokes at
  60% seek, captions from the KB narration).
- The old classroom is kept at **`/tutor/classic`** with its notes, transcript, quiz, session resume
  and board export, until those panels move to the new stage. It still uses the older `PenText`
  renderer, so one renderer has not yet replaced it.
### Phase 1: scene, planner, ids and the new actions

- Reference scene checked against the spec: crown base y 112 with teeth to y 90, head centre
  (78,132) r 20, open-top cup x 106-124 / y 112-134, legs to y 244, labels at (34,262) and
  (268,262), vessel x 250-490 with three cells, `blood` at (254,213) size 52, tilt -3°, 260 ms
  overshoot. `backend/tests/live-scene.test.mjs` keeps these numbers fixed.
- `frontend/lib/live/planner.ts`: 12 x 8 grid over 800x600, cell centres, snap to cell, block
  rectangles, overlap test, and a title row plus caption row that stay clear. The engine places
  corner notes with it; the LLM placement pass will use it in Phase 3.
- Every drawn action carries an `id`, and every stroke of that element carries the same
  `elementId`, so a later step can point at or restore what was drawn.
- New actions in the engine: `point_to` (blue arrow plus ring), `annotate` (second colour plus a
  ring round the words), `erase_region` (rub mark, then the covered strokes disappear),
  `wipe_board`, `split_board` and `restore_snapshot` (recorded as layout events for the doubt
  flow), and `parking_lot_note` (a corner note on the first free grid cells).
- Debug page at **`/tutor/debug`**: the reference scene with the tuning panel open — letters/s,
  jitter, slant, pressure, filter strength, and the lite-mode switch.
### Phase 2: voice providers, word sync, step timing and barge-in

- `frontend/lib/voice/`: `TTSProvider` and `STTProvider` interfaces (`types.ts`), the browser
  implementations (`browser-tts.ts`, `browser-stt.ts`) and `registry.ts`, which is the one place to
  swap in ElevenLabs, Azure or Deepgram later. The board talks only to the interfaces.
- Word sync: `boundary` `charIndex` becomes a word index for the caption and the pen. A voice that
  sends no boundary within 700 ms is followed by a 14 chars/s timer (`estimated: true`), and the
  sentence end re-syncs the highlight to the last word.
- Step timing (`lib/live/timing.ts`): the estimated speech length sets a step factor (0.6-1.6), so a
  slow voice slows the pen and a short one speeds it up. When the real `end` arrives with ink left,
  the rest is compressed into a short tail (up to 3x) so the pen never finishes a sentence alone.
- Barge-in: the microphone's `speechstart` cancels speech at once, freezes the pen and keeps the
  step and time (`resumeRef`). Typing does the same. A notice says the lesson is paused there.
- Voice and speech-rate pickers live in the tuning panel, next to the pen sliders.
- Fallbacks: no recogniser shows one line and typed input keeps working; no voices means captions
  only. Tests: `backend/tests/live-voice.test.mjs` (15 passing) covers word mapping, the estimate,
  the step fit, cancel as barge-in, and the STT hand-over.
### Phase 3: script schema, generator, doubt and rewind

- `frontend/lib/live/script.ts`: Zod `LessonScript` -> `Scene` -> `Step` -> `Action` (the action
  union is shared with `schema.ts`), inferred types exported, `parseScript`, `scriptToLesson`,
  `firstSceneLesson` and `conceptIndex`.
- `frontend/lib/live/generator.ts`: `POST /api/tutor/script`, Zod validation, one retry with the
  validator's own messages, cache write, and a friendly failure that keeps the last lesson. The
  cache is `lib/live/cache.ts`, per (topic, level), versioned, 7-day TTL, at most 12 entries.
- `generateScriptInSteps` asks for the opening scene alone first (`stage: "first"`), hands it over
  at once, then asks for the remaining scenes (`stage: "rest"` plus the planned scene titles) and
  merges them. A failed tail keeps the opening scene on the board, and the full script is cached
  only when it is complete. A cached lesson goes to the stage in one call.
- `frontend/lib/live/intents.ts`: the eight intents, a Zod result schema, a local rule classifier
  and a remote call that falls back on any failure.
- `frontend/lib/live/doubt.ts`: `planDoubt` picks split board, rewind, park, voice-only or clarify;
  `buildDoubtLesson` lays the explanation out as a blue board step. `lib/live/doubtContent.ts` asks
  the grounded answer route for the words and falls back to the step's own sentence.
- `frontend/lib/live/session.ts` and `lib/live/snapshots.ts`: step position, taught concepts,
  confusion count (second miss -> basic level + mini quiz), a last-in-first-out resume stack, and
  tiny snapshots (time, step, stroke count) that restore the board exactly.
- Split board in the stage: the lesson shrinks to 60% and a "DOUBT" panel writes the answer on the
  right in blue ink and speaks it. When it ends, the bridge line plays and the lesson resumes at
  the same stroke and word. Parking, off-topic and quiz answers reply by voice only and continue.
- The stage is switched on: `/tutor/lesson` draws the knowledge-base lesson at once and asks for a
  script in the background. The opening scene replaces the board when it arrives, then the full
  lesson. A failure leaves the knowledge-base lesson in place with a quiet "Saved lesson" line.
  A lesson swap resets the spoken step, doubt and tuning state, so no old word leaks in.
- Review fixes: a resumed lesson speaks its sentence again; only a real "I am confused" raises the
  confusion count (an off-topic remark no longer moves the student to the basic level); a doubt
  opened during a doubt answers and returns to one place, not to nothing; "we saw that earlier"
  moves the board back to the earlier concept; snapshots no longer count cleared strokes; a long
  grounded answer is cut to one board column; a short message gets one clarifying question by
  voice instead of a panel.
- Backend: `POST /api/tutor/script` and `POST /api/tutor/intent` in `routes/tutor.ts`, backed by
  `src/llm/lesson.ts`. Both answer 503 when no model key is configured, and the browser then uses
  the local rules.
- Tests: `backend/tests/live-script.test.mjs` (21 passing) covers the schema, mapping, cache,
  retry, keep-last failure, first-scene-first generation and its merge, snapshots, nested resume,
  confusion levels, intents and doubt plans.
- Not built in this stage: notes, flashcards, quiz and export on the new stage, and a saved session
  library.

## 5. Database changes

None in this pass. The tutor Prisma models (`TutorSession`, `TutorTranscriptLine`,
`TutorWhiteboardEvent`, `TutorNote`, `TutorFeedback`) already exist as schema only; no migration is
run because no Postgres is configured locally. Stroke replay data is stored in the session event
payload (client) and validated by the backend validator.

## 6. Providers / infrastructure

- Existing: Google Gemini (translation + grounded answers), Render (API), Vercel (web).
- No new provider was added. SEO/analytics none. No secrets moved client-side.

## 7. Phases

| Phase | Scope | State |
| --- | --- | --- |
| 1 | Audit + contracts + live tutor vertical slice | done (previous pass) |
| 2 | **Stroke pen engine + board integration + tests** | done (this pass) |
| 3 | Telugu stroke data or documented fallback; writing styles; per-word sync | not started |
| 4 | Whiteboard layers (student ink, annotation, per-stroke erase), backend stroke events | not started |
| 5 | Unified topic workspace tabs over existing surfaces | not started |
| 6 | Clinical case simulator + interpretation labs (needs licensed assets) | not started |
| 7 | Weakness radar + planner over real attempt data | not started |
| 8 | Server-authoritative exam timing + section locking | not started |

Each later phase must keep the same rule as this one: build it, test it, and report what is
partial.
