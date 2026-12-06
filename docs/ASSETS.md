# Anatomy asset preparation — Denis spine scenes

These rules apply to the two spine GLBs. Node names are a contract with the
code, not a convenience: the scene maps each mesh to a column and a surface by
name, and a name that does not match is reported in the dev panel and skipped.

Files:

| File | Used by | Budget |
| --- | --- | --- |
| `frontend/public/models/spine/denis-l1-l3.glb` | Denis 3-Column Concept | ≤ 6 MB (meshopt) |
| `frontend/public/models/spine/burst-fracture.glb` | Axial Load Burst Fracture, clip `Burst` | ≤ 6 MB (meshopt) |
| `frontend/public/hdri/studio.hdr` | studio lighting (CC0) | ≤ 4 MB |

## 1. Scene units and axes

- **Units: metres.** An L1–L3 segment is roughly 0.10–0.12 m tall end to end. If
  the export is in centimetres or millimetres the model will be framed wrong,
  because the camera and contact shadows assume metres.
- **Y-up.** The spine's long axis is +Y, head end toward +Y.
- **Origin at the spine's centre** — the centroid of the L1–L3 block, not the
  floor and not one vertebra. The orbit target is `[0, 0, 0]`.
- **Orientation: anterior faces +Z** (the lateral view looks from +X with
  anterior to the right of screen). If anterior faces −Z, the anterior column
  appears on the wrong side and labels point at the wrong column.
- No transforms above the meshes: apply rotation/scale in Blender
  (`Object → Apply → All Transforms`) so every mesh sits at identity.

## 2. Node names (exact, case-sensitive)

Vertebrae — each vertebra **pre-split into three meshes**:

```
L1_Anterior   L1_Middle   L1_Posterior
L2_Anterior   L2_Middle   L2_Posterior
L3_Anterior   L3_Middle   L3_Posterior
```

Discs (the annulus split anteriorly/posteriorly; a nucleus node is optional and
is detected by the `Nucleus` prefix):

```
Disc_L1L2_Ant   Disc_L1L2_Post
Disc_L2L3_Ant   Disc_L2L3_Post
```

Ligaments:

```
ALL   PLL   LigFlavum   Interspinous   Supraspinous   FacetCapsule_L   FacetCapsule_R
```

Membership, implemented once in `frontend/data/denis.ts`:

| Column | Nodes |
| --- | --- |
| Anterior | `*_Anterior` + `Disc_*_Ant` + `ALL` |
| Middle | `*_Middle` + `Disc_*_Post` + `PLL` |
| Posterior (PLC) | `*_Posterior` + `LigFlavum` + `Interspinous` + `Supraspinous` + `FacetCapsule_*` |

The split must be a real geometric cut, not a duplicated whole body: the middle
column is the posterior third of the body plus the posterior annulus, which is
what retropulses in a burst fracture. Overlapping shells are acceptable for
rendering, but overlapping duplicate geometry is not — it z-fights under the
transmission material.

**Fracture file only:** the fractured L2 with its fragments, and exactly one
animation clip named `Burst`. Fragment nodes should keep the same prefix so the
scene can map them to the column they broke from (`Frag_*` is fine; they are
reported as unknown until step 5 registers them).

## 3. Meshopt compression

The loader is called with meshopt enabled (`useGLTF(url, false, true)`), so the
files must be meshopt-compressed, not Draco:

```bash
npx @gltf-transform/cli optimize \
  in.glb out.glb \
  --compress meshopt \
  --texture-compress webp \
  --texture-size 1024
```

- Keep baked textures at 1024 px; 2048 doubles the download for no visible gain
  at the phone sizes this ships to.
- If the file ships baked AO / normal maps, keep them: the materials preserve
  the loader's `map`, `aoMap`, `normalMap`, `roughnessMap` and `metalnessMap`,
  and only replace the surface parameters.
- Draco will not load — the decoder is not registered.

## 4. Validation

```bash
npm run assets:inspect -- frontend/public/models/spine/denis-l1-l3.glb --pretty
```

Expected, for the intact file: 19 contract meshes (9 vertebra parts, 4 discs,
6 ligaments; +1 if a nucleus node is included). Any mismatch shows up in the dev
panel (`DEV · nodes N · M missing · K unknown`) and in the console as a warning —
a missing node is skipped, never substituted with a primitive.

## 5. Attribution and licence

Record the source, licence name and URL for both files in
`frontend/docs/MEDICAL_ASSET_LICENSE_REGISTER.md`, and state the licence in the
scene's info card. A file that is not licensed for redistribution does not ship,
regardless of how good it looks.

## 6. Materials

Tune the look in one place: `frontend/lib/three/denis-materials.ts`
(`DENIS_SURFACES`). The scene never hardcodes a colour.

## Supplying an asset (manifest step)

`frontend/public/models/spine/manifest.json` lists which spine assets actually
exist. The scene reads it and requests a GLB only when the filename is declared
there, so an asset that has not been supplied produces no failed request and no
console error — it shows the "Spine model not supplied yet" panel instead.

After dropping a prepared file in `public/models/spine/`:

```json
{ "models": ["denis-l1-l3.glb"], "hdri": null }
```

Set `hdri` to `"/hdri/studio.hdr"` once that file exists; until then the
lightformer studio is used. Both fields are optional.
