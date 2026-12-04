# Project architecture — visual medical learning platform

Date: 1 December 2026
Status: **described as built today**, with the unimplemented layers named explicitly.

---

## 1. Two connected systems

The brief defines a production pipeline and a student-facing platform. The codebase is
organised the same way, with the boundary kept explicit:

```
                 DATA                        RENDERING                      UI
  data/curriculum/inventory.ts   ──►   lib/assets/coverage.ts   ──►   app/library/page.tsx
  data/assets/registry.ts        ──►        (join + status)            (coverage + governance)
            ▲
            │ measured by
  scripts/assets/inspect-glb.mjs ──► docs/heart-asset/geometry-report.json
            ▲
            │ produced from
  Blender 4.2 headless (manual, documented) ──► docs/heart-asset/*.glb

  data/kb/subjects.ts ──► components/study/ThreeDViewer.tsx ──► HeartLab / ThreeDScene / InteractiveVisuals
                                                     ▲
                                        lib/anatomy/* (parametric heart, 25 structures)
```

Assets never embed themselves in a React component. The viewer takes a topic's config and
selects a renderer; the inventory and registry decide what a topic is *supposed* to show.

## 2. Existing application (preserved)

| Layer | Implementation | Notes |
| --- | --- | --- |
| Framework | Next.js 15 App Router, React 19, TypeScript | unchanged |
| Styling | Tailwind, 60-30-10 palette | unchanged |
| State | Zustand + localStorage | unchanged |
| 3D | three.js 0.187, React Three Fiber 9, drei 10 | unchanged |
| Heart lab | `components/anatomy/*` + `lib/anatomy/*` | 25 parametric structures, tour, flow, quiz |
| Whole-body anatomy | `public/models/anatomy-male.glb` (BodyParts3D, CC BY 4.0) | organ-level meshes |
| Content | `data/kb/subjects.ts`, `videos.ts`, `pyqs.ts` | 19 subjects |
| AI | Gemini via `lib/llm/*` + RAG cache | unchanged |

Routes: `/study`, `/pyq`, `/viva`, `/library`, `/library/heart-dataset` (new). The
parametric heart remains the primary teaching model for `anatomy-heart`; the segmented
Z-Anatomy dataset is served by its own viewer, with attribution, at
`/library/heart-dataset`.

## 3. New layers added

### 3.1 Curriculum inventory (`data/curriculum/inventory.ts`)
Typed `Subject → Chapter → Topic` records; each topic carries one of the 11
visualisation categories and an optional high-yield flag. 494 topics, 99 chapters,
19 subjects. Provenance caveat is part of the exported data (`CURRICULUM_SOURCE`).

### 3.2 Asset registry (`data/assets/registry.ts`)
Licence records (commercial use, modification, redistribution, share-alike, attribution,
notices, verification source) and candidate asset records (measured geometry, present and
missing structures, defects, clinical status, verdict). Attribution manifest export lives
here. It is the single source for licence claims in the UI.

### 3.3 Coverage engine (`lib/assets/coverage.ts`)
Joins inventory rows to known topic resources and derives a lifecycle status. Coverage is
multi-dimensional on purpose: `published`, `medicallyVerified` and `resourcePct` are
reported separately so a published illustration can never be counted as a verified asset.

### 3.4 Coverage dashboard (`app/library/page.tsx`)
Server component. Renders totals, per-subject coverage, the heart candidate comparison,
the 25-structure audit and the highest-priority unmet topics. No client-side state, no
new dependency.

### 3.5 Asset inspection tooling (`scripts/assets/`)
- `inspect-glb.mjs` — dependency-free GLB parser: container validation, SHA-256, nodes,
  meshes, primitives, triangles, vertices, materials, textures, extensions, animations,
  world-space bounds.
- `curriculum-report.mjs` — regenerates `docs/MEDICAL_CURRICULUM_INVENTORY.md` and the 19
  `docs/assets/*.md` subject reports directly from the inventory.

## 4. Data integrity rules encoded in the code

1. A topic resource must match an inventory topic exactly, or it silently drops out of
   coverage. `resourceKey()` is the join key.
2. `medicallyVerified` defaults to `false` everywhere; only an explicit review record can
   set it.
3. `blockedReason` takes precedence over every other lifecycle stage.
4. Geometry numbers are nullable. `null` renders as "not measured", never as zero.
5. Verdicts (`excluded-licence`, `excluded-geometry`, `requires-account`) are data, not
   prose, so the comparison table cannot quietly re-include an excluded asset.

## 5. Adding a new organ (the repeatable path)

1. Source and licence-check a candidate; add a `MedicalAsset` record with measured
   geometry (`inspect-glb.mjs`).
2. Stage the file outside `public/models` until its licence obligations are met; only then
   move it into `public/models` with its licence text and a NOTICE.
3. Map its mesh nodes to stable anatomical IDs (see `ANATOMICAL_STRUCTURE_REGISTRY.md`).
4. Add or extend a viewer module; keep it independent of the asset file.
5. Add a `TopicResource` entry and let `/library` report the real status.
6. Only after clinician review: move the file into `public/models`, wire the topic config,
   and set `published`.

## 6. Known architectural gaps

- No database-backed admin UI. The Prisma models (`MedicalAsset`, `AnatomicalStructure`,
  `ClinicalReview`, `AssetSource`) are defined and validate, but the running app reads the
  typed registry; seeding and CRUD are not implemented.
- No automated mesh repair, decimation or segmentation tool. Blender steps remain manual
  and documented; only inspection is automated.
- No molecular, histopathology, DICOM or animation engine. The 11 visualisation categories
  are assigned and tracked, but ten of them have no renderer yet.
- No authentication or per-user roles for the admin review workflow.
