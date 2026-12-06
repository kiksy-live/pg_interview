# Heart model quality audit and replacement

Date: 2026-12-02. Batch 1–3 of the "realistic 3D" programme.

> Status, 5 December 2026: this audit shipped. `heartLab` and the whole parametric module
> were deleted, and `anatomy-heart` renders `HeartDatasetViewer`. Code excerpts below
> show the state that was audited and no longer exist.

## Finding: why the heart looked like a cartoon

The heart topic never rendered the anatomical mesh. `anatomy-heart` carried
`heartLab: true`, and `ThreeDViewer` short-circuits on that flag:

```tsx
if (config.heartLab) { return <HeartLab />; }
```

`HeartLab` (`frontend/components/anatomy/HeartLab.tsx`) is **built from
primitives** — spheres, cylinders and tubes assembled into chambers, valves and
"coloured pipes" for vessels. It is a schematic teaching toy, not anatomy, and
that is exactly what the screenshot showed.

Meanwhile a real, segmented anatomical heart was already in the repository:

| Item | Value |
|---|---|
| File | `frontend/public/models/heart-zanatomy.glb` |
| Size | 4.7 MB |
| Source | Z-Anatomy, meshes derived from BodyParts3D |
| Licence | CC BY-SA 4.0 (commercial use allowed; derivative must stay SA) |
| Structures | **18 separate meshes / 18 nodes**, 10 materials |
| Node names | right-atrium, left-atrium, right-ventricle, left-ventricle, tricuspid-valve, mitral-valve, pulmonary-valve, aortic-valve, papillary-muscles, aorta, pulmonary-trunk, pulmonary-arteries, pulmonary-veins, superior-vena-cava, inferior-vena-cava, coronary-arteries, coronary-veins, coronary-sinus |

It was only used on `/library/heart-dataset`, never on the study topic.

## Change made

1. New optional `ThreeDConfig` flags: `heartDataset`, `assetAttribution`,
   `assetLicence`.
2. `anatomy-heart` now sets `heartDataset: true` (and drops `heartLab`), with
   Z-Anatomy attribution and the CC BY-SA 4.0 licence recorded in the KB.
3. `ThreeDViewer` renders `HeartDatasetViewer` (dynamic import, `ssr: false`) for
   that flag — not an early-return replacement of the viewer, so the existing
   renderer components and HeartLab stay intact for any future topic.
4. `HeartDatasetViewer` accepts the topic's `partNotes` and shows the teaching
   note + high-yield tip for the selected structure, so the notes written for the
   heart are not dead data.
5. Heart `partNotes` ids are now real GLB node names; `fossa-ovalis` was removed
   because that septum is not a separate mesh in this dataset.
6. Audit gate extended: for `heartDataset` topics every `partNote` id must be a
   node in the GLB, and attribution + licence must be present.
7. Removed the drei `<Html>` loading fallback in the dataset viewer — under
   React 19 it threw `NotFoundError: Failed to execute 'removeChild'` when the
   topic tab swapped. Loading now shows the dark canvas.

Verified in the running app: the topic renders the segmented mesh, the structure
list shows "Structures (18)", and the view presets work. Screenshot:
`docs/screenshots/heart-topic-3d.png`.

## Honest gaps in this dataset

Not present as separate geometry, therefore **not** claimed anywhere in the UI
(the viewer lists them under "Missing from this dataset"):

Chordae tendineae · separate interatrial/interventricular septa · individual
valve leaflets · endocardium, myocardium and epicardium as layers · pericardium ·
conduction system · individual coronary branches (arteries and veins are one
merged mesh each).

So the brief's 29-item heart checklist is **partially** met: 18 of the named
structures are real, selectable meshes; the rest need a richer asset.

## Next heart candidate to evaluate

A model with leaflet-level valves, chordae and a conduction system is required
for the full checklist. Any candidate must pass `docs/MEDICAL_3D_ASSET_POLICY.md`
(no NC licence) and be recorded in `docs/MEDICAL_ASSET_INVENTORY.md` before
integration. Until then, HeartLab remains available as a clearly schematic
teaching aid and the dataset view is labelled as not clinically reviewed.

## Stale persisted selection — fixed

The study store persists whole `Topic` objects. A browser that opened
`anatomy-heart` before this change therefore kept the old config and summary
until storage was cleared. `refreshSelectionFromKb` now runs in the store's
`onRehydrateStorage`: it re-resolves the persisted subject, topic and video ids
against the knowledge base, replaces the objects, and lets `persist` write the
fresh copies back. Saved notes and important points are untouched, so no store
version bump or migration was needed.

The heart stages were counted by the audit but rendered nowhere after the topic
switched to the dataset viewer. They now render inside `HeartDatasetViewer`
alongside the current `threeDConfig.summary`, and each stage carries a
`presetKey` that selects the structure it focuses (coronary arteries, left
ventricle, mitral valve), so the stage buttons are functional rather than
labels only.

The drei `<Html>` structure labels were replaced with canvas-texture sprites,
removing the last drei-managed React root from the viewer and with it the
`Attempted to synchronously unmount a root` console error on tab swaps.
