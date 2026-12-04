# Photoreal heart asset — sourcing results

Date: 1 December 2026
Purpose: find a dissection-grade human heart asset that can legally ship in a
commercial NEET-PG / INI-CET platform, and that is segmented enough to support
per-structure selection.

Each row below was checked against the live source, not from memory. "Verified" means
I fetched the catalogue record and/or the file and inspected it.

| Source | What it actually is | Licence | Downloadable without an account? | Verdict |
| --- | --- | --- | --- | --- |
| **Visible Heart Lab** (Univ. of Minnesota) on Sketchfab | Real perfusion-fixed cadaver hearts, photogrammetry scanned. e.g. *Internal Heart Anatomy Heart0612* — 3,581,288 faces; *Fixed Cadaver Heart* — 300k; *Plastinated Human Heart #0142* — 400k | **CC BY-NC** (non-commercial only) | No — Sketchfab download returns **401** without a token | Best anatomical realism, but the NC clause blocks a commercial platform |
| **NIH 3D · Heart Library** (Jump Simulation, patient MRI) | Clinically accurate congenital/pathology case models, e.g. *Case Model #148 Mechanical Tricuspid Valve* (403 MB GLB), *#139 LVOT Aneurysm* (86 MB) | **Public Domain** | Yes — `/api/files/{fileId}` (verified; downloaded the Visible Human GLB) | Free and legal, but these are patient cases with congenital disease, not a normal teaching heart, and very heavy (30–400 MB) |
| **NIH 3D · Visible Human Heart Vessels and Lungs** | Real Visible Human male surface; **one fused mesh** of lungs + heart + vessels (144,107 tris) | **CC BY** | Yes (verified download, 12.1 MB) | Real cadaver geometry, but not segmented, fused with lungs, and at 112-unit scale — unusable for structure-level teaching |
| **Sketchfab CC-BY models** e.g. *Human Heart* by Rudy27 (1,981,158 faces, 0 textures), *Human Heart* by vikrama1998 (777,272 faces) | High-poly sculpted anatomy | **CC BY** | No — 401 without a Sketchfab API token | Usable if you download them from your own account; these are sculpts, not scans, and carry no textures |
| **Z-Anatomy** (currently staged) | Cadaveric BodyParts3D segmentation, 18 cardiac structures, 235,118 tris | **CC BY-SA 4.0** | Yes (verified; already exported) | Correct relationships, but share-alike and segmentation-grade surface |
| **BioDigital / Complete Anatomy / Elsevier** | True clinical-grade internals | Commercial | No | Only route to a genuinely photo-real, fully segmented, commercially licensed heart |

## What this means

There is **no free asset** that is simultaneously (a) photo-real dissection quality,
(b) segmented into chambers, valves, chordae and coronaries, and (c) licensed for
commercial redistribution. Every free photo-real heart is CC BY-NC (Visible Heart Lab)
or requires an account (Sketchfab), and every free public-domain heart is either fused
(NIH Visible Human) or a congenital pathology case (NIH Heart Library).

## Fastest legal route to photo-real

1. Sign in to Sketchfab and download a CC BY photo-real heart GLB, or use the Visible
   Heart Lab model if the platform will be non-commercial.
2. Drop the file into `docs/heart-asset/incoming/` in this project.
3. Tell me the model page URL. I verify the licence, inspect the mesh hierarchy, and
   integrate it behind the existing structure ids.

If the platform must be commercial and the model is CC BY-NC, it cannot be used. A paid
licence (BioDigital or Complete Anatomy) or a commissioned scan is the only compliant
option.

## Files staged so far

- `docs/heart-asset/heart-zanatomy-v2.glb` — the CC BY-SA 4.0 segmented Z-Anatomy heart
- `docs/heart-asset/review.html` — interactive review page (served locally)
- `docs/heart-asset/view2-*.jpg` — six projections + coronal cutaway renders
- `docs/HEART_ASSET_REVIEW.md` — full inventory, measurements and defects
