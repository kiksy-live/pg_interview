# Asset pipeline usage

Date: 1 December 2026
Commands that exist today. Anything not listed here is not implemented.

All paths below are relative to `frontend/`, which holds `scripts/` and `docs/`.

---

## 1. Inspect a GLB

```bash
node scripts/assets/inspect-glb.mjs <file.glb> [--json out.json] [--pretty]
```

Example (staged heart):

```bash
node scripts/assets/inspect-glb.mjs docs/heart-asset/heart-zanatomy-v2.glb \
  --json docs/heart-asset/geometry-report.json
```

Exit code is non-zero on a malformed container, so it can gate CI. Output includes the
SHA-256, which should be copied into the asset registry record.

## 2. Regenerate curriculum documentation

```bash
node scripts/assets/curriculum-report.mjs
```

Writes `docs/MEDICAL_CURRICULUM_INVENTORY.md` and `docs/assets/<SUBJECT>.md` from
`data/curriculum/inventory.ts`. Run it after editing the inventory; never hand-edit the
generated subject reports.

## 3. View the coverage dashboard

```bash
npm run dev
# http://127.0.0.1:3000/library          — coverage dashboard
# http://127.0.0.1:3000/library/heart-dataset — segmented dataset viewer
```

The dashboard is server-rendered from the inventory, registry and coverage engine.

## 4. Review the segmented heart offline

```bash
node scripts/dev/serve-static.mjs docs/heart-asset 4317
# http://127.0.0.1:4317/review.html
```

The static server serves the GLB with `model/gltf-binary`; opening `review.html` from disk
will not load the model because of file:// CORS restrictions.

## 5. Add an asset record

1. Measure the file:
   ```bash
   node scripts/assets/inspect-glb.mjs incoming/model.glb --json /tmp/report.json
   ```
2. Add a `MedicalAsset` to `data/assets/registry.ts` with the measured values, licence ID,
   missing structures, defects and verdict.
3. Add a `TopicResource` in `lib/assets/coverage.ts` only if the topic will actually show
   the resource; otherwise leave it out so coverage stays honest.
4. Run `npx tsc --noEmit` and `npm run build`.
5. If the asset is published, add its attribution and record the clinician review.

## 6. Verification commands

```bash
npx tsc --noEmit
npm run build
DATABASE_URL="postgresql://u:p@localhost:5432/db" npx prisma validate
```

## 7. Not available

No Blender automation script, no mesh repair, no compression, no segmentation, no admin
upload UI. See `MEDICAL_ASSET_PROCESSING.md` for the gap list.
