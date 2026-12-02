// ============================================================
// 19-Subject MBBS Knowledge Base — Full Taxonomy
// ============================================================

export type Phase = "pre-clinical" | "para-clinical" | "clinical";

export interface ThreeDStage {
  id: string;
  label: string;
  description: string;
  clipName?: string;
  presetKey?: string;
}

export interface ThreeDPartNote {
  partId: string;
  name: string;
  note: string;
  highYieldTip?: string;
}

export interface ThreeDConfig {
  title: string;
  summary: string; // Brief text summary indexed in RAG (never raw mesh/scene JSON)
  modelUrl?: string; // Optional .glb / .gltf asset URL
  embedUrl?: string; // Optional external 3D iframe embed URL
  /** Real anatomical structures (open-anatomy-3d catalog keys) shown in 3D. */
  anatomyKeys?: string[];
  /** Use the dedicated interactive heart anatomy laboratory. */
  heartLab?: boolean;
  proceduralModel?:
    | "cardiac-cycle"
    | "skull-foramina"
    | "apoptosis-pathway"
    | "thoracolumbar-spine"
    | "eye-orbit"
    | "tetralogy-fallot";
  stages: ThreeDStage[];
  partNotes: ThreeDPartNote[];
}

export interface Topic {
  id: string;
  title: string;
  highYield: boolean;
  pyqCount?: number;
  threeDConfig?: ThreeDConfig;
}

export interface Subject {
  id: string;
  name: string;
  phase: Phase;
  color: string; // Tailwind bg color class for badge
  topics: Topic[];
}

