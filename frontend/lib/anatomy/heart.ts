import { HEART_CHAMBERS } from "./heart-data-chambers";
import { HEART_SEPTA } from "./heart-data-septa";
import { HEART_VALVES } from "./heart-data-valves";
import { HEART_VESSELS } from "./heart-data-vessels";
import { HEART_CORONARY } from "./heart-data-coronary";
import { HEART_INTERNAL } from "./heart-data-internal";
import { HEART_LAYERS } from "./heart-types";
import type { HeartStructure } from "./heart-types";

export * from "./heart-types";

export const HEART_STRUCTURES: HeartStructure[] = [
  ...HEART_CHAMBERS,
  ...HEART_SEPTA,
  ...HEART_VALVES,
  ...HEART_VESSELS,
  ...HEART_CORONARY,
  ...HEART_INTERNAL,
];

export const HEART_BY_ID: Record<string, HeartStructure> = Object.fromEntries(
  HEART_STRUCTURES.map((s) => [s.id, s])
);

export const HEART_STRUCTURES_BY_LAYER = HEART_LAYERS.map((layer) => ({
  layer,
  structures: HEART_STRUCTURES.filter((s) => s.layer === layer.id),
}));

export const DEFAULT_VISIBLE_LAYERS = HEART_LAYERS.filter(
  (l) => l.defaultVisible
).map((l) => l.id);

export type HeartViewId =
  | "front"
  | "back"
  | "left"
  | "right"
  | "superior"
  | "inferior"
  | "reset";

export interface HeartView {
  id: HeartViewId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

const TARGET: [number, number, number] = [0.2, 0.8, 0];

export const HEART_VIEWS: HeartView[] = [
  { id: "front", label: "Front", position: [0.2, 0.9, 20], target: TARGET },
  { id: "back", label: "Back", position: [0.2, 0.9, -20], target: TARGET },
  { id: "left", label: "Left", position: [20, 1.2, 0.2], target: TARGET },
  { id: "right", label: "Right", position: [-20, 1.2, 0.2], target: TARGET },
  { id: "superior", label: "Superior", position: [0.4, 22, 0.4], target: TARGET },
  { id: "inferior", label: "Inferior", position: [0.4, -20, 0.4], target: TARGET },
  { id: "reset", label: "Reset", position: [9, 5.8, 14], target: TARGET },
];

export const HEART_ASSET = {
  id: "heart-lab-parametric-v1",
  title: "Heart — educational anatomical model",
  generator: "Parametric anatomical surfaces built in-house from published dimensions",
  anatomyBasis:
    "Chamber volumes, wall thicknesses, valve diameters and coronary topography follow Gray's Anatomy 42e, Moore's Clinically Oriented Anatomy 9e and standard cardiac imaging measurements.",
  licence: "Project-owned educational illustration (no third-party mesh licence)",
  clinicalValidation: false,
  validationNote:
    "An educational illustration, not a cadaveric scan or clinically validated segmentation. Not for diagnosis, surgical planning or device sizing.",
  quality: {
    anatomicalAccuracy: 4,
    structuralCompleteness: 4,
    geometricDetail: 4,
    textureRealism: 3,
    orientation: 5,
    selection: 5,
    labels: 5,
    educationalUsefulness: 5,
    performance: 4,
    mobileUsability: 4,
  },
  upgradePath:
    "Replace with a licensed, segmented cadaveric/CT-derived mesh through the anatomy asset registry once verified; the structure ids and educational content stay unchanged.",
} as const;

export interface HeartComparison {
  id: "normal" | "lvh" | "dcm";
  label: string;
  description: string;
  metrics: { label: string; normal: string; abnormal: string }[];
  highYield: string[];
}

export const HEART_COMPARISONS: HeartComparison[] = [
  {
    id: "normal",
    label: "Normal adult heart",
    description:
      "Normal chamber proportions: LV wall 8–12 mm, RV wall 3–5 mm, LV end-diastolic dimension 4.0–5.5 cm, ejection fraction 55–70%.",
    metrics: [
      { label: "LV wall thickness", normal: "8–12 mm", abnormal: "—" },
      { label: "LV cavity", normal: "4.0–5.5 cm", abnormal: "—" },
      { label: "Ejection fraction", normal: "55–70%", abnormal: "—" },
    ],
    highYield: ["The LV:RV wall thickness ratio should be about 2.5–3:1."],
  },
  {
    id: "lvh",
    label: "Concentric LV hypertrophy",
    description:
      "Pressure overload (hypertension, aortic stenosis) adds sarcomeres in parallel: the wall thickens and the cavity stays small or shrinks. The model thickens the LV wall and septum and reduces cavity size.",
    metrics: [
      { label: "LV wall thickness", normal: "8–12 mm", abnormal: "≥15 mm" },
      { label: "LV cavity", normal: "4.0–5.5 cm", abnormal: "Normal or small" },
      { label: "Ejection fraction", normal: "55–70%", abnormal: "Preserved or reduced" },
    ],
    highYield: [
      "Sustained heaving apex beat; LVH on ECG (S in V1 + R in V5/V6 >35 mm).",
      "Concentric hypertrophy reduces compliance → diastolic heart failure with preserved EF.",
    ],
  },
  {
    id: "dcm",
    label: "Dilated cardiomyopathy",
    description:
      "Volume overload or primary myocardial disease adds sarcomeres in series: the cavity dilates and the wall thins. The model enlarges the ventricular cavities and thins the walls.",
    metrics: [
      { label: "LV wall thickness", normal: "8–12 mm", abnormal: "Thin" },
      { label: "LV cavity", normal: "4.0–5.5 cm", abnormal: ">5.5–6 cm" },
      { label: "Ejection fraction", normal: "55–70%", abnormal: "<40%" },
    ],
    highYield: [
      "Eccentric hypertrophy = sarcomeres in series; globular heart with functional mitral regurgitation.",
      "Causes: idiopathic, alcohol, viral myocarditis, doxorubicin, peripartum, haemochromatosis.",
    ],
  },
];

/** Build a shuffled identification quiz pool from currently visible structures. */
export function buildHeartQuiz(
  visibleIds: string[],
  size = 8
): HeartStructure[] {
  const pool = HEART_STRUCTURES.filter(
    (s) => visibleIds.includes(s.id) && s.layer !== "pericardium"
  );
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, Math.min(size, shuffled.length));
}
