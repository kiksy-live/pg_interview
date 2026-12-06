// ============================================================
// Denis 3-column scene — asset contract and column membership
//
// All geometry comes from GLB files; nothing in the scene is built from
// primitives. Node names below are the contract between the asset and the
// code: a node that is missing is skipped and reported (dev panel + banner),
// never replaced with an invented shape.
//
// Preparation rules (metres, Y-up, origin, meshopt): docs/ASSETS.md
// ============================================================

export type DenisColumnId = "anterior" | "middle" | "posterior";

export interface DenisColumn {
  id: DenisColumnId;
  /** Chip / info-card id used by the topic's partNotes. */
  partId: string;
  label: string;
  /** Tint applied at ~35% when the column is selected (step 2). */
  colour: string;
}

export const DENIS_COLUMNS: DenisColumn[] = [
  { id: "anterior", partId: "anterior-column", label: "Anterior", colour: "#F5A623" },
  { id: "middle", partId: "middle-column", label: "Middle", colour: "#EF4444" },
  { id: "posterior", partId: "posterior-column", label: "Posterior", colour: "#3B82F6" },
];

export const DENIS_COLUMN_BY_ID: Record<DenisColumnId, DenisColumn> = {
  anterior: DENIS_COLUMNS[0],
  middle: DENIS_COLUMNS[1],
  posterior: DENIS_COLUMNS[2],
};

/** Reverse lookup: a partNotes chip id to its column. */
export function columnForPartId(partId: string | null): DenisColumnId | null {
  if (!partId) return null;
  const hit = DENIS_COLUMNS.find((column) => column.partId === partId);
  return hit ? hit.id : null;
}

// ── Assets ──────────────────────────────────────────────────

export const DENIS_ASSETS = {
  /** L1-L3, each vertebra pre-split into three meshes, plus discs and ligaments. */
  intact: "/models/spine/denis-l1-l3.glb",
  /** Fractured L2 with fragments and one clip named "Burst" (step 5). */
  fracture: "/models/spine/burst-fracture.glb",
  /** CC0 studio HDRI; a lightformer studio is used until it is supplied. */
  hdri: "/hdri/studio.hdr",
} as const;

export const DENIS_ASSET_BUDGET_BYTES = 6 * 1024 * 1024;

// ── Node contract ───────────────────────────────────────────

export const DENIS_VERTEBRA_LEVELS = ["L1", "L2", "L3"] as const;
export const DENIS_VERTEBRA_SUFFIXES = ["Anterior", "Middle", "Posterior"] as const;

export const DENIS_DISC_NODES = [
  "Disc_L1L2_Ant",
  "Disc_L1L2_Post",
  "Disc_L2L3_Ant",
  "Disc_L2L3_Post",
] as const;

export const DENIS_LIGAMENT_NODES = [
  "ALL",
  "PLL",
  "LigFlavum",
  "Interspinous",
  "Supraspinous",
  "FacetCapsule_L",
  "FacetCapsule_R",
] as const;

export const DENIS_VERTEBRA_NODES: string[] = DENIS_VERTEBRA_LEVELS.flatMap((level) =>
  DENIS_VERTEBRA_SUFFIXES.map((suffix) => `${level}_${suffix}`)
);

/** Every mesh node the scene expects, in contract order. */
export const DENIS_REQUIRED_NODES: string[] = [
  ...DENIS_VERTEBRA_NODES,
  ...DENIS_DISC_NODES,
  ...DENIS_LIGAMENT_NODES,
];

/**
 * Column membership, exactly as specified:
 *   Anterior  = *_Anterior  + Disc_*_Ant + ALL
 *   Middle    = *_Middle    + Disc_*_Post + PLL
 *   Posterior = *_Posterior + LigFlavum + Interspinous + Supraspinous + FacetCapsule_*
 *
 * Returns null for a node that is not part of the contract (the audit flags
 * it rather than guessing a column).
 */
export function columnForNode(nodeName: string): DenisColumnId | null {
  const name = nodeName.trim();

  if (/^L\d+_Anterior$/.test(name)) return "anterior";
  if (/^L\d+_Middle$/.test(name)) return "middle";
  if (/^L\d+_Posterior$/.test(name)) return "posterior";

  if (/^Disc_.*_Ant$/.test(name)) return "anterior";
  if (/^Disc_.*_Post$/.test(name)) return "middle";

  if (name === "ALL") return "anterior";
  if (name === "PLL") return "middle";

  if (name === "LigFlavum") return "posterior";
  if (name === "Interspinous" || name === "Supraspinous") return "posterior";
  if (/^FacetCapsule_[LR]$/.test(name)) return "posterior";

  return null;
}

/** True when the node is part of the contract (known name). */
export function isContractNode(nodeName: string): boolean {
  return DENIS_REQUIRED_NODES.includes(nodeName.trim());
}

// ── Camera and framing (metres) ─────────────────────────────

export const DENIS_CAMERA = {
  fov: 32,
  /** Lateral view: the camera sits on +X looking at the spine's long axis. */
  defaultPosition: [0.52, 0.05, 0.12] as [number, number, number],
  defaultTarget: [0, 0, 0] as [number, number, number],
  minDistance: 0.08,
  maxDistance: 2.4,
  /** Limited polar range: never below the floor, never straight down the axis. */
  minPolarAngle: Math.PI * 0.17,
  maxPolarAngle: Math.PI * 0.83,
  damping: 0.075,
} as const;

// ── Labels (step 4) ─────────────────────────────────────────
// Anchor points are model-space positions, so they can only be filled once the
// supplied GLB is measured. Empty until then: a label without an anchor is
// skipped, never placed at a guessed coordinate.

export interface DenisLabelAnchor {
  column: DenisColumnId;
  /** Model-space anchor on the column, filled from the supplied GLB. */
  anchor: [number, number, number] | null;
  /** Where the label floats, offset from the anchor. */
  offset: [number, number, number];
}

export const DENIS_LABEL_ANCHORS: DenisLabelAnchor[] = [
  { column: "anterior", anchor: null, offset: [0, 0, 0] },
  { column: "middle", anchor: null, offset: [0, 0, 0] },
  { column: "posterior", anchor: null, offset: [0, 0, 0] },
];

// ── Burst captions (step 5) ─────────────────────────────────
// Cue times are fractions of the "Burst" clip. Text is supplied by the content
// owner; until then every caption is an explicit verification placeholder.

export interface DenisCaptionCue {
  atSeconds: number;
  text: string;
}

export const DENIS_BURST_CUES: DenisCaptionCue[] = [
  { atSeconds: 0, text: "TODO: verify with faculty" },
  { atSeconds: 0.8, text: "TODO: verify with faculty" },
  { atSeconds: 1.6, text: "TODO: verify with faculty" },
];

export const DENIS_BURST_CLIP = "Burst";
