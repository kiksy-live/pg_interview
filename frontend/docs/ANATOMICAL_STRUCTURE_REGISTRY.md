# Anatomical structure registry

Date: 1 December 2026
Stable IDs let content, quizzes, tours and future assets address the same structure.

---

## 1. ID conventions

```
heart.right_atrium
heart.left_ventricle
heart.tricuspid_valve
brain.frontal_lobe
bone.femur
```

Rules:

1. `system.structure`, lower snake_case, singular.
2. IDs are never renamed once content references them; labels and synonyms change instead.
3. An ID is assigned only when the structure is genuinely identified in the source
   hierarchy or by a qualified reviewer — never from a visual guess.
4. Presence is recorded as `segmented`, `partial`, `absent` or `unknown`.

## 2. Existing viewer IDs (parametric heart)

`lib/anatomy/heart-data-*.ts` defined 25 selectable structures. That module has since
been deleted; the IDs below stay as the mapping reference for the dataset viewer:

```
aorta, aortic-valve, chordae-tendineae, coronary-sinus, fossa-ovalis,
inferior-vena-cava, interatrial-septum, interventricular-septum, lad, lcx,
left-atrium, left-ventricle, mitral-valve, moderator-band, papillary-muscles,
pericardium, pulmonary-trunk, pulmonary-valve, pulmonary-veins, rca,
right-atrium, right-ventricle, superior-vena-cava, trabeculae-carneae,
tricuspid-valve
```

These are kebab-case because the viewer predates this registry. Mapping to the canonical
scheme is mechanical and should be done when the assets are swapped, behind the same
selection behaviour.

## 3. Heart mapping — app ID ↔ canonical ID ↔ Z-Anatomy mesh

| App ID | Canonical ID | Z-Anatomy mesh | Presence |
| --- | --- | --- | --- |
| `right-atrium` | `heart.right_atrium` | `right-atrium` | segmented |
| `left-atrium` | `heart.left_atrium` | `left-atrium` | segmented |
| `right-ventricle` | `heart.right_ventricle` | `right-ventricle` | segmented |
| `left-ventricle` | `heart.left_ventricle` | `left-ventricle` | segmented |
| `interatrial-septum` | `heart.interatrial_septum` | — | absent |
| `interventricular-septum` | `heart.interventricular_septum` | — | absent |
| `tricuspid-valve` | `heart.tricuspid_valve` | `tricuspid-valve` | partial (2 leaflets) |
| `mitral-valve` | `heart.mitral_valve` | `mitral-valve` | partial (posterior only) |
| `pulmonary-valve` | `heart.pulmonary_valve` | `pulmonary-valve` | segmented |
| `aortic-valve` | `heart.aortic_valve` | `aortic-valve` | segmented |
| `papillary-muscles` | `heart.papillary_muscles` | `papillary-muscles` | segmented |
| `chordae-tendineae` | `heart.chordae_tendineae` | — | absent |
| `aorta` | `heart.aorta` | `aorta` | segmented |
| `pulmonary-trunk` | `heart.pulmonary_trunk` | `pulmonary-trunk` | segmented |
| `pulmonary-veins` | `heart.pulmonary_veins` | `pulmonary-veins` | segmented |
| `superior-vena-cava` | `heart.superior_vena_cava` | `superior-vena-cava` | segmented |
| `inferior-vena-cava` | `heart.inferior_vena_cava` | `inferior-vena-cava` | segmented |
| `lad` | `heart.lad` | part of `coronary-arteries` | segmented (merged) |
| `lcx` | `heart.circumflex_artery` | part of `coronary-arteries` | segmented (merged) |
| `rca` | `heart.right_coronary_artery` | part of `coronary-arteries` | segmented (merged) |
| `coronary-sinus` | `heart.coronary_sinus` | `coronary-sinus` | segmented |
| `pericardium` | `heart.pericardium` | — | absent |
| `fossa-ovalis` | `heart.fossa_ovalis` | — | absent |
| `trabeculae-carneae` | `heart.trabeculae_carneae` | — | absent |
| `moderator-band` | `heart.moderator_band` | — | absent |

Additional Z-Anatomy meshes with no app ID yet: `pulmonary-arteries`, `coronary-veins`
(coronary arteries/veins are merged into one mesh each rather than split per branch).

**Important:** the coronary arteries arrive as one mesh containing LCA, RCA, circumflex and
a branch. They cannot be selected individually without segmenting that mesh, so the viewer
must not offer per-artery selection against this asset.

## 4. Content attached to each structure

Every parameter in `HeartStructure.facts` supplies: Latin name, location, shape,
internal features, walls/relations, blood supply, venous drainage, nerve supply, function,
clinical correlations, high-yield facts, exam Q&A and a memory aid. Content review status
is not recorded per structure today — a gap for the review workflow.

## 5. Extension pattern

For a new system, add a `data/anatomy/<system>-structures.ts` with the same canonical ID
shape and a `presence` field per asset. The registry in `data/assets/registry.ts` already
records `missingStructures` per asset; the two should be joined when the admin UI is built
(Prisma `AnatomicalStructure` model is ready).
