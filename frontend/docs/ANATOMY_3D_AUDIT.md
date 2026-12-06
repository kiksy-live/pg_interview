# 3D Anatomy Audit — NEET-PG / INI-CET Study Workspace

Date: 30 November 2026
Scope: the existing 3D learning experience, followed by the heart-module rebuild.

> Status, 5 December 2026: the parametric heart module this audit describes
> (`components/anatomy/HeartLab.tsx`, `HeartCanvas.tsx`, `HeartInfoPanel.tsx`,
> `heartModel.ts`, `heartGeometry.ts` and `lib/anatomy/*`) has been deleted as dead
> code — the segmented Z-Anatomy dataset viewer replaced it. The measurements and
> notes below are kept as the historical record.

---

## 1. What existed

| Item | Finding |
| --- | --- |
| Engine | React Three Fiber 9 + three.js 0.187 + drei 10, Next.js 15 App Router |
| Asset format | One GLB (`public/models/anatomy-male.glb`, 7.6 MB) |
| Asset provenance | BodyParts3D-derived whole-body mesh distributed via `open-anatomy-3d`, CC BY 4.0 |
| Compression | `EXT_meshopt_compression` + `KHR_mesh_quantization`, required extensions |
| Textures | **None** — no images, no materials in the GLB; colour was invented at runtime from a catalogue hex value |
| Internal detail | None |
| 3D topics | 6 topics used the whole-body model; 6 others used primitive-based "schematic" models |

### Model inventory

The GLB contains 134 nodes / 128 meshes. Exactly six names are cardiovascular:

`heart`, `coronary_arteries`, `aorta`, `pulmonary_vessels`, `vena_cava_superior`, `vena_cava_inferior`.

The heart is therefore **one closed, untextured mesh**. The four chambers, four valves,
septa, papillary muscles, chordae and coronary branches do not exist as separate
objects, so they could not be selected, labelled, isolated or hidden.

### Defects found

1. **No internal anatomy.** The heart topic promised "chambers & valves" but rendered
   an opaque external shell. Nothing inside was modelled.
2. **Selection limited to organ level.** Clicking produced "Heart — Cardiovascular",
   not "mitral valve".
3. **No educational payload per structure.** The right panel showed only a category
   and system string.
4. **Cartoon schematics.** Cardiac cycle, skull, apoptosis, spine, eye and tetralogy
   used spheres, capsules, boxes and tori — visually primitive and, in places,
   anatomically misleading (e.g. two ventricular capsules as "the heart").
5. **7.6 MB download for one organ.** Every 3D topic fetched and decoded the entire
   body to display two or three meshes; no per-organ asset.
6. **No layer model, isolation, transparency, labels, cross-sections, tour,
   pathology comparison, quiz, bookmarks or progress.**
7. **No asset governance.** No licence metadata, review status, quality score or
   topic mapping in the database.

### What was kept

The route structure, Zustand store, `ThreeDConfig` topic wiring, error boundary,
lazy-loaded viewer and the whole-body BodyParts3D model for the topics that still
use it. No working feature was removed.

---

## 2. What was built (heart milestone)

A new cardiac module, `components/anatomy/*` + `lib/anatomy/*`, mounted automatically
for the `anatomy-heart` topic via `heartLab: true` in its `ThreeDConfig`.

### Geometry (25 selectable structures)

Chambers are **hollow shells with real wall thickness and a cavity**, not solid blobs:

- Right/left atrium: lofted ellipsoidal shells with auricles.
- Right/left ventricle: swept, curved ventricular mass with outer + inner surface and
  an annular rim at the AV plane; LV wall 8–12 mm equivalent, RV 3–5 mm.
- Interventricular and interatrial septa: curved plates with true thickness.
- Fossa ovalis, four valves (leaflets with scallop and coaptation, fibrous annulus),
  aorta with arch and three branches, pulmonary trunk with bifurcation, SVC, IVC, four
  pulmonary veins, LAD with diagonals, LCx with marginal, RCA with PDA, coronary sinus,
  five papillary muscles, chordae tendineae, trabeculae carneae, moderator band,
  pericardial sac.

Surface detail comes from deterministic organic modulation of every cross-section, so
no organ is a mathematically smooth primitive. A procedural fibre/grain map supplies
bump and roughness variation; PBR physical materials with clearcoat and sheen give a
wet-tissue response rather than plastic.

Measured: **60,604 triangles**, 0 non-finite vertices, overall bounds
10.6 × 12.9 × 9.0 cm.

### Interaction and teaching

- 360° orbit, damped pan/zoom, front/back/left/right/superior/inferior/reset with
  animated camera transitions, auto-rotate, full-screen, keyboard shortcuts.
- Click-to-select, amber highlight, hover feedback, per-structure information panel:
  location, shape/boundaries, internal features, walls/relations, arterial supply,
  venous drainage, nerve supply, function, clinical importance, NEET-PG high-yield
  facts, exam questions, memory hook.
- Layer tree with tri-state checkboxes, eye toggles, search, isolate, restore all,
  transparency, explode, label sprites.
- Ten-step guided tour with camera framing and per-step text.
- Four-phase cardiac-cycle animation: valve leaflets open/close, heart beat scaling,
  particle flow through the venous and arterial circuits, phase cards with pressures,
  valve states and auscultation findings.
- Normal vs concentric LV hypertrophy vs dilated cardiomyopathy: geometry is rebuilt
  with different wall thickness and cavity radius, with a comparison table and an
  explicit "illustrative, not a patient scan" notice.
