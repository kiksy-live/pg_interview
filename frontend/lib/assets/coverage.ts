// ============================================================
// Visual coverage engine
//
// Joins the curriculum inventory (data/curriculum/inventory.ts)
// with known visual resources and the asset registry. Coverage is
// deliberately multi-dimensional: a published illustration is not
// a medically verified asset, and an inventory entry is not a
// completed visualisation.
// ============================================================

import { CURRICULUM, flatCurriculum, type VizType } from "@/data/curriculum/inventory";
import type { LicenceId } from "@/data/assets/registry";

export type LifecycleStatus =
  | "NOT STARTED"
  | "INVENTORIED"
  | "SEARCHING"
  | "ASSET FOUND"
  | "LICENCE PENDING"
  | "LICENCE VERIFIED"
  | "DOWNLOAD PENDING"
  | "DOWNLOADED"
  | "PROCESSING"
  | "PROCESSED"
  | "MEDICAL REVIEW PENDING"
  | "MEDICALLY VERIFIED"
  | "INTEGRATION PENDING"
  | "TESTING"
  | "PUBLISHED"
  | "BLOCKED";

export interface TopicResource {
  /** Must match a topic title in the inventory exactly. */
  topicTitle: string;
  chapter: string;
  subjectId: string;
  label: string;
  resourceType: VizType;
  /** Asset registry id when the resource is backed by a registered asset. */
  assetId?: string;
  licenceId?: LicenceId;
  licenceVerified: boolean;
  downloaded: boolean;
  processed: boolean;
  integrated: boolean;
  tested: boolean;
  medicallyVerified: boolean;
  published: boolean;
  /** Set when a real blocker prevents progress. */
  blockedReason?: string;
  note?: string;
}

/**
 * Resources that actually exist in this workspace today. Everything else in
 * the inventory has no visual resource yet — no placeholder is counted.
 */
