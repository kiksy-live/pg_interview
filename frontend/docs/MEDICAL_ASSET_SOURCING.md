# Medical asset sourcing — heart and beyond

Date: 1 December 2026
Every row was checked against the live catalogue or the downloaded file. This supersedes
`docs/HEART_ASSET_SOURCING.md`, which is kept as the earlier working note.

---

## 1. Heart shortlist (three+ eligible candidates)

| # | Candidate | Licence | Commercial | Geometry | Verdict |
| --- | --- | --- | --- | --- | --- |
| 1 | Z-Anatomy segmented heart (`heart-zanatomy-v2`) | CC BY-SA 4.0 | conditional (share-alike) | 234,621 tris, 18 meshes, 0 textures, 4.9 MB | **integrated** with attribution, licence text and share-alike notice |
| 2 | NIH 3D Heart Library case models | public domain | permitted | 30–400 MB per case; disease cases | candidate for a pathology module |
| 3 | NIH Visible Human heart/vessels/lungs | CC BY 4.0 | permitted | 144,107 tris, one fused mesh | excluded — not segmentable |
| 4 | Visible Heart Lab Heart0612 | CC BY-NC 4.0 | prohibited | 3,581,288 faces | excluded — licence |
| 5 | Sketchfab CC BY sculpts (e.g. Rudy27) | CC BY 4.0 | permitted | ~2 M faces, no textures | requires account download |
| 6 | BioDigital / Complete Anatomy | vendor | conditional | clinical-grade | paid licence only |

Details for each, including measured geometry, defects and missing structures, are in
`data/assets/registry.ts` and rendered on `/library`.

## 2. What was verified, and how

| Claim | Evidence |
| --- | --- |
| Z-Anatomy is CC BY-SA 4.0 | Repository licence file; CC deed |
| Z-Anatomy file measures 234,621 triangles | `scripts/assets/inspect-glb.mjs` → `docs/heart-asset/geometry-report.json` |
| Visible Heart Lab is CC BY-NC | Sketchfab model licence field |
| Sketchfab download needs auth | `/v3/models/{uid}/download` returned HTTP 401 anonymously |
| NIH Visible Human file is one fused mesh | Downloaded 12.1 MB GLB; connected-component test welded to one 112-unit component |
| NIH Heart Library is public domain | NIH 3D collection licence field |

## 3. Why no free asset satisfies the brief

The requirements are simultaneous: photoreal or dissection-grade surface, per-structure
segmentation, commercial licence, and normal anatomy. The free corpus splits cleanly:

- Photo-real cadaver scans → CC BY-NC (non-commercial only).
- Public-domain cadaver data → fused meshes (Visible Human) or pathology cases (Heart Library).
- Segmented open atlas → Z-Anatomy, CC BY-SA, segmentation-grade surface.
- High-poly sculpts → CC BY but account-gated and unsegmented.

There is no free asset in all four quadrants. This is a finding, not a failure to search:
the paid route (BioDigital, Complete Anatomy, or a commissioned scan) is the only way to
get photo-real, fully segmented, commercially licensed normal anatomy.

## 4. Route to closing the heart gap

| Route | Gets us | Blocker |
| --- | --- | --- |
| CC BY-SA attribution + licence notice (done) | 18 real structures at `/library/heart-dataset` | Mesh remains CC BY-SA; clinician still needed for verification |
| User-supplied CC BY Sketchfab GLB | Photoreal surface | Requires their account; hierarchy must be re-inspected |
| NIH pathology case | Real patient geometry | Pathology, heavy file, not normal anatomy |
| Paid clinical dataset | Full 25-structure coverage | Budget + contract |
| Commissioned scan | Exactly our spec | Cost + time |

## 5. Other body systems — discovery status

| System | Candidates identified | Downloaded/verified |
| --- | --- | --- |
| Brain | BodyParts3D (organ-level, already licensed in repo) | In use for whole-body |
| Skeleton | BodyParts3D (organ-level) | In use |
| Muscles | BodyParts3D (partial) | Not assessed per-muscle |
| Lungs | BodyParts3D | In use |
| Kidney | BodyParts3D | In use |
| Liver | BodyParts3D | In use |
| Molecular structures | RCSB PDB (CC0 for most entries) | Not yet sourced |
| Histopathology | OpenSlide/public teaching sets — licence varies per slide | Not yet sourced |
| Radiology | TCIA (CC BY 3.0/4.0 collections), NIH ChestX-ray14 | Not yet sourced |

No claim is made that these are complete; this table records what has been checked, not
what has been processed. Each will follow the same register → measure → review → integrate
path.
