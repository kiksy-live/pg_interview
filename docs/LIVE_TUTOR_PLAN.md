# AI Live Teacher — build plan

Target: replace `/tutor/lesson` with the Live Tutor stage. A student picks a topic and an AI
teacher speaks in English while it writes and draws on a whiteboard, stroke by stroke.

Reference scene: the Studley "Live Tutor" board (crowned stick figure, red blood vessel, popping
"blood" word).

---

## 1. Where the code is today

Phase 0 and part of Phase 1 are already built and checked:

| Part | File | State |
| --- | --- | --- |
| Stroke font (single-line, centerline) | `frontend/lib/handwriting/glyphs.ts` | Done. Letters, digits, punctuation, `α β … é ₹ ³`. Coverage test passes. |
| Ink geometry and text layout | `frontend/lib/pen/ink.ts` | Done. Variable-width outlines, rotation slant, wrap and measure. |
| Scene JSON -> pen timeline | `frontend/components/live/engine.ts` | Done. Title, text, icons, shapes, arrow, pop word, clear. |
| Reference lesson (hardcoded) | `frontend/components/live/alcoholLesson.ts` | Done. Matches the reference scene coordinates. |
| Stage UI (shell, board, controls, captions) | `frontend/components/live/LiveTutorDemo.tsx` | Done. Sidebar, header, 800x600 board, controls, input bar, lite mode. |
| Zod lesson schema + retry | `frontend/lib/live/schema.ts` | Done. Discriminated union, `parseLessonWithRetry`. |
| Knowledge-base plan -> lesson JSON | `frontend/lib/live/fromPlan.ts` | Done. Every topic keeps its lesson. |
| `/tutor/lesson` | `frontend/app/tutor/lesson/page.tsx` | Done. Builds the plan, converts, renders the stage. |
| Old classroom | `frontend/app/tutor/classic/page.tsx` + `frontend/components/tutor/*` | Kept. Notes, transcript, quiz, export. To be retired in Phase 4. |
| Browser TTS (partial) | `frontend/lib/tutor/voice.ts` | Speak, stop, voice list. No word boundary, no provider interface yet. |
| Browser STT | `frontend/lib/tutor/voice.ts` | Recogniser exists. Not wired to barge-in. |

Missing against your spec: scenes, 12x8 grid planner, element ids, snapshots and rewind,
`split_board`, eraser, `point_to`, `annotate`, `parking_lot_note`, script cache, LLM route, intent
classifier, doubt flow, notes/flashcards/quiz on the new stage, PNG/PDF export, debug page,
provider interfaces, word-synced captions, step timing fit.

---

## 2. Choices I made (tell me if you disagree)

1. **Stroke font: keep the app's own single-line table**, not Hershey/Relief. It is the same kind
   of data (centerlines on a 100-unit em box), it is already unit-tested for every character in
   every knowledge-base lesson, and it carries the symbols your content needs (`→ α β ₹ ° ±`). A
   Hershey port would add a font file and rewrite 500+ glyphs for no visible gain.
2. **No `perfect-freehand`.** `lib/pen/ink.ts` already makes filled, pressure-tapered marker
   outlines with round joins. Your spec allows "perfect-freehand or equivalent". One dependency
   less.
3. **Do not use `stroke-dasharray` for the reveal.** A dash reveal cannot show variable width.
   The pipeline fills the outline of the part drawn so far, per frame, through refs. Result is the
   same stroke-by-stroke look, with a real marker width.
4. **Keep the 800x600 board cap at 960 px**, as built. The board never scales up past that.

---

## 3. Target folder structure

