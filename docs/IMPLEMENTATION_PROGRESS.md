# Implementation progress

Last updated: 2026-12-02. Regenerate coverage tables with
`node scripts/audit/topic-coverage.mjs` (Node 22.6+ / 24 required — it imports
the `.ts` knowledge base directly).

## Audited baseline (this session, from the repository, not from memory)

| Metric | Value |
|---|---:|
| Subjects | 19 |
| Topics (existing IDs, all preserved) | 116 |
| Topics with a visualization config | 13 |
| Topics with no visualization | 103 |
| Videos in KB | 58 |
| Topics with a directly mapped lecture | 50 |
| Topics with no direct lecture | 66 |
| Knowledge-base files frontend/backend in sync | 3 / 3 |
| Structural audit errors | 0 |

Breakdown of the 13 visualizations: 7 real-anatomy (`anatomyKeys` on
`/models/anatomy-male.glb`), 1 dedicated HeartLab, 4 procedural/conceptual
(cardiac-cycle, apoptosis-pathway, tetralogy-of-Fallot, thoracolumbar,
eye-orbit), 1 procedural skull. **None is clinically reviewed.**

## Batch status

| Batch | Scope | Status |
|---|---|---|
| 1 | Audit, backups, tracker, QA script | **Done** — `backups/2026-12-02/`, `scripts/audit/topic-coverage.mjs`, `docs/*` |
| 2 | Six empty anatomy teaching panels | **Done (data + viewer), not visually verified** |
| 3 | Anatomy expansion (brachial plexus, ear, perineum) | **Partial** — perineum 3D added; brachial plexus and ear blocked |
| 4 | Physiology + biochemistry simulations | Not started |
| 5 | Pathology, pharmacology, microbiology | Not started |
| 6 | FMT, PSM, medicine | Not started |
| 7 | Surgery, OBGYN, paediatrics | Not started |
| 8 | Orthopaedics, ophthalmology, ENT | Not started (existing configs preserved) |
| 9 | Dermatology, psychiatry, anaesthesia, radiology | Not started |
| 10 | Video library for missing topics | **Partial** — 10 new verified lectures, 66 topics still unmapped |
| 11 | Full QA | **Partial** — static/type/data checks only, no browser pass |
| 12 | Final coverage report | Tables generated; not final |

## What batch 2 actually changed

- `frontend/shared/data/kb/subjects.ts`: `stages` + `partNotes` for
  `anatomy-heart`, `anatomy-liver`, `anatomy-kidney`,
  `anatomy-vertebral-column`, `anatomy-eye`, `anatomy-lung`. Every
  `partId`/`presetKey` is a real key in that topic's `anatomyKeys` (enforced by
  the audit script).
- `frontend/components/study/ThreeDViewer.tsx`: the stage selector, stage
  description, part-note card and pin button were hidden in Real Anatomy mode
  (`!isAnatomy` guards) — the actual reason the panels were blank. They now
  render in every mode, and a stage whose `presetKey` is an anatomy key selects
  that structure.
- `anatomy-heart` previously had `heartLab: true`, so `HeartLab` rendered and
  its stages/notes were reference data only. It now uses the dataset viewer,
  which renders the stages, the active stage description and the current
  `threeDConfig.summary`; each stage selects its `presetKey` structure.
- The store re-resolves persisted topic/subject/video objects against the KB on
  rehydrate, so an edited topic never keeps displaying its old summary.

## Heart quality benchmark (added 2026-12-02)

`anatomy-heart` no longer renders `HeartLab` (primitives). It renders the real
segmented Z-Anatomy mesh `/models/heart-zanatomy.glb` (4.7 MB, 18 selectable
structures, CC BY-SA 4.0) via `HeartDatasetViewer`, with attribution and licence
recorded in the KB and a structure-linked teaching note. See
`docs/HEART_MODEL_QUALITY_AUDIT.md` and the screenshot
`docs/screenshots/heart-topic-3d.png`. Still missing from that dataset: chordae,
separate septa/leaflets, endo/myocardium layers, pericardium, conduction system.

## What batch 3 actually changed

