# Asset processing status

## What exists

| Tool | Path | What it does |
|---|---|---|
| GLB inspector | `frontend/scripts/assets/inspect-glb.mjs` | Reads a `.glb` header/JSON chunk and reports meshes, primitives, triangle counts, materials, nodes. Used to produce `frontend/docs/heart-asset/geometry-report.json`. |
| Static dev server | `frontend/scripts/dev/serve-static.mjs` | Serves `.glb` as `model/gltf-binary` for local checks. |
| Dev asset server | `backend/src/routes/embed.ts` etc. | Not a processing tool. |

## What does **not** exist (recorded as a gap, not as done)

- **No Blender pipeline.** There is no `.py` file anywhere in the repository, so
  the brief's import → inspect → render → optimise workflow has not been built.
  Any claim of automated Blender processing in this project so far is wrong.
- No mesh decimation/LOD generation, no texture compression step, no normal or
  non-manifold repair, no automatic segmentation, no preview-render batch.
- No checksum manifest for downloaded assets beyond the heart asset's
  `geometry-report.json`.

## Rules for whoever builds it

1. Import only into a scratch copy; the source file is never modified in place.
2. Record every operation (tool, version, flags, before/after counts) in the
   processing log next to the output.
3. Produce, per asset: `original/`, `processed/`, `browser/` (optimised),
   `previews/`, `geometry-report.json`, `processing.log`.
4. Do not merge, split, decimate or re-scale structures without an anatomical
   reviewer's sign-off — a 40% triangle cut can erase chordae or ossicles.
5. Re-run `node scripts/audit/topic-coverage.mjs` after pointing any topic at a
   new `modelUrl`; it fails if the file is missing from `frontend/public`.

## Minimum geometry record per asset

vertices, edges, faces, triangles, materials, textures (name/size/format),
object count, disconnected components, non-manifold edge count, bounding box in
metres, units, exporter and version, SHA-256.
