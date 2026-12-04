# Medical asset processing

Date: 1 December 2026
What is automated today, what is manual, and what is not implemented.

---

## 1. Implemented: GLB inspection

`scripts/assets/inspect-glb.mjs` is dependency-free and reads the container directly.

```bash
node scripts/assets/inspect-glb.mjs docs/heart-asset/heart-zanatomy-v2.glb \
  --json docs/heart-asset/geometry-report.json
```

It validates the GLB magic/version/chunk lengths, computes SHA-256, and reports: node and
mesh counts, primitives, triangles (mode-aware), vertices, materials with PBR factors,
textures/images, `extensionsUsed`/`extensionsRequired`, animations, skins, per-node world
bounds (TRS or matrix composed through the parent chain), and which accessors are unused.

### Staged heart — measured

| Field | Value |
| --- | --- |
| File | `heart-zanatomy-v2.glb`, 4,927,884 bytes |
| SHA-256 | `a19b94dd9e1f7d315c39b9bcb955a0e991fb347853411fc064d8e5bc10593ba0` |
| Nodes / meshes / primitives | 18 / 18 / 18 |
| Triangles | **234,621** |
| Vertices | **123,767** |
| Materials / textures / images | 10 / 0 / 0 |
| Animations / skins | 0 / 0 |
| Extensions | `KHR_materials_specular` (used, not required) |
| Bounds | 0.1350 × 0.1682 × 0.1318 m |
| Generator | as exported by Blender glTF exporter |

Discrepancy note: `docs/heart-asset/manifest.json` recorded 235,118 triangles. The
inspector reports 234,621 (difference 497). The inspector value is used in the registry
and review page; the manifest is retained unchanged as the historical export record.

## 2. Manual: Blender extraction and preparation

The Z-Anatomy pass was done headlessly with Blender 4.2.23 LTS:

1. `open_mainfile` on the 307 MB `Startup.blend` (works; saving/rendering from it stalls,
   so render from the exported GLB instead).
2. Walk `Heart` collection (18 meshes); take great vessels from `5: Cardiovascular system`
   (bezier curves) and convert to mesh.
3. Join by anatomical structure, recentre, keep metre scale, assign per-structure PBR
   materials.
4. Thicken coronary tubes ~1.1 mm; trim aorta and IVC to the cardiac field.
5. Export glTF binary, re-import into an empty scene, render six projections + coronal
   cutaway with EEVEE.

This is reproducible but **not** a committed script: the earlier exploratory Blender
scripts were deleted after use. Reproducing it currently means repeating the manual steps,
which is a real gap against the "reusable toolkit" requirement.

## 3. Not implemented

| Capability | Status |
| --- | --- |
| Automated import of OBJ/STL/PLY/FBX | Not implemented (GLB inspection only) |
| Duplicate-vertex / normal / degenerate-face repair | Not implemented |
| Non-manifold analysis | Not implemented |
| Connected-component extraction and reporting | Done ad hoc once, not a committed tool |
| Automated decimation / LOD generation | Not implemented |
| Draco / Meshopt / KTX2 compression | Not implemented |
| Texture baking or atlasing | Not implemented |
| Segmentation from CT/MRI | Not started; requires an imaging stack (e.g. 3D Slicer) |
| Batch processing/queue | Not implemented |

These are honest gaps. No claim is made that the pipeline supports formats it does not
parse.

## 4. Rules the pipeline must keep

1. Keep the untouched original next to any processed derivative.
2. Record every destructive operation with its parameters.
3. Never merge structures to simplify rendering.
4. Never infer anatomical boundaries from connected components alone.
5. Preserve stable node names and anatomical IDs through export.
6. Report missing measurements as `null`, never as zero.

## 5. Next engineering task

Turn section 2 into `scripts/assets/prepare-zanatomy.py` with CLI arguments, and add
`scripts/assets/report-components.mjs` (connected-component count and size distribution
from an index buffer) so both operations are reproducible and reviewable.
