# Anatomical review register

**No model, teaching panel or structure label in this repository has clinical
sign-off.** This file exists so that gap cannot be mistaken for approval.

## Status by topic with a visualization (13)

| Topic | Representation | Anatomical review |
|---|---|---|
| `anatomy-skull` | procedural skull + foramina schematic | pending |
| `anatomy-heart` | Z-Anatomy segmented heart via HeartLab | pending |
| `anatomy-liver` | catalog mesh: `liver`, `gallbladder` | pending |
| `anatomy-kidney` | catalog mesh: kidneys, ureters, adrenals | pending |
| `anatomy-vertebral-column` | catalog mesh: cervical/thoracic/lumbar, spinal cord | pending |
| `anatomy-eye` | catalog mesh: both globes | pending |
| `anatomy-lung` | catalog mesh: lungs, trachea, bronchi | pending |
| `anatomy-perineum` | catalog mesh: pelvis, pelvic floor, bladder, uterus, vagina | pending |
| `physiology-cardiac-cycle` | procedural cardiac cycle (conceptual) | pending |
| `path-apoptosis` | procedural pathway (conceptual) | pending |
| `peds-tof` | procedural Tetralogy of Fallot (conceptual) | pending |
| `ortho-thoracolumbar` | procedural spine/columns (conceptual) | pending |
| `ophthal-retina` | procedural eye/orbit (conceptual) | pending |

## What "pending" means concretely

Not yet checked by a qualified reviewer:

1. Are the structures named correctly (laterality, synonyms, segment numbering)?
2. Is anything clinically wrong or missing for the topic's exam relevance?
3. Does a highlighted structure actually correspond to the label in the mesh
   (not merely share a catalog key)?
4. Are the 26 new teaching notes and their high-yield tips accurate?
5. Is a conceptual/procedural diagram clearly distinguishable from real anatomy
   in the UI?

## Review procedure to adopt

1. Reviewer opens the topic in the app at desktop and mobile width.
2. Cross-checks each selectable structure against a standard reference
   (Gray's / BD Chaurasia for MBBS level) and records discrepancies.
3. Signs off per topic with name, date and app version; status moves to
   `clinically-reviewed` in `docs/MEDICAL_3D_ASSET_POLICY.md`'s ladder.
4. Any disagreement fails the topic back to `awaiting-anatomical-review`; the
   label or note is corrected, not the reviewer's comment.

Until then the UI must not display "verified", "approved" or "clinically
accurate" for these visualizations.
