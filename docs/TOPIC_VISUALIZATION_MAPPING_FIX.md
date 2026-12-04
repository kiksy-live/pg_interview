# Topic → visualization mapping fix

Date: 2026-12-02

## Root cause (traced, not assumed)

Two separate catch-all renderers made unrelated topics show a heart.

1. `frontend/components/study/ThreeDScene.tsx` resolved its renderer inline and
   ended with:

   ```tsx
   ) : (
     <TetralogyFallotModel … />
   )}
   ```

   Every topic whose config had no `modelUrl` and no `proceduralModel` fell into
   that branch. Liver, Kidney, Lung, Eye, Vertebral column and Perineum are
   exactly such topics, so their **3D Schematic** tab rendered the tetralogy-of-
   Fallot heart — the case in the reported screenshot.

2. `frontend/components/study/InteractiveVisuals.tsx` had the same pattern:

   ```tsx
   default:
     return <CardiacCycleVisual {...props} />;
   ```

   Any unknown simulation type rendered the cardiac-cycle diagram.

3. Renderer choice was duplicated between `ThreeDViewer`, `ThreeDScene`, the
   audit script and the coverage docs, so the audit reported the heart schema as
   a normal renderer instead of a fallback. There was no check that a renderer
   belonged to the topic using it.

Topic ids and props were **not** the problem: `selectedTopic` was correct and
`config` reached the viewer. The bug was purely renderer resolution.

## Architecture now

`frontend/shared/data/kb/visualizations.ts` is the single registry:

- `resolveVisualization(topicId, config)` returns exactly one
  `TopicVisualization`: `visualizationType`, `rendererId`, `assetId`,
  `assetPath`, `structures`, `stages`, `notes`, `available`.
- `EXCLUSIVE_RENDERERS` maps organ-specific renderers to the only topic allowed
  to use them (heart dataset, TOF, cardiac cycle, skull, apoptosis, spine,
  retina).
- An unmapped topic returns `rendererId: "unavailable"` with a reason. There is
  no default asset.

`ThreeDViewer`:

- resolves through the registry and renders `VisualizationUnavailable` for
  unmapped topics;
- offers only the modes the resolved renderer supports. Atlas-only topics no
  longer show a **3D Schematic** tab at all, so that dead end is gone;
- passes an explicit `rendererId` to `ThreeDScene`, which has no final `else`;
- resets stage, selection, play state and mode when `topicId` changes.

`InteractiveVisuals` returns `null` for an unknown model type instead of the
cardiac-cycle diagram.

Every topic now shows the **Interactive Visual** tab: a topic without a verified
resource states that explicitly instead of hiding the gap or showing another
topic's model.

## Data correction found by the new audit

`anatomy-perineum` declared `uterus` and `vagina`, which are not nodes in the
shipped `anatomy-male.glb` (134 nodes; it is the male BodyParts3D model). The
topic silently rendered only pelvis, pelvic floor and bladder while its text
claimed female viscera.

It now uses `pelvis`, `pelvic_floor`, `bladder`, `reproductive`; the summary,
stage and note state plainly that uterus, vagina and ovaries are absent from
this dataset and are taught in text instead.

## Automated mapping audit

`npm run audit:coverage` (`scripts/audit/topic-coverage.mjs`) now imports the
same registry the app uses and, for every topic, reports and checks:

- topic id, subject, visualization type, renderer, asset id/path;
- asset file existence under `frontend/public`;
- atlas structure ids against the nodes actually present in the GLB;
- topic-exclusive renderer ownership (no reuse on another topic);
- configured topics that resolve to `unavailable`;
- two topics showing an identical structure set from the shared atlas;
- the heart mesh used by more than one topic;
- broken topic/subject relationships, duplicate/dead video URLs (unchanged).

It writes `docs/TOPIC_VISUALIZATION_MAP.md` (full per-topic table plus the
unavailable list) alongside the two coverage docs.

## Current result

| Measure | Value |
|---|---|
| Subjects / topics | 19 / 116 |
| Topics with a verified visualization | 13 |
| Topics resolving to the labelled unavailable state | 103 |
| Unique file-backed anatomical assets | 2 |
| Procedural simulations / diagrams | 6 |
| Shared atlas (`anatomy-male.glb`) primary users | 6 |
| Audit errors / warnings | 0 / 0 |

Unique assets:

- `zanatomy-heart` — `/models/heart-zanatomy.glb`, CC BY-SA 4.0 (heart only).
- `bodyparts3d-male` — `/models/anatomy-male.glb`, CC BY 4.0 (liver, kidney,
  lung, eye, vertebral column, perineum; each isolates its own structures).

## Verified in the running app

Each topic was selected from the syllabus, the Interactive Visual tab opened,
and the rendered structures/text checked. Switching between subjects was
included.

| Topic | Renderer | Observed |
|---|---|---|
| `anatomy-heart` | heart dataset | "Segmented cadaveric dataset", STRUCTURES (18) |
| `anatomy-liver` | atlas | Liver / Gallbladder structures, no schematic tab |
| `anatomy-kidney` | atlas | Kidney (L)/(R), ureters, adrenals |
| `anatomy-lung` | atlas | Lung (L)/(R), trachea, bronchi |
| `anatomy-eye` | atlas | both globes |
| `anatomy-vertebral-column` | atlas | cervical/thoracic/lumbar spine + cord |
| `anatomy-perineum` | atlas | pelvis, pelvic floor, bladder, reproductive |
| `anatomy-skull` | procedural + atlas | Real Anatomy, skull diagram, 3D skull schematic — no TOF |
| `physiology-cardiac-cycle` | procedural + atlas | Wiggers diagram; 3D four-chamber schematic |
| `path-apoptosis` | procedural | intrinsic/extrinsic cascade |
| `peds-tof` | procedural + atlas | TOF diagram and 3D TOF schematic (correct topic only) |
| `ortho-thoracolumbar` | procedural + atlas | Denis three-column spine |
| `ophthal-retina` | procedural + atlas | H-test globe vectors |
| `physiology-action-potential` | unavailable | labelled "3D anatomical model is not yet available", no canvas, no heart |

Console: no React errors during any switch. All `/api/describe` calls returned
200; the only failed network entries were image/HTML requests cancelled by fast
topic switching (`net::ERR_ABORTED`), not 404s.

Screenshots (`docs/screenshots/`): `viz-heart.png`, `viz-liver.png`,
`viz-kidney.png`, `viz-lung.png`, `viz-eye.png`, `viz-vertebral.png`,
`viz-perineum.png`, `viz-skull.png`, `viz-cardiac-cycle.png`,
`viz-apoptosis.png`, `viz-tof.png`, `viz-spine-fracture.png`,
`viz-unavailable.png`.

## Still missing (honest)

103 of 116 topics have no verified visualization and now say so. Requested
topics in that state include: Brain (no such topic exists in the KB), Ear,
Brachial plexus, Hip, Glycolysis, Action potential, Necrosis, Chest radiology
and Retinal detachment. None of them receives a substitute model, and none is
marked complete. The atlas is a male whole-body model; per-topic structure
isolation is real anatomy, not a bespoke organ scan, and no model or note has
clinical sign-off.
