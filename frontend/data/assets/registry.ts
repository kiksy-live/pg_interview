// ============================================================
// Medical asset & licence registry
// Every entry below was checked against the live source or the
// downloaded file. Fields that were not verified are marked
// "unknown" / false rather than guessed.
// ============================================================

export type LicenceId =
  | "CC0-1.0"
  | "PUBLIC-DOMAIN"
  | "CC-BY-4.0"
  | "CC-BY-SA-4.0"
  | "CC-BY-NC-4.0"
  | "COMMERCIAL"
  | "UNKNOWN";

export type CommercialUse = "permitted" | "prohibited" | "conditional" | "unknown";

export type AssetVerdict =
  | "integrated" // shipped in the app, with licence obligations honoured
  | "staged" // downloaded and reviewed, not approved for production
  | "excluded-licence" // licence blocks commercial use
  | "excluded-geometry" // geometry cannot support structure-level teaching
  | "requires-account" // download needs an authenticated account
  | "commercial-only" // only available under a paid licence
  | "candidate"; // still under evaluation

export interface LicenceRecord {
  id: LicenceId;
  name: string;
  version: string;
  url: string;
  commercialUse: CommercialUse;
  modification: "permitted" | "prohibited" | "conditional" | "unknown";
  redistribution: "permitted" | "prohibited" | "conditional" | "unknown";
  shareAlike: boolean;
  attributionRequired: boolean;
  attributionText: string;
  notices: string[];
  verified: boolean;
  verifiedFrom: string;
}

export interface GeometryReport {
  /** null when the file was not downloaded/measured. */
  triangles: number | null;
  vertices: number | null;
  meshes: number | null;
  materials: number | null;
  textures: number | null;
  bytes: number | null;
  texturesPresent: boolean | null;
  hierarchySegmented: boolean | null;
  measuredBy: string;
}

export interface MedicalAsset {
  id: string;
  title: string;
  subject: string;
  topicId: string;
  creator: string;
  organisation: string;
  sourcePage: string;
  downloadRoute: string | null;
  format: string;
  licenceId: LicenceId;
  licenceEvidence: string;
  geometry: GeometryReport;
  anatomyPresent: string[];
  missingStructures: string[];
  defects: string[];
  clinicalStatus:
    | "anatomical-normal"
    | "pathological-case"
    | "fused-unsegmented"
    | "unknown";
  clinicalReview: "not-reviewed" | "pending" | "verified";
  verdict: AssetVerdict;
  downloadVerified: boolean;
  downloadedOn: string | null;
  localFile: string | null;
  notes: string;
  attribution: string;
}

