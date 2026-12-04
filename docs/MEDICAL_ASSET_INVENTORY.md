# Medical asset inventory

Only assets that exist in this repository are listed. Every row's status is from
`docs/MEDICAL_3D_ASSET_POLICY.md`; **nothing is clinically reviewed**.

## Meshes on disk (`frontend/public/models/`)

| Asset | Path | Size | Source | Licence | Status |
|---|---|---|---|---|---|
| Full male anatomy, 147 addressable structures | `/models/anatomy-male.glb` | 7.3 MB | `open-anatomy-3d` npm package, derived from BodyParts3D | CC BY 4.0 (attribution shown in viewer) | `browser-tested` in the app's viewer; not re-tested this session |
| Segmented heart, 18 structures, Z-Anatomy | `/models/heart-zanatomy.glb` | 4.7 MB | Z-Anatomy (Blender template extraction) | CC BY-SA 4.0 | `processed` + `browser-tested`; geometry report in `frontend/docs/heart-asset/` |
| Licence + notice for the heart mesh | `heart-zanatomy-LICENSE.txt`, `heart-zanatomy-NOTICE.txt` | 2.7 / 1.6 KB | — | — | present |

`/models/anatomy-male.glb` and the heart mesh are the **only** real anatomical
meshes in the repo. There is no liver-only, kidney-only, lung-only, eye-only,
spine-only, ear or brachial-plexus GLB.

## Structure catalog

`open-anatomy-3d` exposes **147** keys (`ANATOMY_BY_KEY`). The audit checks every
`anatomyKeys` value against this catalog, so a typo fails the build check rather
than silently highlighting nothing. Notable gaps: no brachial plexus, no ear
(ossicles/cochlea), no individual cranial nerves other than `cranial_nerves`.

## Procedural / conceptual renderers (not anatomy)

Used for diagrams and simulations, and labelled as such in the UI:

| Renderer | Used by |
|---|---|
| `cardiac-cycle` | `physiology-cardiac-cycle` |
| `skull-foramina` | `anatomy-skull` |
| `apoptosis-pathway` | `path-apoptosis` |
| `thoracolumbar-spine` | `ortho-thoracolumbar` |
| `eye-orbit` | `ophthal-retina` |
| `tetralogy-fallot` | `peds-tof` (also the renderer's fallback branch) |

## Candidate assets recorded, not integrated

`frontend/data/assets/registry.ts` lists NIH 3D candidates with public-domain
notes. They are **candidates**: no file has been downloaded, geometry-inspected
or reviewed, so none may be presented to learners yet.

## Videos

58 entries in `frontend/shared/data/kb/videos.ts` (50 topics). Videos are linked,
never hosted. 10 entries added 2026-12-02 carry `verificationStatus` and
`lastVerifiedAt`; the other 48 were verified by oEmbed on the same day but do not
yet carry those fields.