- Cross-sections: axial/coronal/sagittal clipping with slice-depth slider and ghosting.
- Eight-question identification quiz with scoring, answer explanation, weak-structure
  tracking and best-score persistence.
- Bookmarks, beginner/advanced panel modes, saved preferences, links to the existing
  topic MCQs, notes and lectures.

### Verified in the running app

Type check and production build pass. In the browser at 1440×900 and 390×844:

- Canvas acquires WebGL, renders tissue (52% lit pixels, warm myocardial mean colour).
- 25 structures listed; 20 visible by default (pericardium and internal features off).
- Guided tour advances and applies step 1.
- Blood-flow mode runs the phase clock and controls.
- Cross-section controls present and wired.
- Quiz starts, accepts a click, reports right/wrong with explanation, advances.
- Isolate reduces the visible set to 1 and Restore all returns 20.
- Phone layout: 354 × 420 canvas, no horizontal overflow, drawers open.

---

## 3. Asset provenance — stated plainly

`HEART_ASSET` in `lib/anatomy/heart.ts` records this, and the UI shows it under the
viewer:

- The heart is a **project-owned parametric educational illustration**, built from
  published dimensions (Gray's Anatomy 42e, Moore's Clinically Oriented Anatomy 9e,
  standard cardiac imaging measurements). It is **not** a cadaveric or CT
  segmentation, and `clinicalValidation` is `false`.
- Educational text is hand-written from standard references. It has not been signed
  off by a named clinical reviewer; treat it as exam revision material.
- The legacy whole-body model is BodyParts3D via `open-anatomy-3d`, CC BY 4.0, with
  attribution shown in the viewer.

### Sources evaluated for future replacement

| Source | Licence position | Verdict |
| --- | --- | --- |
| BodyParts3D / open-anatomy-3d | CC BY 4.0, organ-level only | Keep for gross anatomy; cannot supply cardiac internals |
| Z-Anatomy | Open source (CC BY-SA 4.0), Blender scene | Best candidate for segmented deep anatomy; needs export + retopology + per-structure naming |
| NIH 3D | Per-model licences (CC0 to CC BY) | Case-by-case; often print-oriented STL without hierarchy |
| Sketchfab | Per-model; many non-commercial | Requires per-asset licence check and attribution |
| BioDigital / Marrow | Proprietary | Out of scope — do not scrape |

No third-party anatomical mesh was downloaded or claimed for this milestone. The
upgrade path is a swap behind the same structure ids: the teaching content, tour,
quiz and UI stay unchanged.

---

## 4. Quality checklist

| Criterion | Score | Evidence |
| --- | --- | --- |
| Anatomical accuracy | 4/5 | Proportions, chamber thickness, valve count, coronary courses and arch branches follow standard descriptions; papillary/chordal detail is simplified |
| Structural completeness | 4/5 | 25 structures; no conduction system, fibrous skeleton, pericardial sinuses or bronchial circulation |
| Geometric detail | 4/5 | Hollow shells, real annuli, scalloped leaflets, organic cross-sections; not a scan |
| Texture realism | 3/5 | Procedural fibre bump/roughness and PBR shading; no photographic or scanned maps |
| Correct orientation | 5/5 | +X patient left, +Y superior, +Z anterior; labelled in the viewer |
| Selection | 5/5 | Per-structure raycast selection verified |
| Label accuracy | 5/5 | Labels anchored to structure focus points, toggleable |
| Educational usefulness | 5/5 | Facts, high-yield, exam Q&A, tour, flow, pathology, section, quiz |
| Performance | 4/5 | 60.6k triangles, no external textures, lazy canvas, cached geometry; measured on desktop only |
| Mobile usability | 4/5 | Responsive drawers, touch orbit, no overflow; frame rate not measured on a physical Android device |

---

## 5. Remaining limitations

1. **Not a photoreal scan.** Realism is bounded by parametric modelling. A licensed,
   segmented mesh is the only route to cadaver-grade surface detail.
2. **No conduction system** (SA/AV node, bundle branches), fibrous skeleton, pericardial
   sinuses, bronchial circulation or lymphatics.
3. **Pathology is morphological and illustrative**, not a validated disease model.
4. **No DICOM/CT/MRI viewer, no radiology–3D synchronisation.** These need a separate
   imaging stack and are not started.
5. **No admin UI** for model upload, mesh-to-structure mapping, licence verification
   or publish gates. The registry metadata type and quality scores exist in code; a
   database-backed admin surface is the next engineering milestone.
6. **Other modules unchanged.** Skull, spine, eye, lung, kidney, liver and the
   schematic pathophysiology models still use the old assets. The new layer/tree/tour/
   quiz architecture is reusable, but each needs its own anatomical mesh and content.
7. **Frame rate and thermal behaviour on low-end Android hardware not measured.**
8. **Content review pending.** High-yield facts are reference-based but not
   clinician-signed.

---

## 6. Recommended next milestones

1. Replace the parametric heart with a verified segmented mesh (Z-Anatomy export or a
   licensed clinical dataset) behind the existing structure ids; keep the content.
2. Add the cardiac conduction system + fibrous skeleton as modelled layers.
3. Build the asset registry table and admin review workflow (licence, preview, topic
   mapping, publish gate, versioning).
4. Apply the lab architecture to lungs/pleura (dissection layers) and brain.
5. Add the DICOM imaging viewer as a separate route with a linked 3D reference model.