export const LICENCES: Record<LicenceId, LicenceRecord> = {
  "CC0-1.0": {
    id: "CC0-1.0",
    name: "Creative Commons Zero",
    version: "1.0",
    url: "https://creativecommons.org/publicdomain/zero/1.0/",
    commercialUse: "permitted",
    modification: "permitted",
    redistribution: "permitted",
    shareAlike: false,
    attributionRequired: false,
    attributionText: "",
    notices: ["No rights reserved."],
    verified: true,
    verifiedFrom: "creativecommons.org licence deed",
  },
  "PUBLIC-DOMAIN": {
    id: "PUBLIC-DOMAIN",
    name: "Public domain (US Government work)",
    version: "n/a",
    url: "https://www.usa.gov/government-works",
    commercialUse: "permitted",
    modification: "permitted",
    redistribution: "permitted",
    shareAlike: false,
    attributionRequired: false,
    attributionText: "",
    notices: [
      "NIH 3D publishes these models as public domain; retain the source record for provenance.",
    ],
    verified: true,
    verifiedFrom: "NIH 3D model record licence field",
  },
  "CC-BY-4.0": {
    id: "CC-BY-4.0",
    name: "Creative Commons Attribution",
    version: "4.0",
    url: "https://creativecommons.org/licenses/by/4.0/",
    commercialUse: "permitted",
    modification: "permitted",
    redistribution: "permitted",
    shareAlike: false,
    attributionRequired: true,
    attributionText: "[creator] — [asset title] — CC BY 4.0 — [source URL]",
    notices: ["Credit the creator, link the licence, indicate changes."],
    verified: true,
    verifiedFrom: "creativecommons.org licence deed",
  },
  "CC-BY-SA-4.0": {
    id: "CC-BY-SA-4.0",
    name: "Creative Commons Attribution-ShareAlike",
    version: "4.0",
    url: "https://creativecommons.org/licenses/by-sa/4.0/",
    commercialUse: "permitted",
    modification: "permitted",
    redistribution: "conditional",
    shareAlike: true,
    attributionRequired: true,
    attributionText:
      "Z-Anatomy — The libre 3D atlas of anatomy — CC BY-SA 4.0; Gauthier Kervyn (design, 3D, anatomy), Marcin Zielinski (script); models derived from BodyParts3D",
    notices: [
      "Derivative 3D data must be distributed under CC BY-SA 4.0.",
      "Share-alike reaches the adapted model, not unrelated platform code.",
      "Legal review required before shipping in a proprietary product.",
    ],
    verified: true,
    verifiedFrom: "github.com/LluisV/Z-Anatomy licence file + creativecommons deed",
  },
  "CC-BY-NC-4.0": {
    id: "CC-BY-NC-4.0",
    name: "Creative Commons Attribution-NonCommercial",
    version: "4.0",
    url: "https://creativecommons.org/licenses/by-nc/4.0/",
    commercialUse: "prohibited",
    modification: "permitted",
    redistribution: "prohibited",
    shareAlike: false,
    attributionRequired: true,
    attributionText: "[creator] — CC BY-NC 4.0 — [source URL]",
    notices: ["Commercial use is not granted. Excluded from the production library."],
    verified: true,
    verifiedFrom: "Sketchfab model licence field (Visible Heart Lab models)",
  },
  COMMERCIAL: {
    id: "COMMERCIAL",
    name: "Vendor commercial licence",
    version: "per-contract",
    url: "",
    commercialUse: "conditional",
    modification: "unknown",
    redistribution: "prohibited",
    shareAlike: false,
    attributionRequired: true,
    attributionText: "Per vendor agreement.",
    notices: ["Typically grants in-app display only; no redistribution of mesh files."],
    verified: false,
    verifiedFrom: "not purchased",
  },
  UNKNOWN: {
    id: "UNKNOWN",
    name: "Unverified / unclear",
    version: "unknown",
    url: "",
    commercialUse: "unknown",
    modification: "unknown",
    redistribution: "unknown",
    shareAlike: false,
    attributionRequired: true,
    attributionText: "",
    notices: ["Quarantine until the source licence is verified."],
    verified: false,
    verifiedFrom: "none",
  },
};

/** The 25 structures the heart brief requires, in teaching order. */
export const REQUIRED_HEART_STRUCTURES = [
  "Right atrium",
  "Left atrium",
  "Right ventricle",
  "Left ventricle",
  "Interatrial septum",
  "Interventricular septum",
  "Tricuspid valve",
  "Mitral valve",
  "Pulmonary valve",
  "Aortic valve",
  "Papillary muscles",
  "Chordae tendineae",
  "Aorta",
  "Pulmonary trunk",
  "Pulmonary arteries",
  "Pulmonary veins",
  "Superior vena cava",
  "Inferior vena cava",
  "Coronary arteries",
  "Coronary veins",
  "Myocardium",
  "Endocardium",
  "Epicardium",
  "Apex",
  "Base",
] as const;

export type StructurePresence = "segmented" | "partial" | "absent" | "unknown";

export interface StructureAudit {
  structure: (typeof REQUIRED_HEART_STRUCTURES)[number];
  presence: StructurePresence;
  note: string;
}