export const TOPIC_RESOURCES: TopicResource[] = [
  {
    topicTitle: "Heart — chambers, valves & septa",
    chapter: "Thorax",
    subjectId: "anatomy",
    label: "Cardiac anatomy laboratory (parametric, 25 structures)",
    resourceType: "anatomical-3d",
    licenceVerified: true,
    downloaded: true,
    processed: true,
    integrated: true,
    tested: true,
    medicallyVerified: false,
    published: true,
    note: "Project-owned parametric illustration. Not a cadaveric or CT segmentation; content not clinician-signed.",
  },
  {
    topicTitle: "Skull bones, sutures & foramina",
    chapter: "Head & Neck",
    subjectId: "anatomy",
    label: "Whole-body BodyParts3D model + cranial-base foramina schematic",
    resourceType: "anatomical-3d",
    licenceId: "CC-BY-4.0",
    licenceVerified: true,
    downloaded: true,
    processed: true,
    integrated: true,
    tested: true,
    medicallyVerified: false,
    published: true,
    note: "Organ-level BodyParts3D meshes; the foramina diagram is schematic, not segmented bone detail.",
  },
  {
    topicTitle: "Liver, biliary tree & pancreas",
    chapter: "Abdomen",
    subjectId: "anatomy",
    label: "BodyParts3D liver and gallbladder",
    resourceType: "anatomical-3d",
    licenceId: "CC-BY-4.0",
    licenceVerified: true,
    downloaded: true,
    processed: true,
    integrated: true,
    tested: true,
    medicallyVerified: false,
    published: true,
  },
  {
    topicTitle: "Kidneys, ureters & suprarenal glands",
    chapter: "Abdomen",
    subjectId: "anatomy",
    label: "BodyParts3D kidneys, ureters and adrenals",
    resourceType: "anatomical-3d",
    licenceId: "CC-BY-4.0",
    licenceVerified: true,
    downloaded: true,
    processed: true,
    integrated: true,
    tested: true,
    medicallyVerified: false,
    published: true,
  },
  {
    topicTitle: "Lungs, bronchi & bronchopulmonary segments",
    chapter: "Thorax",
    subjectId: "anatomy",
    label: "BodyParts3D lungs, trachea and bronchi",
    resourceType: "anatomical-3d",
    licenceId: "CC-BY-4.0",
    licenceVerified: true,
    downloaded: true,
    processed: true,
    integrated: true,
    tested: true,
    medicallyVerified: false,
    published: true,
  },
  {
    topicTitle: "Orbit, extraocular muscles & optic nerve",
    chapter: "Head & Neck",
    subjectId: "anatomy",
    label: "BodyParts3D globes + extraocular muscle schematic",
    resourceType: "anatomical-3d",
    licenceId: "CC-BY-4.0",
    licenceVerified: true,
    downloaded: true,
    processed: true,
    integrated: true,
    tested: true,
    medicallyVerified: false,
    published: true,
    note: "The muscle actions diagram is schematic; the globe mesh is real BodyParts3D geometry.",
  },
  {
    topicTitle: "Vertebral column and typical vertebrae",
    chapter: "Osteology & Surface Anatomy",
    subjectId: "anatomy",
    label: "BodyParts3D cervical, thoracic and lumbar spine + cord",
    resourceType: "anatomical-3d",
    licenceId: "CC-BY-4.0",
    licenceVerified: true,
    downloaded: true,
    processed: true,
    integrated: true,
    tested: true,
    medicallyVerified: false,
    published: true,
  },
  {
    topicTitle: "Cardiac cycle & pressure-volume loop",
    chapter: "Cardiovascular Physiology",
    subjectId: "physiology",
    label: "4-phase cardiac-cycle simulation with valve states",
    resourceType: "physiology-sim",
    licenceVerified: true,
    downloaded: true,
    processed: true,
    integrated: true,
    tested: true,
    medicallyVerified: false,
    published: true,
    note: "Timings follow standard physiology texts; pressure values are illustrative, not patient data.",
  },
  {
    topicTitle: "Necrosis and apoptosis",
    chapter: "General Pathology",
    subjectId: "pathology",
    label: "Apoptosis pathway schematic (intrinsic vs extrinsic)",
    resourceType: "pathology-3d",
    licenceVerified: true,
    downloaded: true,
    processed: true,
    integrated: true,
    tested: true,
    medicallyVerified: false,
    published: true,
  },
  {
    topicTitle: "Tetralogy of Fallot",
    chapter: "Paediatric Cardiology & Respiratory",
    subjectId: "pediatrics",
    label: "TOF component schematic with Tet-spell stage",
    resourceType: "pathology-3d",
    licenceVerified: true,
    downloaded: true,
    processed: true,
    integrated: true,
    tested: true,
    medicallyVerified: false,
    published: true,
  },
  {
    topicTitle: "Thoracolumbar trauma classification",
    chapter: "Spine",
    subjectId: "ortho",
    label: "Denis three-column schematic + external Sketchfab embed",
    resourceType: "medical-imaging",
    licenceVerified: false,
    downloaded: false,
    processed: false,
    integrated: true,
    tested: true,
    medicallyVerified: false,
    published: true,
    note: "The external embed's licence has not been verified; treat it as unvetted third-party content.",
  },
  {
    topicTitle: "Retina and visual pathway",
    chapter: "Ocular Anatomy & Optics",
    subjectId: "ophthalmology",
    label: "Globe, optic nerve and fundus schematic",
    resourceType: "anatomical-3d",
    licenceVerified: true,
    downloaded: true,
    processed: true,
    integrated: true,
    tested: true,
    medicallyVerified: false,
    published: true,
  },
  {
    topicTitle: "Heart — chambers, valves & septa",
    chapter: "Thorax",
    subjectId: "anatomy",
    label: "Z-Anatomy segmented dataset viewer (18 structures)",
    resourceType: "anatomical-3d",
    assetId: "heart-zanatomy-v2",
    licenceId: "CC-BY-SA-4.0",
    licenceVerified: true,
    downloaded: true,
    processed: true,
    integrated: true,
    tested: true,
    medicallyVerified: false,
    published: true,
    note: "18 real segmented structures at /library/heart-dataset, with attribution and a CC BY-SA notice. Six required structures are absent from the dataset.",
  },
];

export const deriveStatus = (resource: TopicResource): LifecycleStatus => {
  // A blocker outranks every other stage.
  if (resource.blockedReason) return "BLOCKED";
  // Medical review gates "published": live but unreviewed is not complete.
  if (resource.medicallyVerified) {
    return resource.published ? "PUBLISHED" : "INTEGRATION PENDING";
  }
  if (resource.published || resource.tested) return "MEDICAL REVIEW PENDING";
  if (resource.integrated) return "TESTING";
  if (resource.processed) return "PROCESSED";
  if (resource.downloaded) return "DOWNLOADED";
  if (resource.licenceVerified) return "DOWNLOAD PENDING";
  return "LICENCE PENDING";
};