export const SUBJECTS: Subject[] = [
  // ── PRE-CLINICAL ─────────────────────────────────────────
  {
    id: "anatomy",
    name: "Anatomy",
    phase: "pre-clinical",
    color: "bg-violet-100 text-violet-800",
    topics: [
      {
        id: "anatomy-skull",
        title: "Skull Bones & Foramina",
        highYield: true,
        pyqCount: 12,
        threeDConfig: {
          title: "Cranial Base Foramina & Bones (3D Interactive)",
          summary:
            "3D cranial vault and skull base highlighting anterior, middle, and posterior cranial fossae, cribriform plate (CN I), optic canal (CN II, ophthalmic artery), foramen rotundum (V2), foramen ovale (MALE: V3, lesser petrosal, accessory meningeal, emissary vein), foramen spinosum (MMA), and foramen magnum.",
          anatomyKeys: ["skull", "mandible"],
          proceduralModel: "skull-foramina",
          stages: [
            {
              id: "overview",
              label: "Full Cranial Base",
              description: "Explore anterior, middle, and posterior cranial fossae relationships.",
              presetKey: "overview",
            },
            {
              id: "middle-fossa",
              label: "Middle Cranial Fossa",
              description: "Focus on sphenoid wings, sella turcica, rotundum, ovale, and spinosum.",
              presetKey: "middle-fossa",
            },
            {
              id: "posterior-fossa",
              label: "Posterior Cranial Fossa",
              description: "Highlight internal acoustic meatus, jugular foramen, and foramen magnum.",
              presetKey: "posterior-fossa",
            },
          ],
          partNotes: [
            {
              partId: "foramen-ovale",
              name: "Foramen Ovale (Sphenoid)",
              note: "Transmits MALE: Mandibular nerve (V3), Accessory meningeal artery, Lesser petrosal nerve, Emissary vein.",
              highYieldTip: "INI-CET classic: Middle meningeal artery passes via Foramen Spinosum, NOT Ovale.",
            },
            {
              partId: "foramen-spinosum",
              name: "Foramen Spinosum",
              note: "Transmits Middle Meningeal Artery (MMA) and nervus spinosus. Pterion trauma injures anterior division of MMA causing epidural hematoma.",
              highYieldTip: "Biconvex (lentiform) hyperdensity not crossing suture lines on NCCT.",
            },
            {
              partId: "jugular-foramen",
              name: "Jugular Foramen",
              note: "Transmits CN IX, X, XI and internal jugular vein (posterior compartment) + inferior petrosal sinus (anterior).",
              highYieldTip: "Vernet syndrome = lesion of CN IX, X, XI at jugular foramen.",
            },
            {
              partId: "optic-canal",
              name: "Optic Canal",
              note: "Lesser wing of sphenoid; transmits Optic nerve (CN II) and Ophthalmic artery.",
              highYieldTip: "Superior orbital fissure transmits CN III, IV, V1, VI and superior ophthalmic vein.",
            },
          ],
        },
      },
      { id: "anatomy-brachial-plexus", title: "Brachial Plexus", highYield: true, pyqCount: 8 },
      {
        id: "anatomy-heart",
        title: "Heart — Chambers & Valves",
        highYield: true,
        pyqCount: 10,
        threeDConfig: {
          title: "Cardiac Anatomy Laboratory",
          summary:
            "Interactive cardiac anatomy laboratory: four hollow chambers, interventricular and interatrial septa, all four valves with leaflets and chordae, aorta with arch branches, pulmonary trunk, venae cavae, pulmonary veins, coronary arteries and coronary sinus. Guided 10-step tour, blood-flow animation, normal vs pathological comparison, cross-sectional clipping and an identification quiz.",
          heartLab: true,
          stages: [],
          partNotes: [],
        },
      },
      {
        id: "anatomy-liver",
        title: "Liver Anatomy",
        highYield: false,
        pyqCount: 5,
        threeDConfig: {
          title: "Liver & Biliary Tree (Real 3D)",
          summary:
            "Real anatomical liver and biliary model showing hepatic lobes, the gallbladder and extrahepatic bile ducts in their true spatial relationship.",
          anatomyKeys: ["liver", "gallbladder"],
          stages: [],
          partNotes: [],
        },
      },
      {
        id: "anatomy-kidney",
        title: "Kidney & Suprarenal Gland",
        highYield: true,
        pyqCount: 7,
        threeDConfig: {
          title: "Kidneys, Ureters & Adrenals (Real 3D)",
          summary:
            "Real anatomical kidneys with ureters, renal vessels and suprarenal glands, for retroperitoneal relations and surgical approaches.",
          anatomyKeys: ["kidney_l", "kidney_r", "ureter_l", "ureter_r", "adrenal_l", "adrenal_r"],
          stages: [],
          partNotes: [],
        },
      },
      {
        id: "anatomy-vertebral-column",
        title: "Vertebral Column & Spinal Cord",
        highYield: true,
        pyqCount: 9,
        threeDConfig: {
          title: "Vertebral Column & Spinal Cord (Real 3D)",
          summary:
            "Real anatomical cervical, thoracic and lumbar spine with the spinal cord in the vertebral canal, for levels, curvatures and cord compression syndromes.",
          anatomyKeys: ["spine_cervical", "spine_thoracic", "spine_lumbar", "spinal_cord"],
          stages: [],
          partNotes: [],
        },
      },
      {
        id: "anatomy-eye",
        title: "Eye & Orbit",
        highYield: false,
        pyqCount: 4,
        threeDConfig: {
          title: "Globe & Orbit (Real 3D)",
          summary:
            "Real anatomical globes in the bony orbits with the optic nerves, for orbital relations, apex and optic canal anatomy.",
          anatomyKeys: ["eye_l", "eye_r"],
          stages: [],
          partNotes: [],
        },
      },
      { id: "anatomy-ear", title: "Ear — Temporal Bone", highYield: false, pyqCount: 3 },
      {
        id: "anatomy-lung",
        title: "Lungs & Pleura",
        highYield: false,
        pyqCount: 6,
        threeDConfig: {
          title: "Lungs, Airways & Pleura (Real 3D)",
          summary:
            "Real anatomical lungs with trachea, main bronchi and pulmonary vessels, for lobar anatomy, hilar relations and bronchopulmonary segments.",
          anatomyKeys: ["lung_l", "lung_r", "trachea", "bronchi"],
          stages: [],
          partNotes: [],
        },
      },
      { id: "anatomy-perineum", title: "Perineum & Pelvis", highYield: true, pyqCount: 8 },
    ],
  },
  {
    id: "physiology",
    name: "Physiology",
    phase: "pre-clinical",
    color: "bg-blue-100 text-blue-800",
    topics: [
      {
        id: "physiology-cardiac-cycle",
        title: "Cardiac Cycle",
        highYield: true,
        pyqCount: 15,
        threeDConfig: {
          title: "Cardiac Cycle — 4-Chamber Hemodynamics (3D)",
          summary:
            "Interactive 3D cardiac cycle showing atrial systole (a-wave), isovolumetric contraction (S1, mitral/tricuspid closure), rapid ventricular ejection, isovolumetric relaxation (S2, aortic/pulmonary closure), and rapid ventricular filling (S3).",
          anatomyKeys: ["heart", "coronary_arteries"],
          proceduralModel: "cardiac-cycle",
          stages: [
            {
              id: "isovolumetric-contraction",
              label: "Isovolumetric Contraction (S1)",
              description: "AV valves snap shut (S1); all 4 valves closed while ventricular pressure surges above aortic/PA pressure.",
              presetKey: "isovolumetric-contraction",
            },
            {
              id: "ventricular-ejection",
              label: "Ventricular Ejection",
              description: "Semilunar valves open; LV ejects stroke volume into aorta and RV into pulmonary trunk.",
              presetKey: "ventricular-ejection",
            },
            {
              id: "isovolumetric-relaxation",
              label: "Isovolumetric Relaxation (S2)",
              description: "Aortic and pulmonary valves close (S2); ventricular pressure drops rapidly with constant volume.",
              presetKey: "isovolumetric-relaxation",
            },
            {
              id: "ventricular-filling",
              label: "Rapid Filling & Atrial Systole",
              description: "AV valves open; passive rapid filling (S3 if dilated) followed by atrial kick (S4 if stiff ventricle).",
              presetKey: "ventricular-filling",
            },
          ],
          partNotes: [
            {
              partId: "mitral-valve",
              name: "Mitral (Bicuspid) Valve",
              note: "Closes at onset of isovolumetric contraction producing M1 component of S1. Opens at end of isovolumetric relaxation.",
              highYieldTip: "S1 is loudest in mitral stenosis; opening snap occurs just after S2.",
            },
            {
              partId: "aortic-valve",
              name: "Aortic Semilunar Valve",
              note: "Opens when LV pressure > 80 mmHg; closes at dicrotic notch producing A2 component of S2.",
              highYieldTip: "Wide fixed split S2 = ASD; paradoxical (reversed) split S2 = LBBB or severe AS.",
            },
            {
              partId: "left-ventricle",
              name: "Left Ventricle (LV)",
              note: "Thick-walled systemic pump (120/8 mmHg). Receives oxygenated blood via LA; ejects ~70 mL stroke volume (EF 55-70%).",
              highYieldTip: "Maximal LV coronary perfusion occurs during diastole.",
            },
            {
              partId: "right-atrium",
              name: "Right Atrium & JVP Waves",
              note: "a-wave = atrial contraction, c-wave = tricuspid bulging in isovolumetric contraction, v-wave = venous filling against closed TV.",
              highYieldTip: "Cannon a-waves = complete heart block / VT; giant v-waves = tricuspid regurgitation.",
            },
          ],
        },
      },
      { id: "physiology-action-potential", title: "Action Potential", highYield: true, pyqCount: 12 },
      { id: "physiology-renal", title: "Renal Physiology & GFR", highYield: true, pyqCount: 10 },
      { id: "physiology-respiratory", title: "Respiratory Physiology", highYield: true, pyqCount: 11 },
      { id: "physiology-gi", title: "GI Physiology", highYield: false, pyqCount: 7 },
      { id: "physiology-endocrine", title: "Endocrine Physiology", highYield: true, pyqCount: 9 },
      { id: "physiology-neuro", title: "Neurophysiology", highYield: false, pyqCount: 6 },
      { id: "physiology-blood", title: "Blood & Haemopoiesis", highYield: true, pyqCount: 8 },
      { id: "physiology-muscle", title: "Muscle Physiology", highYield: false, pyqCount: 5 },
    ],
  },
  {
    id: "biochemistry",
    name: "Biochemistry",
    phase: "pre-clinical",
    color: "bg-emerald-100 text-emerald-800",
    topics: [
      { id: "biochem-glycolysis", title: "Glycolysis & TCA Cycle", highYield: true, pyqCount: 14 },
      { id: "biochem-gluconeogenesis", title: "Gluconeogenesis", highYield: true, pyqCount: 8 },
      { id: "biochem-fatty-acids", title: "Fatty Acid Synthesis & Oxidation", highYield: false, pyqCount: 7 },
      { id: "biochem-amino-acids", title: "Amino Acid Metabolism", highYield: true, pyqCount: 9 },
      { id: "biochem-vitamins", title: "Vitamins & Cofactors", highYield: true, pyqCount: 13 },
      { id: "biochem-enzymes", title: "Enzymes & Enzyme Kinetics", highYield: true, pyqCount: 10 },
      { id: "biochem-dna", title: "DNA Replication & Repair", highYield: false, pyqCount: 6 },
      { id: "biochem-protein", title: "Protein Synthesis & Folding", highYield: false, pyqCount: 5 },
    ],
  },

  // ── PARA-CLINICAL ─────────────────────────────────────────
  {
    id: "pathology",
    name: "Pathology",
    phase: "para-clinical",
    color: "bg-red-100 text-red-800",
    topics: [
      { id: "path-cell-injury", title: "Cell Injury & Death", highYield: true, pyqCount: 20 },
      {
        id: "path-apoptosis",
        title: "Apoptosis — Intrinsic & Extrinsic Pathways",
        highYield: true,
        pyqCount: 16,
        threeDConfig: {
          title: "Apoptosis Signaling — Mitochondrial & Death Receptor (3D)",
          summary:
            "3D molecular animation comparing Intrinsic (Bcl-2 family, Bax/Bak pore, cytochrome c release, APAF-1 apoptosome, caspase-9) and Extrinsic (Fas/FasL, FADD, DISC, caspase-8) apoptotic pathways converging on executioner caspase-3.",
          proceduralModel: "apoptosis-pathway",
          stages: [
            {
              id: "intrinsic-trigger",
              label: "Intrinsic: Bax/Bak & Cytochrome c",
              description: "DNA damage/ER stress activates BH3-only sensors, inhibiting Bcl-2 and allowing Bax/Bak pores to release cytochrome c.",
              presetKey: "intrinsic-trigger",
            },
            {
              id: "apoptosome",
              label: "Apoptosome & Caspase-9",
              description: "Cytochrome c binds APAF-1 + dATP + procaspase-9 to form the wheel-like apoptosome.",
              presetKey: "apoptosome",
            },
            {
              id: "extrinsic-disc",
              label: "Extrinsic: FasL -> DISC -> Caspase-8",
              description: "FasL trimerizes Fas (CD95), recruiting FADD and procaspase-8 to cleave effector caspases.",
              presetKey: "extrinsic-disc",
            },
          ],
          partNotes: [
            {
              partId: "mitochondria",
              name: "Mitochondrial Outer Membrane (MOM)",
              note: "Site of Bcl-2/Bcl-xL (anti-apoptotic) vs Bax/Bak (pro-apoptotic) balance. Permeabilization releases cytochrome c and Smac/DIABLO.",
              highYieldTip: "Follicular lymphoma t(14;18) upregulates Bcl-2, blocking apoptosis.",
            },
            {
              partId: "apoptosome-complex",
              name: "Apoptosome (Cytochrome c + APAF-1 + Caspase-9)",
              note: "Heptameric wheel complex that activates initiator Caspase-9 in the intrinsic pathway.",
              highYieldTip: "Caspase-9 = intrinsic initiator; Caspase-8 = extrinsic initiator; Caspase-3 = common executioner.",
            },
            {
              partId: "fas-receptor",
              name: "Fas (CD95) Death Receptor",
              note: "TNF receptor family member with intracellular death domain; binds FADD to form DISC.",
              highYieldTip: "Defective Fas/FasL causes Autoimmune Lymphoproliferative Syndrome (ALPS).",
            },
          ],
        },
      },
      { id: "path-necrosis", title: "Necrosis & Types", highYield: true, pyqCount: 14 },
      { id: "path-gangrene", title: "Gangrene", highYield: true, pyqCount: 10 },
      { id: "path-inflammation", title: "Acute & Chronic Inflammation", highYield: true, pyqCount: 18 },
      { id: "path-healing", title: "Wound Healing & Repair", highYield: true, pyqCount: 11 },
      { id: "path-neoplasia", title: "Neoplasia — Benign vs Malignant", highYield: true, pyqCount: 15 },
      { id: "path-haematology", title: "Haematological Disorders", highYield: false, pyqCount: 8 },
      { id: "path-cardiovascular", title: "Cardiovascular Pathology", highYield: false, pyqCount: 7 },
      { id: "path-kidney", title: "Renal Pathology", highYield: true, pyqCount: 9 },
    ],
  },
  {
    id: "pharmacology",
    name: "Pharmacology",
    phase: "para-clinical",
    color: "bg-orange-100 text-orange-800",
    topics: [
      { id: "pharma-kinetics", title: "Pharmacokinetics — Zero & First-Order", highYield: true, pyqCount: 18 },
      { id: "pharma-beta-blockers", title: "Beta-Adrenergic Blockers", highYield: true, pyqCount: 12 },
      { id: "pharma-antibiotics", title: "Antibiotics & Mechanism", highYield: true, pyqCount: 20 },
      { id: "pharma-nsaids", title: "NSAIDs & COX Inhibitors", highYield: true, pyqCount: 10 },
      { id: "pharma-antihypertensive", title: "Antihypertensives", highYield: true, pyqCount: 11 },
      { id: "pharma-anaesthetic", title: "Anaesthetic Agents", highYield: false, pyqCount: 7 },
      { id: "pharma-autonomic", title: "Autonomic Pharmacology", highYield: true, pyqCount: 15 },
      { id: "pharma-cvs", title: "CVS Drugs — Antiarrhythmics & Digoxin", highYield: false, pyqCount: 8 },
    ],
  },
  {
    id: "microbiology",
    name: "Microbiology",
    phase: "para-clinical",
    color: "bg-teal-100 text-teal-800",
    topics: [
      { id: "micro-bacteriology", title: "Bacteriology High-Yield Revision", highYield: true, pyqCount: 22 },
      { id: "micro-virology", title: "Virology — Hepatitis & HIV", highYield: true, pyqCount: 15 },
      { id: "micro-mycology", title: "Mycology", highYield: false, pyqCount: 7 },
      { id: "micro-parasitology", title: "Parasitology", highYield: true, pyqCount: 12 },
      { id: "micro-immunology", title: "Immunology & Hypersensitivity", highYield: true, pyqCount: 14 },
      { id: "micro-sterilisation", title: "Sterilisation & Disinfection", highYield: true, pyqCount: 9 },
    ],
  },
  {
    id: "fmt",
    name: "Forensic Medicine (FMT)",
    phase: "para-clinical",
    color: "bg-gray-100 text-gray-800",
    topics: [
      { id: "fmt-asphyxia", title: "Asphyxial Deaths", highYield: true, pyqCount: 10 },
      { id: "fmt-thanatology", title: "Thanatology — Signs of Death", highYield: true, pyqCount: 8 },
      { id: "fmt-wounds", title: "Wounds — Types & Medico-legal", highYield: true, pyqCount: 9 },
      { id: "fmt-poisons", title: "Toxicology & Common Poisons", highYield: false, pyqCount: 7 },
      { id: "fmt-mcq", title: "FMT High-Yield MCQs", highYield: true, pyqCount: 15 },
    ],
  },
  {
    id: "psm",
    name: "Community Medicine (PSM)",
    phase: "para-clinical",
    color: "bg-lime-100 text-lime-800",
    topics: [
      { id: "psm-epidemiology", title: "Epidemiology — Study Designs", highYield: true, pyqCount: 20 },
      { id: "psm-biostatistics", title: "Biostatistics", highYield: true, pyqCount: 15 },
      { id: "psm-nutrition", title: "Nutrition & Deficiency Diseases", highYield: true, pyqCount: 11 },
      { id: "psm-national-programmes", title: "National Health Programmes", highYield: true, pyqCount: 13 },
      { id: "psm-environment", title: "Environmental Health", highYield: false, pyqCount: 7 },
      { id: "psm-screening", title: "Screening Tests — Sensitivity & Specificity", highYield: true, pyqCount: 10 },
    ],
  },

  // ── CLINICAL ─────────────────────────────────────────────
  {
    id: "medicine",
    name: "General Medicine",
    phase: "clinical",
    color: "bg-sky-100 text-sky-800",
    topics: [
      { id: "med-aki", title: "Acute Kidney Injury", highYield: true, pyqCount: 18 },
      { id: "med-ckd", title: "Chronic Kidney Disease", highYield: true, pyqCount: 14 },
      { id: "med-diabetes", title: "Diabetes Mellitus", highYield: true, pyqCount: 20 },
      { id: "med-cad", title: "Coronary Artery Disease", highYield: true, pyqCount: 16 },
      { id: "med-liver", title: "Liver Diseases — Hepatitis to Cirrhosis", highYield: true, pyqCount: 15 },
      { id: "med-neuro", title: "Stroke & Neurological Emergencies", highYield: false, pyqCount: 9 },
      { id: "med-infectious", title: "Infectious Diseases", highYield: false, pyqCount: 8 },
    ],
  },
  {
    id: "surgery",
    name: "General Surgery",
    phase: "clinical",
    color: "bg-indigo-100 text-indigo-800",
    topics: [
      { id: "surg-psc", title: "Primary Sclerosing Cholangitis", highYield: true, pyqCount: 8 },
      { id: "surg-stoma", title: "Ileostomy & Colostomy", highYield: true, pyqCount: 10 },
      { id: "surg-marathon", title: "NEET PG Surgery Marathon", highYield: true, pyqCount: 25 },
      { id: "surg-hernia", title: "Hernias — Types & Management", highYield: true, pyqCount: 12 },
      { id: "surg-thyroid", title: "Thyroid Surgery", highYield: false, pyqCount: 7 },
      { id: "surg-trauma", title: "Trauma & Burns", highYield: true, pyqCount: 11 },
    ],
  },
  {
    id: "obgyn",
    name: "Obstetrics & Gynaecology",
    phase: "clinical",
    color: "bg-pink-100 text-pink-800",
    topics: [
      { id: "obgyn-physiology", title: "Maternal-Fetal Physiology", highYield: true, pyqCount: 12 },
      { id: "obgyn-preeclampsia", title: "Preeclampsia & Eclampsia", highYield: true, pyqCount: 15 },
      { id: "obgyn-labour", title: "Abnormal Labour & Dystocia", highYield: true, pyqCount: 11 },
      { id: "obgyn-pph", title: "PPH & Obstetric Emergencies", highYield: true, pyqCount: 13 },
      { id: "obgyn-ca-cervix", title: "Carcinoma Cervix", highYield: true, pyqCount: 9 },
      { id: "obgyn-infertility", title: "Infertility", highYield: false, pyqCount: 6 },
    ],
  },
  {
    id: "pediatrics",
    name: "Pediatrics",
    phase: "clinical",
    color: "bg-yellow-100 text-yellow-800",
    topics: [
      {
        id: "peds-tof",
        title: "Tetralogy of Fallot",
        highYield: true,
        pyqCount: 12,
        threeDConfig: {
          title: "Tetralogy of Fallot — 4 Structural Defects (3D)",
          summary:
            "3D congenital heart defect visualization demonstrating anterosuperior deviation of infundibular septum causing RVOT obstruction/pulmonary stenosis, large malaligned VSD, overriding aorta, and concentric RV hypertrophy (coeur en sabot).",
          anatomyKeys: ["heart", "aorta"],
          proceduralModel: "tetralogy-fallot",
          stages: [
            {
              id: "anatomy-4",
              label: "Four Classic Components",
              description: "Pulmonary stenosis (RVOT obstruction), VSD, overriding aorta, and right ventricular hypertrophy.",
              presetKey: "anatomy-4",
            },
            {
              id: "tet-spell",
              label: "Hypercyanotic (Tet) Spell",
              description: "Infundibular spasm increases R->L shunt across VSD; knee-chest position raises SVR to reverse shunt.",
              presetKey: "tet-spell",
            },
          ],
          partNotes: [
            {
              partId: "rvot-stenosis",
              name: "RVOT / Infundibular Stenosis",
              note: "Most important determinant of clinical severity and degree of cyanosis in TOF.",
              highYieldTip: "Morphine & propranolol relieve infundibular spasm during a Tet spell.",
            },
            {
              partId: "vsd-overriding",
              name: "Malaligned VSD & Overriding Aorta",
              note: "Non-restrictive perimembranous VSD allows right-to-left shunting when RVOT resistance exceeds SVR.",
              highYieldTip: "CXR shows boot-shaped heart (coeur en sabot) with oligemic lung fields.",
            },
            {
              partId: "rvh",
              name: "Right Ventricular Hypertrophy",
              note: "Secondary concentric RV hypertrophy due to systemic-level RV systolic pressure.",
              highYieldTip: "Single loud S2 (A2 only) + ejection systolic murmur at left upper sternal border.",
            },
          ],
        },
      },
      { id: "peds-neonatal-resus", title: "Neonatal Resuscitation", highYield: true, pyqCount: 10 },
      { id: "peds-malnutrition", title: "Malnutrition — Kwashiorkor & Marasmus", highYield: true, pyqCount: 9 },
      { id: "peds-vaccines", title: "Immunisation Schedule", highYield: true, pyqCount: 11 },
      { id: "peds-febrile", title: "Febrile Seizures", highYield: false, pyqCount: 7 },
    ],
  },
  {
    id: "ortho",
    name: "Orthopaedics",
    phase: "clinical",
    color: "bg-stone-100 text-stone-800",
    topics: [
      {
        id: "ortho-thoracolumbar",
        title: "Thoracolumbar Fracture Classification",
        highYield: true,
        pyqCount: 8,
        threeDConfig: {
          title: "Denis 3-Column Spine & Burst Fracture Model (3D)",
          summary:
            "3D thoracolumbar vertebral column showing Anterior, Middle (posterior half of body + PLL), and Posterior columns, distinguishing stable anterior wedge compression from unstable burst and Chance (seatbelt) fractures.",
          // The former Sketchfab embed was removed: its licence could not be verified,
          // so unvetted third-party content is not served in the production build.
          anatomyKeys: ["spine_thoracic", "spine_lumbar"],
          proceduralModel: "thoracolumbar-spine",
          stages: [
            {
              id: "three-columns",
              label: "Denis 3-Column Concept",
              description: "Instability occurs when >= 2 columns fail, especially involving the middle column.",
              presetKey: "three-columns",
            },
            {
              id: "burst-fracture",
              label: "Axial Load Burst Fracture",
              description: "Anterior + Middle column failure with retropulsion of posterior vertebral body fragment into canal.",
              presetKey: "burst-fracture",
            },
          ],
          partNotes: [
            {
              partId: "anterior-column",
              name: "Anterior Column",
              note: "ALL + anterior 2/3 of vertebral body and annulus fibrosus. Isolated failure = wedge compression fracture (stable).",
              highYieldTip: "T12-L1 is the most common site due to rigid thoracic to mobile lumbar transition.",
            },
            {
              partId: "middle-column",
              name: "Middle Column (Keystone of Stability)",
              note: "Posterior 1/3 of vertebral body + posterior annulus + PLL. Disruption indicates mechanical instability.",
              highYieldTip: "Burst fracture shows widened interpedicular distance on AP radiograph.",
            },
            {
              partId: "posterior-column",
              name: "Posterior Column",
              note: "Pedicles, laminae, facet joints, spinous processes, and posterior ligamentous complex (PLC).",
              highYieldTip: "Flexion-distraction (Chance/seatbelt) injury disrupts all 3 columns horizontally.",
            },
          ],
        },
      },
      { id: "ortho-hip", title: "Hip — Neck of Femur Fractures", highYield: true, pyqCount: 10 },
      { id: "ortho-spine", title: "Spine Injuries", highYield: false, pyqCount: 7 },
      { id: "ortho-shoulder", title: "Shoulder Dislocation", highYield: true, pyqCount: 9 },
      { id: "ortho-tumours", title: "Bone Tumours", highYield: true, pyqCount: 8 },
    ],
  },
  {
    id: "ophthalmology",
    name: "Ophthalmology",
    phase: "clinical",
    color: "bg-cyan-100 text-cyan-800",
    topics: [
      {
        id: "ophthal-retina",
        title: "Retina, Optic Nerve & Eye Muscles",
        highYield: true,
        pyqCount: 12,
        threeDConfig: {
          title: "Globe, Extraocular Muscles & Optic Nerve (3D)",
          summary:
            "3D orbital anatomy showing the 4 recti (originating from Annulus of Zinn), 2 obliques (SO4, LR6, rest CN3), optic nerve, macula/fovea, and retinal layers.",
          anatomyKeys: ["eye_l", "eye_r"],
          proceduralModel: "eye-orbit",
          stages: [
            {
              id: "eom-actions",
              label: "Extraocular Muscle Mechanics",
              description: "Visualise superior/inferior rectus & oblique primary and secondary gaze vectors.",
              presetKey: "eom-actions",
            },
            {
              id: "fundus-optic",
              label: "Optic Disc & Macula",
              description: "Inspect optic nerve head (blind spot), central retinal vessels, and fovea centralis.",
              presetKey: "fundus-optic",
            },
          ],
          partNotes: [
            {
              partId: "superior-oblique",
              name: "Superior Oblique (CN IV — Trochlear)",
              note: "Passes through trochlea; primary action is intorsion, depresses eye when adducted.",
              highYieldTip: "CN IV palsy presents with vertical diplopia worse on looking down & in (reading/stairs).",
            },
            {
              partId: "lateral-rectus",
              name: "Lateral Rectus (CN VI — Abducens)",
              note: "Pure abductor of the globe; CN VI has the longest intracranial course -> false localizing sign in raised ICP.",
              highYieldTip: "Mnemonic: LR6 SO4, all others CN3.",
            },
            {
              partId: "macula-fovea",
              name: "Macula & Fovea Centralis",
              note: "Avascular zone packed exclusively with cones; nourished by choriocapillaris. Cherry-red spot in CRAO.",
              highYieldTip: "Thin inner retinal layers at fovea let choroidal red glow show through in CRAO.",
            },
          ],
        },
      },
      { id: "ophthal-glaucoma", title: "Glaucoma", highYield: true, pyqCount: 10 },
      { id: "ophthal-cataract", title: "Cataract", highYield: false, pyqCount: 7 },
      { id: "ophthal-retinal-detach", title: "Retinal Detachment", highYield: true, pyqCount: 8 },
    ],
  },
  {
    id: "ent",
    name: "ENT",
    phase: "clinical",
    color: "bg-fuchsia-100 text-fuchsia-800",
    topics: [
      { id: "ent-instruments", title: "ENT Instruments", highYield: true, pyqCount: 11 },
      { id: "ent-hearing-loss", title: "Hearing Loss — Conductive vs Sensorineural", highYield: true, pyqCount: 9 },
      { id: "ent-sinusitis", title: "Sinusitis & Complications", highYield: false, pyqCount: 7 },
      { id: "ent-larynx", title: "Laryngeal Carcinoma", highYield: true, pyqCount: 8 },
    ],
  },
  {
    id: "dermatology",
    name: "Dermatology",
    phase: "clinical",
    color: "bg-amber-100 text-amber-800",
    topics: [
      { id: "derm-leprosy", title: "Leprosy — Types & Treatment", highYield: true, pyqCount: 15 },
      { id: "derm-scabies", title: "Scabies & Fungal Infections", highYield: true, pyqCount: 10 },
      { id: "derm-sle", title: "SLE & Collagen Disorders", highYield: true, pyqCount: 9 },
      { id: "derm-psoriasis", title: "Psoriasis", highYield: false, pyqCount: 7 },
    ],
  },
  {
    id: "psychiatry",
    name: "Psychiatry",
    phase: "clinical",
    color: "bg-purple-100 text-purple-800",
    topics: [
      { id: "psych-psychopathology", title: "Psychopathology — Part 1", highYield: true, pyqCount: 14 },
      { id: "psych-perception", title: "Disorders of Perception", highYield: true, pyqCount: 10 },
      { id: "psych-schizophrenia", title: "Schizophrenia", highYield: true, pyqCount: 12 },
      { id: "psych-mood", title: "Mood Disorders", highYield: false, pyqCount: 8 },
      { id: "psych-drugs", title: "Psychotropic Drugs", highYield: true, pyqCount: 11 },
    ],
  },
  {
    id: "anaesthesia",
    name: "Anaesthesia",
    phase: "clinical",
    color: "bg-rose-100 text-rose-800",
    topics: [
      { id: "anaes-intro", title: "ABCs of Anaesthesia — Introduction", highYield: true, pyqCount: 8 },
      { id: "anaes-drugs", title: "Vasopressors & Inotropes", highYield: true, pyqCount: 10 },
      { id: "anaes-regional", title: "Regional Anaesthesia", highYield: false, pyqCount: 7 },
      { id: "anaes-monitoring", title: "Anaesthetic Monitoring", highYield: false, pyqCount: 5 },
    ],
  },
  {
    id: "radiology",
    name: "Radiology",
    phase: "clinical",
    color: "bg-zinc-100 text-zinc-800",
    topics: [
      { id: "radio-mediastinum", title: "Imaging of Mediastinum", highYield: true, pyqCount: 9 },
      { id: "radio-breast", title: "Breast Imaging — Case-Based", highYield: true, pyqCount: 8 },
      { id: "radio-chest", title: "Chest X-Ray Interpretation", highYield: true, pyqCount: 12 },
      { id: "radio-abdomen", title: "Abdominal Imaging", highYield: false, pyqCount: 7 },
    ],
  },
];

export const PHASE_LABELS: Record<Phase, string> = {
  "pre-clinical": "Pre-Clinical",
  "para-clinical": "Para-Clinical",
  clinical: "Clinical",
};

export const getSubjectById = (id: string) => SUBJECTS.find((s) => s.id === id);
export const getTopicById = (topicId: string) => {
  for (const subject of SUBJECTS) {
    const topic = subject.topics.find((t) => t.id === topicId);
    if (topic) return { subject, topic };
  }
  return null;
};
