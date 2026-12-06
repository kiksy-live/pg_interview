# Heart 3D asset replacement — review before integration

Date: 1 December 2026
Status: **asset obtained, reviewed and integrated as a dataset viewer.** The segmented
dataset at `/library/heart-dataset` is now the only heart renderer in the app, with
attribution, and is not clinically verified.

The parametric heart that lived in `lib/anatomy/*` was retired as the intended final model
and has since been deleted from the codebase. This document describes the replacement candidate, what it does and does
not contain, and what still blocks a "medical-grade" claim.

---

## 1. What was obtained

| Item | Value |
| --- | --- |
| Source | **Z-Anatomy**, the libre 3D atlas of anatomy |
| Underlying data | BodyParts3D, cadaveric cryosection segmentation (FMA/TA2 terminology) |
| Format obtained | Blender template `Startup.blend` (307 MB), from the official repository |
| Extracted | 18 cardiac structures + great vessels, exported to glTF 2.0 binary |
| File | `docs/heart-asset/heart-zanatomy-v2.glb` — 4.9 MB, 235,118 triangles, no textures |
| Licence | **CC BY-SA 4.0** |
| Required attribution | "Z-Anatomy — The libre 3D atlas of anatomy — CC-BY-SA 4.0"; Gauthier Kervyn (design, 3D, anatomy), Marcin Zielinski (script); models derived from BodyParts3D |

**Share-alike consequence (important):** any distributed derivative of the 3D data must
also be released under CC BY-SA 4.0. That is a product-licensing decision, not only an
attribution line: it means the heart mesh (and models built from it) cannot be offered
under an all-rights-reserved proprietary licence. Educational copy, UI code and the
rest of the platform are unaffected.

## 2. How it was prepared

1. Downloaded the official Z-Anatomy Blender template (CC BY-SA 4.0).
2. Opened it headless in Blender 4.2 LTS and walked the `Heart` collection hierarchy.
3. Pulled the cardiac structures plus the great vessels, which Z-Anatomy stores as
   bezier curves in `5: Cardiovascular system`, and converted them to meshes
   (real tube geometry, not primitives).
4. Joined by anatomical structure, recentred, kept true scale (metres), applied
   per-structure PBR tissue materials.
5. Thickened the coronary tubes by ~1.1 mm (they were hairline in the source), trimmed
   the descending aorta and IVC to the cardiac field of view.
6. Exported glTF, re-imported it into an empty scene and rendered six projections plus
   a coronal cutaway for review.

## 3. Anatomy present as real segmented meshes

| Structure | Triangles | Notes |
| --- | --- | --- |
| Right atrium | 22,682 | real cadaveric surface |
| Left atrium | 5,105 | |
| Right ventricle | 22,322 | |
| Left ventricle | 22,252 | |
| Tricuspid valve | 18,892 | septal + inferior leaflets only |
| Mitral valve | 7,640 | posterior leaflet only |
| Pulmonary valve | 7,273 | all three semilunar leaflets |
| Aortic valve | 2,148 | all three cusps (L, R, non-coronary) |
| Papillary muscles | 5,038 | 3 right ventricular, 1 left ventricular |
| Aorta | 2,016 | ascending + arch + thoracic, with three arch branches |
| Pulmonary trunk | 1,382 | trunk + bifurcation |
| Pulmonary arteries | 2,592 | left and right |
| Pulmonary veins | 4,032 | four veins |
| Superior vena cava | 288 | trimmed |
| Inferior vena cava | 864 | thoracic part, trimmed |
| Coronary arteries | 62,496 | left coronary, right coronary, circumflex, right inferolateral branch |
| Coronary veins | 46,656 | great and middle cardiac veins |
| Coronary sinus | 1,440 | |

Measured cell volumes (mesh-enclosed volume): LV 287.2 mL, RV 56.9 mL, LA 58.1 mL,
RA 61.5 mL. These are **wall volumes, not cavity volumes** — see defects.

Overall extent after trimming: ≈ 13.5 × 13.1 × 19 cm, origin at the geometric centre,
+Z anterior, +X patient left (verified from chamber centroids).

## 4. Required structures that are NOT in this dataset

| Required | Status |
| --- | --- |
| Interatrial septum | **absent** as an object; the atria are separate closed volumes |
| Interventricular septum | **absent** as an object |
| Chordae tendineae | **absent** anywhere in Z-Anatomy / BodyParts3D |
| Tricuspid anterior leaflet | **absent** (2 of 3 leaflets present) |
| Mitral anterior leaflet | **absent** (posterior leaflet only) |
| Endocardium / epicardium / myocardium as layers | **absent** — each chamber is one surface, not layered tissue |
| Pericardium | **absent** |
| Apex / base | annotation landmarks only, no mesh (derivable from geometry) |
| Fibrous skeleton, conducting system | **absent** (collections exist but are empty) |

## 5. Defects visible in the renders

1. Great vessels terminate in open, uncapped tubes; where Z-Anatomy curves meet the
   heart there are small gaps rather than continuous walls.
2. Coronary vessels sit slightly proud of the epicardial surface and read as cords
   rather than embedded vessels.
3. The myocardial surface is smooth — no trabeculae, epicardial fat, or fibre relief;
   it looks like a high-quality 3D-printed model, not a cadaveric photograph.
4. A visible step at the atrioventricular groove where the atrial and ventricular
   segmentations meet.
5. Chamber meshes are wall volumes, so a cutaway shows a hollow shell rather than an
   endocardial cavity with trabeculation.
6. No textures or normal maps: all appearance comes from material shading.

## 6. Honest quality verdict

Compared with the previous parametric model this is a genuine anatomical dataset:
real chamber proportions, the true aortic arch with its three branches, the pulmonary
bifurcation, four pulmonary veins, and coronary courses lying in the real sulci.
It is a legitimate MBBS-level external anatomy model.

It is **not** yet "medical-grade" in the sense the brief demands, because six of the
twenty-five required structures do not exist in the dataset and the surface detail is
segmentation-grade rather than dissection-grade. Claiming otherwise would be false.

## 7. Options to close the gap

| Option | What it gives | Cost / blocker |
| --- | --- | --- |
| Integrate this dataset now, add derived septa + cutaway | 18 real structures, correct relationships; septa shown as chamber boundaries | Chordae, endocardium/epicardium and two leaflets still missing |
| Add a photoreal external shell (Visible Human / Visible Heart Lab, CC BY on Sketchfab) | Dissection-grade epicardial surface | Needs a Sketchfab account download; per-asset licence must be confirmed |
| Z-Anatomy + modelled chordae, leaflets and septa from published dimensions | Complete 25-structure set | Those parts are illustrative, and must be labelled as such |
| Licensed commercial dataset (BioDigital, Complete Anatomy) | True medical-grade internals | Paid licence, no redistribution rights |

## 8. Reproduce

Review renders and the GLB are in `docs/heart-asset/`. `review.html` is an interactive
model-viewer page (served locally) for orbit inspection of the same GLB.
