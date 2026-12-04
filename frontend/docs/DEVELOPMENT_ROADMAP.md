# Development roadmap

Date: 1 December 2026
Status is stated as built, not as intended.

---

## Phase summary

| Phase | Scope | Status |
| --- | --- | --- |
| 1 | Audit and preserve existing project | **Complete** — baseline commit `6bb93c4`; parametric heart and whole-body model untouched |
| 2 | Commercial heart sourcing + comparison | **Complete as research** — 6 candidates documented, 2 downloaded and measured, no approved production asset |
| 3 | Asset processing pipeline | **Partial** — GLB inspection automated; Blender extraction manual; repair/segmentation/compression absent |
| 4 | Reusable 3D engine | **Partial** — viewer exists for anatomical 3D, cycle, schematic; no shared layer/tour/quiz engine across organs |
| 5 | Major anatomy library | **Started** — 7 anatomical topics live at organ level; parametric heart lab plus the integrated 18-structure Z-Anatomy dataset viewer |
| 6 | 19-subject visual resources | **Inventoried only** — 494 topics, 14 resources across 12 live topics, 0 verified |
| 7 | Advanced visualisation (molecular, histology, DICOM, procedures) | **Not started** — models and data structures only |
| 8 | Full app integration (learning modes, admin, progress) | **Not started** — student features beyond the heart lab do not exist |

## What shipped in this milestone

1. Version-control baseline of the whole project.
2. `scripts/assets/inspect-glb.mjs` — real GLB measurement, SHA-256, hierarchy, bounds.
3. Measured the staged heart: 234,621 triangles, 18 meshes, 10 materials, 0 textures;
   corrected the earlier 235,118 figure and recorded the discrepancy.
4. `data/assets/registry.ts` — licence register, 6 heart candidates, 25-structure audit,
   attribution manifest.
5. `data/curriculum/inventory.ts` — 19 subjects, 99 chapters, 494 topics, each assigned
   one of the 11 visualisation categories.
6. `lib/assets/coverage.ts` — multi-dimensional coverage with lifecycle statuses and
   blocker precedence.
7. `/library` — coverage dashboard, heart comparison, structure audit, unmet-topic list.
8. `scripts/assets/curriculum-report.mjs` — generated curriculum docs + 19 subject reports.
9. Prisma models for assets, structures, sources and clinical reviews (schema validates).
10. Governance documentation set.

## Production milestone (this commit)

1. Segmented Z-Anatomy dataset integrated at `/library/heart-dataset` with selection,
   visibility, isolation, labels and camera presets. Parametric lab untouched.
2. Multi-resource coverage: a topic can now hold the teaching model and the dataset view.
3. CC BY-SA obligations shipped: attribution in the UI, licence text, NOTICE and source hash.
4. Production hardening: `poweredByHeader: false`, security headers, model cache headers,
   `/api/health`, Dockerfile + `.dockerignore`, optional-database behaviour documented.
5. Removed the unverified Sketchfab embed from the orthopaedics topic.
6. E2E suite extended to 19 tests, covering the dashboard, dataset page, GLB delivery,
   health endpoint and security headers.
7. Mobile navigation now exposes the library; stale drop-folder and dev server relocated.

## Immediate next tasks (ordered)

1. **Clinician engagement** for the heart lab content and the integrated dataset. Without a
   named reviewer, `medicallyVerified` stays 0 everywhere.
2. **Authentication and rate limiting** on the AI routes before a public launch; they
   currently spend the owner's Gemini quota.
3. **Committed Blender extraction script** for Z-Anatomy (currently manual), plus
   connected-component reporting and a legal review of CC BY-SA packaging.
4. **Brain module**: BodyParts3D brain is already licensed; split into lobes, cerebellum,
   brainstem, ventricles; reuse the heart lab interaction patterns.
5. **Lungs/pleura and kidney** modules at structure level (lobes/segments, cortex/medulla).
6. **One molecular viewer** (PDB) and **one histology viewer** (deep-zoom tiles) to cover
   the two largest unimplemented categories.
7. **Admin CRUD** on the Prisma models with licence and review gates.
8. **QA suite** covering asset integrity, viewer interactions, topic mapping and the
   existing routes.

## Non-negotiables carried forward

- No NC asset in the production library.
- No primitive model presented as anatomy.
- No structure invented because a dataset lacks it.
- No "verified" label without a clinician's name and date.
- No coverage percentage that counts discovered files as completed topics.
