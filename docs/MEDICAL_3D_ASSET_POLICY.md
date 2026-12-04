# Medical 3D asset policy

This policy governs every asset added to the platform. It exists so that
"looks good" never outranks "is legally usable and honestly labelled".

## 1. Acceptance

| Licence | Verdict |
|---|---|
| CC0 / public domain | Accept |
| CC BY (any version) | Accept with attribution recorded and displayed |
| CC BY-SA | Accept for the model itself, with the share-alike obligation recorded (our derivative of that mesh must stay SA) |
| Explicit commercial licence, terms recorded | Accept after reading the clause |
| CC BY-NC, CC BY-NC-SA, "non-commercial only" | **Reject** |
| No licence, unclear provenance, "free download" with no terms | **Reject** |
| Extracted from a paid course or textbook, or scraped from a viewer | **Reject** |

YouTube lectures are **linked, not hosted**; no video file is stored or
redistributed by the platform.

## 2. Status ladder

Every asset record carries exactly one status. Statuses never skip a step:

1. `discovered` — source found, nothing verified.
2. `licence-verified` — licence text read and recorded, commercial use allowed.
3. `downloaded` — file on disk with checksum.
4. `geometry-inspected` — vertex/triangle/component counts measured.
5. `processed` — optimised derivative produced, operations logged.
6. `browser-tested` — loads in the real viewer without console errors.
7. `awaiting-anatomical-review` — looks right, not signed off.
8. `clinically-reviewed` — named reviewer confirmed structures and labelling.
9. `published` — approved for learners to see.

Nothing currently sits above step 6.

## 3. Geometry rules

- Never merge distinct anatomical structures into one mesh.
- Never split a connected mesh and assume each island is an organ.
- Never delete disconnected components without inspection — they may be nerves,
  vessels or ossicles.
- Never rescale to "fit" the viewport; proportions are clinical information.
- Keep the untouched original beside every derivative.
- Never generate a heart, brain, kidney or skeleton out of primitives and call it
  anatomy. Procedural geometry is allowed only for clearly labelled diagrams and
  simulations (cardiac cycle, apoptosis pathway, skull foramina schematic).

## 4. Labelling rules

- A viewport labelled "Real Anatomy" may only show a sourced anatomical mesh.
- A highlighted structure must be a separately addressable object in the model,
  not a colour region painted on an undifferentiated surface.
- Every real-anatomy viewer must show the licence attribution (the existing
  `ATTRIBUTION` text from `open-anatomy-3d`) and link the asset record.
- An asset with no clinical sign-off must not carry "verified", "accurate" or
  "clinically approved" wording anywhere in the UI.

## 5. Video rules

- Only individual lectures, free to watch, mapped to the exact topic.
- No search-result URLs, no channel homepages, no unverified playlists.
- Record `verificationStatus` and `lastVerifiedAt`; re-check stale entries.
- A dead, private or region-blocked link is removed, not left in place.

See also `frontend/docs/MEDICAL_ASSET_LICENSE_REGISTER.md` and
`frontend/docs/ANATOMY_3D_AUDIT.md`, which predate this policy and stay in force.