/** Measured audit of the staged Z-Anatomy export (see geometry-report.json). */
export const ZANATOMY_STRUCTURE_AUDIT: StructureAudit[] = [
  { structure: "Right atrium", presence: "segmented", note: "22,682 tris; includes pectinate auricle" },
  { structure: "Left atrium", presence: "segmented", note: "5,105 tris" },
  { structure: "Right ventricle", presence: "segmented", note: "22,322 tris" },
  { structure: "Left ventricle", presence: "segmented", note: "22,252 tris" },
  { structure: "Interatrial septum", presence: "absent", note: "Atria are separate closed wall volumes; no septal object" },
  { structure: "Interventricular septum", presence: "absent", note: "No septal object; septum is part of the ventricular wall volume" },
  { structure: "Tricuspid valve", presence: "partial", note: "Septal + inferior leaflets only; anterior leaflet absent" },
  { structure: "Mitral valve", presence: "partial", note: "Posterior leaflet only; anterior leaflet absent" },
  { structure: "Pulmonary valve", presence: "segmented", note: "All three semilunar leaflets" },
  { structure: "Aortic valve", presence: "segmented", note: "All three cusps" },
  { structure: "Papillary muscles", presence: "segmented", note: "3 RV + 1 LV" },
  { structure: "Chordae tendineae", presence: "absent", note: "Not present anywhere in BodyParts3D" },
  { structure: "Aorta", presence: "segmented", note: "Ascending + arch + thoracic; three arch branches" },
  { structure: "Pulmonary trunk", presence: "segmented", note: "Trunk + bifurcation" },
  { structure: "Pulmonary arteries", presence: "segmented", note: "Left and right" },
  { structure: "Pulmonary veins", presence: "segmented", note: "Four veins" },
  { structure: "Superior vena cava", presence: "segmented", note: "Trimmed to cardiac field" },
  { structure: "Inferior vena cava", presence: "segmented", note: "Thoracic part only" },
  { structure: "Coronary arteries", presence: "segmented", note: "LCA, RCA, circumflex and branches; tubes thickened 1.1 mm" },
  { structure: "Coronary veins", presence: "segmented", note: "Great + middle cardiac veins; coronary sinus separate" },
  { structure: "Myocardium", presence: "partial", note: "Chamber wall surfaces only; no separate myocardial layer" },
  { structure: "Endocardium", presence: "absent", note: "No separate endothelial layer" },
  { structure: "Epicardium", presence: "absent", note: "No separate epicardial layer" },
  { structure: "Apex", presence: "partial", note: "Landmark derivable from LV geometry; no dedicated mesh" },
  { structure: "Base", presence: "partial", note: "Landmark derivable from atrial geometry; no dedicated mesh" },
];

