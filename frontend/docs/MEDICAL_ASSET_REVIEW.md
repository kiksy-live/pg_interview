# Medical asset review — summary record

Date: 1 December 2026
Companion to `docs/HEART_ASSET_REVIEW.md` (the detailed Z-Anatomy inspection).

---

## 1. Verdicts

| Asset | Technical | Licence | Medical | Verdict |
| --- | --- | --- | --- | --- |
| Z-Anatomy segmented heart | Measured, renders, 18 named meshes | CC BY-SA 4.0, attribution + licence shipped | Not reviewed; 6/25 required structures absent | **Integrated (review pending)** |
| NIH Visible Human heart/lungs | Downloaded, one fused mesh | CC BY 4.0 | Cadaver surface, no internals | **Excluded — geometry** |
| NIH Heart Library cases | Catalogue verified, not downloaded | Public domain | Pathology cases | Candidate (pathology module) |
| Visible Heart Lab Heart0612 | Not downloaded (401) | CC BY-NC | Unverified | **Excluded — licence** |
| Sketchfab CC BY sculpt | Not downloaded (401) | CC BY | Unverified hierarchy | Requires account |
| Parametric heart (live) | 60,604 tris, build passes | Project-owned | Not clinician-signed | **Published, review pending** |

## 2. Z-Anatomy quality assessment

**Strengths.** Real cadaveric segmentation; correct chamber proportions; complete aortic
arch with three branches; pulmonary bifurcation; four pulmonary veins; coronaries in the
true sulci; 18 structures that can be selected individually.

**Limits.** Chordae tendineae, separate septa, two valve leaflets, endocardial/epicardial
layers, pericardium and conduction system are absent from the dataset. Surface is
segmentation-grade (smooth, no trabeculae or epicardial fat), vessels end open, and the
coronaries sit slightly proud. It is a good MBBS external-anatomy model, not a
dissection-grade or complete internal model.

**Measurements.** 234,621 triangles, 123,767 vertices, 18 nodes/meshes, 10 materials,
0 textures, 4.9 MB, bounds 13.5 × 16.8 × 13.2 cm, SHA-256 `a19b94dd…593ba0`.

## 3. What would change the verdict

- Legal approval of CC BY-SA distribution → licence gate passes.
- A named clinician's written review → medical gate passes for present structures.
- A photoreal, segmented, commercially licensed mesh → replaces the asset entirely.

The licence route is now handled by shipping attribution, the full licence text and a
NOTICE that the mesh remains CC BY-SA 4.0. The mesh is served from
`public/models/heart-zanatomy.glb` at `/library/heart-dataset`. It stays unverified: the
medical gate is still open, and the parametric lab remains the primary teaching model
because it carries 25 structures, the tour, quiz and pathology comparisons.

## 4. Review artefacts

| Artefact | Location |
| --- | --- |
| Interactive review page | `docs/heart-asset/review.html` (served on 127.0.0.1:4317) |
| Six projections + cutaway | `docs/heart-asset/view2-*.jpg` |
| Geometry report | `docs/heart-asset/geometry-report.json` |
| Structure manifest | `docs/heart-asset/manifest.json` |
| Licence text | `docs/heart-asset/z-anatomy-LICENSE.txt` |
| Licence register | `docs/MEDICAL_ASSET_LICENSE_REGISTER.md` |