```
frontend/
  app/
    tutor/
      page.tsx                 topic picker (exists)
      live/page.tsx            reference scene (exists)
      lesson/page.tsx          -> becomes the real Live Tutor entry (exists, will grow)
      debug/page.tsx           NEW  sliders: jitter, speed, slant, pressure, filter
    api/                       (none; the LLM route lives in backend)
  components/
    live/
      LiveTutorStage.tsx       NEW  shell + board + controls (renamed from LiveTutorDemo)
      LiveBoard.tsx            NEW  SVG board, refs, one rAF loop
      BoardView.tsx            NEW  sidebar, header, captions, bottom bar
      DoubtPanel.tsx           NEW  split board + doubt explanation
      LessonRecap.tsx          NEW  end-of-lesson summary, notes, quiz links
    tutor/                     legacy classroom, retired in Phase 4
  lib/
    live/
      alcoholLesson.ts         exists  reference lesson
      engine.ts                exists  action -> timeline (grows: scenes, ids, eraser)
      schema.ts                exists  Zod schemas + retry
      fromPlan.ts              exists  knowledge-base -> lesson
      script.ts                NEW  LessonScript/Scene/Step/Action schemas + types
      generator.ts             NEW  LLM call, safeParse, one retry, cache
      cache.ts                 NEW  per (topic, level) script cache
      planner.ts               NEW  12x8 grid snap, collision-free placement
      session.ts               NEW  currentStep, taught, level, confusions
      snapshots.ts             NEW  snapshot at step end, restore, resume stack
      intents.ts               NEW  interruption classifier schema + call
      doubt.ts                 NEW  doubt flow state machine
    voice/
      types.ts                 NEW  TTSProvider / STTProvider interfaces
      browser-tts.ts           NEW  speechSynthesis + boundary word sync
      browser-stt.ts           NEW  SpeechRecognition + interim + barge-in
      registry.ts              NEW  choose provider, fallbacks
    tutor/
      plan.ts, types.ts, sessions.ts, notes.ts, intents.ts, voice.ts, whiteboardEvents.ts
                               exists  shared logic; `voice.ts` keeps the legacy API until Phase 2
  shared/
    (unchanged)
backend/
  src/llm/lesson.ts            NEW  POST /api/tutor/lesson (Zod-validated, retry)
  src/llm/intent.ts            NEW  POST /api/tutor/intent (classification)
  tests/live-*.test.mjs        NEW  see section 7
```

---

## 4. Files to add, move, delete (approval needed for moves and deletes)

### Add
- `frontend/app/tutor/debug/page.tsx`
- `frontend/components/live/LiveTutorStage.tsx`, `LiveBoard.tsx`, `BoardView.tsx`,
  `DoubtPanel.tsx`, `LessonRecap.tsx`
- `frontend/lib/live/script.ts`, `generator.ts`, `cache.ts`, `planner.ts`, `session.ts`,
  `snapshots.ts`, `intents.ts`, `doubt.ts`
- `frontend/lib/voice/types.ts`, `browser-tts.ts`, `browser-stt.ts`, `registry.ts`
- `backend/src/llm/lesson.ts`, `backend/src/llm/intent.ts`
- `backend/tests/live-timeline.test.mjs`, `live-schema.test.mjs`, `live-resume.test.mjs`,
  `live-intent.test.mjs`

### Move (logic reused, not rewritten)
- `frontend/components/live/LiveTutorDemo.tsx` -> split into `LiveTutorStage.tsx` +
  `LiveBoard.tsx` + `BoardView.tsx` (same git history, no behaviour change).
- `frontend/lib/tutor/notes.ts`, `sessions.ts`, `plan.ts` -> imported by the new stage as shared
  modules. No file move needed; only the import path changes.
- `frontend/components/tutor/useTutorSession.ts` -> `frontend/lib/tutor/useTutorSession.ts` in
  Phase 4, so the hook is not tied to the old component folder.

### Delete (only after Phase 4 passes, and only with your yes)
- `frontend/app/tutor/classic/page.tsx`
- `frontend/components/tutor/Classroom.tsx`, `TeachingBoard.tsx`, `PenText.tsx`
- `frontend/lib/handwriting/index.ts` (the old layout module) once nothing imports it
- `frontend/app/tutor/live/page.tsx` if the debug page replaces it

Nothing is deleted in Phases 1-3.

---

## 5. Phases

Each phase ends with a short demo summary and a screenshot.

### Phase 1 — pen engine and the reference scene (mostly built)
Left to do:
- `planner.ts`: 12x8 grid snap, keep-out bands for the title and captions, collision check.
- Element ids on every drawn action; scenes (`4-6`) in the script type.
- New actions in the engine: `point_to`, `annotate`, `erase_region` (eraser rub animation),
  `wipe_board`, `split_board`, `restore_snapshot`, `parking_lot_note`.