export const MEDICAL_ASSETS: MedicalAsset[] = [
  {
    id: "heart-zanatomy-v2",
    title: "Human heart — segmented anatomical model (Z-Anatomy export)",
    subject: "Anatomy",
    topicId: "anatomy-heart",
    creator: "Gauthier Kervyn; Marcin Zielinski (script); BodyParts3D data",
    organisation: "Z-Anatomy / BodyParts3D (Japanese Database Center for Life Science)",
    sourcePage: "https://github.com/LluisV/Z-Anatomy",
    downloadRoute: "Official Z-Anatomy Blender template (Startup.blend) → Blender 4.2 headless extraction",
    format: "glTF 2.0 binary (.glb)",
    licenceId: "CC-BY-SA-4.0",
    licenceEvidence: "Repository licence file + CC BY-SA 4.0 deed",
    geometry: {
      triangles: 234621,
      vertices: 123767,
      meshes: 18,
      materials: 10,
      textures: 0,
      bytes: 4927884,
      texturesPresent: false,
      hierarchySegmented: true,
      measuredBy:
        "scripts/assets/inspect-glb.mjs on the staged file (docs/heart-asset/geometry-report.json). The earlier manifest listed 235,118 triangles; the instrument reports 234,621, a 497-triangle discrepancy, so the measured value is used.",
    },
    anatomyPresent: [
      "Right atrium",
      "Left atrium",
      "Right ventricle",
      "Left ventricle",
      "Tricuspid valve (2 leaflets)",
      "Mitral valve (posterior leaflet)",
      "Pulmonary valve",
      "Aortic valve",
      "Papillary muscles",
      "Aorta with arch branches",
      "Pulmonary trunk and arteries",
      "Four pulmonary veins",
      "Superior vena cava",
      "Inferior vena cava (thoracic)",
      "Coronary arteries",
      "Coronary veins",
      "Coronary sinus",
    ],
    missingStructures: [
      "Chordae tendineae",
      "Interatrial septum (as separate object)",
      "Interventricular septum (as separate object)",
      "Tricuspid anterior leaflet",
      "Mitral anterior leaflet",
      "Endocardium / epicardium layers",
      "Pericardium",
      "Cardiac conduction system",
      "Fibrous skeleton",
    ],
    defects: [
      "Great vessels terminate in open, uncapped tubes",
      "Coronary tubes sit slightly proud of the epicardial surface",
      "Smooth segmentation-grade surface; no trabeculae or epicardial fat",
      "Step at the atrioventricular groove between segmentations",
      "Cutaway shows hollow wall shells, not endocardial cavities",
      "No textures or normal maps",
    ],
    clinicalStatus: "anatomical-normal",
    clinicalReview: "not-reviewed",
    verdict: "integrated",
    downloadVerified: true,
    downloadedOn: "2026-12-01",
    localFile: "public/models/heart-zanatomy.glb",
    notes:
      "18 genuinely separated structures with correct relationships, served at /library/heart-dataset. CC BY-SA obligations are met by attribution, the shipped licence text and the notice that the mesh remains CC BY-SA. Medical review is still pending.",
    attribution:
      "Z-Anatomy — The libre 3D atlas of anatomy — CC BY-SA 4.0; Gauthier Kervyn (design, 3D, anatomy), Marcin Zielinski (script); models derived from BodyParts3D.",
  },
  {
    id: "nivh-heart-lungs",
    title: "Visible Human Heart, Vessels and Lungs",
    subject: "Anatomy",
    topicId: "anatomy-heart",
    creator: "US National Library of Medicine Visible Human Project",
    organisation: "NIH 3D Print Exchange",
    sourcePage: "https://3d.nih.gov/entries/3DPX-020735",
    downloadRoute: "https://3d.nih.gov/api/files/1436014 (verified anonymous download)",
    format: "glTF 2.0 binary (.glb)",
    licenceId: "CC-BY-4.0",
    licenceEvidence: "NIH 3D entry licence field",
    geometry: {
      triangles: 144107,
      vertices: null,
      meshes: 1,
      materials: null,
      textures: 0,
      bytes: 12100000,
      texturesPresent: false,
      hierarchySegmented: false,
      measuredBy: "Downloaded file inspected with a connected-component test",
    },
    anatomyPresent: ["Heart surface (fused)", "Lungs (fused)", "Great vessels (fused)"],
    missingStructures: [
      "All internal cardiac structures",
      "Any separation between heart, lungs and vessels",
    ],
    defects: [
      "One fused mesh: heart, lungs and vessels cannot be isolated",
      "Authored at ~112-unit scale, not metres",
      "No chamber or valve geometry",
    ],
    clinicalStatus: "fused-unsegmented",
    clinicalReview: "not-reviewed",
    verdict: "excluded-geometry",
    downloadVerified: true,
    downloadedOn: "2026-12-01",
    localFile: null,
    notes:
      "Real cadaver surface, but welding produced one 112-unit component. Unusable for structure-level teaching; do not present as a segmented heart.",
    attribution: "Visible Human Project, US NLM — CC BY 4.0 — via NIH 3D.",
  },
  {
    id: "nih-heart-library-case148",
    title: "NIH 3D Heart Library — Case Model #148 (mechanical tricuspid valve)",
    subject: "Anatomy",
    topicId: "anatomy-heart",
    creator: "Jump Simulation / OSF HealthCare",
    organisation: "NIH 3D Print Exchange",
    sourcePage: "https://3d.nih.gov/collections/3",
    downloadRoute: "https://3d.nih.gov/api/files/{fileId} (per-case file id)",
    format: "glTF 2.0 binary (.glb)",
    licenceId: "PUBLIC-DOMAIN",
    licenceEvidence: "NIH 3D collection licence field (public domain)",
    geometry: {
      triangles: null,
      vertices: null,
      meshes: null,
      materials: null,
      textures: null,
      bytes: 403000000,
      texturesPresent: false,
      hierarchySegmented: null,
      measuredBy: "Not downloaded; size and file id read from the NIH 3D record",
    },
    anatomyPresent: ["Case-specific cardiac geometry including implanted valve"],
    missingStructures: ["Normal (non-pathological) anatomy — this is a patient case"],
    defects: [
      "Congenital/pathological case, not a normal teaching heart",
      "30–400 MB per case; unsuitable for browser delivery without heavy decimation",
      "Segmentation of individual structures not verified",
    ],
    clinicalStatus: "pathological-case",
    clinicalReview: "not-reviewed",
    verdict: "candidate",
    downloadVerified: false,
    downloadedOn: null,
    localFile: null,
    notes:
      "Public domain and legally usable, but a disease case. Would have to be labelled as pathological anatomy, not substituted for normal anatomy.",
    attribution: "Jump Simulation — NIH 3D Heart Library — public domain.",
  },
  {
    id: "vhl-heart0612",
    title: "Internal Heart Anatomy Heart0612 (Visible Heart Lab)",
    subject: "Anatomy",
    topicId: "anatomy-heart",
    creator: "Visible Heart Lab, University of Minnesota",
    organisation: "Visible Heart Lab / Medtronic",
    sourcePage: "https://sketchfab.com/VisibleHeartLab",
    downloadRoute: "Sketchfab download API — requires an authenticated token",
    format: "glTF / original scan format (Sketchfab)",
    licenceId: "CC-BY-NC-4.0",
    licenceEvidence: "Sketchfab model licence field — CC BY-NC",
    geometry: {
      triangles: 3581288,
      vertices: null,
      meshes: null,
      materials: null,
      textures: null,
      bytes: null,
      texturesPresent: null,
      hierarchySegmented: null,
      measuredBy: "Face count read from the Sketchfab model record",
    },
    anatomyPresent: ["Photoreal cadaveric internal cardiac surface (per model record)"],
    missingStructures: ["Unknown until downloaded"],
    defects: ["3.58 M faces: needs decimation and retopology for web delivery"],
    clinicalStatus: "anatomical-normal",
    clinicalReview: "not-reviewed",
    verdict: "excluded-licence",
    downloadVerified: false,
    downloadedOn: null,
    localFile: null,
    notes:
      "Best anatomical realism found. CC BY-NC prohibits commercial use, so it cannot enter the production library. Documented and excluded.",
    attribution: "Visible Heart Lab, University of Minnesota — CC BY-NC — excluded.",
  },
  {
    id: "sketchfab-rudy27-heart",
    title: "Human Heart (Sketchfab, CC BY)",
    subject: "Anatomy",
    topicId: "anatomy-heart",
    creator: "Rudy27",
    organisation: "Sketchfab community",
    sourcePage: "https://sketchfab.com/3d-models/human-heart",
    downloadRoute: "Sketchfab download API — 401 without an account token",
    format: "glTF / .blend (Sketchfab)",
    licenceId: "CC-BY-4.0",
    licenceEvidence: "Sketchfab model licence field",
    geometry: {
      triangles: 1981158,
      vertices: null,
      meshes: null,
      materials: null,
      textures: 0,
      bytes: null,
      texturesPresent: false,
      hierarchySegmented: null,
      measuredBy: "Face count read from the Sketchfab model record",
    },
    anatomyPresent: ["Sculpted external cardiac anatomy"],
    missingStructures: ["Internal chambers, valves and coronaries unverified"],
    defects: [
      "High-poly sculpt, not a scan",
      "No textures",
      "Anonymous download refused (401); needs the user's own Sketchfab account",
    ],
    clinicalStatus: "unknown",
    clinicalReview: "not-reviewed",
    verdict: "requires-account",
    downloadVerified: false,
    downloadedOn: null,
    localFile: null,
    notes:
      "Usable only if downloaded from an authenticated account and the model page confirms CC BY. Hierarchy must be inspected before any accuracy claim.",
    attribution: "Rudy27 — Human Heart — CC BY 4.0 — Sketchfab.",
  },
];

export const getAssetById = (id: string) =>
  MEDICAL_ASSETS.find((asset) => asset.id === id) ?? null;

/** Exportable attribution manifest for a production release. */
export const getAttributionManifest = () =>
  MEDICAL_ASSETS.filter((a) => a.verdict === "integrated" || a.verdict === "staged").map((a) => ({
    assetId: a.id,
    title: a.title,
    creator: a.creator,
    licenceId: a.licenceId,
    licenceUrl: LICENCES[a.licenceId].url,
    attribution: a.attribution,
    notices: LICENCES[a.licenceId].notices,
  }));