export const resourceKey = (subjectId: string, chapter: string, topicTitle: string) =>
  `${subjectId}::${chapter}::${topicTitle}`;

const resourceIndex = new Map<string, TopicResource[]>();
for (const resource of TOPIC_RESOURCES) {
  const key = resourceKey(resource.subjectId, resource.chapter, resource.topicTitle);
  const list = resourceIndex.get(key) ?? [];
  list.push(resource);
  resourceIndex.set(key, list);
}

/** Prefer the most advanced resource when a topic has more than one. */
const pickPrimary = (resources: TopicResource[]): TopicResource | null => {
  if (resources.length === 0) return null;
  const rank = (r: TopicResource) =>
    (r.medicallyVerified ? 8 : 0) +
    (r.published ? 4 : 0) +
    (r.tested ? 2 : 0) +
    (r.integrated ? 1 : 0);
  return [...resources].sort((a, b) => rank(b) - rank(a))[0];
};

export interface TopicCoverage {
  subjectId: string;
  subjectName: string;
  chapter: string;
  title: string;
  viz: VizType;
  highYield: boolean;
  resource: TopicResource | null;
  resourceCount: number;
  status: LifecycleStatus;
  medicallyVerified: boolean;
  published: boolean;
}

export const topicCoverage = (): TopicCoverage[] =>
  flatCurriculum().map((row) => {
    const resources =
      resourceIndex.get(resourceKey(row.subjectId, row.chapter, row.title)) ?? [];
    const resource = pickPrimary(resources);
    return {
      ...row,
      resource,
      resourceCount: resources.length,
      status: resource ? deriveStatus(resource) : "NOT STARTED",
      medicallyVerified: resources.some((r) => r.medicallyVerified),
      published: resources.some((r) => r.published),
    };
  });

export interface SubjectCoverage {
  id: string;
  name: string;
  phase: string;
  chapters: number;
  topics: number;
  highYield: number;
  withResource: number;
  published: number;
  medicallyVerified: number;
  blocked: number;
  /** Visual resource coverage, not medical verification. */
  resourcePct: number;
}

export const coverageBySubject = (): SubjectCoverage[] => {
  const rows = topicCoverage();
  return CURRICULUM.map((subject) => {
    const subjectRows = rows.filter((r) => r.subjectId === subject.id);
    const withResource = subjectRows.filter((r) => r.resource).length;
    return {
      id: subject.id,
      name: subject.name,
      phase: subject.phase,
      chapters: subject.chapters.length,
      topics: subjectRows.length,
      highYield: subjectRows.filter((r) => r.highYield).length,
      withResource,
      published: subjectRows.filter((r) => r.published).length,
      medicallyVerified: subjectRows.filter((r) => r.medicallyVerified).length,
      blocked: subjectRows.filter((r) => r.status === "BLOCKED").length,
      resourcePct: subjectRows.length ? Math.round((withResource / subjectRows.length) * 100) : 0,
    };
  });
};

export const coverageTotals = () => {
  const rows = topicCoverage();
  const subjects = coverageBySubject();
  const publishedRows = rows.filter((r) => r.published);
  return {
    subjects: CURRICULUM.length,
    chapters: CURRICULUM.reduce((n, s) => n + s.chapters.length, 0),
    topics: rows.length,
    highYield: rows.filter((r) => r.highYield).length,
    withResource: rows.filter((r) => r.resource).length,
    published: publishedRows.length,
    medicallyVerified: rows.filter((r) => r.medicallyVerified).length,
    blocked: rows.filter((r) => r.status === "BLOCKED").length,
    anatomical3d: rows.filter((r) => r.viz === "anatomical-3d").length,
    resourcePct: rows.length
      ? Math.round((rows.filter((r) => r.resource).length / rows.length) * 100)
      : 0,
    verifiedPct: rows.length
      ? Math.round((rows.filter((r) => r.medicallyVerified).length / rows.length) * 100)
      : 0,
    subjectsWithResources: subjects.filter((s) => s.withResource > 0).length,
  };
};

export const getTopicResource = (subjectId: string, chapter: string, title: string) =>
  pickPrimary(resourceIndex.get(resourceKey(subjectId, chapter, title)) ?? []);

export const getTopicResources = (subjectId: string, chapter: string, title: string) =>
  resourceIndex.get(resourceKey(subjectId, chapter, title)) ?? [];