- Reference scene exact pass: crown at y 90-112, cup at x 106-124, vessel 250-490, "ALCOHOL GO"
  ink, 3 circles, "blood" at (254,213) size 52, tilt -3°, overshoot 0.5->1.1->1 in 260 ms.
- `debug/page.tsx` with sliders for jitter, speed, slant, pressure, filter strength.
- Checks: `tsc`, ESLint, build, `live-glyphs`, `handwriting`, screenshot at 1x.

### Phase 2 — voice
- `lib/voice/*` provider interfaces. `BrowserTTS.speak(text, {onWord, onEnd})` using `boundary`
  `charIndex`; estimate fallback at `chars / (rate * 14)`; re-sync at sentence end.
- Caption highlight and pen progress follow the spoken word.
- Step timing: write against the estimate, then stretch or compress the remaining strokes when
  `end` fires.
- `BrowserSTT`: en-US, interim text in the input bar, barge-in cancels speech inside 200 ms,
  freezes the pen mid-stroke, pushes a resume point.
- Voice and rate pickers (prefer Google US English, Microsoft Natural, then any en-*).
- Fallbacks: no STT or mic denied gives one notice line; typed input behaves the same; no voices
  means captions only.
- Tests: timeline controller (pause, seek, speed), word-sync estimate, barge-in freeze/resume.

### Phase 3 — scripts, doubt, rewind
- `script.ts` Zod schemas: `LessonScript`, `Scene`, `Step`, `Action` (discriminated on `type`),
  inferred types exported.
- `backend/src/llm/lesson.ts`: prompt with teaching rules, `safeParse`, one retry with the Zod
  error messages, friendly failure that keeps the last valid lesson, `cache.ts` per
  (topic, level). First scene only is generated first, so the lesson starts in under 3 s.
- `session.ts`, `snapshots.ts`, resume stack.
- `intents.ts` classifier: `doubt_current`, `doubt_past`, `doubt_future`, `example_request`,
  `repeat_request`, `confusion`, `off_topic`, `quiz_answer`; ambiguous gets one clarifying
  question.
- `doubt.ts` + `DoubtPanel.tsx`: split board at 60/40, blue ink, fresh analogy, fade out, bridge
  line "Okay, let's get back to where we were," resume at the exact stroke and word.
- Never repeat wording; after 2 confusions on a concept, very basic explanation plus mini quiz.
- Tests: schema edge cases, intent schema, resume accuracy (same step and word), nested
  interruptions, snapshot restore.

### Phase 4 — after the lesson
- Notes, key terms, flashcards, 5-question quiz on the new stage, linked to the sidebar modes
  (`/notes`, `/flashcards`, `/quiz`) using the shared hooks.
- Session save and replay from `sessions.ts`.
- Board export PNG and PDF (port the working export from the old classroom).
- Move `useTutorSession` into `lib/tutor`.
- Then, with your approval, delete the files listed in section 4.
- Tests: notes build from a script, session save/load round trip, export size guard.

---

## 6. Quality bar
- Layout is planned before animation: nothing overlaps, nothing is cut off, nothing overflows.
- Captions always on. Keyboard: space play/pause, arrows seek, `r` replay, `m` mute.
- Pen and voice never drift: the step stretch/compress loop owns the difference.
- One rAF loop, refs only, no React state per frame.
- `prefers-reduced-motion` keeps the writing but drops the filter and the pop overshoot.

## 7. Test list
`backend/tests/`
- `handwriting.test.mjs` (exists, 13)
- `live-glyphs.test.mjs` (exists, 4)
- `live-lesson.test.mjs` (exists, 5) -> grows into `live-schema.test.mjs`
- `live-timeline.test.mjs` (new) pause, seek, speed, word sync, barge-in freeze
- `live-resume.test.mjs` (new) same step and word, nested interruptions, snapshot restore
- `live-intent.test.mjs` (new) classifier schema and fallbacks

## 8. Known limits
- Telugu has no stroke data: Telugu text is typeset, not hand-written.
- No audio device in this environment: voice is checked by unit tests and by the word-boundary
  data, not by ear.
- The QA browser tab runs hidden, so motion is checked from seek frames, not live playback.
