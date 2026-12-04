# Visualisation coverage

Date: 1 December 2026
Computed from `data/curriculum/inventory.ts` + `lib/assets/coverage.ts`.
Live view: `/library`.

---

## 1. Headline numbers

| Measure | Value |
| --- | --- |
| Subjects inventoried | 19 |
| Chapters inventoried | 99 |
| Topics inventoried | 494 |
| High-yield flagged | see `/library` |
| Topics with a visual resource in the build | 12 |
| Resource instances (a topic may have more than one) | 14 |
| …of those blocked | 0 |
| Topics medically verified | **0** |
| Topic coverage (resource, not verification) | **2.4%** |
| Subjects with any resource | 10 of 19 |

These are deliberately separate columns. A published parametric illustration is not a
verified medical asset; no coverage percentage here implies clinical accuracy.

## 2. What counts as covered

A topic counts as covered only when `TOPIC_RESOURCES` contains an entry whose
subject/chapter/title exactly matches the inventory row **and** `published` is true.
Uploaded files, discovered candidates and blocked assets do not count.

| Status | Meaning | Count today |
| --- | --- | --- |
| NOT STARTED | No resource of any kind | 482 |
| BLOCKED | Resource exists but cannot progress | 0 |
| MEDICAL REVIEW PENDING | Live in the app, not clinician-signed | 12 |
| PUBLISHED | Live **and** medically verified | 0 |
| MEDICALLY VERIFIED | Clinician approved | 0 |

> Note: all 12 live resources are `MEDICAL REVIEW PENDING`. The lifecycle deliberately
> does not report them as PUBLISHED, because publication status must not mask the absence
> of clinical sign-off. `published: true` in the data only means the resource is live in
> the app.

## 3. Resources that exist

| Subject | Topic | Resource | Status |
| --- | --- | --- | --- |
| Anatomy | Heart — chambers, valves & septa | Parametric cardiac lab, 25 structures | Medical review pending |
| Anatomy | Skull bones, sutures & foramina | BodyParts3D skull + foramina schematic | Medical review pending |
| Anatomy | Liver, biliary tree & pancreas | BodyParts3D liver + gallbladder | Medical review pending |
| Anatomy | Kidneys, ureters & suprarenal glands | BodyParts3D kidneys/ureters/adrenals | Medical review pending |
| Anatomy | Lungs, bronchi & bronchopulmonary segments | BodyParts3D lungs, trachea, bronchi | Medical review pending |
| Anatomy | Orbit, extraocular muscles & optic nerve | BodyParts3D globes + schematic | Medical review pending |
| Anatomy | Vertebral column and typical vertebrae | BodyParts3D spine + cord | Medical review pending |
| Anatomy | Heart — chambers, valves & septa (dataset view) | Z-Anatomy segmented viewer, 18 structures, CC BY-SA attribution | Medical review pending |
| Physiology | Cardiac cycle & pressure-volume loop | 4-phase cycle simulation | Medical review pending |
| Pathology | Necrosis and apoptosis | Apoptosis pathway schematic | Medical review pending |
| Pediatrics | Tetralogy of Fallot | TOF component schematic | Medical review pending |
| Orthopaedics | Thoracolumbar trauma classification | Denis column schematic + external embed | Medical review pending |
| Ophthalmology | Retina and visual pathway | Globe/optic nerve/fundus schematic | Medical review pending |

## 4. Coverage by category

The 11 categories are assigned per topic in the inventory. Assignment is not
implementation: only four categories have any renderer today (anatomical 3D, physiological
simulation, pathological schematic, medical imaging embed).

| Category | Implemented renderer? |
| --- | --- |
| Interactive anatomical 3D | Yes (parametric + BodyParts3D) |
| Physiological simulation | Partial (cardiac cycle only) |
| Pathological 3D | Partial (schematics only) |
| Medical imaging | Partial (one external embed, licence unverified) |
| Interactive diagrams | Existing schematic viewer |
| Molecular 3D | No |
| Histopathology | No |
| Pharmacology simulation | No |
| Microbiology | No |
| Procedure simulation | No |
| Data & graph | No |

## 5. Honest completeness statement

The curriculum is **inventoried**, not built. 482 of 494 topics have no visual resource.
The 12 covered topics are concentrated in Anatomy (9 subjects have none), and the heart
topic carries two resources: the parametric lab and the segmented dataset viewer. No topic
is medically verified. Any statement that the platform "covers all 19 subjects visually"
would be false at this commit.

The segmented dataset viewer at `/library/heart-dataset` is the only surface backed by
third-party anatomical data. It carries its attribution, licence text and missing-structure
list in the UI, and is reported as MEDICAL REVIEW PENDING, never as verified.
