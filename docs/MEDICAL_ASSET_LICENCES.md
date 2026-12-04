# Medical asset licences

## 1. `anatomy-male.glb` — BodyParts3D / `open-anatomy-3d`

- Upstream data: BodyParts3D, © The Database Center for Life Science (DBCLS).
- Licence: **CC BY 4.0** — commercial use permitted, attribution required,
  modification permitted, no share-alike.
- Delivered through the `open-anatomy-3d` npm package; the viewer renders the
  package's `ATTRIBUTION` string under every real-anatomy model.
- Obligation: keep the visible attribution and the package notice. Do not strip
  the credit when the mesh is re-exported or re-hosted.
- Commercial position: **acceptable**.

## 2. `heart-zanatomy.glb` — Z-Anatomy

- Source: Z-Anatomy, "the libre 3D atlas of anatomy"; authors Gauthier Kervyn
  (design, 3D, anatomy) and Marcin Zielinski (script); meshes derived from
  BodyParts3D. Structures extracted from the Z-Anatomy Blender template, curves
  converted to mesh, re-materialed and exported as glTF.
- Licence: **CC BY-SA 4.0** — commercial use permitted, attribution required,
  and **share-alike**: derivatives of this mesh must be distributed under
  CC BY-SA 4.0.
- Obligations: retain `heart-zanatomy-LICENSE.txt` and
  `heart-zanatomy-NOTICE.txt` alongside the file; keep the attribution line in
  the UI (`HeartDatasetViewer`, library pages); state that the exported
  derivative remains CC BY-SA 4.0.
- Commercial position: **acceptable with the share-alike obligation recorded**
  (do not relicense the exported derivative as proprietary).
- Provenance and measurement: `frontend/docs/heart-asset/manifest.json`,
  `geometry-report.json`, `frontend/docs/HEART_ASSET_REVIEW.md`.

## 3. YouTube lectures

- Not redistributed: the app stores a URL, a title and a channel name, and links
  out. No audio/video is downloaded, proxied or embedded as our own content.
- Licensing of the underlying video stays with the creator; the platform must not
  present a lecture as its own material.
- Verification recorded per entry (`verificationStatus`, `lastVerifiedAt`).

## 4. Rejected by policy

- Any CC BY-NC / CC BY-NC-SA model, however good it looks.
- Models with no stated licence, or extracted from paid courses.
- Videos behind a paywall, private, deleted, or reachable only via a search page.

## 5. Open questions before commercial launch

1. Whether the CC BY-SA heart derivative is acceptable in a commercial product
   (it is allowed, but the derivative must stay SA — confirm with counsel).
2. Attribution placement for `anatomy-male.glb` on mobile layouts.
3. Whether any future NIH 3D asset is genuinely public domain per-record rather
   than per-site.
