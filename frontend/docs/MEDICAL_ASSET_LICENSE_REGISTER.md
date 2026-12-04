# Medical asset licence register

Date: 1 December 2026
Scope: every asset considered for the heart module, plus the whole-body model already in
the app. Each row was verified against the live source and/or the downloaded file.

---

## 1. Licence terms as recorded in code

Source of truth: `data/assets/registry.ts` → `LICENCES`. The `/library` page renders
these, so the UI cannot state a licence position that is not in the register.

| ID | Name | Commercial | Modify | Redistribute | Share-alike | Attribution |
| --- | --- | --- | --- | --- | --- | --- |
| CC0-1.0 | Creative Commons Zero 1.0 | permitted | permitted | permitted | no | not required |
| PUBLIC-DOMAIN | US Government work (NIH 3D) | permitted | permitted | permitted | no | not required |
| CC-BY-4.0 | Creative Commons Attribution 4.0 | permitted | permitted | permitted | no | required |
| CC-BY-SA-4.0 | Creative Commons Attribution-ShareAlike 4.0 | permitted | permitted | conditional | **yes** | required |
| CC-BY-NC-4.0 | Creative Commons Attribution-NonCommercial 4.0 | **prohibited** | permitted | prohibited | no | required |
| COMMERCIAL | Vendor contract | conditional | unknown | prohibited | no | per contract |
| UNKNOWN | Unverified | unknown | unknown | unknown | — | required |

## 2. Asset register

| Asset ID | Title | Source | Licence | Commercial | Downloaded | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `heart-zanatomy-v2` | Segmented heart, 18 structures | Z-Anatomy / BodyParts3D | CC BY-SA 4.0 | conditional (share-alike) | yes, verified | **integrated** |
| `nivh-heart-lungs` | Visible Human heart, vessels and lungs | NIH 3D (US NLM) | CC BY 4.0 | permitted | yes, verified | **excluded — fused geometry** |
| `nih-heart-library-case148` | Heart Library case #148 (mechanical tricuspid valve) | NIH 3D / Jump Simulation | public domain | permitted | no | candidate — pathological case |
| `vhl-heart0612` | Internal Heart Anatomy Heart0612 | Visible Heart Lab, U. Minnesota | CC BY-NC 4.0 | **prohibited** | no (needs account) | **excluded — licence** |
| `sketchfab-rudy27-heart` | Human Heart (sculpt) | Sketchfab / Rudy27 | CC BY 4.0 | permitted | no (401 anonymous) | requires account |
| whole-body model | `public/models/anatomy-male.glb` | BodyParts3D via `open-anatomy-3d` | CC BY 4.0 | permitted | in repo | in use |

## 3. Share-alike analysis (Z-Anatomy, CC BY-SA 4.0)

Questions the brief requires:

| Question | Finding |
| --- | --- |
| Is the model itself adapted? | Yes — structures extracted, curves converted to mesh, re-materialed, trimmed, exported to glTF. |
| Must the resulting model be shared alike? | Yes. The exported GLB is an adaptation of CC BY-SA data. |
| Do unrelated platform assets stay independent? | Yes. UI code, text content and unrelated meshes are separate works; share-alike does not reach them. |
| Does packaging create extra obligations? | Distributing the GLB with the app distributes the adaptation, so the GLB (and any modified mesh derived from it) must be offered under CC BY-SA 4.0 with attribution. |
| Decision | **Included under CC BY-SA terms.** The mesh is shipped with full attribution, the licence text and a NOTICE stating that the mesh remains CC BY-SA 4.0. The application code and text are separate works. Legal review of product packaging is still recommended before a paid launch. |

This is recorded in `TOPIC_RESOURCES` as integrated but `medicallyVerified: false`, so
coverage reports MEDICAL REVIEW PENDING rather than PUBLISHED.

## 4. Excluded and quarantined assets

| Asset | Reason | Re-entry condition |
| --- | --- | --- |
| Visible Heart Lab scans | CC BY-NC: commercial use not granted | Written commercial permission, or a non-commercial edition of the product |
| Sketchfab CC BY sculpts | Anonymous download refused (HTTP 401) | User downloads from their own account and confirms the model page licence |
| NIH Visible Human heart | One fused mesh with lungs/vessels; no structure separation | A segmented release of the same data |
| NIH Heart Library cases | Pathology cases, not normal anatomy; 30–400 MB | Labelled pathology module with decimated, verified assets |
| BioDigital / Complete Anatomy | Proprietary, no redistribution | Purchased licence; requires vendor negotiation |

## 5. Required notices and attribution text

**Z-Anatomy (staged, if ever shipped):**
> Z-Anatomy — The libre 3D atlas of anatomy — CC BY-SA 4.0; Gauthier Kervyn (design, 3D,
> anatomy), Marcin Zielinski (script); models derived from BodyParts3D.

**BodyParts3D / open-anatomy-3d (in use):** CC BY 4.0, attributed in the viewer and the
`open-anatomy-3d` package attribution string.

Attribution manifest export: `getAttributionManifest()` in `data/assets/registry.ts`
returns only assets whose verdict is `staged`, with licence URL and notices. It is not
wired to a release script yet.

## 6. Verification status

| Check | Status |
| --- | --- |
| Licence text read at source | Yes for Z-Anatomy, NIH 3D, Visible Heart Lab, Sketchfab |
| Download actually performed | Z-Anatomy and NIH Visible Human only |
| Geometry measured | Z-Anatomy (full report); NIH Visible Human (component test only) |
| Legal review of share-alike | **Not performed** (attribution + licence text are shipped) |
| Clinician review of anatomy | **Not performed** |
| Paid commercial licence purchased | No |
