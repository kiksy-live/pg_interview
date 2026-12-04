# Clinical review workflow

Date: 1 December 2026
Status: **workflow defined and modelled; no reviewer engaged, no asset approved.**

---

## 1. Why this is separate from technical validation

A GLB that loads, a mesh hierarchy with 18 nodes, and a passing build prove only that the
file is technically usable. They say nothing about whether those nodes are the structures
they are named after, whether proportions are normal, or whether the teaching text is
correct. Technical and medical validation are therefore tracked in separate fields:
`processed` / `tested` versus `medicallyVerified`.

## 2. Lifecycle states

| # | State | Entry condition |
| --- | --- | --- |
| 1 | ASSET DISCOVERED | Source page and licence identified |
| 2 | LICENCE CHECKED | Licence terms read at source; commercial position recorded |
| 3 | ASSET DOWNLOADED | File obtained; SHA-256 recorded |
| 4 | GEOMETRY INSPECTED | `inspect-glb.mjs` report attached |
| 5 | PROCESSING COMPLETED | Cleaning/export complete; original retained |
| 6 | ANATOMICAL IDENTIFICATION COMPLETED | Every mesh mapped to a canonical ID or marked unmatched |
| 7 | SCIENTIFIC CONTENT REVIEWED | Text and references checked against standard texts |
| 8 | CLINICIAN REVIEW PENDING | Submitted to a named reviewer |
| 9 | CLINICIAN VERIFIED | Reviewer approves anatomy and content in writing |
| 10 | APPROVED FOR PUBLICATION | Licence + medical + QA gates all pass |
| 11 | PUBLISHED | Live, with attribution and review record |

Current position: the Z-Anatomy asset reached **state 6**, with six required structures
recorded absent rather than invented. It is blocked before state 10 by licence review and
the absence of a clinician. Nothing in the app is at state 9 or above.

## 3. Reviewer record (Prisma `ClinicalReview`)

Fields: asset ID, reviewer name, reviewer role/registration, status (`pending`,
`approved`, `changes-requested`, `rejected`), comments, review date. The model validates
but has no UI or seeded rows — approval must not be inferable from an empty table.

## 4. Review checklist per asset

1. **Identity** — each selectable structure is the structure it claims to be.
2. **Proportions** — chamber size, wall thickness and vessel calibre within normal range.
3. **Relationships** — valve positions, vessel origins, coronary courses.
4. **Completeness** — required structures present or explicitly reported missing.
5. **Orientation** — patient left/right, superior/inferior, anterior/posterior verified.
6. **Content** — descriptions, high-yield facts and MCQs free of errors.
7. **Pathology labelling** — disease models clearly separated from normal anatomy.
8. **Sign-off** — reviewer name, date, scope of review, residual limitations.

## 5. Publication gate (all required)

- Licence permits commercial distribution, or legal review has approved the terms.
- Geometry report attached and matches the shipped file hash.
- Anatomical IDs mapped; unmatched meshes documented.
- Clinician approval recorded at state 9.
- Attribution text present in the UI and the exportable manifest.
- Automated checks pass (build, typecheck, viewer smoke test).

No asset currently satisfies this gate.
