// ============================================================
// Heart Anatomy Lab — types, layers and guided tour definition
// Educational content is hand-written from standard references
// (Gray's Anatomy 42e, Moore's Clinically Oriented Anatomy 9e,
// Snell's Clinical Anatomy, Guyton & Hall 14e). It is an
// educational illustration, not a clinically validated dataset.
// ============================================================

export type HeartLayerId =
  | "pericardium"
  | "chambers"
  | "septa"
  | "valves"
  | "vessels"
  | "coronary"
  | "internal";

export interface AnatomyFacts {
  /** Latin / Terminologia Anatomica name. */
  latin: string;
  /** Where it lies, with vertebral / surface landmarks. */
  location: string;
  /** Shape, size, boundaries and orientation. */
  shape: string;
  internalFeatures: string[];
  wallsAndRelations: string[];
  bloodSupply?: string;
  venousDrainage?: string;
  nerveSupply?: string;
  function: string;
  clinical: string[];
  highYield: string[];
  examQuestions: { q: string; a: string }[];
  memoryAid?: string;
}

export type ValveKind = "av" | "semilunar";

export interface HeartStructure {
  id: string;
  label: string;
  shortLabel: string;
  layer: HeartLayerId;
  /** Base tissue colour (sRGB hex). */
  color: string;
  /** Surface roughness — wet serosa ~0.3, myocardium ~0.65, fibrous valve ~0.5. */
  roughness: number;
  /** Label anchor + camera focus point in model space (1 unit = 1 cm). */
  focus: [number, number, number];
  /** Camera distance used when the structure is framed. */
  distance: number;
  /** Cardiac-cycle behaviour used by the animation engine. */
  animates?: "atrium" | "ventricle" | ValveKind | "vessel" | "none";
  valve?: ValveKind;
  facts: AnatomyFacts;
}

export interface HeartLayer {
  id: HeartLayerId;
  label: string;
  description: string;
  defaultVisible: boolean;
}

export interface TourStep {
  id: string;
  title: string;
  structureId: string;
  body: string;
  /** Optional animation to arm while the step is active. */
  animation?: "flow" | "valve-cycle" | "coronary";
  /** Optional view override instead of focusing the structure. */
  view?: "front" | "back" | "left" | "right" | "superior" | "inferior";
}

export const HEART_LAYERS: HeartLayer[] = [
  {
    id: "pericardium",
    label: "Pericardium",
    description: "Fibrous + serous sac; the outermost dissection layer.",
    defaultVisible: false,
  },
  {
    id: "chambers",
    label: "Cardiac chambers",
    description: "Right and left atrium and ventricle (myocardial walls).",
    defaultVisible: true,
  },
  {
    id: "septa",
    label: "Septa",
    description: "Interventricular and interatrial septa, fossa ovalis.",
    defaultVisible: true,
  },
  {
    id: "valves",
    label: "Valves & annuli",
    description: "Tricuspid, mitral, pulmonary and aortic valves.",
    defaultVisible: true,
  },
  {
    id: "vessels",
    label: "Great vessels",
    description: "Aorta, pulmonary trunk, venae cavae, pulmonary veins.",
    defaultVisible: true,
  },
  {
    id: "coronary",
    label: "Coronary circulation",
    description: "LAD, circumflex, right coronary artery, coronary sinus.",
    defaultVisible: true,
  },
  {
    id: "internal",
    label: "Internal features",
    description: "Papillary muscles, chordae tendineae, trabeculae, moderator band.",
    defaultVisible: false,
  },
];

/** Ten-step guided tour. Each step focuses one real structure. */
export const HEART_TOUR: TourStep[] = [
  {
    id: "tour-1",
    title: "1 · Orientation & external surface",
    structureId: "pericardium",
    body:
      "The heart is a hollow muscular pump in the middle mediastinum, about the size of a clenched fist. Its base faces superiorly, posteriorly and to the right; the apex points inferiorly, anteriorly and to the left, at the 5th intercostal space in the midclavicular line. The anterior surface is formed mainly by the right ventricle; the left ventricle forms the apex and the left border.",
    view: "front",
  },
  {
    id: "tour-2",
    title: "2 · Right atrium",
    structureId: "right-atrium",
    body:
      "Find the thin-walled chamber forming the right border. It receives the superior vena cava above, the inferior vena cava below and the coronary sinus posteromedially. The smooth sinus venarum is separated from the rough, pectinate auricle by the crista terminalis — the internal landmark for the sinoatrial node.",
  },
  {
    id: "tour-3",
    title: "3 · Right ventricle",
    structureId: "right-ventricle",
    body:
      "The anterior, crescent-shaped chamber. Its wall is only 3–5 mm thick because it pumps against low pulmonary resistance. Blood enters through the tricuspid valve and leaves through the smooth infundibulum (conus arteriosus) into the pulmonary valve. The moderator band carries the right bundle branch.",
  },
  {
    id: "tour-4",
    title: "4 · Left atrium",
    structureId: "left-atrium",
    body:
      "The most posterior chamber, forming the base of the heart immediately anterior to the oesophagus. Four pulmonary veins enter it — two from each lung — carrying oxygenated blood. Its appendage is the commonest site of thrombus in atrial fibrillation.",
  },
  {
    id: "tour-5",
    title: "5 · Left ventricle",
    structureId: "left-ventricle",
    body:
      "The thickest chamber (8–12 mm) and the apex-forming chamber. The cavity is conical with two papillary muscles; blood exits through the aortic valve. It generates the systemic pressure, so hypertrophy here presents as a sustained, heaving apex beat.",
  },
  {
    id: "tour-6",
    title: "6 · Four valves",
    structureId: "mitral-valve",
    body:
      "Two atrioventricular valves separate atria from ventricles: the tricuspid (three leaflets, right) and the mitral (two leaflets, left). Two semilunar valves guard the outflow tracts: pulmonary (anterior, three cusps) and aortic (central, three cusps, with coronary ostia in the sinuses of Valsalva).",
  },
  {
    id: "tour-7",
    title: "7 · Trace the blood flow",
    structureId: "tricuspid-valve",
    body:
      "Follow deoxygenated blood: SVC/IVC → right atrium → tricuspid valve → right ventricle → pulmonary valve → pulmonary trunk → lungs. Oxygenated blood returns by four pulmonary veins → left atrium → mitral valve → left ventricle → aortic valve → aorta. Watch the particle flow overlay.",
    animation: "flow",
  },
  {
    id: "tour-8",
    title: "8 · Coronary arteries",
    structureId: "lad",
    body:
      "The heart's own supply arises from the aortic sinuses. The left main trunk divides into the left anterior descending artery (anterior interventricular groove — 'widow maker') and the circumflex (left atrioventricular groove). The right coronary artery runs in the right atrioventricular groove and usually supplies the AV node.",
  },
  {
    id: "tour-9",
    title: "9 · Clinical correlation",
    structureId: "interventricular-septum",
    body:
      "The anterior two-thirds of the septum is supplied by septal branches of the LAD, the posterior third by the posterior descending artery. The membranous septum — thin and immediately below the aortic valve — is the site of the commonest congenital cardiac defect, the perimembranous VSD.",
  },
  {
    id: "tour-10",
    title: "10 · Test yourself",
    structureId: "aorta",
    body:
      "Finish with the identification quiz. The lab will highlight structures on the model; click the correct structure to score. Your weak structures are tracked so you can revise them.",
  },
];