- `anatomy-perineum` gained a real-anatomy config
  (`pelvis`, `pelvic_floor`, `bladder`, `uterus`, `vagina`) with 3 stages and 4
  notes. **Corrected 2026-12-02:** uterus and vagina are not nodes in the male
  `anatomy-male.glb`, so the topic now uses `reproductive` and says in text that
  female viscera are absent from the shipped dataset.
- `anatomy-brachial-plexus` and `anatomy-ear` are **blocked**: the
  `open-anatomy-3d` catalog (147 structures) has no brachial-plexus or ear
  meshes, and no licence-verified GLB was sourced. They have verified videos but
  no 3D. Do not paper over this with primitive geometry.

## What batch 10 actually changed

Ten individual lectures added (all HTTP 200 via YouTube oEmbed, title and
channel read back on 2026-12-02), each with `verificationStatus: "verified"`,
`lastVerifiedAt`, `isFree`, `platform`, `language`, `resourceType`:
`anatomy-heart`, `anatomy-liver`, `anatomy-kidney`,
`anatomy-vertebral-column`, `anatomy-eye`, `anatomy-ear`, `anatomy-lung`,
`anatomy-perineum`, `physiology-gi`, `physiology-muscle`.

Rejected: a postpartum-haemorrhage candidate returned HTTP 401 and was **not**
added. Hub pages (Class Central, collegetube, Radiopaedia, channel homepages)
were **not** added as lectures — they are not individual videos.

## Visualization routing fix (2026-12-02)

Root cause: `ThreeDScene` ended with `<TetralogyFallotModel>` as a catch-all and
`InteractiveVisuals` ended with `<CardiacCycleVisual>`, so every topic without
its own model rendered a heart (the Liver screenshot). Renderer choice was also
duplicated across four files, so no check tied a renderer to its topic.

Fixed with a single registry (`frontend/shared/data/kb/visualizations.ts`) used
by both the app and `npm run audit:coverage`: explicit renderer per topic,
topic-exclusive asset rules, and a labelled unavailable state for the 103 topics
with no verified visual. Full record: `docs/TOPIC_VISUALIZATION_MAPPING_FIX.md`;
per-topic table: `docs/TOPIC_VISUALIZATION_MAP.md`.

## Platform audit and timed mock test (2026-12-02)

`npm run audit:platform` now measures the live study KB rather than the
planning inventory and writes `docs/PLATFORM_AUDIT.md` + `docs/TOPIC_READINESS.md`.
Measured: 116 study topics, 13 with a visual, 50 with a lecture, 28 with an MCQ,
58 with none, 29 PYQs total, 0 curated notes, 0 clinically reviewed items. The
`/library` page reflects a separate 494-topic inventory with only 17 matching
titles — the two lists are still unreconciled.

Added `/exam`: a timed mock test over the same bank with subject/count/duration
selection, negative marking, timer with auto-submit, question palette, mark for
review, submit confirmation, analytics and per-question review. Attempt history
is local only. Provenance and marking caveats are shown before starting. The
timer uses a wall-clock deadline after testing exposed drift in a decrementing
counter; auto-submit and keyboard answering are now verified.

Added `/dashboard` (now the landing route): topics opened, resource totals, weak
topics from topic quizzes, weak mock-test subjects, recent attempts, continue
learning and a per-subject table, all with working navigation.

Added `/revision`: a 29-card spaced-repetition deck built only from existing bank
questions, with SM-2-style scheduling stored in the browser and keyboard/mouse
ratings. `/library` now discloses that its 494-topic planning inventory is
separate from the 116-topic study KB.

## Honest next steps (in order)

1. Visual QA of the six rebuilt panels in a browser (desktop + mobile width).
2. Batch 3 remainder: decide between a licence-verified GLB for brachial plexus
   and ear, or clearly labelled procedural diagrams (a new `proceduralModel`
   value plus renderer) — never unlabelled fake anatomy.
3. Batch 4: one new procedural simulation per physiology/biochemistry topic,
   starting with action potential and nephron flow.
4. Batch 10 continued: 66 topics still have no verified lecture; keep the
   oEmbed verification step for every addition.
5. Batch 11: browser pass across one topic per subject, console/network errors,
   model load failures, mobile touch controls.
6. Blender pipeline (section 6 of the brief) is **not built** — see
   `docs/MEDICAL_ASSET_PROCESSING.md`.
