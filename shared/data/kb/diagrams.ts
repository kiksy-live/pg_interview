// ============================================================
// Declarative teaching-diagram registry
//
// Not every topic is best taught with a 3D mesh. This registry holds one
// labelled diagram per topic that needs a pathway, mechanism, anatomical
// cross-section, imaging schematic or procedure sequence. It is deliberately
// explicit about what it is: `visualizationType` never says "anatomy-3d",
// because nothing here is a scanned or segmented patient mesh.
//
// Rules this file enforces by construction:
//  - a node is only clickable if it has a `parts` entry (see SchematicDiagram),
//    so a label is never claimed to be a selectable structure without content;
//  - the audit validates every part/edge/stage id against the node list;
//  - a topic with an atlas mesh keeps its mesh as the primary renderer and uses
//    a diagram only as the secondary "Interactive Diagram" mode.
//
// No runtime dependencies: the audit script imports this file with Node's
// native type stripping, and the client imports the same specs.
// ============================================================

import type { ThreeDConfig, ThreeDStage, ThreeDPartNote } from "./subjects";

export type DiagramVisualizationType =
  | "anatomy-diagram"
  | "physiology-simulation"
  | "biochemistry-pathway"
  | "pathology-histology"
  | "pharmacology-simulation"
  | "microbiology-diagram"
  | "radiology-viewer"
  | "clinical-diagram"
  | "procedure-simulation";

export type DiagramKind =
  | "anatomy"
  | "pathway"
  | "mechanism"
  | "histology"
  | "imaging"
  | "procedure"
  | "chart";

export interface DiagramNode {
  id: string;
  label: string;
  sub?: string;
  /** Centre in the 1000 x 600 viewBox. */
  x: number;
  y: number;
  /** Defaults: 170 x 62 for boxes, 64 diameter for circles. */
  w?: number;
  h?: number;
  shape?: "box" | "circle" | "pill";
  /** Accent colour for the node border and label. */
  color?: string;
}

export interface DiagramEdge {
  from: string;
  to: string;
  label?: string;
  dashed?: boolean;
}

export interface DiagramStage {
  id: string;
  label: string;
  description: string;
  /** Node ids emphasised in this stage. */
  highlight?: string[];
}

export interface DiagramPart {
  id: string;
  name: string;
  /** Function / mechanism — shown as the main explanation. */
  role: string;
  /** Clinical relevance. */
  clinical: string;
  /** NEET-PG / INI-CET high-yield fact. */
  highYield: string;
  /** Examination point (viva / OSCE / spot diagnosis). */
  exam?: string;
}

export interface DiagramQuizItem {
  question: string;
  answer: string;
  /** Optional node this question asks the learner to identify. */
  nodeId?: string;
}

export interface DiagramSpec {
  id: string;
  title: string;
  subtitle: string;
  kind: DiagramKind;
  visualizationType: DiagramVisualizationType;
  /** Indexed by RAG — text only, never scene data. */
  summary: string;
  /** Honest one-line statement of what the drawing is and is not. */
  caption: string;
  objectives: string[];
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  stages: DiagramStage[];
  parts: DiagramPart[];
  quiz: DiagramQuizItem[];
}

// ── Nephron: shared by all four renal topics ─────────────────

const NEPHRON: DiagramSpec = {
  id: "nephron",
  title: "Nephron — Filtration, Reabsorption & Secretion",
  subtitle: "Functional unit of the kidney · ~1 million per kidney",
  kind: "pathway",
  visualizationType: "physiology-simulation",
  summary:
    "Labelled nephron diagram following the filtrate from the glomerulus through the proximal convoluted tubule, the descending and ascending limbs of the loop of Henle, the distal convoluted tubule and the collecting duct, with the afferent and efferent arterioles, peritubular capillaries and vasa recta. Segments are clickable and each carries its transporters, the fraction of filtered sodium reabsorbed and its clinical correlation.",
  caption:
    "Labelled functional diagram — a schematic of nephron segments, not a 3D reconstruction or a histological section.",
  objectives: [
    "Trace filtrate from the glomerulus to the collecting duct and name the segment and transporter at each step.",
    "State the fraction of filtered Na+ and water reabsorbed in each segment.",
    "Explain how afferent and efferent arteriolar tone set renal blood flow and GFR.",
    "Relate each segment to a diuretic target and to a pattern of tubular dysfunction.",
  ],
  nodes: [
    { id: "afferent", label: "Afferent arteriole", sub: "inflow", x: 90, y: 320, shape: "circle", color: "#F87171" },
    { id: "bowman", label: "Bowman's capsule", sub: "filtration barrier", x: 190, y: 210, w: 190, h: 108, shape: "pill", color: "#38BDF8" },
    { id: "glomerulus", label: "Glomerulus", sub: "capillary tuft", x: 190, y: 210, shape: "circle", color: "#F472B6" },
    { id: "efferent", label: "Efferent arteriole", sub: "outflow", x: 90, y: 100, shape: "circle", color: "#FB923C" },
    { id: "pct", label: "Proximal convoluted tubule", sub: "65-70% Na+ / H2O", x: 360, y: 265, w: 190, h: 70, color: "#34D399" },
    { id: "descending", label: "Descending limb", sub: "water out", x: 480, y: 425, w: 96, h: 150, shape: "pill", color: "#60A5FA" },
    { id: "loop_bottom", label: "Thin segment", sub: "hyperosmolar interstitium", x: 500, y: 548, w: 220, h: 44, color: "#818CF8" },
    { id: "ascending", label: "Ascending limb", sub: "Na-K-2Cl, impermeable to water", x: 620, y: 425, w: 96, h: 160, shape: "pill", color: "#FBBF24" },
    { id: "dct", label: "Distal convoluted tubule", sub: "NaCl via NCC", x: 745, y: 265, w: 180, h: 70, color: "#2DD4BF" },
    { id: "collecting", label: "Collecting duct", sub: "ADH · aldosterone", x: 880, y: 425, w: 112, h: 175, shape: "pill", color: "#A78BFA" },
    { id: "peritubular", label: "Peritubular capillaries & vasa recta", sub: "reabsorption / countercurrent exchange", x: 500, y: 105, w: 330, h: 86, color: "#F59E0B" },
    { id: "urine", label: "Urine to renal pelvis", sub: "final composition", x: 880, y: 560, w: 170, h: 44, color: "#94A3B8" },
  ],
  edges: [
    { from: "afferent", to: "bowman", label: "filtration" },
    { from: "bowman", to: "pct", label: "filtrate" },
    { from: "pct", to: "descending" },
    { from: "descending", to: "loop_bottom" },
    { from: "loop_bottom", to: "ascending" },
    { from: "ascending", to: "dct" },
    { from: "dct", to: "collecting" },
    { from: "collecting", to: "urine" },
    { from: "glomerulus", to: "efferent" },
    { from: "efferent", to: "peritubular" },
    { from: "peritubular", to: "pct", label: "reabsorbed solutes", dashed: true },
    { from: "peritubular", to: "loop_bottom", label: "countercurrent exchange", dashed: true },
  ],
  stages: [
    {
      id: "filtration",
      label: "1 · Filtration at the glomerulus",
      description:
        "Plasma is filtered across the fenestrated endothelium, glomerular basement membrane and podocyte slit diaphragms. GFR = Kf × net filtration pressure (glomerular capillary pressure − plasma oncotic pressure − capsular pressure). Filtration fraction = GFR / renal plasma flow ≈ 20%.",
      highlight: ["afferent", "glomerulus", "bowman", "efferent"],
    },
    {
      id: "reabsorption",
      label: "2 · Reabsorption along the tubule",
      description:
        "PCT reabsorbs ~65-70% of filtered Na+ and water (Na+/K+-ATPase basally, NHE3 and SGLT2 apically). The descending limb is water-permeable and solute-poor; the ascending limb is water-impermeable and reabsorbs Na-K-2Cl, diluting the tubule fluid and building the medullary gradient.",
      highlight: ["pct", "descending", "ascending", "peritubular"],
    },
    {
      id: "secretion-concentration",
      label: "3 · Secretion & concentration",
      description:
        "DCT reabsorbs NaCl via the thiazide-sensitive NCC and secretes H+ and K+. The collecting duct fine-tunes final Na+ (aldosterone, principal cells), water (ADH, aquaporin-2) and H+ (intercalated cells), producing urine of 50-1200 mOsm/kg.",
      highlight: ["dct", "collecting", "peritubular"],
    },
    {
      id: "haemodynamics",
      label: "4 · Renal blood flow & GFR control",
      description:
        "Kidneys receive ~20-25% of cardiac output (~1.1 L/min). Afferent constriction lowers both renal blood flow and GFR; efferent constriction raises GFR while lowering renal blood flow, which is why ACE inhibitors dilate the efferent arteriole and drop GFR in renal artery stenosis. Tubuloglomerular feedback and the myogenic reflex autoregulate GFR between MAP ~80-180 mmHg.",
      highlight: ["afferent", "efferent", "glomerulus", "peritubular"],
    },
  ],
  parts: [
    {
      id: "glomerulus",
      name: "Glomerular capillary tuft",
      role:
        "Fenestrated endothelium (70-100 nm pores), glomerular basement membrane and podocyte slit diaphragms (40 nm) form a size- and charge-selective barrier: water and small solutes pass, albumin and cells do not.",
      clinical:
        "Loss of the negative GBM charge (minimal change disease) causes selective albuminuria; podocyte foot-process effacement produces nephrotic-range proteinuria.",
      highYield:
        "Filtration barrier = endothelium → GBM → podocyte slit diaphragm. Minimal change disease is the commonest nephrotic syndrome in children and responds to steroids.",
      exam: "Name the three layers of the filtration barrier and the cell that maintains it (podocyte).",
    },
    {
      id: "bowman",
      name: "Bowman's capsule",
      role:
        "Double-walled cup (parietal and visceral layers) that collects ultrafiltrate and delivers it to the PCT. The urinary space is continuous with the proximal tubule.",
      clinical:
        "Crescentic glomerulonephritis is a proliferation of parietal epithelial cells in Bowman's space; the crescent compresses the tuft and causes rapidly progressive renal failure.",
      highYield: "Crescents = severe glomerular injury with fibrin leakage; check anti-GBM and ANCA.",
      exam: "Which layer of Bowman's capsule forms crescents? (Parietal epithelium.)",
    },
    {
      id: "afferent",
      name: "Afferent arteriole",
      role:
        "Feeds the glomerulus; its smooth muscle tone is the main determinant of glomerular capillary pressure. The juxtaglomerular apparatus (macula densa + JG cells) releases renin in response to low NaCl delivery or low renal perfusion.",
      clinical:
        "NSAIDs block prostaglandin-mediated afferent dilation and can precipitate AKI, especially with volume depletion or ACE inhibitors.",
      highYield: "Afferent constriction ↓ RBF and ↓ GFR. ACE inhibitors dilate the efferent arteriole → ↓ GFR.",
      exam: "Which arteriole do NSAIDs constrict, and what happens to GFR?",
    },
    {
      id: "efferent",
      name: "Efferent arteriole",
      role:
        "Drains the glomerulus into the peritubular capillary network. Angiotensin II preferentially constricts it, maintaining GFR when renal perfusion falls.",
      clinical:
        "In bilateral renal artery stenosis, ACE inhibitors remove efferent tone and can cause acute renal failure; efferent constriction also contributes to glomerular hypertension in CKD.",
      highYield: "Efferent constriction ↑ GFR, ↓ RBF. This is the basis of ACE-inhibitor-induced AKI in renal artery stenosis.",
      exam: "Why does an ACE inhibitor raise creatinine in bilateral renal artery stenosis?",
    },
    {
      id: "pct",
      name: "Proximal convoluted tubule",
      role:
        "Reabsorbs ~65-70% of filtered Na+, water, Cl−, K+, and virtually all glucose and amino acids. Apical NHE3 and SGLT2/SGLT1; basolateral Na+/K+-ATPase drives everything. Also secretes organic acids and bases and reabsorbs 80-90% of filtered bicarbonate (CA IV).",
      clinical:
        "Fanconi syndrome (generalised proximal dysfunction) causes glycosuria, aminoaciduria, phosphaturia and proximal renal tubular acidosis. SGLT2 inhibitors act here to produce glucosuria and natriuresis.",
      highYield:
        "PCT = workhorse of reabsorption. Carbonic anhydrase inhibitors (acetazolamide) act here and cause bicarbonate loss.",
      exam: "Which diuretic class targets the PCT, and what acid-base disturbance does it cause?",
    },
    {
      id: "descending",
      name: "Descending limb of the loop of Henle",
      role:
        "Water-permeable (aquaporin-1) and relatively solute-impermeable: water leaves into the hyperosmolar medulla, so tubular fluid becomes concentrated as it descends.",
      clinical:
        "Loop diuretics do not act on the descending limb; mannitol acts here osmotically to maintain tubular flow in oliguria.",
      highYield: "Descending limb = water out, solute retained. Ascending limb = solute out, water retained.",
      exam: "In which limb does the filtrate become most concentrated?",
    },
    {
      id: "loop_bottom",
      name: "Thin segment / hairpin of the loop",
      role:
        "The bend where the countercurrent multiplier is established: the hairpin arrangement plus the vasa recta countercurrent exchanger generates a medullary gradient of 300 → 1200 mOsm/kg.",
      clinical:
        "A longer loop (juxtamedullary nephrons, ~15% of nephrons) gives greater concentrating ability; loop diuretics abolish the gradient and impair both concentration and dilution.",
      highYield: "Countercurrent multiplier = loop of Henle; countercurrent exchanger = vasa recta.",
      exam: "How does the loop of Henle build the medullary osmotic gradient?",
    },
    {
      id: "ascending",
      name: "Thick ascending limb",
      role:
        "Water-impermeable; the apical Na-K-2Cl cotransporter (NKCC2) moves solute out into the interstitium, diluting the tubular fluid and driving the medullary gradient. Lumen becomes hypotonic (~100 mOsm/kg).",
      clinical:
        "The NKCC2 target of loop diuretics (furosemide); inherited NKCC2 loss causes antenatal (type 1) Bartter syndrome with hypokalaemic metabolic alkalosis.",
      highYield: "Loop diuretics act on NKCC2 in the thick ascending limb → the most powerful diuresis, plus hypokalaemia, hypocalcaemia and ototoxicity.",
      exam: "Which transporter is blocked by furosemide, and in which segment?",
    },
    {
      id: "dct",
      name: "Distal convoluted tubule",
      role:
        "Reabsorbs ~5-8% of filtered Na+ via the thiazide-sensitive NCC; also drives calcium reabsorption through TRPV5 and regulates Mg2+ (TRPM6).",
      clinical:
        "Thiazides block NCC, cause natriuresis and hypocalciuria (useful in recurrent calcium stones) but risk hyponatraemia and hypercalcaemia. NCC loss causes Gitelman syndrome.",
      highYield: "Thiazides = ↑ Ca2+ reabsorption (hypocalciuria); loop diuretics = ↓ Ca2+ reabsorption (hypercalciuria).",
      exam: "Why do thiazides lower urinary calcium while loop diuretics raise it?",
    },
    {
      id: "collecting",
      name: "Collecting duct",
      role:
        "Final hormonal control: aldosterone (principal cells) increases ENaC and Na+/K+-ATPase → Na+ reabsorption, K+ secretion; ADH (V2 receptor → aquaporin-2) inserts water channels. Intercalated cells secrete H+ (α) or HCO3− (β).",
      clinical:
        "Nephrogenic diabetes insipidus (ADH resistance) and SIADH (excess ADH) both act here; spironolactone and amiloride block aldosterone action at the collecting duct.",
      highYield:
        "Aldosterone acts on principal cells via mineralocorticoid receptor; spironolactone causes hyperkalaemia. ADH acts on V2 → cAMP → AQP2.",
      exam: "Which cells secrete potassium under aldosterone, and which diuretic blocks them?",
    },
    {
      id: "peritubular",
      name: "Peritubular capillaries & vasa recta",
      role:
        "Take up reabsorbed water and solutes and deliver secreted substances. The vasa recta are hairpin vessels running alongside the loop that act as a countercurrent exchanger, preserving the medullary gradient.",
      clinical:
        "Peritubular capillary loss accompanies interstitial fibrosis in CKD and is a determinant of progression. In sickle cell disease, vasa recta occlusion causes papillary necrosis.",
      highYield: "Vasa recta = countercurrent exchanger; damage → loss of concentrating ability (papillary necrosis).",
      exam: "Why does sickle cell disease cause isosthenuria and papillary necrosis?",
    },
    {
      id: "urine",
      name: "Final urine",
      role:
        "Normal output ~1.5 L/day, osmolality 50-1200 mOsm/kg, pH 4.5-8.0. Composition reflects the balance of filtration, reabsorption and secretion along the nephron.",
      clinical:
        "Obligate water loss (~400-500 mL/day) is the minimum urine output; anuria (<100 mL/day) suggests obstruction or severe cortical necrosis.",
      highYield: "Oliguria <400 mL/day; anuria <100 mL/day. Fixed specific gravity ~1.010 = isosthenuria.",
      exam: "Define oliguria and anuria with volumes.",
    },
  ],
  quiz: [
    { question: "Which segment reabsorbs about 65-70% of filtered Na+ and water?", answer: "The proximal convoluted tubule (via apical NHE3/SGLT2 and basolateral Na+/K+-ATPase)." },
    { question: "Where do loop diuretics act, and on which transporter?", answer: "Thick ascending limb, on the apical Na-K-2Cl cotransporter (NKCC2)." },
    { question: "Which arteriole constriction lowers GFR, and which one raises it?", answer: "Afferent constriction lowers GFR; efferent constriction raises GFR while lowering renal blood flow." },
    { question: "What is the normal GFR and filtration fraction?", answer: "GFR ≈ 125 mL/min (~180 L/day); filtration fraction ≈ 20% of renal plasma flow." },
    { question: "Which hormone inserts aquaporin-2, and in which segment?", answer: "ADH, acting on V2 receptors of principal cells in the collecting duct." },
    { question: "Identify the segment where Na-K-2Cl reabsorption dilutes the tubular fluid.", answer: "The thick ascending limb of the loop of Henle.", nodeId: "ascending" },
    { question: "Identify the vessel network that carries reabsorbed solute away without washing out the medullary gradient.", answer: "The vasa recta (peritubular capillary network).", nodeId: "peritubular" },
  ],
};

// ── Ear: labelled anatomical cross-section ───────────────────

const EAR: DiagramSpec = {
  id: "ear",
  title: "Ear — Conduction & Perception",
  subtitle: "Temporal bone cross-section · external, middle and inner ear",
  kind: "anatomy",
  visualizationType: "anatomy-diagram",
  summary:
    "Labelled cross-section of the ear from the auricle through the external auditory canal and tympanic membrane to the ossicular chain, oval window, cochlea and semicircular canals, with the Eustachian tube and the tympanic segment of the facial nerve. Used for the conductive versus sensorineural distinction and for the anatomy of middle-ear surgery.",
  caption:
    "Labelled anatomical cross-section drawn from standard temporal-bone anatomy — not a patient scan or a 3D mesh.",
  objectives: [
    "Trace the path of sound from the auricle to the organ of Corti.",
    "Distinguish the structures responsible for conductive and sensorineural hearing loss.",
    "Name the relations of the facial nerve in the middle ear and the reason it is at risk in cholesteatoma.",
    "Relate the Eustachian tube to the pathogenesis of otitis media.",
  ],
  nodes: [
    { id: "pinna", label: "Auricle (pinna)", sub: "elastic cartilage", x: 100, y: 220, w: 150, h: 90, color: "#38BDF8" },
    { id: "eac", label: "External auditory canal", sub: "lateral 1/3 cartilage", x: 250, y: 220, w: 160, h: 80, color: "#60A5FA" },
    { id: "tm", label: "Tympanic membrane", sub: "pars tensa", x: 390, y: 220, w: 140, h: 92, color: "#FBBF24" },
    { id: "malleus", label: "Malleus", sub: "handle on TM", x: 480, y: 140, w: 120, h: 56, color: "#FCD34D" },
    { id: "incus", label: "Incus", sub: "body + long process", x: 560, y: 105, w: 120, h: 56, color: "#FCD34D" },
    { id: "stapes", label: "Stapes", sub: "footplate in oval window", x: 640, y: 160, w: 140, h: 60, color: "#F59E0B" },
    { id: "oval", label: "Oval window", sub: "stapes footplate", x: 690, y: 245, w: 130, h: 52, color: "#F472B6" },
    { id: "cochlea", label: "Cochlea", sub: "organ of Corti", x: 810, y: 320, w: 150, h: 90, color: "#A78BFA" },
    { id: "canals", label: "Semicircular canals", sub: "vestibular apparatus", x: 810, y: 150, w: 160, h: 86, color: "#818CF8" },
    { id: "eustachian", label: "Eustachian tube", sub: "→ nasopharynx", x: 500, y: 360, w: 200, h: 66, color: "#34D399" },
    { id: "facial", label: "Facial nerve (CN VII)", sub: "tympanic segment", x: 715, y: 400, w: 190, h: 62, color: "#FB923C" },
  ],
  edges: [
    { from: "pinna", to: "eac", label: "sound" },
    { from: "eac", to: "tm" },
    { from: "tm", to: "malleus" },
    { from: "malleus", to: "incus" },
    { from: "incus", to: "stapes" },
    { from: "stapes", to: "oval" },
    { from: "oval", to: "cochlea" },
    { from: "eustachian", to: "tm", label: "middle-ear pressure" },
    { from: "cochlea", to: "canals" },
  ],
  stages: [
    {
      id: "conductive",
      label: "1 · Conductive apparatus",
      description:
        "The auricle and canal collect and funnel sound; the tympanic membrane and ossicular chain match the low impedance of air to the high impedance of cochlear fluid, amplifying pressure about 22-fold (areal ratio ~17:1 and lever ratio ~1.3:1).",
      highlight: ["pinna", "eac", "tm", "malleus", "incus", "stapes", "oval"],
    },
    {
      id: "sensorineural",
      label: "2 · Inner ear & perception",
      description:
        "Movement of the stapes footplate creates a travelling wave along the basilar membrane: high frequencies peak at the base, low frequencies at the apex. Hair cells of the organ of Corti transduce it into CN VIII activity. The semicircular canals subserve balance, not hearing.",
      highlight: ["oval", "cochlea", "canals"],
    },
    {
      id: "clinical",
      label: "3 · Clinical correlations",
      description:
        "Conductive loss (wax, perforation, otosclerosis, effusion) is corrected by the Rinne test with bone > air on the affected side. Sensorineural loss (noise, presbycusis, aminoglycosides, acoustic neuroma) has air > bone with lateralisation to the good ear on Weber. Cholesteatoma erodes the fallopian canal and threatens CN VII.",
      highlight: ["tm", "stapes", "cochlea", "facial", "eustachian"],
    },
  ],
  parts: [
    {
      id: "pinna",
      name: "Auricle (pinna)",
      role: "Elastic cartilage covered by skin; its folds resonate at 2-5 kHz and help localise sound in the vertical plane.",
      clinical: "Otohaematoma (wrestlers) can organise into a cauliflower ear if not drained; pre-auricular pits and tags mark branchial anomalies.",
      highYield: "Auricular haematoma → drainage to prevent avascular necrosis of cartilage.",
      exam: "Which part of the auricle is supplied by the great auricular nerve? (Lower two-thirds, C2-C3.)",
    },
    {
      id: "eac",
      name: "External auditory canal",
      role: "~2.5 cm S-shaped canal; the lateral third is cartilaginous with hair and ceruminous glands, the medial two-thirds bony and thin-skinned.",
      clinical: "Otitis externa ('swimmer's ear') is exquisitely tender on tragal pressure; wax impaction and foreign bodies cause reversible conductive loss.",
      highYield: "The canal is the only skin-lined blind tract in the body; keratin accumulates in keratosis obturans.",
      exam: "Why is the bony canal more painful in otitis externa? (Thin skin tethered to periosteum.)",
    },
    {
      id: "tm",
      name: "Tympanic membrane",
      role: "Three layers (squamous, fibrous, mucosal); the pars tensa vibrates, the pars flaccida is slack. The cone of light points anteroinferiorly; the handle of the malleus runs to the umbo.",
      clinical: "Bulging and loss of the light reflex in acute otitis media; a retracted drum with a middle-ear effusion in otitis media with effusion; pars flaccida retraction pockets precede cholesteatoma.",
      highYield: "Perforation of the pars tensa heals spontaneously; marginal or attic perforations do not and predispose to cholesteatoma.",
      exam: "Describe the normal otoscopic landmarks of the tympanic membrane.",
    },
    {
      id: "malleus",
      name: "Malleus",
      role: "First ossicle; its handle is embedded in the tympanic membrane and its head articulates with the incus.",
      clinical: "Fixed in tympanosclerosis; its handle becomes more prominent with a retracted drum.",
      highYield: "Malleus handle points towards the umbo — a key landmark for describing drum position.",
      exam: "Name the ossicle whose handle is visible on otoscopy. (Malleus.)",
    },
    {
      id: "incus",
      name: "Incus",
      role: "Middle ossicle; transmits vibration from malleus to stapes and provides the lever amplification.",
      clinical: "Long process necrosis is a cause of persistent conductive loss after apparently successful tympanoplasty.",
      highYield: "Incus is the ossicle most often eroded in chronic suppurative otitis media.",
      exam: "Which ossicle is most commonly eroded by cholesteatoma? (Incus.)",
    },
    {
      id: "stapes",
      name: "Stapes",
      role: "Smallest bone in the body; its footplate sits in the oval window and transmits the amplified signal into cochlear perilymph.",
      clinical: "Otosclerosis fixes the footplate at the fissula ante fenestram → progressive conductive loss with a normal drum (Schwartze sign).",
      highYield: "Otosclerosis = stapes fixation; treat with hearing aid or stapedotomy. Carhart notch on audiometry.",
      exam: "Which ossicle is mobilised in stapedotomy? (Stapes.)",
    },
    {
      id: "oval",
      name: "Oval window",
      role: "Membrane-covered opening into the scala vestibuli; the stapes footplate moves it to launch the travelling wave.",
      clinical: "Perilymph fistula after barotrauma or stapes surgery causes a fluctuating sensorineural loss with vertigo (Hennebert sign).",
      highYield: "Oval window = entrance of the travelling wave; the round window is the pressure-release exit.",
      exam: "Why must the round window be patent for hearing? (To allow incompressible perilymph to move.)",
    },
    {
      id: "cochlea",
      name: "Cochlea & organ of Corti",
      role: "2.5 turns with scala vestibuli, media and tympani; the basilar membrane is narrow and stiff at the base (high frequency) and wide and flaccid at the apex (low frequency). Outer hair cells amplify, inner hair cells transduce.",
      clinical: "Presbycusis begins at high frequencies; aminoglycosides and noise damage outer hair cells first; a cochlear implant bypasses lost hair cells.",
      highYield: "Tonotopy: base = high pitch, apex = low pitch. CN VIII cell bodies are in the spiral ganglion.",
      exam: "Where along the basilar membrane does a 4 kHz tone peak? (Basal turn.)",
    },
    {
      id: "canals",
      name: "Semicircular canals & vestibule",
      role: "Three orthogonal canals detect angular acceleration; the utricle and saccule detect linear acceleration and gravity via otoconia.",
      clinical: "BPPV (posterior canal, Dix-Hallpike positive) is treated with Epley repositioning; vestibular neuritis spares hearing.",
      highYield: "Labyrinthine artery supplies the inner ear; its occlusion causes vertigo WITH hearing loss, unlike vestibular neuritis.",
      exam: "Which canal is involved in BPPV, and what manoeuvre diagnoses it?",
    },
    {
      id: "eustachian",
      name: "Eustachian (pharyngotympanic) tube",
      role: "Connects the middle ear to the nasopharynx; the cartilaginous portion opens on swallowing to equalise pressure and drain mucus.",
      clinical: "It is shorter and more horizontal in children, allowing reflux of nasopharyngeal flora → otitis media. Obstruction causes a retracted drum and effusion; a patulous tube causes autophony.",
      highYield: "Otitis media in children is explained by the horizontal, short Eustachian tube and adenoid hypertrophy.",
      exam: "Why are children more prone to otitis media? (Short, horizontal, wide Eustachian tube.)",
    },
    {
      id: "facial",
      name: "Facial nerve — intratemporal course",
      role: "Runs in the facial canal through the medial wall of the middle ear, from the geniculate ganglion to the stylomastoid foramen; gives the nerve to stapedius and chorda tympani.",
      clinical: "Cholesteatoma erodes the fallopian canal causing facial palsy; Bell's palsy is idiopathic and lower motor neuron type. Injury above the nerve to stapedius causes hyperacusis.",
      highYield: "LMN facial palsy affects the forehead; UMN spares it. Chorda tympani carries taste from the anterior two-thirds of the tongue.",
      exam: "Which branch makes you suspect a lesion distal to the geniculate ganglion? (Normal taste implies extratemporal lesion.)",
    },
  ],
  quiz: [
    { question: "Which ossicle is fixed in otosclerosis?", answer: "The stapes, at the oval window (Carhart notch on audiometry)." },
    { question: "Bone conduction is better than air conduction on the affected side. Conductive or sensorineural loss?", answer: "Conductive hearing loss (Rinne negative on that side)." },
    { question: "Which nerve runs in the medial wall of the middle ear and is at risk in cholesteatoma?", answer: "The facial nerve (CN VII) in its tympanic segment." },
    { question: "At which turn of the cochlea do high frequencies peak?", answer: "The basal turn (narrow, stiff basilar membrane)." },
    { question: "Identify the structure that equalises middle-ear pressure with the nasopharynx.", answer: "The Eustachian (pharyngotympanic) tube.", nodeId: "eustachian" },
    { question: "Identify the ossicle that is the smallest bone in the body.", answer: "The stapes.", nodeId: "stapes" },
  ],
};

// ── Brachial plexus: labelled schematic ─────────────────────

const BRACHIAL_PLEXUS: DiagramSpec = {
  id: "brachial-plexus",
  title: "Brachial Plexus — Roots to Branches",
  subtitle: "C5-T1 · trunks, divisions, cords and terminal branches",
  kind: "anatomy",
  visualizationType: "anatomy-diagram",
  summary:
    "Labelled schematic of the brachial plexus from roots C5-T1 through upper, middle and lower trunks, anterior and posterior divisions, lateral, posterior and medial cords to musculocutaneous, axillary, radial, median and ulnar nerves, with the anatomical basis of Erb's and Klumpke's palsies and of surgical neck of humerus injuries.",
  caption:
    "Labelled nerve schematic — the plexus is a branching cable diagram, not a 3D mesh.",
  objectives: [
    "Reproduce the roots, trunks, divisions, cords and terminal branches in order.",
    "Localise a named nerve injury to a root, trunk or cord.",
    "Explain Erb's and Klumpke's palsy postures from the affected roots.",
    "Name the nerve injured with a humeral shaft and a surgical-neck fracture.",
  ],
  nodes: [
    { id: "c5", label: "C5", x: 90, y: 110, w: 74, h: 48, color: "#F87171" },
    { id: "c6", label: "C6", x: 90, y: 190, w: 74, h: 48, color: "#F87171" },
    { id: "c7", label: "C7", x: 90, y: 270, w: 74, h: 48, color: "#F87171" },
    { id: "c8", label: "C8", x: 90, y: 350, w: 74, h: 48, color: "#F87171" },
    { id: "t1", label: "T1", x: 90, y: 430, w: 74, h: 48, color: "#F87171" },
    { id: "upper", label: "Upper trunk", sub: "C5 + C6", x: 250, y: 150, w: 150, h: 56, color: "#FBBF24" },
    { id: "middle", label: "Middle trunk", sub: "C7", x: 250, y: 270, w: 150, h: 56, color: "#FBBF24" },
    { id: "lower", label: "Lower trunk", sub: "C8 + T1", x: 250, y: 390, w: 150, h: 56, color: "#FBBF24" },
    { id: "divisions", label: "Anterior & posterior divisions", sub: "each trunk splits", x: 420, y: 270, w: 170, h: 90, color: "#A78BFA" },
    { id: "lateral", label: "Lateral cord", sub: "upper + middle ant.", x: 590, y: 150, w: 150, h: 56, color: "#34D399" },
    { id: "posterior", label: "Posterior cord", sub: "all three posterior", x: 590, y: 270, w: 160, h: 56, color: "#34D399" },
    { id: "medial", label: "Medial cord", sub: "lower anterior", x: 590, y: 390, w: 150, h: 56, color: "#34D399" },
    { id: "musculocutaneous", label: "Musculocutaneous", sub: "C5-C7 · biceps", x: 820, y: 80, w: 170, h: 52, color: "#38BDF8" },
    { id: "axillary", label: "Axillary", sub: "C5-C6 · deltoid", x: 820, y: 165, w: 170, h: 52, color: "#38BDF8" },
    { id: "radial", label: "Radial", sub: "C5-T1 · extensors", x: 820, y: 250, w: 170, h: 52, color: "#38BDF8" },
    { id: "median", label: "Median", sub: "C6-T1 · forearm flexors", x: 820, y: 340, w: 170, h: 52, color: "#38BDF8" },
    { id: "ulnar", label: "Ulnar", sub: "C8-T1 · intrinsics", x: 820, y: 430, w: 170, h: 52, color: "#38BDF8" },
  ],
  edges: [
    { from: "c5", to: "upper" },
    { from: "c6", to: "upper" },
    { from: "c7", to: "middle" },
    { from: "c8", to: "lower" },
    { from: "t1", to: "lower" },
    { from: "upper", to: "divisions" },
    { from: "middle", to: "divisions" },
    { from: "lower", to: "divisions" },
    { from: "divisions", to: "lateral" },
    { from: "divisions", to: "posterior" },
    { from: "divisions", to: "medial" },
    { from: "lateral", to: "musculocutaneous" },
    { from: "posterior", to: "axillary" },
    { from: "posterior", to: "radial" },
    { from: "lateral", to: "median", dashed: true },
    { from: "medial", to: "median", dashed: true },
    { from: "medial", to: "ulnar" },
  ],
  stages: [
    {
      id: "roots-trunks",
      label: "1 · Roots and trunks",
      description:
        "Ventral rami of C5-T1 pass between scalenus anterior and medius. C5+C6 form the upper trunk (Erb's point), C7 the middle trunk, and C8+T1 the lower trunk — the part stretched over a cervical rib.",
      highlight: ["c5", "c6", "c7", "c8", "t1", "upper", "middle", "lower"],
    },
    {
      id: "divisions-cords",
      label: "2 · Divisions and cords",
      description:
        "Each trunk divides into an anterior and a posterior division. All three posterior divisions form the posterior cord; the anterior divisions of the upper and middle trunks form the lateral cord, and that of the lower trunk continues as the medial cord. Cords are named by their relation to the second part of the axillary artery.",
      highlight: ["divisions", "lateral", "posterior", "medial"],
    },
    {
      id: "branches",
      label: "3 · Terminal branches",
      description:
        "Lateral cord → musculocutaneous + lateral root of median; posterior cord → upper subscapular, thoracodorsal, lower subscapular, axillary and radial; medial cord → medial root of median, ulnar, medial cutaneous nerves of arm and forearm.",
      highlight: ["musculocutaneous", "axillary", "radial", "median", "ulnar"],
    },
    {
      id: "injuries",
      label: "4 · Localising the lesion",
      description:
        "Erb's palsy (C5-C6, upper trunk): arm adducted, internally rotated, elbow extended, wrist flexed — 'waiter's tip'. Klumpke's palsy (C8-T1, lower trunk): claw hand with Horner's syndrome if T1 sympathetics are involved. Surgical neck of humerus → axillary nerve; midshaft humerus → radial nerve; medial epicondyle → ulnar nerve.",
      highlight: ["upper", "lower", "axillary", "radial", "ulnar"],
    },
  ],
  parts: [
    {
      id: "c5",
      name: "C5 root",
      role: "Contributes to the upper trunk; supplies supraspinatus and infraspinatus (suprascapular nerve), deltoid and teres minor (axillary), biceps and brachialis (musculocutaneous).",
      clinical: "C5 root lesions abolish shoulder abduction and elbow flexion; Erb's palsy is a C5-C6 upper-trunk injury.",
      highYield: "Erb's palsy = C5-C6; the limb hangs in 'waiter's tip' posture.",
      exam: "Which roots are injured in Erb's palsy, and which movement is lost first? (C5-C6; shoulder abduction.)",
    },
    {
      id: "c6",
      name: "C6 root",
      role: "Upper trunk; contributes to musculocutaneous, median and radial nerves; biceps, brachialis and brachioradialis.",
      clinical: "Loss of elbow flexion and of the biceps jerk with a C6 lesion.",
      highYield: "Biceps reflex = C5-C6; brachioradialis reflex = C6.",
      exam: "Which reflex is lost with a C6 radiculopathy? (Biceps and brachioradialis.)",
    },
    {
      id: "c7",
      name: "C7 root",
      role: "Middle trunk; the main contributor to the radial nerve and to the posterior cord.",
      clinical: "C7 radiculopathy causes triceps weakness and a lost triceps jerk, mimicking a radial nerve lesion but with neck pain.",
      highYield: "Triceps reflex = C7; middle finger extension is a C7 screening test.",
      exam: "Which root supplies triceps? (C7.)",
    },
    {
      id: "c8",
      name: "C8 root",
      role: "Lower trunk; flexor compartment of the forearm and the intrinsic hand muscles via median and ulnar nerves.",
      clinical: "C8-T1 injury causes Klumpke's palsy with claw hand and wasted hypothenar eminence.",
      highYield: "Klumpke's palsy = C8-T1 lower trunk; claw hand ± Horner's syndrome.",
      exam: "Which roots are involved in Klumpke's palsy? (C8-T1.)",
    },
    {
      id: "t1",
      name: "T1 root",
      role: "Lower trunk; intrinsic hand muscles and the sympathetic supply to the eye via the stellate ganglion.",
      clinical: "T1 involvement with the sympathetic chain produces ptosis, miosis and anhidrosis (Horner's syndrome) — a Pancoast tumour or cervical rib.",
      highYield: "Horner's syndrome with wasting of the small muscles of the hand points to a T1 lesion (Pancoast tumour).",
      exam: "Why does a T1 lesion cause a droopy eyelid? (Sympathetic fibres to the superior tarsal muscle.)",
    },
    {
      id: "upper",
      name: "Upper trunk",
      role: "C5+C6; gives suprascapular and nerve to subclavius, then divides.",
      clinical: "The most commonly injured part in birth trauma and in motorcycle accidents (traction).",
      highYield: "Erb's point is the junction of C5-C6 — the site of upper-trunk injury.",
      exam: "Where is Erb's point? (Upper trunk, C5-C6 junction.)",
    },
    {
      id: "lower",
      name: "Lower trunk",
      role: "C8+T1; lies on the first rib and is stretched over a cervical rib or by a Pancoast tumour.",
      clinical: "Thoracic outlet syndrome: pain and paraesthesia in the ulnar distribution, wasting of the thenar and hypothenar muscles.",
      highYield: "Cervical rib → lower trunk (C8-T1) compression; Roos and Adson tests.",
      exam: "Which trunk is compressed in thoracic outlet syndrome? (Lower trunk.)",
    },
    {
      id: "posterior",
      name: "Posterior cord",
      role: "All three posterior divisions; gives subscapular, thoracodorsal and lower subscapular branches, then axillary and radial nerves.",
      clinical: "Posterior cord injury (shoulder dislocation, penetrating trauma) causes loss of shoulder abduction and of elbow, wrist and finger extension.",
      highYield: "Posterior cord = axillary + radial. 'STAR' mnemonic: Subscapular, Thoracodorsal, Axillary, Radial.",
      exam: "Which cord gives the radial nerve? (Posterior cord.)",
    },
    {
      id: "lateral",
      name: "Lateral cord",
      role: "Anterior divisions of upper and middle trunks; gives the lateral pectoral nerve, musculocutaneous nerve and the lateral root of the median nerve.",
      clinical: "Isolated lateral cord lesions weaken elbow flexion and the thenar muscles supplied by the median nerve.",
      highYield: "Lateral cord = musculocutaneous + lateral root of median ('ML').",
      exam: "Which nerve arises from the lateral cord? (Musculocutaneous.)",
    },
    {
      id: "medial",
      name: "Medial cord",
      role: "Anterior division of the lower trunk; gives the medial pectoral nerve, medial root of median, ulnar nerve and medial cutaneous nerves of arm and forearm.",
      clinical: "Medial cord injury causes ulnar-side sensory loss and weak finger abduction/adduction.",
      highYield: "Medial cord = ulnar + medial root of median ('MUM').",
      exam: "Which cord supplies the ulnar nerve? (Medial cord.)",
    },
    {
      id: "axillary",
      name: "Axillary nerve (C5-C6)",
      role: "Passes through the quadrangular space with the posterior circumflex humeral artery; supplies deltoid and teres minor, and skin over the lower deltoid.",
      clinical: "Injured in surgical neck fractures of the humerus and in anterior shoulder dislocation; loss of abduction with a regimental badge sensory loss.",
      highYield: "Axillary nerve = surgical neck of humerus + shoulder dislocation; test deltoid contraction.",
      exam: "Which nerve is at risk in a surgical neck humerus fracture? (Axillary.)",
    },
    {
      id: "radial",
      name: "Radial nerve (C5-T1)",
      role: "Runs in the spiral groove with the profunda brachii; supplies triceps, brachioradialis and all wrist and finger extensors.",
      clinical: "Midshaft humeral fracture causes wrist drop with sensory loss over the first dorsal web space; the nerve is also compressed in 'Saturday night palsy'.",
      highYield: "Radial nerve = midshaft humerus → wrist drop, preserved triceps if injury is in the groove.",
      exam: "Why is triceps power preserved in a spiral-groove radial nerve injury? (Its branches arise proximal to the groove.)",
    },
    {
      id: "median",
      name: "Median nerve (C6-T1)",
      role: "Formed by lateral and medial roots; supplies the forearm flexors (except flexor carpi ulnaris and the medial half of flexor digitorum profundus) and the thenar muscles; sensory to the lateral 3½ digits.",
      clinical: "Carpal tunnel syndrome causes nocturnal pain and thenar wasting; supracondylar fracture causes 'hand of benediction'; a lesion at the elbow gives the 'OK sign' failure (pronator syndrome).",
      highYield: "Median nerve = 'LOAF' muscles (Lumbricals 1-2, Opponens pollicis, Abductor pollicis brevis, Flexor pollicis brevis).",
      exam: "Which movement is lost first in carpal tunnel syndrome? (Abduction/opposition of the thumb.)",
    },
    {
      id: "ulnar",
      name: "Ulnar nerve (C8-T1)",
      role: "Passes behind the medial epicondyle and through the cubital tunnel; supplies flexor carpi ulnaris, medial half of FDP and most intrinsic hand muscles; sensory to the medial 1½ digits.",
      clinical: "Medial epicondyle fracture or cubital tunnel compression causes claw hand, Froment's sign and wasting of the hypothenar eminence; the nerve is palpable in the ulnar groove.",
      highYield: "Ulnar nerve = medial epicondyle; claw hand and positive Froment's sign.",
      exam: "Which nerve is injured in a medial epicondyle fracture, and what deformity results?",
    },
  ],
  quiz: [
    { question: "Which roots form the upper trunk?", answer: "C5 and C6 — the junction is Erb's point." },
    { question: "Which nerve is at risk in a midshaft humerus fracture?", answer: "The radial nerve (spiral groove) → wrist drop." },
    { question: "Erb's palsy affects which roots and gives which posture?", answer: "C5-C6 (upper trunk); 'waiter's tip' with the arm adducted, internally rotated, elbow extended." },
    { question: "Which cord gives rise to the axillary and radial nerves?", answer: "The posterior cord." },
    { question: "Identify the nerve formed by the lateral and medial roots of the plexus.", answer: "The median nerve.", nodeId: "median" },
    { question: "Identify the nerve that supplies the deltoid and is injured in shoulder dislocation.", answer: "The axillary nerve.", nodeId: "axillary" },
  ],
};

// ── Hip: femoral neck fractures ─────────────────────────────

const HIP: DiagramSpec = {
  id: "hip-fracture",
  title: "Proximal Femur — Neck of Femur Fractures",
  subtitle: "Intracapsular vs extracapsular · blood supply of the femoral head",
  kind: "anatomy",
  visualizationType: "anatomy-diagram",
  summary:
    "Labelled diagram of the proximal femur and acetabulum with the joint capsule, medial circumflex femoral artery and retinacular (lateral epiphyseal) vessels, used to separate subcapital and transcervical intracapsular fractures from intertrochanteric and subtrochanteric extracapsular fractures and to explain avascular necrosis.",
  caption:
    "Labelled anatomical diagram of the proximal femur — classification aid, not a radiograph or a 3D bone mesh.",
  objectives: [
    "Classify a proximal femoral fracture as intracapsular or extracapsular.",
    "Explain why displaced intracapsular fractures risk avascular necrosis.",
    "Choose between internal fixation and arthroplasty on anatomical grounds.",
    "Name the arterial supply of the adult femoral head.",
  ],
  nodes: [
    { id: "acetabulum", label: "Acetabulum", sub: "hip joint socket", x: 280, y: 120, w: 160, h: 66, color: "#94A3B8" },
    { id: "head", label: "Femoral head", sub: "fovea for ligamentum teres", x: 300, y: 230, w: 170, h: 84, shape: "pill", color: "#38BDF8" },
    { id: "neck", label: "Femoral neck", sub: "intracapsular", x: 340, y: 350, w: 150, h: 70, color: "#FBBF24" },
    { id: "capsule", label: "Joint capsule", sub: "attaches at intertrochanteric line", x: 150, y: 300, w: 180, h: 90, color: "#A78BFA" },
    { id: "mcf", label: "Medial circumflex femoral artery", sub: "main supply", x: 150, y: 130, w: 210, h: 70, color: "#F87171" },
    { id: "retinacular", label: "Retinacular (lateral epiphyseal) vessels", sub: "ascending cervical branches", x: 470, y: 280, w: 230, h: 78, color: "#FB7185" },
    { id: "gt", label: "Greater trochanter", sub: "extracapsular", x: 530, y: 400, w: 170, h: 70, color: "#34D399" },
    { id: "lt", label: "Lesser trochanter", sub: "iliopsoas insertion", x: 300, y: 470, w: 170, h: 66, color: "#34D399" },
    { id: "shaft", label: "Femoral shaft", sub: "subtrochanteric zone", x: 520, y: 520, w: 180, h: 60, color: "#94A3B8" },
  ],
  edges: [
    { from: "acetabulum", to: "head" },
    { from: "head", to: "neck" },
    { from: "neck", to: "gt" },
    { from: "neck", to: "lt" },
    { from: "gt", to: "shaft" },
    { from: "mcf", to: "retinacular", label: "ascending branches" },
    { from: "retinacular", to: "head", label: "retrograde supply", dashed: true },
    { from: "capsule", to: "neck", label: "capsular attachment", dashed: true },
  ],
  stages: [
    {
      id: "classification",
      label: "1 · Intracapsular vs extracapsular",
      description:
        "The capsule attaches anteriorly at the intertrochanteric line and posteriorly 1-1.5 cm proximal to the intertrochanteric crest. Subcapital and transcervical fractures are therefore intracapsular; intertrochanteric and subtrochanteric fractures are extracapsular and have a much better blood supply.",
      highlight: ["head", "neck", "capsule", "gt"],
    },
    {
      id: "blood-supply",
      label: "2 · Blood supply and avascular necrosis",
      description:
        "The adult femoral head is supplied mainly by the medial circumflex femoral artery via retinacular (lateral epiphyseal) vessels, with a minor contribution from the artery of the ligamentum teres (obturator) and from the metaphyseal vessels. A displaced intracapsular fracture shears these retinacular vessels, so the head necroses and the fracture fails to unite.",
      highlight: ["mcf", "retinacular", "head", "neck"],
    },
    {
      id: "management",
      label: "3 · Anatomical basis of treatment",
      description:
        "Undisplaced intracapsular fractures in the young are fixed (cannulated screws) to preserve the head; displaced intracapsular fractures in the elderly are treated with hemiarthroplasty or total hip replacement because of the AVN and non-union risk. Extracapsular fractures are fixed with a dynamic hip screw (intertrochanteric) or an intramedullary nail (subtrochanteric).",
      highlight: ["head", "neck", "gt", "shaft"],
    },
  ],
  parts: [
    {
      id: "head",
      name: "Femoral head",
      role: "Two-thirds of a sphere articulating with the acetabulum; its fovea receives the ligamentum teres. Retinacular vessels enter around its margin.",
      clinical: "Avascular necrosis after displaced intracapsular fracture; also seen with steroids, alcohol, sickle cell disease and decompression sickness.",
      highYield: "Displaced intracapsular fracture → AVN and non-union; hemiarthroplasty in the elderly.",
      exam: "Why does a subcapital fracture cause AVN but an intertrochanteric fracture does not?",
    },
    {
      id: "neck",
      name: "Femoral neck",
      role: "Connects head to trochanters at about 125°; the calcar femorale is the strong medial compression trabecular system.",
      clinical: "Shearing forces and a precarious blood supply make intracapsular neck fractures prone to non-union; the neck-shaft angle determines the varus/valgus deformity.",
      highYield: "Garden I-II = undisplaced, III-IV = displaced. Displacement determines AVN risk.",
      exam: "What does the Garden classification describe? (Femoral neck fracture displacement.)",
    },
    {
      id: "capsule",
      name: "Joint capsule",
      role: "Attaches at the acetabular margin and the intertrochanteric line, enclosing the neck; it is reinforced by the iliofemoral, pubofemoral and ischiofemoral ligaments.",
      clinical: "An intracapsular fracture causes haemarthrosis and tamponade, further compromising retinacular blood flow.",
      highYield: "Capsular attachment defines whether a fracture is intra- or extracapsular.",
      exam: "Where does the hip capsule attach posteriorly? (1-1.5 cm above the intertrochanteric crest.)",
    },
    {
      id: "mcf",
      name: "Medial circumflex femoral artery",
      role: "Arises from the profunda femoris (or femoral) and gives ascending cervical branches along the neck.",
      clinical: "Torn or occluded in displaced neck fractures and in posterior hip dislocation; its loss is the anatomical basis of AVN.",
      highYield: "The medial circumflex femoral artery is the main supply of the femoral head in adults.",
      exam: "Which artery must be preserved in a young intracapsular fracture? (Medial circumflex femoral.)",
    },
    {
      id: "retinacular",
      name: "Retinacular vessels",
      role: "Subsynovial ascending branches that run on the neck and pierce the head at its margin.",
      clinical: "Stretched and torn with displacement; their integrity decides union.",
      highYield: "Retinacular (lateral epiphyseal) vessels = the critical retrograde supply.",
      exam: "What happens to retinacular vessels in a displaced subcapital fracture?",
    },
    {
      id: "gt",
      name: "Greater trochanter",
      role: "Extracapsular; insertion of gluteus medius, minimus and piriformis. A landmark for the trochanteric entry point of an intramedullary nail.",
      clinical: "Intertrochanteric fractures pass between the trochanters and are fixed with a dynamic hip screw; greater trochanteric pain is a common bursitis.",
      highYield: "Intertrochanteric fracture = extracapsular, treated with DHS.",
      exam: "Which implants fix an intertrochanteric and a subtrochanteric fracture?",
    },
    {
      id: "lt",
      name: "Lesser trochanter",
      role: "Insertion of iliopsoas; a small avulsion here in a child is a sign of posterior hip dislocation.",
      clinical: "An isolated lesser trochanter avulsion in an adult suggests a pathological fracture through a metastasis.",
      highYield: "Lesser trochanteric avulsion in an adult = suspect malignancy.",
      exam: "What does an isolated lesser trochanteric fracture in an adult suggest?",
    },
    {
      id: "shaft",
      name: "Femoral shaft (subtrochanteric zone)",
      role: "The subtrochanteric region is the area within 5 cm below the lesser trochanter; it is cortical bone under strong bending forces.",
      clinical: "Subtrochanteric fractures have high non-union rates and are fixed with a cephalomedullary nail; atypical fractures occur with long-term bisphosphonates.",
      highYield: "Subtrochanteric fracture → intramedullary nail; bisphosphonate atypical fracture is transverse with a lateral cortical beak.",
      exam: "Which drug class causes atypical subtrochanteric fractures?",
    },
  ],
  quiz: [
    { question: "Which artery supplies most of the adult femoral head?", answer: "The medial circumflex femoral artery via the retinacular (lateral epiphyseal) vessels." },
    { question: "Which fracture carries the highest risk of avascular necrosis?", answer: "A displaced intracapsular (subcapital) femoral neck fracture." },
    { question: "How is a displaced intracapsular fracture treated in an elderly patient?", answer: "Hemiarthroplasty or total hip replacement, because of AVN and non-union risk." },
    { question: "Identify the structure whose attachment line separates intracapsular from extracapsular fractures.", answer: "The hip joint capsule (intertrochanteric line anteriorly).", nodeId: "capsule" },
    { question: "Identify the extracapsular prominence that gives entry to an intramedullary nail.", answer: "The greater trochanter.", nodeId: "gt" },
  ],
};

// ── Shoulder: dislocation ───────────────────────────────────

const SHOULDER: DiagramSpec = {
  id: "shoulder-dislocation",
  title: "Shoulder — Anterior Dislocation & Its Lesions",
  subtitle: "Glenohumeral joint · labrum, capsule, axillary nerve",
  kind: "anatomy",
  visualizationType: "anatomy-diagram",
  summary:
    "Labelled diagram of the glenohumeral joint showing the shallow glenoid, fibrocartilaginous labrum, capsule and inferior glenohumeral ligament, humeral head and greater tuberosity, with the Bankart lesion, Hill-Sachs impaction and the course of the axillary nerve.",
  caption:
    "Labelled joint diagram — a mechanism/lesion schematic, not a radiograph or a 3D mesh.",
  objectives: [
    "Explain why the shoulder is the most commonly dislocated large joint.",
    "Describe the Bankart and Hill-Sachs lesions and how they arise.",
    "Test the axillary nerve after reduction.",
    "Outline the reduction and immobilisation principles.",
  ],
  nodes: [
    { id: "acromion", label: "Acromion", sub: "coracoacromial arch", x: 300, y: 90, w: 170, h: 60, color: "#94A3B8" },
    { id: "glenoid", label: "Glenoid fossa", sub: "shallow, ~1/3 of head", x: 290, y: 220, w: 165, h: 76, color: "#38BDF8" },
    { id: "labrum", label: "Glenoid labrum", sub: "fibrocartilage rim", x: 290, y: 330, w: 180, h: 66, color: "#F472B6" },
    { id: "head", label: "Humeral head", sub: "larger than the socket", x: 480, y: 230, w: 170, h: 90, shape: "pill", color: "#34D399" },
    { id: "gt", label: "Greater tuberosity", sub: "supraspinatus insertion", x: 520, y: 130, w: 190, h: 66, color: "#FBBF24" },
    { id: "capsule", label: "Capsule + inferior GH ligament", sub: "static restraint in abduction/external rotation", x: 420, y: 350, w: 250, h: 80, color: "#A78BFA" },
    { id: "bankart", label: "Bankart lesion", sub: "anteroinferior labral tear", x: 200, y: 430, w: 200, h: 70, color: "#FB7185" },
    { id: "hillsachs", label: "Hill-Sachs lesion", sub: "posterolateral head impaction", x: 650, y: 250, w: 210, h: 70, color: "#FB7185" },
    { id: "axillary", label: "Axillary nerve", sub: "quadrangular space", x: 650, y: 430, w: 190, h: 66, color: "#F97316" },
  ],
  edges: [
    { from: "acromion", to: "head", label: "coracoacromial arch" },
    { from: "glenoid", to: "labrum" },
    { from: "labrum", to: "head" },
    { from: "glenoid", to: "head", label: "articulation" },
    { from: "capsule", to: "labrum", dashed: true },
    { from: "bankart", to: "labrum", label: "tear", dashed: true },
    { from: "head", to: "hillsachs", label: "impaction", dashed: true },
    { from: "axillary", to: "head", label: "deltoid / teres minor", dashed: true },
    { from: "gt", to: "head" },
  ],
  stages: [
    {
      id: "mechanism",
      label: "1 · Why it dislocates anteriorly",
      description:
        "The glenoid is shallow (~1/3 the surface area of the head), stability depends on the labrum, capsule and rotator cuff, and the anterior capsule is weakest in abduction and external rotation. ~95% of dislocations are anterior (subcoracoid), usually from a fall on an outstretched abducted arm.",
      highlight: ["glenoid", "labrum", "capsule", "head"],
    },
    {
      id: "lesions",
      label: "2 · Bankart and Hill-Sachs",
      description:
        "As the head levered anteriorly, the anteroinferior labrum and capsule avulse from the glenoid rim (Bankart lesion). The posterolateral head then impacts on the anterior glenoid rim, producing an impaction fracture (Hill-Sachs lesion). Both predispose to recurrent dislocation.",
      highlight: ["bankart", "hillsachs", "labrum", "head"],
    },
    {
      id: "complications",
      label: "3 · Nerve and rotator cuff check",
      description:
        "The axillary nerve winds through the quadrangular space close to the inferior capsule, so it is injured in up to 10% of anterior dislocations. Test deltoid contraction and the regimental-badge patch of sensation before and after reduction; in older patients check the rotator cuff.",
      highlight: ["axillary", "gt", "capsule"],
    },
    {
      id: "management",
      label: "4 · Reduction and aftercare",
      description:
        "Reduce urgently (Stimson or traction-countertraction) after excluding a fracture, then re-test neurovascular status and obtain post-reduction films. Immobilise in internal rotation for the young; recurrent instability in a young athlete is an indication for arthroscopic Bankart repair.",
      highlight: ["head", "glenoid", "labrum"],
    },
  ],
  parts: [
    {
      id: "glenoid",
      name: "Glenoid fossa",
      role: "Pear-shaped, shallow socket of the scapula covering about one-third of the humeral head; version and bone loss (bony Bankart) determine stability.",
      clinical: "Glenoid bone loss >20-25% makes soft-tissue repair alone likely to fail; a Latarjet procedure addresses it.",
      highYield: "The shoulder trades stability for mobility — the glenoid is shallow and the capsule is lax.",
      exam: "What proportion of the humeral head does the glenoid cover? (About one-third.)",
    },
    {
      id: "labrum",
      name: "Glenoid labrum",
      role: "Fibrocartilaginous rim that deepens the socket by up to 50%, anchors the capsule and the long head of biceps, and provides proprioception.",
      clinical: "A SLAP tear (superior labrum anterior-posterior) causes deep shoulder pain and a positive O'Brien test in throwers.",
      highYield: "Labral tears: Bankart (anteroinferior, instability) vs SLAP (superior, biceps anchor).",
      exam: "Which test detects a SLAP tear? (O'Brien / active compression test.)",
    },
    {
      id: "bankart",
      name: "Bankart lesion",
      role: "Avulsion of the anteroinferior labrum and capsule from the glenoid rim at the time of anterior dislocation.",
      clinical: "The anatomical basis of recurrent anterior instability; arthroscopic repair restores the bumper and the capsule.",
      highYield: "Bankart = labral tear; bony Bankart = glenoid rim fracture.",
      exam: "What is the difference between a Bankart and a bony Bankart lesion?",
    },
    {
      id: "hillsachs",
      name: "Hill-Sachs lesion",
      role: "Cortical impaction of the posterolateral humeral head against the anterior glenoid rim.",
      clinical: "A large 'engaging' Hill-Sachs lesion engages the glenoid in abduction and external rotation, causing recurrent dislocation.",
      highYield: "Hill-Sachs is on the humeral head (H for head); Bankart is on the glenoid.",
      exam: "On which bone is a Hill-Sachs lesion seen? (Humeral head.)",
    },
    {
      id: "capsule",
      name: "Capsule and inferior glenohumeral ligament",
      role: "The main static restraint to anterior translation with the arm abducted and externally rotated; the inferior pouch is its weakest point.",
      clinical: "Multidirectional instability involves generalised capsular laxity; traumatic dislocation tears the capsulolabral complex.",
      highYield: "Apprehension test at 90° abduction + external rotation stresses the anterior capsule.",
      exam: "Which position tests the anterior capsule? (Abduction 90°, external rotation.)",
    },
    {
      id: "axillary",
      name: "Axillary nerve",
      role: "C5-C6 branch of the posterior cord; passes through the quadrangular space with the posterior circumflex humeral artery and supplies deltoid and teres minor.",
      clinical: "Stretched in anterior dislocation and in proximal humeral fractures; palsy causes weak abduction and a numb patch over the lower deltoid.",
      highYield: "Always document deltoid power and sensation before and after reduction.",
      exam: "Which nerve is tested by the 'regimental badge' area? (Axillary.)",
    },
    {
      id: "gt",
      name: "Greater tuberosity",
      role: "Insertion of supraspinatus, infraspinatus and teres minor; a displaced fracture fragment (>5 mm) implies a rotator cuff tear.",
      clinical: "Often fractures with dislocation; needs fixation if displaced in a young patient.",
      highYield: "Greater tuberosity fracture with dislocation = check the cuff and consider fixation.",
      exam: "What displacement of a greater tuberosity fragment is an indication for surgery? (>5 mm.)",
    },
    {
      id: "acromion",
      name: "Coracoacromial arch",
      role: "Acromion, coracoacromial ligament and coracoid form the secondary restraint that stops superior escape of the head.",
      clinical: "In a massive chronic cuff tear the head migrates superiorly and the joint becomes a 'cuff tear arthropathy'.",
      highYield: "Superior migration of the head = massive rotator cuff tear.",
      exam: "Which structure resists superior dislocation of the humeral head? (Coracoacromial arch.)",
    },
  ],
  quiz: [
    { question: "What percentage of shoulder dislocations are anterior?", answer: "About 95% (subcoracoid)." },
    { question: "Which two lesions follow an anterior dislocation and predispose to recurrence?", answer: "The Bankart lesion (anteroinferior labrum) and the Hill-Sachs lesion (posterolateral head impaction)." },
    { question: "Which nerve is most commonly injured, and how do you test it?", answer: "The axillary nerve — test deltoid contraction and sensation over the lower deltoid." },
    { question: "Identify the structure that deepens the glenoid and is torn in a Bankart lesion.", answer: "The glenoid labrum.", nodeId: "labrum" },
    { question: "Identify the nerve that passes through the quadrangular space.", answer: "The axillary nerve.", nodeId: "axillary" },
  ],
};

// ── Physiology ──────────────────────────────────────────────

const ACTION_POTENTIAL: DiagramSpec = {
  id: "action-potential",
  title: "Action Potential — Ionic Basis",
  subtitle: "Neuron · resting −70 mV, threshold −55 mV, peak +30 mV",
  kind: "pathway",
  visualizationType: "physiology-simulation",
  summary:
    "Phase-by-phase action potential diagram: resting membrane potential set by the Na+/K+-ATPase and K+ leak, threshold at −55 mV, rapid Na+ influx upstroke, K+ efflux repolarisation, after-hyperpolarisation and the absolute and relative refractory periods, with the effect of hyperkalaemia, local anaesthetics and demyelination.",
  caption:
    "Phase diagram of membrane potential against time — a teaching schematic, not a recording from a patient.",
  objectives: [
    "Name the ion channel responsible for each phase of the action potential.",
    "Explain why the action potential is all-or-none and why it travels one way.",
    "Predict the effect of hyperkalaemia, local anaesthetics and demyelination on conduction.",
  ],
  nodes: [
    { id: "resting", label: "Resting potential", sub: "−70 mV · K+ leak", x: 130, y: 250, w: 180, h: 76, color: "#38BDF8" },
    { id: "threshold", label: "Threshold", sub: "−55 mV · Na+ channels open", x: 330, y: 210, w: 190, h: 76, color: "#FBBF24" },
    { id: "upstroke", label: "Depolarisation", sub: "voltage-gated Na+ influx", x: 540, y: 120, w: 200, h: 76, color: "#F87171" },
    { id: "peak", label: "Overshoot", sub: "+30 mV · Na+ inactivated", x: 760, y: 140, w: 180, h: 70, color: "#FB923C" },
    { id: "repolarise", label: "Repolarisation", sub: "K+ efflux", x: 760, y: 290, w: 180, h: 72, color: "#34D399" },
    { id: "hyperpol", label: "After-hyperpolarisation", sub: "slow K+ channels, −80 mV", x: 540, y: 380, w: 210, h: 74, color: "#818CF8" },
    { id: "refractory", label: "Refractory periods", sub: "absolute (Na+ inactivated) → relative", x: 310, y: 440, w: 230, h: 78, color: "#A78BFA" },
    { id: "pump", label: "Na+/K+-ATPase", sub: "3 Na+ out : 2 K+ in", x: 120, y: 430, w: 180, h: 74, color: "#2DD4BF" },
  ],
  edges: [
    { from: "resting", to: "threshold", label: "graded depolarisation" },
    { from: "threshold", to: "upstroke" },
    { from: "upstroke", to: "peak" },
    { from: "peak", to: "repolarise" },
    { from: "repolarise", to: "hyperpol" },
    { from: "hyperpol", to: "resting", label: "pump restores gradients", dashed: true },
    { from: "refractory", to: "threshold", label: "limits frequency", dashed: true },
    { from: "pump", to: "resting", dashed: true },
  ],
  stages: [
    {
      id: "resting-threshold",
      label: "1 · Resting potential to threshold",
      description:
        "The Na+/K+-ATPase keeps intracellular Na+ low and K+ high; resting permeability is dominated by K+ leak channels, giving about −70 mV. Excitatory input depolarises the membrane to −55 mV, where enough voltage-gated Na+ channels open to trigger a self-regenerating upstroke.",
      highlight: ["resting", "threshold", "pump"],
    },
    {
      id: "spike",
      label: "2 · Spike: Na+ in, K+ out",
      description:
        "Na+ channels open (m gates) and Na+ rushes in, reversing the membrane to about +30 mV; inactivation (h gates) then closes them. Delayed rectifier K+ channels open, K+ leaves and the membrane repolarises, overshooting briefly to −80 mV before the pump restores the gradients.",
      highlight: ["upstroke", "peak", "repolarise", "hyperpol"],
    },
    {
      id: "refractory",
      label: "3 · Refractory period and conduction",
      description:
        "During the absolute refractory period Na+ channels are inactivated, so a second stimulus cannot fire: this sets the maximum firing rate and makes the action potential travel one way. In the relative refractory period a stronger stimulus can fire. Local anaesthetics block Na+ channels; demyelination slows saltatory conduction; hyperkalaemia raises resting potential towards threshold and eventually inactivates Na+ channels.",
      highlight: ["refractory", "upstroke", "repolarise"],
    },
  ],
  parts: [
    {
      id: "resting",
      name: "Resting membrane potential",
      role: "Set mainly by K+ permeability through leak channels with the Na+/K+-ATPase maintaining gradients; the Nernst equation gives EK ≈ −90 mV and ENa ≈ +60 mV, so resting potential sits near −70 mV.",
      clinical: "Hyperkalaemia depolarises the resting membrane; hypokalaemia hyperpolarises it and causes weakness and ileus.",
      highYield: "Resting potential is a K+ diffusion potential; the pump is electrogenic (3 Na+ out : 2 K+ in).",
      exam: "Why is the resting potential closer to EK than to ENa? (Higher resting K+ permeability.)",
    },
    {
      id: "threshold",
      name: "Threshold and voltage-gated Na+ channels",
      role: "At threshold enough Na+ channels open to exceed the outward K+ current, producing a regenerative all-or-none upstroke.",
      clinical: "Local anaesthetics (lidocaine) bind the inactivated state of the Na+ channel and block conduction; tetrodotoxin blocks the pore.",
      highYield: "All-or-none: stimulus intensity is coded by frequency, not by spike amplitude.",
      exam: "What determines the all-or-none property of the action potential? (Regenerative Na+ channel opening.)",
    },
    {
      id: "repolarise",
      name: "Delayed rectifier K+ channels",
      role: "Open slowly during the plateau and drive repolarisation; their slow closure produces the after-hyperpolarisation.",
      clinical: "Class III antiarrhythmics (amiodarone) block K+ channels and prolong repolarisation and QT.",
      highYield: "K+ efflux repolarises; reduced K+ conductance prolongs the action potential and QT interval.",
      exam: "Which current is reduced in long QT syndrome? (Repolarising K+ current, especially IKr.)",
    },
    {
      id: "refractory",
      name: "Refractory periods",
      role: "Absolute refractory period = Na+ channels inactivated, no stimulus can fire; relative refractory period = some channels recovered, a supra-threshold stimulus can fire.",
      clinical: "Determines the maximum rate of firing and prevents tetanic contraction of cardiac muscle; re-entry arrhythmias need a short refractory period.",
      highYield: "Absolute refractory period sets the ceiling on action potential frequency.",
      exam: "Why can cardiac muscle not be tetanised? (Long absolute refractory period.)",
    },
    {
      id: "pump",
      name: "Na+/K+-ATPase",
      role: "Extrudes 3 Na+ for every 2 K+ imported, consuming one ATP; maintains the gradients that all excitable tissue depends on and contributes about −4 mV of electrogenicity.",
      clinical: "Digitalis inhibits the pump, raising intracellular Na+ and thereby intracellular Ca2+ via the Na+/Ca2+ exchanger (positive inotropy).",
      highYield: "Digoxin: Na+/K+-ATPase inhibition → ↑ intracellular Na+ → ↑ Ca2+ → increased contractility.",
      exam: "How does digoxin increase contractility? (Na+/K+-ATPase inhibition and Na+/Ca2+ exchange.)",
    },
  ],
  quiz: [
    { question: "Which channel carries the upstroke of a neuronal action potential?", answer: "Voltage-gated Na+ channels open at threshold and admit Na+." },
    { question: "What is the resting membrane potential of a typical neuron, and what sets it?", answer: "About −70 mV, set by K+ leak conductance with the Na+/K+-ATPase maintaining gradients." },
    { question: "Why does hyperkalaemia initially increase then decrease excitability?", answer: "Mild hyperkalaemia moves resting potential towards threshold (increased excitability); severe hyperkalaemia inactivates Na+ channels and depresses conduction." },
    { question: "Identify the phase in which Na+ channels are inactivated.", answer: "The absolute refractory period, during depolarisation and early repolarisation.", nodeId: "refractory" },
  ],
};

const RESPIRATORY: DiagramSpec = {
  id: "respiratory-physiology",
  title: "Respiratory Physiology — Ventilation, Diffusion & Transport",
  subtitle: "Alveolus to tissue · control of breathing",
  kind: "pathway",
  visualizationType: "physiology-simulation",
  summary:
    "Labelled diagram of gas exchange: alveolar ventilation and surfactant, diffusion across the alveolar-capillary membrane, oxygen carriage on haemoglobin with the dissociation curve and its shifts, CO2 transport as bicarbonate, and central and peripheral chemoreceptor control of breathing.",
  caption:
    "Functional diagram of gas exchange — a schematic of physiology, not a 3D lung model.",
  objectives: [
    "Relate alveolar ventilation to PaCO2 and dead space.",
    "Explain the shape of the oxyhaemoglobin dissociation curve and its physiological shifts.",
    "Distinguish central from peripheral chemoreceptor drive in chronic hypercapnia.",
  ],
  nodes: [
    { id: "alveolus", label: "Alveolus", sub: "surfactant · type II cells", x: 160, y: 180, w: 190, h: 84, shape: "pill", color: "#38BDF8" },
    { id: "membrane", label: "Alveolar-capillary membrane", sub: "0.5 µm thick", x: 390, y: 250, w: 220, h: 76, color: "#A78BFA" },
    { id: "capillary", label: "Pulmonary capillary", sub: "transit ~0.75 s", x: 620, y: 180, w: 190, h: 80, shape: "pill", color: "#F87171" },
    { id: "hb", label: "Haemoglobin", sub: "4 O2 · 1.34 mL/g", x: 830, y: 250, w: 180, h: 76, color: "#FB923C" },
    { id: "co2", label: "CO2 transport", sub: "70% bicarbonate", x: 620, y: 390, w: 190, h: 74, color: "#34D399" },
    { id: "medulla", label: "Medullary respiratory centre", sub: "central chemoreceptors · H+", x: 360, y: 470, w: 240, h: 82, color: "#FBBF24" },
    { id: "peripheral", label: "Carotid & aortic bodies", sub: "peripheral · PaO2 <60 mmHg", x: 120, y: 380, w: 200, h: 78, color: "#F472B6" },
    { id: "muscle", label: "Diaphragm & intercostals", sub: "phrenic C3-C5", x: 620, y: 520, w: 200, h: 66, color: "#94A3B8" },
  ],
  edges: [
    { from: "alveolus", to: "membrane", label: "O2 in" },
    { from: "membrane", to: "capillary", label: "diffusion" },
    { from: "capillary", to: "hb", label: "binding" },
    { from: "capillary", to: "co2", label: "CO2 out" },
    { from: "co2", to: "alveolus", label: "excretion", dashed: true },
    { from: "medulla", to: "muscle", label: "ventilation drive" },
    { from: "peripheral", to: "medulla", dashed: true },
    { from: "muscle", to: "alveolus", label: "breathing", dashed: true },
  ],
  stages: [
    {
      id: "ventilation",
      label: "1 · Ventilation and dead space",
      description:
        "Alveolar ventilation VA = (tidal volume − dead space) × respiratory rate. Anatomical dead space (~150 mL) plus alveolar dead space is the physiological dead space. PaCO2 is inversely proportional to alveolar ventilation, so halving ventilation doubles PaCO2.",
      highlight: ["alveolus", "muscle", "medulla"],
    },
    {
      id: "diffusion",
      label: "2 · Diffusion and the dissociation curve",
      description:
        "Fick's law: rate ∝ area × gradient / thickness. Surfactant from type II pneumocytes lowers surface tension and prevents alveolar collapse. Oxygen saturates in about 0.25 s of a 0.75 s capillary transit — a large reserve, lost in fibrosis and emphysema. The sigmoid curve shifts right with ↑CO2, ↑H+, ↑temperature and ↑2,3-BPG (Bohr effect), releasing O2 to tissues.",
      highlight: ["membrane", "capillary", "hb"],
    },
    {
      id: "control",
      label: "3 · Transport and control of breathing",
      description:
        "O2 is carried 98% on haemoglobin and CO2 mainly as bicarbonate (carbonic anhydrase), with carbaminohaemoglobin and dissolved fractions. Central chemoreceptors respond to CSF H+ (reflecting PaCO2); peripheral carotid bodies respond to PaO2 below ~60 mmHg. In chronic hypercapnia the hypoxic drive dominates, so uncontrolled oxygen can cause CO2 retention.",
      highlight: ["hb", "co2", "medulla", "peripheral"],
    },
  ],
  parts: [
    {
      id: "alveolus",
      name: "Alveolus and surfactant",
      role: "Type I pneumocytes form the gas-exchange surface; type II cells secrete dipalmitoyl phosphatidylcholine, reducing surface tension according to Laplace's law and preventing small alveoli from collapsing into large ones.",
      clinical: "Surfactant deficiency in prematurity causes respiratory distress syndrome; in adults, ARDS is non-cardiogenic pulmonary oedema with reduced compliance.",
      highYield: "Type II pneumocytes = surfactant; deficiency shifts the pressure-volume curve down and right.",
      exam: "Why does surfactant deficiency cause alveolar collapse? (Laplace: pressure ∝ tension/radius.)",
    },
    {
      id: "membrane",
      name: "Alveolar-capillary membrane",
      role: "Thin (0.5 µm) barrier of alveolar epithelium, fused basement membrane and capillary endothelium; diffusion depends on surface area, thickness and the partial-pressure gradient.",
      clinical: "Thickened in pulmonary fibrosis (impaired diffusion), lost in emphysema (reduced area); both lower DLCO.",
      highYield: "DLCO falls in fibrosis and emphysema; it is normal or raised in asthma and early heart failure.",
      exam: "Which diseases reduce diffusion capacity? (Fibrosis, emphysema, anaemia.)",
    },
    {
      id: "hb",
      name: "Oxyhaemoglobin dissociation curve",
      role: "Sigmoid because of cooperative binding; P50 ≈ 26-27 mmHg. Right shift (↑CO2, ↑H+, ↑temperature, ↑2,3-BPG) releases oxygen; left shift (↓CO2, alkalosis, hypothermia, fetal Hb, carboxyhaemoglobin) holds it.",
      clinical: "Carbon monoxide raises affinity and shifts the curve left, so tissue oxygenation falls despite a normal PaO2; pulse oximetry reads falsely normal.",
      highYield: "Bohr effect = right shift with acidosis/hypercapnia. Fetal Hb has higher affinity (left shift).",
      exam: "How does 2,3-BPG change oxygen affinity, and when does it rise?",
    },
    {
      id: "co2",
      name: "CO2 transport",
      role: "About 70% as bicarbonate after carbonic anhydrase in the red cell (chloride shift), 20-25% as carbaminohaemoglobin, 5-10% dissolved. CO2 is ~20 times more soluble than O2.",
      clinical: "In COPD, chronic CO2 retention is compensated by renal bicarbonate retention, giving a normal pH with high HCO3−.",
      highYield: "Carbonic anhydrase inhibitor acetazolamide causes bicarbonate diuresis and metabolic acidosis.",
      exam: "In what forms is CO2 carried in blood, and in what proportions?",
    },
    {
      id: "medulla",
      name: "Central chemoreceptors",
      role: "Ventral medulla receptors respond to H+ in the CSF, which reflects arterial CO2 because CO2 crosses the blood-brain barrier freely; the main driver of resting ventilation.",
      clinical: "Opioids depress the medullary centre; in chronic hypercapnia the central response is blunted by CSF bicarbonate buffering.",
      highYield: "Central chemoreceptors respond to CO2/H+, not to O2.",
      exam: "Why does CSF pH change faster than blood pH when PaCO2 rises?",
    },
    {
      id: "peripheral",
      name: "Carotid and aortic bodies",
      role: "Respond to a fall in PaO2 (below ~60 mmHg), and also to ↑CO2 and ↑H+; the carotid body is the more important.",
      clinical: "The hypoxic drive matters in COPD — uncontrolled high-flow oxygen can cause hypercapnia and narcosis.",
      highYield: "Hypoxic drive is peripheral; it becomes the main drive in chronic CO2 retainers.",
      exam: "Why is controlled oxygen (24-28%) used in acute exacerbation of COPD?",
    },
    {
      id: "muscle",
      name: "Diaphragm",
      role: "Main inspiratory muscle, innervated by the phrenic nerve (C3-C5); contraction increases vertical thoracic dimension. External intercostals raise the ribs.",
      clinical: "Phrenic palsy causes paradoxical diaphragmatic movement; a C3-C5 cord lesion causes respiratory failure.",
      highYield: "Phrenic nerve = C3, C4, C5 ('keeps the diaphragm alive').",
      exam: "Which nerve roots supply the diaphragm?",
    },
  ],
  quiz: [
    { question: "How does halving alveolar ventilation change PaCO2?", answer: "It approximately doubles PaCO2 (PaCO2 ∝ 1/VA)." },
    { question: "Which factors shift the oxygen dissociation curve to the right?", answer: "↑CO2, ↑H+ (acidosis), ↑temperature and ↑2,3-BPG." },
    { question: "What is the main resting drive to breathe, and where are those receptors?", answer: "Central chemoreceptors in the ventral medulla, sensing CSF H+ derived from arterial CO2." },
    { question: "Identify the cell type that secretes surfactant.", answer: "The type II pneumocyte.", nodeId: "alveolus" },
  ],
};

const GI_PHYSIOLOGY: DiagramSpec = {
  id: "gi-physiology",
  title: "GI Physiology — Secretion & Absorption",
  subtitle: "7-9 L of secretion reabsorbed along the gut",
  kind: "pathway",
  visualizationType: "physiology-simulation",
  summary:
    "Segment-by-segment diagram of gastrointestinal secretion and absorption from stomach to colon, with gastrin/acid/intrinsic factor, pancreatic bicarbonate and enzymes under secretin and CCK, bile salt recycling, jejunal and ileal absorption including vitamin B12 and the colon's water and sodium salvage.",
  caption: "Functional gut diagram — a flow schematic of secretion and absorption, not a 3D bowel model.",
  objectives: [
    "Name the hormone that drives each secretion and its stimulus.",
    "Locate absorption of iron, calcium, folate, B12 and bile salts.",
    "Explain why ileal resection causes diarrhoea and B12 deficiency.",
  ],
  nodes: [
    { id: "stomach", label: "Stomach", sub: "acid · intrinsic factor", x: 130, y: 150, w: 170, h: 84, color: "#F87171" },
    { id: "duodenum", label: "Duodenum", sub: "secretin · CCK", x: 350, y: 150, w: 180, h: 84, color: "#FBBF24" },
    { id: "pancreas", label: "Pancreas", sub: "HCO3− + proenzymes", x: 350, y: 320, w: 180, h: 80, color: "#FB923C" },
    { id: "liver", label: "Liver & biliary tree", sub: "bile salts · 0.5-1 L/day", x: 130, y: 320, w: 180, h: 80, color: "#34D399" },
    { id: "jejunum", label: "Jejunum", sub: "bulk absorption · Fe, folate, Ca2+", x: 570, y: 150, w: 190, h: 84, color: "#38BDF8" },
    { id: "ileum", label: "Ileum", sub: "B12 + bile salt recycling", x: 570, y: 320, w: 190, h: 84, color: "#818CF8" },
    { id: "colon", label: "Colon", sub: "water & Na+ salvage", x: 800, y: 240, w: 170, h: 84, color: "#A78BFA" },
  ],
  edges: [
    { from: "stomach", to: "duodenum", label: "chyme" },
    { from: "pancreas", to: "duodenum", label: "HCO3−, enzymes" },
    { from: "liver", to: "duodenum", label: "bile" },
    { from: "duodenum", to: "jejunum" },
    { from: "jejunum", to: "ileum" },
    { from: "ileum", to: "colon" },
    { from: "ileum", to: "liver", label: "enterohepatic circulation", dashed: true },
  ],
  stages: [
    {
      id: "upper",
      label: "1 · Stomach and duodenum",
      description:
        "Parietal cells secrete HCl (up to 150 mmol/L) and intrinsic factor under gastrin, histamine (H2) and acetylcholine (M3). Duodenal S cells release secretin in response to acid, driving pancreatic bicarbonate; I cells release CCK in response to fat and protein, driving enzyme secretion and gallbladder contraction.",
      highlight: ["stomach", "duodenum", "pancreas", "liver"],
    },
    {
      id: "small-bowel",
      label: "2 · Small bowel absorption",
      description:
        "About 7-9 L of fluid enters the gut daily and the small bowel absorbs most of it. Jejunum: glucose and amino acids (SGLT1, PepT1), iron, folate and calcium. Ileum: vitamin B12 with intrinsic factor via cubilin, and bile salts via the apical sodium-dependent bile acid transporter for enterohepatic recycling.",
      highlight: ["jejunum", "ileum", "liver"],
    },
    {
      id: "colon",
      label: "3 · Colon and consequences of resection",
      description:
        "The colon absorbs 1-2 L of water and salvages sodium (ENaC, aldosterone) and short-chain fatty acids, producing formed stool. Ileal resection removes the bile-salt and B12 absorptive surface: bile salts escape into the colon and stimulate secretion (cholerheic diarrhoea), and B12 deficiency develops.",
      highlight: ["colon", "ileum"],
    },
  ],
  parts: [
    {
      id: "stomach",
      name: "Stomach — acid and intrinsic factor",
      role: "Parietal cells secrete HCl via H+/K+-ATPase and intrinsic factor; chief cells secrete pepsinogen; G cells secrete gastrin; D cells secrete somatostatin. Acid denatures protein and activates pepsin.",
      clinical: "PPIs irreversibly inhibit H+/K+-ATPase; pernicious anaemia follows loss of intrinsic factor; gastrinoma causes refractory ulcers.",
      highYield: "Intrinsic factor is essential for B12 absorption in the terminal ileum; its loss causes macrocytic anaemia with neurological signs.",
      exam: "Which cells secrete intrinsic factor, and where is it used?",
    },
    {
      id: "pancreas",
      name: "Exocrine pancreas",
      role: "Acinar cells secrete trypsinogen, chymotrypsinogen, procarboxypeptidase, amylase, lipase and colipase; ductal cells secrete bicarbonate under secretin. Trypsinogen is activated by enterokinase.",
      clinical: "Acute pancreatitis releases lipase and amylase; chronic pancreatitis causes steatorrhoea and diabetes.",
      highYield: "Secretin → bicarbonate; CCK → enzymes and gallbladder contraction.",
      exam: "Which enzyme activates trypsinogen? (Enterokinase/enteropeptidase.)",
    },
    {
      id: "jejunum",
      name: "Jejunum",
      role: "Main absorptive surface with villi and brush border; absorbs glucose/galactose (SGLT1), amino acids and dipeptides, iron (DMT1 after reduction), folate and calcium (calbindin, vitamin D dependent).",
      clinical: "Coeliac disease flattens jejunal villi and causes malabsorption of iron and folate first.",
      highYield: "Iron is absorbed in the duodenum and jejunum; B12 only in the terminal ileum.",
      exam: "Where is iron absorbed, and what enhances it? (Duodenum; ascorbic acid and meat.)",
    },
    {
      id: "ileum",
      name: "Terminal ileum",
      role: "Absorbs vitamin B12–intrinsic factor complex and recycles bile salts; has tight junctions and a high density of Peyer's patches.",
      clinical: "Crohn's disease and ileal resection cause B12 deficiency and bile-salt diarrhoea; bacterial overgrowth deconjugates bile salts.",
      highYield: "B12 deficiency after ileal resection takes years to develop because of hepatic stores (~2-5 years).",
      exam: "Why does ileal resection cause diarrhoea? (Bile salts escape into the colon.)",
    },
    {
      id: "colon",
      name: "Colon",
      role: "Absorbs water, sodium and short-chain fatty acids, and secretes potassium and bicarbonate; houses the microbiome that ferments fibre.",
      clinical: "Ulcerative colitis causes bloody diarrhoea; villous adenoma causes potassium-rich mucus diarrhoea and hypokalaemia.",
      highYield: "Colon absorbs ~1-2 L/day; loss of colonic absorption in short bowel causes high-output diarrhoea.",
      exam: "Which electrolyte disturbance follows a villous adenoma of the rectum? (Hypokalaemia.)",
    },
    {
      id: "liver",
      name: "Biliary secretion",
      role: "Hepatocytes secrete bile salts, bilirubin, cholesterol and lecithin; bile salts emulsify fat and form micelles. About 95% are reabsorbed in the terminal ileum (enterohepatic circulation).",
      clinical: "Gallstone formation follows cholesterol supersaturation or impaired gallbladder emptying; ileal resection interrupts the circulation and causes fat malabsorption.",
      highYield: "Bile salt pool recycles 6-10 times a day; terminal ileum is the site of absorption.",
      exam: "What is the enterohepatic circulation, and where is it interrupted?",
    },
  ],
  quiz: [
    { question: "Which hormone stimulates pancreatic bicarbonate secretion?", answer: "Secretin, released by duodenal S cells in response to acid." },
    { question: "Where are vitamin B12 and bile salts absorbed?", answer: "The terminal ileum." },
    { question: "What is the consequence of extensive ileal resection?", answer: "Bile-salt diarrhoea and vitamin B12 deficiency (with fat malabsorption)." },
    { question: "Identify the organ that secretes intrinsic factor.", answer: "The stomach (parietal cells).", nodeId: "stomach" },
  ],
};

const ENDOCRINE: DiagramSpec = {
  id: "endocrine-axes",
  title: "Endocrine Axes — Hypothalamus to Target",
  subtitle: "Negative feedback and primary vs secondary failure",
  kind: "pathway",
  visualizationType: "physiology-simulation",
  summary:
    "Diagram of the hypothalamic-pituitary axes: TRH-TSH-thyroid, CRH-ACTH-adrenal cortex, GnRH-LH/FSH-gonad and GH-IGF-1, plus posterior pituitary ADH and oxytocin, with negative feedback loops and the laboratory pattern that separates primary from secondary and tertiary endocrine failure.",
  caption: "Endocrine axis diagram — a feedback schematic, not a 3D gland model.",
  objectives: [
    "Trace each axis from hypothalamus to target and name its releasing and stimulating hormones.",
    "Use feedback to predict whether a failure is primary, secondary or tertiary.",
    "Separate anterior from posterior pituitary hormones and their clinical deficits.",
  ],
  nodes: [
    { id: "hypothalamus", label: "Hypothalamus", sub: "TRH · CRH · GnRH · GHRH", x: 140, y: 250, w: 200, h: 92, color: "#F472B6" },
    { id: "anterior", label: "Anterior pituitary", sub: "TSH · ACTH · LH/FSH · GH", x: 380, y: 160, w: 210, h: 92, color: "#38BDF8" },
    { id: "posterior", label: "Posterior pituitary", sub: "ADH · oxytocin", x: 380, y: 400, w: 200, h: 84, color: "#818CF8" },
    { id: "thyroid", label: "Thyroid", sub: "T4 → T3", x: 660, y: 80, w: 170, h: 74, color: "#FBBF24" },
    { id: "adrenal", label: "Adrenal cortex", sub: "cortisol · aldosterone", x: 660, y: 190, w: 180, h: 78, color: "#FB923C" },
    { id: "gonad", label: "Gonads", sub: "sex steroids · gametes", x: 660, y: 310, w: 170, h: 74, color: "#A78BFA" },
    { id: "gh", label: "Liver / tissues", sub: "IGF-1 · growth", x: 660, y: 420, w: 170, h: 74, color: "#34D399" },
    { id: "kidney", label: "Kidney", sub: "aquaporin-2 · water retention", x: 660, y: 520, w: 180, h: 66, color: "#2DD4BF" },
  ],
  edges: [
    { from: "hypothalamus", to: "anterior", label: "releasing hormones" },
    { from: "anterior", to: "thyroid", label: "TSH" },
    { from: "anterior", to: "adrenal", label: "ACTH" },
    { from: "anterior", to: "gonad", label: "LH / FSH" },
    { from: "anterior", to: "gh", label: "GH" },
    { from: "hypothalamus", to: "posterior", label: "axonal transport" },
    { from: "posterior", to: "kidney", label: "ADH" },
    { from: "thyroid", to: "hypothalamus", label: "negative feedback", dashed: true },
    { from: "adrenal", to: "hypothalamus", label: "negative feedback", dashed: true },
    { from: "gonad", to: "hypothalamus", label: "negative feedback", dashed: true },
    { from: "gh", to: "anterior", label: "IGF-1 feedback", dashed: true },
  ],
  stages: [
    {
      id: "axes",
      label: "1 · The four anterior axes",
      description:
        "Hypothalamic releasing hormones reach the anterior pituitary through the hypophyseal portal system. TRH → TSH → T4/T3; CRH → ACTH → cortisol; GnRH → LH/FSH → sex steroids and gametes; GHRH → GH → IGF-1 from the liver. Prolactin is the exception: it is under tonic dopamine inhibition.",
      highlight: ["hypothalamus", "anterior", "thyroid", "adrenal", "gonad", "gh"],
    },
    {
      id: "feedback",
      label: "2 · Feedback and laboratory patterns",
      description:
        "Target hormones feed back negatively on the hypothalamus and pituitary. Primary failure: target hormone low with stimulating hormone high (e.g. primary hypothyroidism → low T4, high TSH). Secondary failure: both low (pituitary). Tertiary: both low with a failed stimulation test. The same logic localises Cushing syndrome and hypogonadism.",
      highlight: ["hypothalamus", "anterior", "thyroid", "adrenal"],
    },
    {
      id: "posterior",
      label: "3 · Posterior pituitary",
      description:
        "ADH and oxytocin are synthesised in the supraoptic and paraventricular nuclei and transported axonally. ADH acts on V2 receptors in the collecting duct (aquaporin-2) to concentrate urine; oxytocin drives uterine contraction and milk ejection. Diabetes insipidus is a failure of ADH secretion (cranial) or action (nephrogenic).",
      highlight: ["posterior", "kidney", "hypothalamus"],
    },
  ],
  parts: [
    {
      id: "hypothalamus",
      name: "Hypothalamus",
      role: "Integrates neural and endocrine signals; secretes releasing and inhibiting hormones into the hypophyseal portal circulation and synthesises ADH and oxytocin.",
      clinical: "Hypothalamic lesions cause panhypopituitarism with diabetes insipidus and disturbed thirst and temperature regulation.",
      highYield: "Prolactin is inhibited by dopamine; stalk compression causes hyperprolactinaemia by removing that inhibition.",
      exam: "Why does a pituitary stalk lesion raise prolactin while lowering other pituitary hormones?",
    },
    {
      id: "anterior",
      name: "Anterior pituitary",
      role: "Adenohypophysis; secretes TSH, ACTH, LH, FSH, GH and prolactin from five cell types under hypothalamic control.",
      clinical: "Pituitary adenoma causes bitemporal hemianopia, hypopituitarism and hyperprolactinaemia; Sheehan syndrome follows postpartum haemorrhage.",
      highYield: "TSH, ACTH, LH, FSH and GH are trophic; prolactin is under tonic inhibition.",
      exam: "Which visual field defect does a pituitary adenoma cause? (Bitemporal hemianopia.)",
    },
    {
      id: "thyroid",
      name: "Thyroid axis",
      role: "TSH stimulates iodine uptake (NIS), thyroglobulin synthesis and T4/T3 release; T4 is converted to the active T3 by deiodinase in peripheral tissues. Thyroid hormones increase basal metabolic rate and sensitise beta-adrenergic receptors.",
      clinical: "Graves disease (TSH-receptor antibodies) causes hyperthyroidism; Hashimoto thyroiditis causes hypothyroidism with high TSH.",
      highYield: "Primary hypothyroidism: ↓T4, ↑TSH. Secondary: ↓T4, ↓TSH.",
      exam: "Which antibody is diagnostic of Graves disease? (TSH-receptor antibody.)",
    },
    {
      id: "adrenal",
      name: "Adrenal cortex",
      role: "Zona glomerulosa → aldosterone (renin-angiotensin), fasciculata → cortisol (ACTH), reticularis → androgens. Cortisol raises glucose, suppresses immunity and maintains vascular tone.",
      clinical: "Cushing syndrome loses diurnal variation and fails dexamethasone suppression; Addison disease causes hyperpigmentation (high ACTH) and hyperkalaemia.",
      highYield: "Aldosterone is regulated by renin, not ACTH; cortisol is regulated by ACTH.",
      exam: "Why does primary adrenal insufficiency cause hyperpigmentation but secondary does not?",
    },
    {
      id: "posterior",
      name: "Posterior pituitary",
      role: "Neurohypophysis; stores and releases ADH (V2 → aquaporin-2; V1 → vasoconstriction) and oxytocin.",
      clinical: "Cranial diabetes insipidus causes dilute polyuria corrected by desmopressin; SIADH causes concentrated urine and hyponatraemia.",
      highYield: "ADH acts on V2 receptors via cAMP; desmopressin is a V2-selective analogue.",
      exam: "How do you distinguish cranial from nephrogenic diabetes insipidus? (Water deprivation and desmopressin test.)",
    },
    {
      id: "gonad",
      name: "Gonadal axis",
      role: "LH drives Leydig-cell testosterone and ovulation; FSH drives spermatogenesis and follicular growth. Sex steroids feed back negatively (and positively at mid-cycle for LH surge).",
      clinical: "Klinefelter syndrome: small testes, gynaecomastia, high FSH/LH with low testosterone (hypergonadotropic hypogonadism).",
      highYield: "Primary gonadal failure → high LH/FSH; secondary → low.",
      exam: "What hormone pattern does Klinefelter syndrome show?",
    },
    {
      id: "gh",
      name: "Growth hormone and IGF-1",
      role: "GH is pulsatile and acts directly and through hepatic IGF-1; it raises glucose and mobilises fat, and promotes linear growth.",
      clinical: "Excess before epiphyseal fusion → gigantism; after → acromegaly. Deficiency in childhood → short stature; adults → increased fat mass.",
      highYield: "Acromegaly is diagnosed with an oral glucose tolerance test (GH fails to suppress); IGF-1 is the screening test.",
      exam: "Why does glucose suppress GH in normal people but not in acromegaly?",
    },
  ],
  quiz: [
    { question: "Which pituitary hormone is under tonic inhibition by dopamine?", answer: "Prolactin." },
    { question: "Low T4 with a high TSH indicates what?", answer: "Primary hypothyroidism." },
    { question: "Which hormone increases water permeability of the collecting duct, and through which receptor?", answer: "ADH (vasopressin) through the V2 receptor → cAMP → aquaporin-2." },
    { question: "Identify the gland that secretes cortisol under ACTH control.", answer: "The adrenal cortex (zona fasciculata).", nodeId: "adrenal" },
  ],
};

const NEURO: DiagramSpec = {
  id: "synaptic-transmission",
  title: "Synaptic Transmission",
  subtitle: "Chemical synapse · excitation and inhibition",
  kind: "mechanism",
  visualizationType: "physiology-simulation",
  summary:
    "Labelled chemical synapse: action potential arrival, voltage-gated Ca2+ entry, vesicle fusion via SNARE proteins, neurotransmitter release into the cleft, binding to ionotropic receptors producing EPSPs or IPSPs, and termination by reuptake, diffusion or enzymatic breakdown such as acetylcholinesterase.",
  caption: "Mechanism diagram of a chemical synapse — a schematic, not an electron micrograph.",
  objectives: [
    "Sequence the steps from presynaptic depolarisation to postsynaptic potential.",
    "Distinguish EPSP from IPSP and explain spatial and temporal summation.",
    "Relate drugs and toxins to their synaptic target.",
  ],
  nodes: [
    { id: "terminal", label: "Presynaptic terminal", sub: "action potential arrives", x: 150, y: 200, w: 200, h: 92, color: "#38BDF8" },
    { id: "calcium", label: "Voltage-gated Ca2+ channels", sub: "N-type · Ca2+ influx", x: 160, y: 380, w: 220, h: 80, color: "#FBBF24" },
    { id: "vesicle", label: "Synaptic vesicles", sub: "SNARE fusion · exocytosis", x: 400, y: 160, w: 200, h: 84, color: "#A78BFA" },
    { id: "cleft", label: "Synaptic cleft", sub: "20-30 nm", x: 400, y: 330, w: 190, h: 76, color: "#94A3B8" },
    { id: "receptor", label: "Postsynaptic receptors", sub: "ionotropic · EPSP / IPSP", x: 650, y: 220, w: 210, h: 92, color: "#F472B6" },
    { id: "summation", label: "Summation at the axon hillock", sub: "spatial + temporal", x: 840, y: 380, w: 210, h: 84, color: "#34D399" },
    { id: "ache", label: "Acetylcholinesterase", sub: "terminates ACh action", x: 650, y: 470, w: 200, h: 76, color: "#FB923C" },
  ],
  edges: [
    { from: "terminal", to: "calcium", label: "depolarisation" },
    { from: "calcium", to: "vesicle", label: "Ca2+ triggers fusion" },
    { from: "vesicle", to: "cleft", label: "exocytosis" },
    { from: "cleft", to: "receptor", label: "binding" },
    { from: "receptor", to: "summation", label: "graded potentials" },
    { from: "cleft", to: "ache", label: "breakdown", dashed: true },
    { from: "receptor", to: "terminal", label: "presynaptic modulation", dashed: true },
  ],
  stages: [
    {
      id: "release",
      label: "1 · Ca2+-dependent release",
      description:
        "An action potential invades the terminal and opens voltage-gated Ca2+ channels. Ca2+ binds synaptotagmin, displacing it from the SNARE complex (syntaxin, SNAP-25, synaptobrevin) so vesicles fuse and release transmitter. Tetanus and botulinum toxins cleave SNARE proteins and block release.",
      highlight: ["terminal", "calcium", "vesicle"],
    },
    {
      id: "reception",
      label: "2 · Receptor action and summation",
      description:
        "Ionotropic receptors open channels: nicotinic ACh and AMPA/kainate receptors admit Na+ (EPSP), GABA-A admits Cl− (IPSP). Graded potentials decay with distance and sum spatially and temporally at the axon hillock; if threshold is reached an action potential fires.",
      highlight: ["cleft", "receptor", "summation"],
    },
    {
      id: "termination",
      label: "3 · Termination and pharmacology",
      description:
        "Transmission ends by reuptake (monoamines, GABA), diffusion, or enzymatic breakdown (acetylcholinesterase). Organophosphates inhibit AChE → cholinergic crisis; neostigmine reverses non-depolarising blockade; SSRIs block serotonin reuptake; benzodiazepines enhance GABA-A frequency.",
      highlight: ["ache", "cleft", "receptor"],
    },
  ],
  parts: [
    {
      id: "terminal",
      name: "Presynaptic terminal",
      role: "Contains vesicles, mitochondria and active zones; depolarisation opens Ca2+ channels and triggers exocytosis in under a millisecond.",
      clinical: "Lambert-Eaton syndrome has antibodies against presynaptic P/Q-type Ca2+ channels, giving proximal weakness that improves with use.",
      highYield: "Ca2+ entry, not the action potential itself, is the trigger for transmitter release.",
      exam: "Why does hypocalcaemia reduce transmitter release?",
    },
    {
      id: "vesicle",
      name: "Synaptic vesicles and SNARE proteins",
      role: "Packaged transmitter is released by Ca2+-triggered fusion of v-SNARE (synaptobrevin) with t-SNAREs (syntaxin, SNAP-25).",
      clinical: "Botulinum toxin cleaves SNAP-25/synaptobrevin (flaccid paralysis); tetanospasmin cleaves synaptobrevin in inhibitory interneurons (spastic paralysis).",
      highYield: "Botulinum = blocks ACh release; tetanus = blocks glycine/GABA release.",
      exam: "Which toxin causes spastic paralysis, and by what mechanism?",
    },
    {
      id: "receptor",
      name: "Postsynaptic receptors",
      role: "Ionotropic receptors produce fast EPSPs/IPSPs; metabotropic G-protein-coupled receptors produce slower, longer effects via second messengers.",
      clinical: "Myasthenia gravis has antibodies to the nicotinic ACh receptor, causing fatigable weakness; curare competitively blocks the same receptor.",
      highYield: "NMDA receptors require both glutamate and depolarisation (Mg2+ block removed) — the basis of long-term potentiation.",
      exam: "What is the defect in myasthenia gravis? (Antibodies against the postsynaptic nicotinic ACh receptor.)",
    },
    {
      id: "cleft",
      name: "Synaptic cleft",
      role: "20-30 nm gap; transmitter concentration here determines receptor occupancy and is shaped by reuptake transporters and diffusion.",
      clinical: "SSRIs and tricyclics block serotonin/noradrenaline reuptake; cocaine blocks dopamine reuptake.",
      highYield: "Reuptake inhibition increases cleft transmitter concentration and prolongs signalling.",
      exam: "Which transporter does cocaine block? (Dopamine transporter.)",
    },
    {
      id: "ache",
      name: "Acetylcholinesterase",
      role: "Hydrolyses acetylcholine into choline and acetate at the motor end plate and autonomic synapses.",
      clinical: "Organophosphate poisoning causes SLUDGE and bronchorrhoea through AChE inhibition; treat with atropine and pralidoxime.",
      highYield: "AChE inhibitors raise ACh at muscarinic and nicotinic synapses; atropine blocks the muscarinic effects.",
      exam: "Why does pralidoxime work only before 'ageing' of the phosphorylated enzyme?",
    },
    {
      id: "summation",
      name: "Axonal integration",
      role: "Graded potentials spread electrotonically to the axon hillock, where voltage-gated Na+ channels have the lowest threshold; summation decides whether an action potential fires.",
      clinical: "Demyelination slows conduction and impairs temporal summation (Uhthoff phenomenon in multiple sclerosis).",
      highYield: "EPSPs depolarise, IPSPs hyperpolarise; the axon hillock integrates both.",
      exam: "Where is the trigger zone of a neuron, and why there?",
    },
  ],
  quiz: [
    { question: "What ion triggers neurotransmitter release, and through which channels?", answer: "Ca2+, through voltage-gated N-type Ca2+ channels." },
    { question: "Which receptor produces the fast EPSP at the neuromuscular junction?", answer: "The nicotinic acetylcholine receptor (a non-selective cation channel)." },
    { question: "How does botulinum toxin cause paralysis?", answer: "It cleaves SNARE proteins and prevents ACh vesicle fusion and release." },
    { question: "Identify the enzyme that terminates acetylcholine signalling.", answer: "Acetylcholinesterase.", nodeId: "ache" },
  ],
};

const BLOOD: DiagramSpec = {
  id: "haemopoiesis",
  title: "Haemopoiesis — Stem Cell to Formed Elements",
  subtitle: "Haematopoietic hierarchy and its growth factors",
  kind: "pathway",
  visualizationType: "physiology-simulation",
  summary:
    "Haematopoietic tree from the pluripotent stem cell through common myeloid and lymphoid progenitors to erythrocytes, platelets, granulocytes, monocytes and lymphocytes, with the growth factors that drive each lineage, erythropoietin control and the sites of haemopoiesis through life.",
  caption: "Lineage diagram of haemopoiesis — a differentiation schematic, not a bone marrow smear.",
  objectives: [
    "Trace each formed element back to its committed progenitor and growth factor.",
    "Explain erythropoietin control and the marrow response to anaemia.",
    "Relate a marrow failure or lineage block to its peripheral blood picture.",
  ],
  nodes: [
    { id: "hsc", label: "Haematopoietic stem cell", sub: "self-renewal · CD34+", x: 150, y: 260, w: 210, h: 90, color: "#A78BFA" },
    { id: "myeloid", label: "Common myeloid progenitor", sub: "CMP", x: 400, y: 150, w: 210, h: 84, color: "#38BDF8" },
    { id: "lymphoid", label: "Common lymphoid progenitor", sub: "CLP", x: 400, y: 400, w: 210, h: 84, color: "#34D399" },
    { id: "erythroid", label: "Erythroid lineage", sub: "EPO → reticulocyte", x: 660, y: 70, w: 180, h: 76, color: "#F87171" },
    { id: "megakaryo", label: "Megakaryocyte", sub: "TPO → platelets", x: 660, y: 180, w: 180, h: 76, color: "#FB923C" },
    { id: "granulo", label: "Granulocyte / monocyte", sub: "G-CSF, GM-CSF", x: 660, y: 290, w: 190, h: 76, color: "#FBBF24" },
    { id: "tcell", label: "T lymphocytes", sub: "thymic selection", x: 660, y: 430, w: 180, h: 76, color: "#2DD4BF" },
    { id: "bcell", label: "B lymphocytes", sub: "→ plasma cells", x: 660, y: 530, w: 180, h: 66, color: "#60A5FA" },
    { id: "epo", label: "Kidney", sub: "hypoxia → erythropoietin", x: 150, y: 450, w: 180, h: 80, color: "#F472B6" },
  ],
  edges: [
    { from: "hsc", to: "myeloid" },
    { from: "hsc", to: "lymphoid" },
    { from: "myeloid", to: "erythroid" },
    { from: "myeloid", to: "megakaryo" },
    { from: "myeloid", to: "granulo" },
    { from: "lymphoid", to: "tcell" },
    { from: "lymphoid", to: "bcell" },
    { from: "epo", to: "erythroid", label: "EPO", dashed: true },
  ],
  stages: [
    {
      id: "hierarchy",
      label: "1 · The hierarchy",
      description:
        "Pluripotent stem cells give rise to common myeloid and lymphoid progenitors. The myeloid progenitor yields erythrocytes, megakaryocytes, granulocytes and monocytes; the lymphoid progenitor yields T cells (matured in thymus), B cells and NK cells. Committed progenitors respond to lineage-specific growth factors.",
      highlight: ["hsc", "myeloid", "lymphoid"],
    },
    {
      id: "growth-factors",
      label: "2 · Growth factors",
      description:
        "Erythropoietin (kidney, 90%) drives erythropoiesis; thrombopoietin (liver) drives platelet production; G-CSF and GM-CSF drive granulopoiesis; IL-3, IL-5 and SCF support early progenitors. Each acts on a committed progenitor, not on the stem cell.",
      highlight: ["erythroid", "megakaryo", "granulo", "epo"],
    },
    {
      id: "sites",
      label: "3 · Sites through life and the marrow response",
      description:
        "Haemopoiesis starts in the yolk sac, moves to liver and spleen in fetal life, and to marrow after birth; in adults it is confined to axial skeleton. Anaemia triggers renal EPO, expanding erythroid precursors and shifting the reticulocyte count up within 3-5 days. Marrow failure (aplasia, infiltration) gives pancytopenia with a low reticulocyte count.",
      highlight: ["hsc", "erythroid", "epo"],
    },
  ],
  parts: [
    {
      id: "hsc",
      name: "Haematopoietic stem cell",
      role: "Multipotent, self-renewing CD34+ cell in the marrow niche; gives rise to all blood lineages throughout life.",
      clinical: "Aplastic anaemia destroys stem cells and causes pancytopenia; stem cell transplant restores the compartment.",
      highYield: "Marrow failure = pancytopenia with low reticulocytes; haemolysis = anaemia with high reticulocytes.",
      exam: "What peripheral blood pattern distinguishes marrow failure from peripheral destruction?",
    },
    {
      id: "erythroid",
      name: "Erythropoiesis",
      role: "EPO-driven maturation from proerythroblast to reticulocyte over ~7 days; requires iron, B12 and folate for haem and DNA synthesis.",
      clinical: "Chronic kidney disease causes EPO deficiency; iron, B12 and folate deficiency cause ineffective erythropoiesis with macrocytic or microcytic anaemia.",
      highYield: "Reticulocyte count is the marrow's answer: high in haemolysis, low in deficiency or marrow failure.",
      exam: "Which organ produces most erythropoietin? (Kidney, peritubular interstitial cells.)",
    },
    {
      id: "megakaryo",
      name: "Megakaryocyte and platelets",
      role: "Endomitotic giant cell in the marrow that sheds 1,000-3,000 platelets; thrombopoietin from the liver drives its maturation.",
      clinical: "Immune thrombocytopenia destroys platelets; heparin-induced thrombocytopenia causes thrombosis rather than bleeding.",
      highYield: "Platelet lifespan 7-10 days; normal count 150-400 × 10⁹/L.",
      exam: "Which growth factor drives platelet production? (Thrombopoietin.)",
    },
    {
      id: "granulo",
      name: "Granulocytes and monocytes",
      role: "Neutrophils are the first responders to bacterial infection; monocytes become tissue macrophages. G-CSF and GM-CSF drive production.",
      clinical: "Agranulocytosis causes life-threatening bacterial sepsis; neutrophilia with left shift suggests bacterial infection.",
      highYield: "Neutrophil half-life in blood is only 6-8 hours; the marrow reserve is the source of the left shift.",
      exam: "What does a left shift on the blood film indicate?",
    },
    {
      id: "epo",
      name: "Erythropoietin",
      role: "Glycoprotein hormone from renal peritubular interstitial cells in response to tissue hypoxia (HIF pathway); stimulates erythroid progenitors and reticulocyte release.",
      clinical: "CKD causes EPO deficiency anaemia corrected by ESA therapy; polycythaemia in renal cell carcinoma is a paraneoplastic EPO excess.",
      highYield: "EPO is produced in the kidney; hypoxia is sensed through HIF-2α.",
      exam: "Why does anaemia of CKD respond to erythropoietin but not to iron alone?",
    },
    {
      id: "tcell",
      name: "T lymphocytes",
      role: "Mature in the thymus through positive and negative selection; CD4 helper and CD8 cytotoxic subsets coordinate cellular immunity.",
      clinical: "HIV destroys CD4 cells; DiGeorge syndrome has thymic aplasia with low T cells and hypocalcaemia.",
      highYield: "CD4 = MHC II helper; CD8 = MHC I cytotoxic.",
      exam: "Which MHC class presents to CD8 T cells? (MHC I.)",
    },
    {
      id: "bcell",
      name: "B lymphocytes",
      role: "Mature in marrow, become plasma cells secreting immunoglobulin and memory cells; require T-cell help for most protein antigens.",
      clinical: "Bruton agammaglobulinaemia (BTK) causes absent B cells and recurrent pyogenic infection; myeloma is a malignant plasma cell clone.",
      highYield: "Plasma cell = antibody factory; myeloma produces a monoclonal band with immune paresis.",
      exam: "Which cell type secretes immunoglobulin? (Plasma cell.)",
    },
  ],
  quiz: [
    { question: "Which growth factor drives erythropoiesis, and where is it made?", answer: "Erythropoietin, made mainly by peritubular interstitial cells of the kidney." },
    { question: "Which cells are the first responders to bacterial infection?", answer: "Neutrophils." },
    { question: "What does a high reticulocyte count in anaemia indicate?", answer: "Increased marrow output — haemolysis or blood loss rather than a production defect." },
    { question: "Identify the progenitor that gives rise to platelets.", answer: "The megakaryocyte, from the common myeloid progenitor.", nodeId: "megakaryo" },
  ],
};

const MUSCLE: DiagramSpec = {
  id: "sarcomere-contraction",
  title: "Muscle Contraction — Sarcomere & Cross-Bridge Cycle",
  subtitle: "Sliding filament mechanism · excitation-contraction coupling",
  kind: "mechanism",
  visualizationType: "physiology-simulation",
  summary:
    "Labelled sarcomere and excitation-contraction coupling diagram: neuromuscular junction, T-tubule, sarcoplasmic reticulum Ca2+ release, troponin-tropomyosin shift, cross-bridge cycling with ATP, and relaxation by SERCA. Explains the length-tension relationship and the difference between isotonic and isometric contraction.",
  caption: "Mechanism diagram of the sarcomere — a schematic of the sliding filament model, not a 3D muscle model.",
  objectives: [
    "Describe the bands of the sarcomere and what changes during contraction.",
    "Sequence excitation-contraction coupling from motor end plate to cross-bridge.",
    "Explain rigor, tetany and the length-tension relationship.",
  ],
  nodes: [
    { id: "nmj", label: "Neuromuscular junction", sub: "ACh → nicotinic receptor", x: 130, y: 160, w: 200, h: 84, color: "#F472B6" },
    { id: "tubule", label: "T-tubule", sub: "surface invagination", x: 130, y: 340, w: 180, h: 76, color: "#38BDF8" },
    { id: "sr", label: "Sarcoplasmic reticulum", sub: "Ca2+ release · SERCA reuptake", x: 360, y: 380, w: 220, h: 80, color: "#34D399" },
    { id: "troponin", label: "Troponin C & tropomyosin", sub: "Ca2+ removes the block", x: 360, y: 160, w: 220, h: 84, color: "#FBBF24" },
    { id: "actin", label: "Actin thin filament", sub: "I band", x: 620, y: 110, w: 180, h: 74, color: "#60A5FA" },
    { id: "myosin", label: "Myosin thick filament", sub: "A band · cross-bridges", x: 620, y: 250, w: 200, h: 80, color: "#F87171" },
    { id: "cycle", label: "Cross-bridge cycle", sub: "attach → power stroke → detach (ATP)", x: 620, y: 400, w: 220, h: 84, color: "#A78BFA" },
    { id: "atp", label: "ATP", sub: "detachment + Ca2+ pumping", x: 400, y: 530, w: 170, h: 62, color: "#FB923C" },
  ],
  edges: [
    { from: "nmj", to: "tubule", label: "action potential" },
    { from: "tubule", to: "sr", label: "DHPR → ryanodine receptor" },
    { from: "sr", to: "troponin", label: "Ca2+ release" },
    { from: "troponin", to: "myosin", label: "binding sites exposed" },
    { from: "myosin", to: "actin", label: "power stroke" },
    { from: "actin", to: "cycle" },
    { from: "cycle", to: "atp", label: "ATP hydrolysis", dashed: true },
    { from: "atp", to: "sr", label: "SERCA reuptake", dashed: true },
  ],
  stages: [
    {
      id: "excitation",
      label: "1 · Excitation",
      description:
        "A motor neuron action potential releases ACh at the end plate; nicotinic receptors depolarise the sarcolemma. The action potential travels down T-tubules and activates dihydropyridine receptors, which open ryanodine receptors (RYR1) and release Ca2+ from the sarcoplasmic reticulum.",
      highlight: ["nmj", "tubule", "sr"],
    },
    {
      id: "contraction",
      label: "2 · Contraction",
      description:
        "Ca2+ binds troponin C, tropomyosin rolls away and exposes actin's myosin-binding sites. Myosin heads attach, the power stroke pulls actin towards the M line, and ATP binding detaches the head for another cycle. The I band and H zone shorten while the A band stays constant.",
      highlight: ["troponin", "actin", "myosin", "cycle"],
    },
    {
      id: "relaxation",
      label: "3 · Relaxation and length-tension",
      description:
        "SERCA pumps Ca2+ back into the sarcoplasmic reticulum and tropomyosin re-blocks the filament. Without ATP the cross-bridge cannot detach (rigor mortis). Tension depends on sarcomere length: maximal at ~2.0-2.2 µm where actin-myosin overlap is optimal, falling off when overstretched or over-shortened.",
      highlight: ["sr", "atp", "myosin"],
    },
  ],
  parts: [
    {
      id: "nmj",
      name: "Neuromuscular junction",
      role: "Motor nerve terminal, synaptic cleft and postsynaptic end plate with nicotinic ACh receptors; ACh binding opens cation channels and depolarises the sarcolemma.",
      clinical: "Myasthenia gravis (receptor antibodies) and Lambert-Eaton (presynaptic Ca2+ channel antibodies) both cause fatigable weakness; suxamethonium depolarises the end plate.",
      highYield: "ACh is broken down by acetylcholinesterase; neostigmine reverses competitive blockade.",
      exam: "Why does a depolarising blocker cause fasciculations before paralysis?",
    },
    {
      id: "sr",
      name: "Sarcoplasmic reticulum",
      role: "Stores Ca2+; ryanodine receptors release it during excitation and SERCA pumps it back to relax the fibre.",
      clinical: "Malignant hyperthermia is a ryanodine receptor (RYR1) mutation with uncontrolled Ca2+ release triggered by volatile anaesthetics.",
      highYield: "RYR1 releases Ca2+; SERCA (a Ca2+-ATPase) removes it.",
      exam: "What is the defect in malignant hyperthermia? (RYR1 gain of function; treat with dantrolene.)",
    },
    {
      id: "troponin",
      name: "Troponin and tropomyosin",
      role: "Tropomyosin blocks the actin-binding site at rest; Ca2+ binding to troponin C moves it aside.",
      clinical: "Cardiac troponin I and T are released in myocardial infarction; skeletal troponin is not measured clinically.",
      highYield: "Ca2+ binds troponin C — the switch for contraction.",
      exam: "Which troponin subunit binds calcium? (Troponin C.)",
    },
    {
      id: "myosin",
      name: "Myosin thick filament",
      role: "Each head has actin-binding and ATPase sites; the power stroke is the lever-arm rotation after Pi release.",
      clinical: "In hypertrophic cardiomyopathy, sarcomeric mutations increase myosin ATPase activity and cause hypercontractility.",
      highYield: "Myosin is the ATPase; ATP binding, not hydrolysis, detaches the head.",
      exam: "What happens to the cross-bridge when ATP binds myosin?",
    },
    {
      id: "atp",
      name: "ATP in contraction",
      role: "Required for myosin detachment and for SERCA-mediated Ca2+ reuptake; also powers the Na+/K+-ATPase that restores ionic gradients.",
      clinical: "Rigor mortis follows ATP depletion; ischaemic muscle cramps reflect impaired ATP-dependent relaxation.",
      highYield: "ATP is needed to relax, not only to contract — hence rigor when ATP falls.",
      exam: "Why does muscle become rigid after death? (No ATP to detach cross-bridges.)",
    },
    {
      id: "actin",
      name: "Actin thin filament",
      role: "Double helix of F-actin with troponin-tropomyosin; slides towards the sarcomere centre during contraction.",
      clinical: "Nemaline myopathy and actin mutations cause congenital myopathy with weakness.",
      highYield: "Contraction shortens the I band and H zone; the A band length is unchanged.",
      exam: "Which band does not change length during contraction? (The A band.)",
    },
  ],
  quiz: [
    { question: "Which ion triggers contraction, and where is it stored?", answer: "Ca2+, stored in the sarcoplasmic reticulum and released through ryanodine receptors." },
    { question: "Which sarcomere band stays the same length during contraction?", answer: "The A band (thick filament length); the I band and H zone shorten." },
    { question: "What causes rigor mortis?", answer: "ATP depletion, so myosin heads cannot detach from actin." },
    { question: "Identify the protein that binds Ca2+ to start contraction.", answer: "Troponin C.", nodeId: "troponin" },
  ],
};

// ── Pathology ───────────────────────────────────────────────

const CELL_INJURY: DiagramSpec = {
  id: "cell-injury",
  title: "Cell Injury — Reversible to Irreversible",
  subtitle: "ATP depletion · calcium influx · free radicals",
  kind: "pathway",
  visualizationType: "pathology-histology",
  summary:
    "Mechanistic diagram of cell injury from the initial insult through ATP depletion and Na+/K+-ATPase failure, calcium influx and enzyme activation, reactive oxygen species and membrane damage, to the point of no return where necrosis or apoptosis follows.",
  caption: "Mechanism diagram of cell injury — a pathway schematic, not a histology slide.",
  objectives: [
    "List the four biochemical mechanisms of cell injury.",
    "Distinguish reversible from irreversible injury by morphology.",
    "Match each mechanism to a clinical example and to its protective system.",
  ],
  nodes: [
    { id: "insult", label: "Injurious stimulus", sub: "hypoxia · toxin · radiation", x: 140, y: 260, w: 200, h: 86, color: "#F87171" },
    { id: "atp", label: "ATP depletion", sub: "mitochondria fail", x: 380, y: 160, w: 190, h: 78, color: "#FBBF24" },
    { id: "pump", label: "Na+/K+-ATPase failure", sub: "Na+ in, K+ out, water in", x: 620, y: 100, w: 220, h: 78, color: "#38BDF8" },
    { id: "swelling", label: "Cell swelling", sub: "hydropic change · blebs", x: 850, y: 100, w: 180, h: 74, color: "#60A5FA" },
    { id: "calcium", label: "Ca2+ influx", sub: "activates proteases, nucleases, ATPases", x: 620, y: 250, w: 230, h: 80, color: "#A78BFA" },
    { id: "ros", label: "Free radicals (ROS)", sub: "lipid peroxidation", x: 620, y: 400, w: 200, h: 78, color: "#FB923C" },
    { id: "membrane", label: "Membrane damage", sub: "point of no return", x: 380, y: 400, w: 200, h: 78, color: "#F472B6" },
    { id: "outcome", label: "Necrosis or apoptosis", sub: "irreversible injury", x: 140, y: 470, w: 210, h: 78, color: "#94A3B8" },
  ],
  edges: [
    { from: "insult", to: "atp" },
    { from: "atp", to: "pump" },
    { from: "pump", to: "swelling" },
    { from: "atp", to: "calcium" },
    { from: "insult", to: "ros" },
    { from: "calcium", to: "membrane" },
    { from: "ros", to: "membrane" },
    { from: "membrane", to: "outcome" },
    { from: "swelling", to: "outcome", label: "if unrelieved", dashed: true },
  ],
  stages: [
    {
      id: "reversible",
      label: "1 · Reversible injury",
      description:
        "Hypoxia stops oxidative phosphorylation, ATP falls and the Na+/K+-ATPase fails, so sodium and water enter and the cell swells (hydropic change). Ribosomes detach and protein synthesis falls, but restoring oxygen reverses all of it.",
      highlight: ["insult", "atp", "pump", "swelling"],
    },
    {
      id: "mechanisms",
      label: "2 · The four mechanisms",
      description:
        "ATP depletion (hypoxia, toxins), mitochondrial damage, calcium influx (activating phospholipases, proteases, endonucleases and ATPases) and free-radical injury (lipid peroxidation, protein and DNA damage) act together. Antioxidants — glutathione, superoxide dismutase, catalase, glutathione peroxidase — normally contain ROS.",
      highlight: ["atp", "calcium", "ros"],
    },
    {
      id: "irreversible",
      label: "3 · Irreversible injury",
      description:
        "Loss of membrane integrity is the point of no return: enzymes leak into plasma (troponin, transaminases), calcium floods the cytosol and mitochondria become irreversibly damaged. The cell then dies by necrosis (swelling, inflammation) or apoptosis (shrinkage, no inflammation).",
      highlight: ["membrane", "outcome", "calcium"],
    },
  ],
  parts: [
    {
      id: "atp",
      name: "ATP depletion",
      role: "Hypoxia or a mitochondrial toxin stops ATP production; the Na+/K+-ATPase and Ca2+-ATPase fail, anaerobic glycolysis lowers pH and glycogen is consumed.",
      clinical: "Myocardial ischaemia: ATP falls within seconds, contractility stops within a minute, but irreversible injury takes 20-30 minutes.",
      highYield: "First measurable change in hypoxia = reduced intracellular ATP; first morphological change = cell swelling.",
      exam: "Why does reperfusion sometimes worsen ischaemic injury? (ROS burst and calcium overload.)",
    },
    {
      id: "calcium",
      name: "Calcium influx",
      role: "Failure of Ca2+-ATPase and membrane damage raise cytosolic Ca2+, activating phospholipases (membrane), proteases (cytoskeleton), endonucleases (DNA) and ATPases.",
      clinical: "Dystrophic calcification follows necrotic tissue with high calcium binding; metastatic calcification follows hypercalcaemia.",
      highYield: "Ca2+ is the common final pathway of many forms of cell death.",
      exam: "Which enzymes are activated by intracellular calcium in cell injury?",
    },
    {
      id: "ros",
      name: "Free radicals",
      role: "Superoxide, hydroxyl radical and peroxynitrite cause lipid peroxidation of membranes, protein cross-linking and DNA strand breaks.",
      clinical: "Carbon tetrachloride is metabolised to a free radical that injures the liver; reperfusion injury after infarction or transplantation is ROS-mediated.",
      highYield: "Antioxidant defences: superoxide dismutase, catalase, glutathione peroxidase, vitamins E and C.",
      exam: "How does paracetamol overdose injure the liver? (NAPQI depletes glutathione and forms free radicals.)",
    },
    {
      id: "membrane",
      name: "Membrane damage",
      role: "The point of no return: plasma membrane breaches leak enzymes and allow calcium entry; mitochondrial membrane damage releases cytochrome c.",
      clinical: "Serum troponin, CK-MB and transaminases are simply leaked intracellular enzymes used as markers of necrosis.",
      highYield: "Membrane integrity loss = irreversible; enzyme leakage is the clinical read-out.",
      exam: "Which event marks the transition from reversible to irreversible injury? (Severe membrane damage.)",
    },
    {
      id: "outcome",
      name: "Necrosis vs apoptosis",
      role: "Necrosis is pathological, energy-independent, causes swelling and inflammation; apoptosis is programmed, ATP-dependent, causes shrinkage and no inflammation.",
      clinical: "Infarcts undergo coagulative necrosis; cytotoxic T-cell killing and growth-factor withdrawal trigger apoptosis.",
      highYield: "Apoptosis: cell shrinkage, chromatin condensation, apoptotic bodies, no inflammation.",
      exam: "Give three morphological differences between necrosis and apoptosis.",
    },
  ],
  quiz: [
    { question: "Which is the first morphological sign of reversible cell injury?", answer: "Cell swelling (hydropic change) from Na+/K+-ATPase failure." },
    { question: "What event marks irreversible cell injury?", answer: "Severe membrane damage with loss of integrity and enzyme leakage." },
    { question: "Name three antioxidant systems that protect against free radicals.", answer: "Superoxide dismutase, catalase and glutathione peroxidase (with vitamins E and C)." },
    { question: "Identify the ion whose influx activates degradative enzymes.", answer: "Calcium.", nodeId: "calcium" },
  ],
};

const NECROSIS: DiagramSpec = {
  id: "necrosis-types",
  title: "Necrosis — Patterns and Examples",
  subtitle: "Coagulative · liquefactive · caseous · fat · fibrinoid",
  kind: "histology",
  visualizationType: "pathology-histology",
  summary:
    "Comparison diagram of the five major patterns of necrosis with their tissue architecture, typical sites and classic causes: coagulative (ischaemic infarct, architecture preserved), liquefactive (brain infarct, abscess), caseous (tuberculosis), fat (pancreatitis, breast trauma) and fibrinoid (vasculitis, malignant hypertension).",
  caption: "Pattern-comparison diagram of necrosis — a schematic, not a photomicrograph.",
  objectives: [
    "Match each necrosis pattern to its mechanism and classic site.",
    "Recognise which patterns preserve tissue architecture.",
    "Predict the complication of each pattern (abscess, calcification, perforation).",
  ],
  nodes: [
    { id: "coagulative", label: "Coagulative", sub: "ischaemia · architecture kept", x: 160, y: 140, w: 200, h: 88, color: "#F87171" },
    { id: "liquefactive", label: "Liquefactive", sub: "brain · abscess", x: 430, y: 140, w: 200, h: 88, color: "#38BDF8" },
    { id: "caseous", label: "Caseous", sub: "TB · granuloma", x: 700, y: 140, w: 200, h: 88, color: "#FBBF24" },
    { id: "fat", label: "Fat necrosis", sub: "pancreatitis · breast", x: 260, y: 380, w: 210, h: 86, color: "#FB923C" },
    { id: "fibrinoid", label: "Fibrinoid", sub: "vasculitis · malignant HTN", x: 560, y: 380, w: 220, h: 86, color: "#A78BFA" },
    { id: "death", label: "Cell death", sub: "membrane loss · inflammation", x: 430, y: 520, w: 210, h: 66, color: "#94A3B8" },
  ],
  edges: [
    { from: "coagulative", to: "death" },
    { from: "liquefactive", to: "death" },
    { from: "caseous", to: "death" },
    { from: "fat", to: "death", dashed: true },
    { from: "fibrinoid", to: "death", dashed: true },
    { from: "liquefactive", to: "caseous", label: "infection vs ischaemia", dashed: true },
  ],
  stages: [
    {
      id: "ischaemic",
      label: "1 · Ischaemic patterns",
      description:
        "Coagulative necrosis follows ischaemia in every organ except the brain: proteins denature and albumin coagulates, so the ghost outline of the tissue survives (a pale infarct). Liquefactive necrosis follows ischaemia in the brain and any bacterial abscess: enzymes digest the tissue into pus.",
      highlight: ["coagulative", "liquefactive"],
    },
    {
      id: "granulomatous",
      label: "2 · Caseous and fat necrosis",
      description:
        "Caseous necrosis is cheese-like, structureless, and surrounded by epithelioid histiocytes and Langhans giant cells in tuberculosis and some fungal infections. Fat necrosis follows released pancreatic lipases (saponification with calcium) or breast trauma (foreign-body reaction).",
      highlight: ["caseous", "fat"],
    },
    {
      id: "vascular",
      label: "3 · Fibrinoid necrosis and complications",
      description:
        "Fibrinoid necrosis is immune-complex or hypertensive injury of vessel walls, with fibrin leaking into the wall — seen in vasculitis (PAN, GPA) and malignant hypertension. Complications by pattern: coagulative → scar and contracture; liquefactive → abscess, sinus or fistula; caseous → cavitation and calcification; fat → hypocalcaemia in severe pancreatitis.",
      highlight: ["fibrinoid", "death"],
    },
  ],
  parts: [
    {
      id: "coagulative",
      name: "Coagulative necrosis",
      role: "Denaturation of structural proteins and enzymes outpaces proteolysis, so tissue architecture is preserved as eosinophilic 'ghost' cells; neutrophils then remove the debris.",
      clinical: "Myocardial, renal and splenic infarction; the classic pale wedge-shaped infarct.",
      highYield: "Coagulative necrosis = ischaemia everywhere except the brain; architecture preserved.",
      exam: "Why is a renal infarct pale and wedge-shaped? (End-arterial supply and coagulative necrosis.)",
    },
    {
      id: "liquefactive",
      name: "Liquefactive necrosis",
      role: "Enzymatic digestion dominates, converting tissue to a liquid viscous mass; in the brain, microglial phagocytosis leaves a cystic cavity.",
      clinical: "Cerebral infarction and bacterial abscesses; a brain infarct heals as a glial-lined cyst, not a scar.",
      highYield: "Brain infarct = liquefactive (cyst); other organs = coagulative (scar).",
      exam: "Why does a cerebral infarct leave a cyst rather than a scar?",
    },
    {
      id: "caseous",
      name: "Caseous necrosis",
      role: "Structureless, cheese-like, friable material within a granuloma, bounded by epithelioid cells and Langhans giant cells.",
      clinical: "Tuberculosis, histoplasmosis and some foreign-body reactions; may calcify (Ghon complex) or cavitate.",
      highYield: "Caseous necrosis = TB. Langhans giant cells are horseshoe-arranged nuclei.",
      exam: "Which type of necrosis is seen in a tuberculous lymph node?",
    },
    {
      id: "fat",
      name: "Fat necrosis",
      role: "Lipases split triglycerides into fatty acids, which bind calcium (saponification) forming chalky white deposits.",
      clinical: "Acute pancreatitis (peripancreatic fat), pancreatic carcinoma and breast trauma.",
      highYield: "Saponification causes hypocalcaemia in severe acute pancreatitis (poor prognostic sign).",
      exam: "Why does severe pancreatitis cause hypocalcaemia?",
    },
    {
      id: "fibrinoid",
      name: "Fibrinoid necrosis",
      role: "Immune complexes and fibrin deposit in the vessel wall with plasma proteins, giving a bright eosinophilic, amorphous appearance.",
      clinical: "Polyarteritis nodosa, granulomatosis with polyangiitis, SLE and malignant hypertension.",
      highYield: "Fibrinoid necrosis is a vascular lesion — think vasculitis or malignant hypertension.",
      exam: "In which vessel size does fibrinoid necrosis of PAN occur? (Medium-sized arteries.)",
    },
  ],
  quiz: [
    { question: "Which necrosis pattern preserves tissue architecture?", answer: "Coagulative necrosis — ghost outlines remain." },
    { question: "Which pattern is typical of a cerebral infarct?", answer: "Liquefactive necrosis, leaving a cystic cavity." },
    { question: "What does saponification mean, and where is it seen?", answer: "Fatty acids binding calcium to form chalky deposits — in fat necrosis of the pancreas or breast." },
    { question: "Identify the necrosis of vessel walls in vasculitis.", answer: "Fibrinoid necrosis.", nodeId: "fibrinoid" },
  ],
};

const GANGRENE: DiagramSpec = {
  id: "gangrene",
  title: "Gangrene — Dry, Wet and Gas",
  subtitle: "Ischaemic vs infected vs clostridial necrosis",
  kind: "histology",
  visualizationType: "pathology-histology",
  summary:
    "Comparison of dry gangrene (arterial occlusion, mummified coagulative necrosis), wet gangrene (venous obstruction plus infection with liquefactive change and systemic toxicity) and gas gangrene (Clostridium perfringens exotoxins, crepitus and rapid myonecrosis), with the clinical signs and management of each.",
  caption: "Clinical-pattern diagram of gangrene — a schematic comparison, not a clinical photograph.",
  objectives: [
    "Separate dry, wet and gas gangrene by mechanism and clinical signs.",
    "Explain why wet gangrene causes systemic toxicity and dry gangrene usually does not.",
    "Outline the urgent management of gas gangrene.",
  ],
  nodes: [
    { id: "arterial", label: "Arterial occlusion", sub: "atherosclerosis · embolism", x: 150, y: 160, w: 210, h: 84, color: "#F87171" },
    { id: "venous", label: "Venous obstruction + infection", sub: "diabetic foot · strangulation", x: 420, y: 160, w: 250, h: 88, color: "#38BDF8" },
    { id: "clostridia", label: "Clostridium perfringens", sub: "alpha toxin · deep wound", x: 150, y: 380, w: 230, h: 86, color: "#A78BFA" },
    { id: "dry", label: "Dry gangrene", sub: "mummified · demarcated", x: 720, y: 120, w: 200, h: 84, color: "#FBBF24" },
    { id: "wet", label: "Wet gangrene", sub: "swollen · foul · septic", x: 720, y: 250, w: 200, h: 84, color: "#FB923C" },
    { id: "gas", label: "Gas gangrene", sub: "crepitus · myonecrosis · shock", x: 720, y: 400, w: 210, h: 84, color: "#F472B6" },
  ],
  edges: [
    { from: "arterial", to: "dry" },
    { from: "venous", to: "wet" },
    { from: "clostridia", to: "gas" },
    { from: "dry", to: "wet", label: "secondary infection", dashed: true },
    { from: "gas", to: "wet", label: "liquefactive component", dashed: true },
  ],
  stages: [
    {
      id: "dry",
      label: "1 · Dry gangrene",
      description:
        "Slow arterial occlusion in a limb (atherosclerosis, diabetes, Buerger disease) produces coagulative necrosis with mummification, a clear line of demarcation and little infection. It is dry, shrivelled and black, and usually stays local.",
      highlight: ["arterial", "dry"],
    },
    {
      id: "wet",
      label: "2 · Wet gangrene",
      description:
        "Venous obstruction or a diabetic foot with infection causes oedematous, liquefactive necrosis with foul-smelling pus and rapid spread. Bacteria and their toxins are absorbed, so the patient is systemically unwell — this is a surgical emergency requiring debridement or amputation and antibiotics.",
      highlight: ["venous", "wet"],
    },
    {
      id: "gas",
      label: "3 · Gas gangrene",
      description:
        "Clostridium perfringens contaminates a deep, devitalised wound and releases alpha toxin (lecithinase), causing rapid myonecrosis, gas in tissues (crepitus), bronze discolouration and toxaemic shock. Treatment is urgent debridement, high-dose penicillin with clindamycin, and hyperbaric oxygen where available.",
      highlight: ["clostridia", "gas"],
    },
  ],
  parts: [
    {
      id: "dry",
      name: "Dry gangrene",
      role: "Coagulative necrosis from arterial insufficiency, with mummification and a demarcating inflammatory line.",
      clinical: "Common in the toes of diabetics and in Buerger disease; autoamputation may occur.",
      highYield: "Dry = arterial, mummified, demarcated, minimal systemic toxicity.",
      exam: "Why is dry gangrene less toxic than wet gangrene?",
    },
    {
      id: "wet",
      name: "Wet gangrene",
      role: "Liquefactive necrosis with bacterial infection and oedema; putrefaction produces foul gas and systemic absorption of toxins.",
      clinical: "Diabetic foot, strangulated hernia, appendicitis with perforation; needs urgent surgery.",
      highYield: "Wet = venous/infected, swollen, foul, septic — a surgical emergency.",
      exam: "Which gangrene type complicates a strangulated hernia?",
    },
    {
      id: "gas",
      name: "Gas gangrene (clostridial myonecrosis)",
      role: "Clostridium perfringens alpha toxin (lecithinase) lyses cell membranes, causing myonecrosis, gas production and haemolysis.",
      clinical: "Deep contaminated wounds, compound fractures; crepitus, bronze skin, tachycardia and shock within hours.",
      highYield: "Gas gangrene = C. perfringens, crepitus, lecithinase; treat with debridement + penicillin/clindamycin.",
      exam: "Which toxin mediates gas gangrene, and what is its action?",
    },
    {
      id: "arterial",
      name: "Arterial occlusion",
      role: "Atherosclerotic narrowing, thrombosis or embolism reduces perfusion below the tissue's viability threshold.",
      clinical: "Critical limb ischaemia presents with rest pain, ulceration and gangrene; acute embolism gives the six Ps.",
      highYield: "Six Ps of acute limb ischaemia: pain, pallor, pulselessness, paraesthesia, paralysis, perishing cold.",
      exam: "List the six Ps of acute limb ischaemia.",
    },
    {
      id: "venous",
      name: "Venous obstruction and infection",
      role: "Impaired drainage plus bacterial contamination converts ischaemic tissue into an infected, liquefactive mass.",
      clinical: "Diabetic foot infection and strangulated bowel are the classic settings.",
      highYield: "Wet gangrene is a polymicrobial infection; broad-spectrum cover plus source control.",
      exam: "Why does wet gangrene spread faster than dry gangrene?",
    },
  ],
  quiz: [
    { question: "Which organism causes gas gangrene, and which toxin is responsible?", answer: "Clostridium perfringens; alpha toxin (lecithinase)." },
    { question: "Which gangrene type is a surgical emergency with systemic toxicity?", answer: "Wet gangrene (and gas gangrene)." },
    { question: "What is the line of demarcation in dry gangrene?", answer: "The inflammatory boundary between necrotic and viable tissue that allows surgical amputation." },
    { question: "Identify the gangrene caused by arterial occlusion with mummification.", answer: "Dry gangrene.", nodeId: "dry" },
  ],
};

const INFLAMMATION: DiagramSpec = {
  id: "inflammation",
  title: "Acute & Chronic Inflammation",
  subtitle: "Vascular → cellular → resolution or chronicity",
  kind: "pathway",
  visualizationType: "pathology-histology",
  summary:
    "Diagram of the inflammatory response: vasodilation and increased permeability producing exudate, leukocyte margination, rolling via selectins, adhesion via integrins, transmigration and chemotaxis, phagocytosis and killing, then resolution, abscess or chronic inflammation with macrophages and giant cells. Mediators and the five cardinal signs are mapped to each step.",
  caption: "Mechanism diagram of inflammation — a cell-trafficking schematic, not a histology slide.",
  objectives: [
    "Link each cardinal sign to its vascular or cellular basis.",
    "Sequence the adhesion molecules of leukocyte recruitment.",
    "Explain how an acute response becomes chronic and what a granuloma is.",
  ],
  nodes: [
    { id: "injury", label: "Injury / infection", sub: "tissue damage · microbes", x: 130, y: 220, w: 190, h: 82, color: "#F87171" },
    { id: "vasodilation", label: "Vasodilation", sub: "histamine · NO · warmth, redness", x: 360, y: 110, w: 210, h: 80, color: "#FB923C" },
    { id: "permeability", label: "↑ Vascular permeability", sub: "exudate · swelling, pain", x: 360, y: 260, w: 220, h: 80, color: "#FBBF24" },
    { id: "margination", label: "Margination & rolling", sub: "selectins (P, E, L)", x: 620, y: 110, w: 210, h: 78, color: "#38BDF8" },
    { id: "adhesion", label: "Adhesion & transmigration", sub: "β2 integrins · ICAM-1 · PECAM", x: 620, y: 250, w: 230, h: 80, color: "#60A5FA" },
    { id: "phagocytosis", label: "Chemotaxis & phagocytosis", sub: "C5a · LTB4 · IL-8", x: 620, y: 390, w: 230, h: 80, color: "#A78BFA" },
    { id: "outcome", label: "Resolution or chronicity", sub: "macrophage · granuloma · fibrosis", x: 360, y: 470, w: 230, h: 82, color: "#34D399" },
    { id: "mediators", label: "Mediators", sub: "histamine · bradykinin · prostaglandins · TNF/IL-1", x: 130, y: 400, w: 210, h: 90, color: "#F472B6" },
  ],
  edges: [
    { from: "injury", to: "vasodilation" },
    { from: "injury", to: "permeability" },
    { from: "vasodilation", to: "margination" },
    { from: "permeability", to: "adhesion", label: "stasis allows contact" },
    { from: "margination", to: "adhesion" },
    { from: "adhesion", to: "phagocytosis" },
    { from: "phagocytosis", to: "outcome" },
    { from: "mediators", to: "vasodilation", dashed: true },
    { from: "mediators", to: "permeability", dashed: true },
  ],
  stages: [
    {
      id: "vascular",
      label: "1 · Vascular phase",
      description:
        "Arteriolar vasodilation (histamine, NO, prostaglandins) gives redness and warmth; increased venular permeability lets protein-rich exudate out, giving swelling and pain from pressure and bradykinin. Sludging of flow brings leukocytes to the margin.",
      highlight: ["injury", "vasodilation", "permeability", "mediators"],
    },
    {
      id: "cellular",
      label: "2 · Cellular phase",
      description:
        "Selectins mediate rolling, β2 integrins binding ICAM-1 mediate firm adhesion, and PECAM-1 mediates transmigration. Chemotaxis follows C5a, LTB4 and IL-8. Neutrophils arrive first (6-24 h), then monocytes (24-48 h). Phagocytosis needs recognition, engulfment and killing by oxidative burst or lysosomal enzymes.",
      highlight: ["margination", "adhesion", "phagocytosis"],
    },
    {
      id: "outcome",
      label: "3 · Resolution or chronic inflammation",
      description:
        "With removal of the stimulus, mediators decay, macrophages clear debris and healing follows. Persistence produces chronic inflammation: lymphocytes, plasma cells and macrophages, tissue destruction and fibrosis. A granuloma is a collection of epithelioid histiocytes with Langhans or foreign-body giant cells, seen in TB, sarcoidosis, leprosy and foreign bodies.",
      highlight: ["outcome", "phagocytosis"],
    },
  ],
  parts: [
    {
      id: "vasodilation",
      name: "Vasodilation",
      role: "Arteriolar dilation via histamine, NO and prostaglandins increases blood flow, producing erythema and heat.",
      clinical: "The flush of early inflammation; NSAIDs reduce it by inhibiting prostaglandin synthesis.",
      highYield: "Rubor and calor are vascular; tumor and dolor are permeability and mediator effects.",
      exam: "Which mediator causes the immediate vasodilation of acute inflammation? (Histamine.)",
    },
    {
      id: "permeability",
      name: "Increased vascular permeability",
      role: "Endothelial contraction (histamine, leukotrienes), direct injury, leukocyte-mediated damage or transcytosis allow protein-rich exudate into the interstitium.",
      clinical: "Produces the protein-rich oedema of inflammation (exudate) as opposed to the low-protein transudate of heart failure.",
      highYield: "Exudate: high protein, high cells. Transudate: low protein, few cells.",
      exam: "How do you distinguish an exudate from a transudate?",
    },
    {
      id: "margination",
      name: "Rolling via selectins",
      role: "P-selectin (Weibel-Palade bodies) and E-selectin on endothelium bind sialyl-Lewis X on leukocytes for low-affinity rolling; L-selectin is on leukocytes.",
      clinical: "Leukocyte adhesion deficiency type II lacks the fucosyltransferase for sialyl-Lewis X, so rolling fails.",
      highYield: "Selectins = rolling; integrins = firm adhesion.",
      exam: "Which adhesion molecule family mediates rolling?",
    },
    {
      id: "adhesion",
      name: "Firm adhesion and transmigration",
      role: "Chemokines activate β2 integrins (LFA-1, Mac-1) which bind ICAM-1 on endothelium; PECAM-1 (CD31) guides diapedesis through the basement membrane.",
      clinical: "Leukocyte adhesion deficiency type I lacks CD18 (β2 integrin) and presents with delayed umbilical cord separation and no pus.",
      highYield: "LAD I = CD18/β2 integrin; the child has recurrent infection with no pus and delayed cord separation.",
      exam: "What is the defect in leukocyte adhesion deficiency type I?",
    },
    {
      id: "phagocytosis",
      name: "Phagocytosis and killing",
      role: "Opsonisation (IgG, C3b) aids recognition; engulfment forms a phagolysosome; killing uses NADPH oxidase (oxidative burst) and myeloperoxidase, plus defensins and proteases.",
      clinical: "Chronic granulomatous disease (NADPH oxidase) causes recurrent catalase-positive infections; Chediak-Higashi has defective phagolysosome fusion.",
      highYield: "CGD = NADPH oxidase defect; NBT or DHR test; catalase-positive organisms.",
      exam: "Which organisms infect patients with chronic granulomatous disease, and why?",
    },
    {
      id: "mediators",
      name: "Chemical mediators",
      role: "Cell-derived (histamine, prostaglandins, leukotrienes, platelet-activating factor, cytokines) and plasma-derived (complement, kinins, coagulation) mediators amplify and resolve the response.",
      clinical: "Leukotrienes (LTB4, cysteinyl) drive chemotaxis and bronchoconstriction; prostaglandins mediate pain and fever.",
      highYield: "LTB4 = chemotaxis; cysteinyl leukotrienes = bronchoconstriction and oedema (montelukast target).",
      exam: "Which mediator is the main neutrophil chemoattractant? (LTB4, with C5a and IL-8.)",
    },
    {
      id: "outcome",
      name: "Chronic inflammation and granuloma",
      role: "Macrophages dominate after 48 h; persistent stimuli produce epithelioid histiocytes, giant cells and fibrosis, with simultaneous destruction and repair.",
      clinical: "TB, sarcoidosis, Crohn's disease, rheumatoid arthritis and foreign bodies; granulomas may caseate or not.",
      highYield: "Caseating granuloma = TB; non-caseating = sarcoidosis, Crohn's.",
      exam: "Name two diseases with non-caseating granulomas.",
    },
  ],
  quiz: [
    { question: "Which adhesion molecules mediate rolling, and which mediate firm adhesion?", answer: "Selectins mediate rolling; β2 integrins binding ICAM-1 mediate firm adhesion." },
    { question: "Which cell arrives first at an acute inflammatory site?", answer: "The neutrophil (6-24 h), followed by monocytes (24-48 h)." },
    { question: "What defines an exudate?", answer: "High protein content and high cellularity from increased vascular permeability." },
    { question: "Identify the process by which leukocytes pass between endothelial cells.", answer: "Transmigration (diapedesis), guided by PECAM-1.", nodeId: "adhesion" },
  ],
};

const HEALING: DiagramSpec = {
  id: "wound-healing",
  title: "Wound Healing — Primary vs Secondary Intention",
  subtitle: "Haemostasis → inflammation → proliferation → remodelling",
  kind: "pathway",
  visualizationType: "pathology-histology",
  summary:
    "Four-phase diagram of wound healing: haemostasis with platelet plug and fibrin, inflammation and macrophage debridement, proliferation with granulation tissue, angiogenesis and epithelialisation, and remodelling of collagen III to I. Contrasts healing by primary and secondary intention and lists the local and systemic factors that impair it.",
  caption: "Phase diagram of wound healing — a process schematic, not a histology slide.",
  objectives: [
    "Sequence the four phases and name the dominant cell of each.",
    "Contrast healing by primary and secondary intention.",
    "List factors that delay healing and the complication each predisposes to.",
  ],
  nodes: [
    { id: "haemostasis", label: "Haemostasis", sub: "platelet plug · fibrin", x: 140, y: 170, w: 200, h: 84, color: "#F87171" },
    { id: "inflammation", label: "Inflammation", sub: "neutrophils → macrophages", x: 380, y: 170, w: 210, h: 84, color: "#FBBF24" },
    { id: "granulation", label: "Granulation tissue", sub: "fibroblasts · new vessels", x: 640, y: 170, w: 210, h: 84, color: "#34D399" },
    { id: "epithelial", label: "Epithelialisation", sub: "keratinocyte migration", x: 850, y: 170, w: 180, h: 78, color: "#38BDF8" },
    { id: "remodel", label: "Remodelling", sub: "collagen III → I", x: 640, y: 380, w: 200, h: 82, color: "#A78BFA" },
    { id: "scar", label: "Scar", sub: "10% of original strength at 1 week", x: 380, y: 470, w: 200, h: 76, color: "#94A3B8" },
    { id: "primary", label: "Primary intention", sub: "apposed edges · minimal scar", x: 140, y: 380, w: 200, h: 78, color: "#60A5FA" },
    { id: "secondary", label: "Secondary intention", sub: "gap · contraction · big scar", x: 140, y: 500, w: 210, h: 78, color: "#F472B6" },
  ],
  edges: [
    { from: "haemostasis", to: "inflammation" },
    { from: "inflammation", to: "granulation" },
    { from: "granulation", to: "epithelial" },
    { from: "granulation", to: "remodel" },
    { from: "remodel", to: "scar" },
    { from: "primary", to: "scar", dashed: true },
    { from: "secondary", to: "scar", dashed: true },
  ],
  stages: [
    {
      id: "early",
      label: "1 · Haemostasis and inflammation",
      description:
        "Vasoconstriction and platelet aggregation form a plug, and the coagulation cascade lays down fibrin. Neutrophils arrive within hours, then macrophages at 24-48 h to debride the wound and release growth factors (PDGF, FGF, TGF-β).",
      highlight: ["haemostasis", "inflammation"],
    },
    {
      id: "proliferation",
      label: "2 · Proliferation",
      description:
        "Fibroblasts deposit collagen III and ground substance, endothelial cells sprout new capillaries, and macrophages orchestrate granulation tissue — a pink, granular, friable tissue. Keratinocytes migrate from the wound margins across the defect within 24-48 h.",
      highlight: ["granulation", "epithelial"],
    },
    {
      id: "remodelling",
      label: "3 · Remodelling and the two intentions",
      description:
        "Matrix metalloproteinases replace collagen III with stronger collagen I and the scar contracts, reaching about 70-80% of original tensile strength. Primary intention: clean apposed edges, minimal granulation and a thin scar. Secondary intention: a gap heals by abundant granulation, wound contraction and myofibroblasts, producing a large scar.",
      highlight: ["remodel", "scar", "primary", "secondary"],
    },
  ],
  parts: [
    {
      id: "haemostasis",
      name: "Haemostasis",
      role: "Vasoconstriction, primary haemostasis (platelet plug) and secondary haemostasis (fibrin clot) seal the wound and provide a scaffold.",
      clinical: "Anticoagulants and thrombocytopenia impair this phase; a haematoma predisposes to infection and dehiscence.",
      highYield: "Platelet plug = primary haemostasis; fibrin = secondary.",
      exam: "Which phase is defective in haemophilia? (Secondary haemostasis — fibrin formation.)",
    },
    {
      id: "inflammation",
      name: "Inflammatory phase",
      role: "Neutrophils clear bacteria and debris; macrophages then dominate, releasing growth factors and orchestrating repair.",
      clinical: "Persistent infection or a foreign body prolongs this phase and prevents healing; steroids blunt it.",
      highYield: "Macrophage is the key orchestrator of healing; its failure (diabetes) delays repair.",
      exam: "Which cell dominates a wound at 48-72 hours? (Macrophage.)",
    },
    {
      id: "granulation",
      name: "Granulation tissue",
      role: "Proliferating fibroblasts, new capillaries (angiogenesis) and inflammatory cells; the capillaries give it a granular red appearance.",
      clinical: "Exuberant granulation (proud flesh) prevents epithelialisation; ischaemia converts it to slough.",
      highYield: "Granulation = fibroblasts + new vessels + macrophages; it is not the same as granuloma.",
      exam: "What are the three components of granulation tissue?",
    },
    {
      id: "epithelial",
      name: "Epithelialisation",
      role: "Basal keratinocytes migrate across the defect, then proliferate and stratify; contact inhibition stops migration when edges meet.",
      clinical: "A dry wound epithelialises slowly; a moist environment accelerates it.",
      highYield: "Epithelial cells migrate before they proliferate; contact inhibition halts them.",
      exam: "What stops keratinocyte migration? (Contact inhibition at the wound centre.)",
    },
    {
      id: "remodel",
      name: "Remodelling",
      role: "Matrix metalloproteinases degrade and reorganise collagen, replacing type III with type I; myofibroblasts cause wound contraction.",
      clinical: "Excess collagen gives a keloid (beyond the wound) or hypertrophic scar (within it); deficiency gives an atrophic scar or hernia.",
      highYield: "Keloid extends beyond the original wound; hypertrophic scar stays within it.",
      exam: "Which collagen type predominates in a mature scar? (Type I.)",
    },
    {
      id: "secondary",
      name: "Healing by secondary intention",
      role: "A large tissue gap fills with granulation tissue and contracts, taking weeks and leaving a broad scar.",
      clinical: "Infected or contaminated wounds, burns and abscess cavities; the risk of contracture is significant over joints.",
      highYield: "Secondary intention = more granulation, more contraction, larger scar.",
      exam: "Why does a burn over a joint risk contracture?",
    },
    {
      id: "primary",
      name: "Healing by primary intention",
      role: "Clean, surgical, apposed edges heal with minimal granulation tissue and a fine linear scar.",
      clinical: "Dehiscence occurs when early tensile strength is exceeded (coughing, raised intra-abdominal pressure) — the fifth to tenth day is the weakest period.",
      highYield: "Wound strength: 5% at 1 week, 10% at 2 weeks, 70-80% by 3 months.",
      exam: "When is a laparotomy wound weakest? (Days 5-10, during collagen remodelling.)",
    },
  ],
  quiz: [
    { question: "What is the tensile strength of a wound at one week and at three months?", answer: "About 5% at one week and 70-80% by three months." },
    { question: "Which collagen type is laid down first, and which replaces it?", answer: "Type III first, replaced by type I during remodelling." },
    { question: "Name four factors that impair wound healing.", answer: "Infection, ischaemia, diabetes and steroids (also malnutrition, radiation, smoking)." },
    { question: "Identify the tissue that fills a healing gap in secondary intention.", answer: "Granulation tissue.", nodeId: "granulation" },
  ],
};

const NEOPLASIA: DiagramSpec = {
  id: "neoplasia",
  title: "Neoplasia — Benign to Metastatic",
  subtitle: "Differentiation · invasion · spread",
  kind: "pathway",
  visualizationType: "pathology-histology",
  summary:
    "Diagram of tumour progression from hyperplasia and dysplasia through carcinoma in situ to invasive carcinoma and metastasis, contrasting benign and malignant features (differentiation, growth rate, capsule, invasion, metastasis) and the routes of spread with the tumour markers and staging principles used in examination.",
  caption: "Progression diagram of neoplasia — a conceptual schematic, not a histology slide.",
  objectives: [
    "List the features that separate benign from malignant tumours.",
    "Define dysplasia, carcinoma in situ and invasion.",
    "Name the routes of metastasis and the marker for each common tumour.",
  ],
  nodes: [
    { id: "hyperplasia", label: "Hyperplasia", sub: "controlled proliferation", x: 130, y: 200, w: 180, h: 78, color: "#34D399" },
    { id: "dysplasia", label: "Dysplasia", sub: "atypia, disordered growth", x: 350, y: 200, w: 190, h: 78, color: "#FBBF24" },
    { id: "cis", label: "Carcinoma in situ", sub: "basement membrane intact", x: 580, y: 200, w: 200, h: 78, color: "#FB923C" },
    { id: "invasive", label: "Invasive carcinoma", sub: "breaches basement membrane", x: 810, y: 200, w: 200, h: 80, color: "#F87171" },
    { id: "benign", label: "Benign tumour", sub: "encapsulated · no spread", x: 240, y: 390, w: 200, h: 80, color: "#60A5FA" },
    { id: "metastasis", label: "Metastasis", sub: "lymphatic · haematogenous · transcoelomic", x: 640, y: 390, w: 250, h: 86, color: "#A78BFA" },
    { id: "staging", label: "Staging & markers", sub: "TNM · grade vs stage", x: 420, y: 510, w: 220, h: 76, color: "#94A3B8" },
  ],
  edges: [
    { from: "hyperplasia", to: "dysplasia" },
    { from: "dysplasia", to: "cis" },
    { from: "cis", to: "invasive" },
    { from: "benign", to: "dysplasia", label: "some adenomas", dashed: true },
    { from: "invasive", to: "metastasis" },
    { from: "metastasis", to: "staging" },
    { from: "invasive", to: "staging" },
  ],
  stages: [
    {
      id: "benign-malignant",
      label: "1 · Benign vs malignant",
      description:
        "Benign tumours are well differentiated, slow-growing, encapsulated and do not invade or metastasise; they still matter by location (meningioma) or hormone secretion (adenoma). Malignant tumours show anaplasia, pleomorphism, hyperchromasia, high mitotic activity, necrosis, invasion and metastasis. Grade describes differentiation; stage describes spread.",
      highlight: ["benign", "invasive"],
    },
    {
      id: "progression",
      label: "2 · From dysplasia to invasion",
      description:
        "Dysplasia is disordered growth with cytological atypia and is reversible if the stimulus is removed. When atypia involves the full epithelial thickness with an intact basement membrane it is carcinoma in situ (cervical CIN III, ductal CIS of breast). Breaching the basement membrane defines invasive carcinoma.",
      highlight: ["hyperplasia", "dysplasia", "cis", "invasive"],
    },
    {
      id: "spread",
      label: "3 · Spread and staging",
      description:
        "Spread is by direct extension, lymphatic (carcinomas typically), haematogenous (sarcomas and many carcinomas — liver, lung, bone, brain) and transcoelomic (ovary → peritoneum, Krukenberg tumour). Staging (TNM) predicts prognosis better than grade. Markers aid monitoring rather than screening: CEA (colorectal), AFP (hepatocellular, germ cell), CA-125 (ovary), PSA (prostate), CA 19-9 (pancreas).",
      highlight: ["metastasis", "staging"],
    },
  ],
  parts: [
    {
      id: "dysplasia",
      name: "Dysplasia",
      role: "Disordered growth with cytological atypia, loss of polarity and increased mitoses, still confined by the basement membrane.",
      clinical: "Cervical CIN, Barrett oesophagus and colonic adenoma are premalignant; screening aims to catch this stage.",
      highYield: "Dysplasia is reversible; carcinoma in situ is not invasive; invasion breaches the basement membrane.",
      exam: "What distinguishes carcinoma in situ from invasive carcinoma?",
    },
    {
      id: "invasive",
      name: "Invasive carcinoma",
      role: "Malignant cells breach the basement membrane, invade stroma, enter vessels and lymphatics and can metastasise.",
      clinical: "Determines T stage; invasion depth is a key prognostic factor in melanoma, colorectal and cervical cancer.",
      highYield: "Metastasis is the defining feature of malignancy; invasion is its prerequisite.",
      exam: "Which feature absolutely separates benign from malignant? (Metastasis.)",
    },
    {
      id: "metastasis",
      name: "Metastatic routes",
      role: "Lymphatic spread to regional nodes; haematogenous spread via portal (liver), pulmonary and caval routes; transcoelomic seeding of body cavities.",
      clinical: "Krukenberg tumour (bilateral ovarian mucinous deposits from gastric signet-ring carcinoma), Virchow node (gastric cancer left supraclavicular), pulmonary cannonball metastases.",
      highYield: "Carcinomas spread mainly by lymphatics; sarcomas by blood. Prostate → bone is haematogenous via the vertebral venous plexus.",
      exam: "What is a Krukenberg tumour, and from where does it arise?",
    },
    {
      id: "benign",
      name: "Benign tumour",
      role: "Well differentiated, slow-growing and encapsulated; no invasion or metastasis, but may compress, obstruct or secrete hormones.",
      clinical: "Uterine fibroid, colonic adenoma (premalignant), pituitary adenoma (bitemporal hemianopia).",
      highYield: "Benign does not mean harmless — location and hormone secretion matter.",
      exam: "Give an example of a benign tumour that causes serious morbidity.",
    },
    {
      id: "staging",
      name: "Grade and stage",
      role: "Grade = differentiation (how abnormal); stage = anatomical extent (TNM). Stage correlates far better with survival.",
      clinical: "Breast cancer uses TNM with receptor status (ER, PR, HER2); colorectal uses Dukes/AJCC.",
      highYield: "Stage predicts prognosis better than grade. TNM: Tumour size/depth, Nodes, Metastases.",
      exam: "Which predicts prognosis better — grade or stage?",
    },
    {
      id: "cis",
      name: "Carcinoma in situ",
      role: "Full-thickness epithelial atypia with an intact basement membrane — malignant cytology without invasion.",
      clinical: "CIN III of the cervix, ductal carcinoma in situ of the breast, high-grade dysplasia in Barrett oesophagus.",
      highYield: "CIS has no metastatic potential until it invades; treatment is local excision.",
      exam: "Why can carcinoma in situ be cured by local excision?",
    },
  ],
  quiz: [
    { question: "Which single feature defines a malignant tumour?", answer: "Metastasis (with invasion as its prerequisite)." },
    { question: "Define carcinoma in situ.", answer: "Full-thickness epithelial atypia with an intact basement membrane, so no invasion." },
    { question: "A patient has a left supraclavicular node from gastric cancer. What is it called?", answer: "Virchow node." },
    { question: "Identify the stage of disordered growth preceding carcinoma in situ.", answer: "Dysplasia.", nodeId: "dysplasia" },
  ],
};

const ANAEMIA: DiagramSpec = {
  id: "anaemia-classification",
  title: "Anaemia — Morphological Classification",
  subtitle: "MCV-based approach with reticulocyte response",
  kind: "chart",
  visualizationType: "pathology-histology",
  summary:
    "Diagnostic algorithm for anaemia using MCV and the reticulocyte count: microcytic (iron deficiency, thalassaemia, sideroblastic, anaemia of chronic disease), normocytic (blood loss, haemolysis, CKD, aplastic) and macrocytic (B12, folate, alcohol, hypothyroidism, myelodysplasia), with the confirmatory tests for each branch.",
  caption: "Diagnostic algorithm diagram for anaemia — a decision schematic, not a blood film.",
  objectives: [
    "Classify anaemia by MCV and use the reticulocyte count to separate production from destruction.",
    "Choose the confirmatory test for each microcytic and macrocytic cause.",
    "Recognise the peripheral film findings of the common anaemias.",
  ],
  nodes: [
    { id: "anaemia", label: "Anaemia", sub: "Hb below WHO cutoff", x: 120, y: 260, w: 180, h: 80, color: "#F87171" },
    { id: "retic", label: "Reticulocyte count", sub: "marrow response", x: 340, y: 260, w: 190, h: 80, color: "#FBBF24" },
    { id: "micro", label: "Microcytic", sub: "MCV < 80 fL", x: 600, y: 90, w: 170, h: 74, color: "#38BDF8" },
    { id: "normo", label: "Normocytic", sub: "MCV 80-100 fL", x: 600, y: 250, w: 180, h: 74, color: "#34D399" },
    { id: "macro", label: "Macrocytic", sub: "MCV > 100 fL", x: 600, y: 410, w: 170, h: 74, color: "#A78BFA" },
    { id: "iron", label: "Iron studies", sub: "ferritin · TIBC · transferrin sat.", x: 830, y: 70, w: 200, h: 70, color: "#60A5FA" },
    { id: "haemolysis", label: "Haemolysis screen", sub: "LDH · haptoglobin · bilirubin", x: 830, y: 200, w: 210, h: 74, color: "#FB923C" },
    { id: "b12", label: "B12 & folate", sub: "± intrinsic factor antibodies", x: 830, y: 400, w: 200, h: 74, color: "#F472B6" },
    { id: "marrow", label: "Marrow examination", sub: "if peripheral tests are negative", x: 830, y: 510, w: 210, h: 66, color: "#94A3B8" },
  ],
  edges: [
    { from: "anaemia", to: "retic" },
    { from: "retic", to: "micro" },
    { from: "retic", to: "normo" },
    { from: "retic", to: "macro" },
    { from: "micro", to: "iron" },
    { from: "normo", to: "haemolysis" },
    { from: "macro", to: "b12" },
    { from: "normo", to: "marrow", dashed: true },
  ],
  stages: [
    {
      id: "mcv",
      label: "1 · Start with the MCV",
      description:
        "Confirm anaemia against age and sex thresholds, then use the MCV: <80 fL microcytic, 80-100 normocytic, >100 macrocytic. The film then guides the differential — pencil cells in iron deficiency, target cells in thalassaemia, hypersegmented neutrophils in B12/folate deficiency, schistocytes in microangiopathy.",
      highlight: ["anaemia", "micro", "normo", "macro"],
    },
    {
      id: "response",
      label: "2 · Reticulocyte count separates production from loss",
      description:
        "A high corrected reticulocyte count means the marrow is responding — bleeding or haemolysis. A low count means a production defect: nutritional deficiency, marrow failure or CKD. Reticulocyte haemoglobin content is an early iron-deficiency marker.",
      highlight: ["retic", "haemolysis"],
    },
    {
      id: "workup",
      label: "3 · Confirmatory tests",
      description:
        "Microcytic: ferritin (low in iron deficiency, normal/high in anaemia of chronic disease), TIBC, transferrin saturation, Hb electrophoresis for thalassaemia, ring sideroblasts on marrow. Macrocytic: B12, folate, methylmalonic acid, intrinsic factor antibodies, TSH. Normocytic with no obvious cause: haemolysis screen then marrow biopsy.",
      highlight: ["iron", "b12", "haemolysis", "marrow"],
    },
  ],
  parts: [
    {
      id: "iron",
      name: "Iron deficiency anaemia",
      role: "Low ferritin, low serum iron, high TIBC and low transferrin saturation; microcytic hypochromic with pencil cells.",
      clinical: "Always look for blood loss: menorrhagia in women, GI bleeding in men and postmenopausal women. Pica and koilonychia are classic.",
      highYield: "Ferritin is the best single test; it is an acute-phase reactant and may be falsely normal in inflammation.",
      exam: "Why can ferritin be normal in iron deficiency with inflammation?",
    },
    {
      id: "micro",
      name: "Microcytic anaemias",
      role: "Defective haem or globin synthesis: iron deficiency, thalassaemia, sideroblastic anaemia and anaemia of chronic disease.",
      clinical: "Thalassaemia has a normal or high ferritin with target cells and a raised HbA2; sideroblastic anaemia shows ring sideroblasts.",
      highYield: "Iron deficiency = low ferritin; thalassaemia = normal ferritin with microcytosis out of proportion to anaemia.",
      exam: "Which microcytic anaemia has a raised ferritin? (Thalassaemia, anaemia of chronic disease, sideroblastic.)",
    },
    {
      id: "macro",
      name: "Macrocytic anaemias",
      role: "B12/folate deficiency impair DNA synthesis (megaloblastic), while alcohol, liver disease, hypothyroidism and myelodysplasia cause non-megaloblastic macrocytosis.",
      clinical: "B12 deficiency causes subacute combined degeneration of the cord; giving folate alone can precipitate neurological deterioration.",
      highYield: "B12 deficiency: macrocytic anaemia + neurological signs + high methylmalonic acid. Folate deficiency has no neuro signs.",
      exam: "Why must B12 be checked and replaced before folate in megaloblastic anaemia?",
    },
    {
      id: "haemolysis",
      name: "Haemolytic anaemia",
      role: "Raised LDH and unconjugated bilirubin, low haptoglobin, high reticulocytes; intravascular haemolysis gives haemoglobinuria.",
      clinical: "Coombs-positive autoimmune haemolysis, microangiopathic haemolytic anaemia with schistocytes, G6PD deficiency after oxidant stress.",
      highYield: "High reticulocyte count + high LDH + low haptoglobin = haemolysis.",
      exam: "Which tests confirm haemolysis?",
    },
    {
      id: "normo",
      name: "Normocytic anaemias",
      role: "Acute blood loss, anaemia of chronic disease, CKD (low EPO), aplastic anaemia and marrow infiltration.",
      clinical: "CKD anaemia is normocytic with a low reticulocyte count; aplastic anaemia gives pancytopenia.",
      highYield: "Normocytic with low reticulocytes in CKD = erythropoietin deficiency.",
      exam: "What is the mechanism of anaemia in chronic kidney disease?",
    },
    {
      id: "marrow",
      name: "Bone marrow examination",
      role: "Trephine biopsy and aspirate assess cellularity, infiltration, fibrosis and iron stores when peripheral tests do not explain the anaemia.",
      clinical: "Diagnoses aplastic anaemia, myelodysplasia, myeloma and marrow infiltration by carcinoma.",
      highYield: "A dry tap suggests myelofibrosis or packed marrow.",
      exam: "When is a bone marrow biopsy indicated in anaemia?",
    },
  ],
  quiz: [
    { question: "Which single test best confirms iron deficiency?", answer: "Serum ferritin (low), interpreted with CRP because it is an acute-phase reactant." },
    { question: "What reticulocyte count do you expect in haemolysis?", answer: "A high corrected reticulocyte count, because the marrow is responding." },
    { question: "Which neurological syndrome complicates B12 deficiency?", answer: "Subacute combined degeneration of the spinal cord (posterior columns and corticospinal tracts)." },
    { question: "Identify the branch of anaemia with MCV below 80 fL.", answer: "Microcytic anaemia.", nodeId: "micro" },
  ],
};

const CARDIO_PATH: DiagramSpec = {
  id: "atherosclerosis-infarction",
  title: "Atherosclerosis → Thrombosis → Infarction",
  subtitle: "Plaque evolution and the complications of rupture",
  kind: "pathway",
  visualizationType: "pathology-histology",
  summary:
    "Diagram of atherogenesis from endothelial injury and LDL entry through foam cells, fatty streak, fibrous plaque and complicated plaque, then the consequences of rupture — thrombosis, embolism, aneurysm and infarction — with the myocardial infarction timeline and the difference between transmural and subendocardial infarcts.",
  caption: "Pathogenesis diagram of atherosclerosis — a mechanism schematic, not an angiogram.",
  objectives: [
    "Sequence the cellular steps of atherogenesis.",
    "Explain why plaque rupture causes acute coronary syndrome.",
    "Distinguish transmural from subendocardial infarction and their complications.",
  ],
  nodes: [
    { id: "injury", label: "Endothelial injury", sub: "smoking · hypertension · diabetes", x: 130, y: 180, w: 210, h: 84, color: "#F87171" },
    { id: "ldl", label: "LDL entry & oxidation", sub: "retained in intima", x: 370, y: 180, w: 200, h: 80, color: "#FBBF24" },
    { id: "foam", label: "Foam cells", sub: "macrophage scavenger receptors", x: 600, y: 180, w: 180, h: 78, color: "#FB923C" },
    { id: "plaque", label: "Fibrous plaque", sub: "smooth muscle · collagen cap", x: 820, y: 180, w: 190, h: 80, color: "#A78BFA" },
    { id: "rupture", label: "Plaque rupture", sub: "thin cap · inflammation", x: 590, y: 340, w: 190, h: 80, color: "#F472B6" },
    { id: "thrombus", label: "Thrombosis & embolism", sub: "platelet activation · thrombin", x: 360, y: 340, w: 210, h: 80, color: "#38BDF8" },
    { id: "infarct", label: "Infarction", sub: "coagulative necrosis", x: 130, y: 340, w: 180, h: 78, color: "#60A5FA" },
    { id: "aneurysm", label: "Aneurysm / stenosis", sub: "wall weakening · chronic narrowing", x: 820, y: 340, w: 200, h: 80, color: "#94A3B8" },
    { id: "timeline", label: "MI timeline", sub: "0-4 h: none · 12-24 h: coagulative · 1-2 wk: granulation", x: 480, y: 510, w: 330, h: 76, color: "#34D399" },
  ],
  edges: [
    { from: "injury", to: "ldl" },
    { from: "ldl", to: "foam" },
    { from: "foam", to: "plaque" },
    { from: "plaque", to: "rupture" },
    { from: "rupture", to: "thrombus" },
    { from: "thrombus", to: "infarct" },
    { from: "plaque", to: "aneurysm", dashed: true },
    { from: "thrombus", to: "timeline", dashed: true },
  ],
  stages: [
    {
      id: "atherogenesis",
      label: "1 · Atherogenesis",
      description:
        "Endothelial injury allows LDL to enter and be oxidised in the intima. Monocytes enter, become macrophages and engulf oxidised LDL through scavenger receptors to form foam cells. Smooth muscle cells migrate and secrete collagen, producing a fibrous cap over a lipid core.",
      highlight: ["injury", "ldl", "foam", "plaque"],
    },
    {
      id: "rupture",
      label: "2 · Plaque rupture — the acute event",
      description:
        "A thin fibrous cap with a large lipid core and active inflammation ruptures, exposing tissue factor. Platelets adhere and aggregate and the coagulation cascade generates thrombin, producing a platelet-fibrin thrombus that occludes the artery (or embolises).",
      highlight: ["rupture", "thrombus"],
    },
    {
      id: "infarct",
      label: "3 · Infarction and its timeline",
      description:
        "Transmural infarction (full thickness) follows complete occlusion; subendocardial infarction follows partial occlusion or hypotension and is limited to the inner third. At 12-24 h coagulative necrosis and neutrophils appear; 3-7 days gives macrophage cleanup and risk of rupture; 1-2 weeks granulation tissue; then a fibrous scar. Arrhythmia is the commonest early cause of death; rupture at 3-7 days; aneurysm and Dressler syndrome late.",
      highlight: ["infarct", "timeline"],
    },
  ],
  parts: [
    {
      id: "plaque",
      name: "Atherosclerotic plaque",
      role: "Fibrous cap (smooth muscle + collagen) over a necrotic lipid core with cholesterol clefts, foam cells and neovascularisation.",
      clinical: "Stable plaque causes effort angina or claudication; unstable plaque with a thin cap causes acute coronary syndrome.",
      highYield: "Vulnerable plaque = thin fibrous cap, large lipid core, dense macrophage infiltrate.",
      exam: "What makes a plaque 'vulnerable'?",
    },
    {
      id: "thrombus",
      name: "Arterial thrombosis",
      role: "Platelet-rich white thrombus at the site of plaque rupture; Virchow's triad (endothelial injury, stasis/turbulence, hypercoagulability) explains it.",
      clinical: "Aspirin, P2Y12 inhibitors and heparin target platelet activation and thrombin in acute coronary syndrome.",
      highYield: "Arterial thrombi are platelet-rich (white); venous thrombi are fibrin-rich (red).",
      exam: "Which antithrombotic targets platelets, and which targets fibrin?",
    },
    {
      id: "infarct",
      name: "Myocardial infarction",
      role: "Ischaemic coagulative necrosis of myocardium; neutrophils, then macrophages, then granulation tissue and scar replace it.",
      clinical: "Chest pain with ST elevation, raised troponin; complications by day — arrhythmia (0-3 d), rupture (3-7 d), pericarditis/Dressler (weeks).",
      highYield: "Troponin rises in 3-6 h, peaks at 12-24 h and stays elevated for 7-10 days.",
      exam: "Which region of the left ventricle is supplied by the LAD, and what does its occlusion cause?",
    },
    {
      id: "aneurysm",
      name: "Aneurysm",
      role: "Chronic wall weakening with pressure-driven dilation; true aneurysm involves all three layers, false aneurysm (pseudoaneurysm) is a breach contained by adventitia or soft tissue.",
      clinical: "Abdominal aortic aneurysm (smoking, male, >65); syphilitic aneurysm of the ascending aorta; dissecting aneurysm from hypertension or Marfan syndrome.",
      highYield: "AAA >5.5 cm or rapid growth is an indication for repair; risk of rupture rises steeply with size.",
      exam: "What is the difference between a true and a false aneurysm?",
    },
    {
      id: "injury",
      name: "Endothelial injury",
      role: "Loss of the protective endothelial layer permits LDL retention, leukocyte adhesion and platelet contact.",
      clinical: "Smoking, hypertension, diabetes and hyperlipidaemia are the dominant risk factors; homocysteine and infection are minor contributors.",
      highYield: "Endothelial dysfunction is the earliest step in atherosclerosis.",
      exam: "List four major modifiable risk factors for atherosclerosis.",
    },
    {
      id: "timeline",
      name: "Infarct timeline",
      role: "Morphology evolves in a predictable sequence, which explains the timing of mechanical complications.",
      clinical: "0-4 h no change; 12-24 h coagulative necrosis; 3-7 d macrophages and softening (rupture risk); 1-2 wk granulation; >2 months scar.",
      highYield: "Rupture of the ventricular wall or papillary muscle peaks at 3-7 days.",
      exam: "When is the risk of myocardial rupture highest?",
    },
  ],
  quiz: [
    { question: "Which step initiates atherosclerosis?", answer: "Endothelial injury with LDL entry and oxidation in the intima." },
    { question: "Which thrombus type forms in an artery, and what is it rich in?", answer: "A white thrombus, rich in platelets and fibrin." },
    { question: "When does ventricular free-wall rupture typically occur after MI?", answer: "At 3-7 days, when macrophage-mediated softening is maximal." },
    { question: "Identify the structure whose thinning makes a plaque prone to rupture.", answer: "The fibrous cap.", nodeId: "plaque" },
  ],
};

// ── Biochemistry ────────────────────────────────────────────

const GLYCOLYSIS: DiagramSpec = {
  id: "glycolysis-tca",
  title: "Glycolysis & TCA Cycle — Energy Yield",
  subtitle: "Net 2 ATP + 2 NADH, then 2 acetyl-CoA into the cycle",
  kind: "pathway",
  visualizationType: "biochemistry-pathway",
  summary:
    "Stepwise pathway diagram of glycolysis from glucose to pyruvate with the three regulated enzymes (hexokinase/glucokinase, PFK-1, pyruvate kinase), the substrate-level phosphorylations, the pyruvate dehydrogenase link reaction, and the TCA cycle with its regulated steps, cofactors and per-glucose ATP yield.",
  caption: "Pathway diagram of glycolysis and the TCA cycle — a reaction schematic, not a molecular structure.",
  objectives: [
    "Name the three rate-limiting enzymes of glycolysis and their regulators.",
    "Account for the ATP and NADH yield of glycolysis, PDH and the TCA cycle.",
    "Predict the effect of thiamine, niacin and riboflavin deficiency on energy metabolism.",
  ],
  nodes: [
    { id: "glucose", label: "Glucose", sub: "→ G6P (hexokinase/glucokinase, −1 ATP)", x: 120, y: 180, w: 210, h: 80, color: "#38BDF8" },
    { id: "pfk", label: "PFK-1", sub: "rate-limiting · ATP, AMP, F2,6BP", x: 360, y: 180, w: 200, h: 84, color: "#F87171" },
    { id: "triose", label: "2 × 3-carbon", sub: "G3P → 1,3-BPG (NADH)", x: 600, y: 180, w: 190, h: 80, color: "#FBBF24" },
    { id: "pyruvate", label: "Pyruvate", sub: "2 ATP net · 2 NADH", x: 830, y: 180, w: 180, h: 80, color: "#34D399" },
    { id: "pdh", label: "Pyruvate dehydrogenase", sub: "thiamine · NADH · acetyl-CoA", x: 830, y: 340, w: 200, h: 84, color: "#FB923C" },
    { id: "tca", label: "TCA cycle", sub: "citrate → 2 CO2", x: 590, y: 380, w: 190, h: 84, color: "#A78BFA" },
    { id: "etc", label: "Electron transport chain", sub: "FADH2/NADH → ATP", x: 340, y: 380, w: 200, h: 80, color: "#60A5FA" },
    { id: "atp", label: "Total ATP", sub: "~30-32 per glucose", x: 120, y: 380, w: 180, h: 76, color: "#F472B6" },
    { id: "cofactors", label: "Cofactors", sub: "thiamine · niacin · riboflavin", x: 360, y: 520, w: 220, h: 74, color: "#94A3B8" },
  ],
  edges: [
    { from: "glucose", to: "pfk" },
    { from: "pfk", to: "triose" },
    { from: "triose", to: "pyruvate" },
    { from: "pyruvate", to: "pdh" },
    { from: "pdh", to: "tca" },
    { from: "tca", to: "etc" },
    { from: "etc", to: "atp" },
    { from: "cofactors", to: "pdh", dashed: true },
    { from: "cofactors", to: "tca", dashed: true },
  ],
  stages: [
    {
      id: "glycolysis",
      label: "1 · Glycolysis (cytosol)",
      description:
        "Investment phase: hexokinase (or glucokinase in liver and beta cells) phosphorylates glucose, and PFK-1 commits the cell to glycolysis. Pay-off phase: each glucose gives 2 G3P, each yielding 2 ATP by substrate-level phosphorylation, so the net gain is 2 ATP and 2 NADH.",
      highlight: ["glucose", "pfk", "triose", "pyruvate"],
    },
    {
      id: "link",
      label: "2 · Pyruvate dehydrogenase",
      description:
        "PDH irreversibly converts pyruvate to acetyl-CoA, releasing CO2 and reducing NAD+. It needs thiamine (TPP), lipoic acid, niacin, riboflavin and pantothenate. PDH is inhibited by acetyl-CoA and NADH and activated by pyruvate and ADP.",
      highlight: ["pdh", "cofactors"],
    },
    {
      id: "tca",
      label: "3 · TCA cycle and ATP yield",
      description:
        "Per acetyl-CoA the cycle yields 3 NADH, 1 FADH2 and 1 GTP (via succinyl-CoA synthetase). Per glucose: 2 ATP from glycolysis, 2 from the cycle, and about 26-28 from oxidative phosphorylation (2.5 ATP per NADH, 1.5 per FADH2) — a total of ~30-32 ATP.",
      highlight: ["tca", "etc", "atp"],
    },
  ],
  parts: [
    {
      id: "pfk",
      name: "Phosphofructokinase-1",
      role: "Rate-limiting enzyme of glycolysis; activated by AMP and fructose-2,6-bisphosphate, inhibited by ATP and citrate.",
      clinical: "In the liver, insulin raises F2,6BP and drives glycolysis; glucagon lowers it and promotes gluconeogenesis.",
      highYield: "PFK-1 is the committed step; F2,6BP is the most potent activator.",
      exam: "Which enzyme is the rate-limiting step of glycolysis, and what activates it?",
    },
    {
      id: "pdh",
      name: "Pyruvate dehydrogenase",
      role: "Multienzyme complex using TPP, lipoic acid, CoA, FAD and NAD+; converts pyruvate to acetyl-CoA in the mitochondrion.",
      clinical: "Thiamine deficiency (beriberi, Wernicke encephalopathy) impairs PDH and causes lactic acidosis; arsenic inhibits lipoic acid.",
      highYield: "PDH needs thiamine; deficiency shifts pyruvate to lactate.",
      exam: "Why does thiamine deficiency cause lactic acidosis?",
    },
    {
      id: "tca",
      name: "TCA cycle",
      role: "Oxidises acetyl-CoA to CO2 while reducing NAD+ and FAD; regulated at citrate synthase, isocitrate dehydrogenase (ADP activates, ATP/NADH inhibit) and alpha-ketoglutarate dehydrogenase.",
      clinical: "Alpha-ketoglutarate dehydrogenase also needs thiamine; succinate dehydrogenase is complex II of the respiratory chain.",
      highYield: "Isocitrate dehydrogenase is the rate-limiting step; succinate dehydrogenase is both a TCA enzyme and complex II.",
      exam: "Which TCA enzyme is also part of the electron transport chain?",
    },
    {
      id: "triose",
      name: "Glyceraldehyde-3-phosphate dehydrogenase",
      role: "Oxidises G3P and adds inorganic phosphate to form 1,3-bisphosphoglycerate, generating NADH; inhibited by iodoacetate.",
      clinical: "The only NADH-producing step of the pay-off phase; in erythrocytes it feeds the 2,3-BPG shunt.",
      highYield: "GAPDH produces the 2 NADH of glycolysis.",
      exam: "At which step is NADH generated in glycolysis?",
    },
    {
      id: "pyruvate",
      name: "Pyruvate kinase",
      role: "Final substrate-level phosphorylation producing ATP; activated by F1,6BP and inhibited by ATP and alanine.",
      clinical: "Pyruvate kinase deficiency is the commonest glycolytic enzyme defect causing chronic haemolytic anaemia.",
      highYield: "Pyruvate kinase deficiency → low ATP in RBC → haemolysis with high reticulocytes.",
      exam: "Which glycolytic enzyme defect causes haemolytic anaemia?",
    },
    {
      id: "etc",
      name: "Electron transport and oxidative phosphorylation",
      role: "NADH and FADH2 donate electrons at complexes I and II; the proton gradient drives ATP synthase. Oxygen is the final electron acceptor.",
      clinical: "Cyanide blocks complex IV; oligomycin blocks ATP synthase; uncouplers (2,4-dinitrophenol) increase oxygen consumption without ATP synthesis.",
      highYield: "2.5 ATP per NADH and 1.5 per FADH2; cyanide and carbon monoxide block complex IV.",
      exam: "How many ATP are produced per NADH and per FADH2?",
    },
    {
      id: "cofactors",
      name: "Vitamin cofactors",
      role: "Thiamine (TPP) for PDH and alpha-KGDH, niacin (NAD+) and riboflavin (FAD) for redox, pantothenate for CoA, biotin for carboxylases.",
      clinical: "Deficiency of any of these impairs energy metabolism; alcoholics are at risk of thiamine deficiency.",
      highYield: "Thiamine = PDH, alpha-KGDH, transketolase, branched-chain ketoacid dehydrogenase.",
      exam: "Which four enzymes require thiamine pyrophosphate?",
    },
  ],
  quiz: [
    { question: "What is the net ATP yield of glycolysis per glucose?", answer: "2 ATP and 2 NADH (4 ATP produced minus 2 invested)." },
    { question: "Which enzyme is the rate-limiting step of the TCA cycle?", answer: "Isocitrate dehydrogenase." },
    { question: "How much ATP does one glucose yield in total?", answer: "About 30-32 ATP, depending on the shuttle used for cytosolic NADH." },
    { question: "Identify the rate-limiting enzyme of glycolysis.", answer: "Phosphofructokinase-1.", nodeId: "pfk" },
  ],
};

const GLUCONEOGENESIS: DiagramSpec = {
  id: "gluconeogenesis",
  title: "Gluconeogenesis — Bypasses and Substrates",
  subtitle: "Liver and renal cortex · four irreversible steps bypassed",
  kind: "pathway",
  visualizationType: "biochemistry-pathway",
  summary:
    "Diagram of gluconeogenesis showing its three substrates (lactate via the Cori cycle, glycerol, and glucogenic amino acids via the alanine-glucose cycle), the four bypass reactions — pyruvate carboxylase, PEPCK, fructose-1,6-bisphosphatase and glucose-6-phosphatase — and the hormonal and allosteric control that opposes glycolysis.",
  caption: "Pathway diagram of gluconeogenesis — a reaction schematic, not a molecular structure.",
  objectives: [
    "Name the four bypass enzymes and the cofactor each requires.",
    "Identify the substrates reaching the liver and the cycle that returns each.",
    "Explain reciprocal regulation of glycolysis and gluconeogenesis by F2,6BP.",
  ],
  nodes: [
    { id: "lactate", label: "Lactate", sub: "muscle → liver (Cori cycle)", x: 130, y: 140, w: 190, h: 78, color: "#F87171" },
    { id: "alanine", label: "Alanine", sub: "muscle → liver (glucose-alanine)", x: 130, y: 280, w: 200, h: 78, color: "#FB923C" },
    { id: "glycerol", label: "Glycerol", sub: "adipose lipolysis", x: 130, y: 420, w: 180, h: 74, color: "#FBBF24" },
    { id: "pc", label: "Pyruvate carboxylase", sub: "biotin · mitochondria", x: 400, y: 280, w: 210, h: 82, color: "#38BDF8" },
    { id: "pepck", label: "PEP carboxykinase", sub: "rate-limiting · GTP", x: 400, y: 430, w: 200, h: 80, color: "#60A5FA" },
    { id: "f16bp", label: "Fructose-1,6-bisphosphatase", sub: "AMP/ADP inhibit, citrate activates", x: 650, y: 430, w: 230, h: 82, color: "#A78BFA" },
    { id: "g6pase", label: "Glucose-6-phosphatase", sub: "liver & kidney only", x: 650, y: 280, w: 210, h: 80, color: "#34D399" },
    { id: "glucose", label: "Free glucose", sub: "released to blood", x: 880, y: 340, w: 160, h: 76, color: "#F472B6" },
  ],
  edges: [
    { from: "lactate", to: "pc", label: "→ pyruvate" },
    { from: "alanine", to: "pc", label: "→ pyruvate" },
    { from: "glycerol", to: "pepck", label: "→ DHAP" },
    { from: "pc", to: "pepck" },
    { from: "pepck", to: "f16bp" },
    { from: "f16bp", to: "g6pase" },
    { from: "g6pase", to: "glucose" },
    { from: "glucose", to: "lactate", label: "Cori cycle return", dashed: true },
  ],
  stages: [
    {
      id: "substrates",
      label: "1 · Substrates",
      description:
        "Lactate from exercising muscle and erythrocytes reaches the liver (Cori cycle); alanine carries amino nitrogen from muscle (glucose-alanine cycle); glycerol comes from adipose lipolysis. Propionate from odd-chain fatty acids and amino acids is also glucogenic.",
      highlight: ["lactate", "alanine", "glycerol"],
    },
    {
      id: "bypasses",
      label: "2 · The four bypass reactions",
      description:
        "Pyruvate → oxaloacetate uses pyruvate carboxylase (biotin, mitochondria); oxaloacetate → PEP uses PEP carboxykinase (rate-limiting, GTP); fructose-1,6-bisphosphate → fructose-6-phosphate uses F1,6BPase; glucose-6-phosphate → glucose uses glucose-6-phosphatase, present only in liver and renal cortex. Each bypasses an irreversible glycolytic kinase.",
      highlight: ["pc", "pepck", "f16bp", "g6pase"],
    },
    {
      id: "regulation",
      label: "3 · Reciprocal regulation",
      description:
        "Glucagon and cortisol raise gluconeogenesis; insulin suppresses it. Acetyl-CoA activates pyruvate carboxylase, while AMP and ADP inhibit F1,6BPase. Fructose-2,6-bisphosphate activates PFK-1 and inhibits F1,6BPase, so one signal switches glycolysis on and gluconeogenesis off.",
      highlight: ["pc", "f16bp", "g6pase"],
    },
  ],
  parts: [
    {
      id: "pc",
      name: "Pyruvate carboxylase",
      role: "Mitochondrial biotin-dependent enzyme converting pyruvate to oxaloacetate; absolutely requires acetyl-CoA as an allosteric activator.",
      clinical: "Pyruvate carboxylase deficiency causes lactic acidosis, hypoglycaemia and developmental delay.",
      highYield: "Biotin = pyruvate carboxylase, ACC, propionyl-CoA carboxylase, 3-methylcrotonyl-CoA carboxylase.",
      exam: "Which cofactor does pyruvate carboxylase require, and what activates it?",
    },
    {
      id: "pepck",
      name: "PEP carboxykinase",
      role: "Rate-limiting enzyme of gluconeogenesis; converts oxaloacetate to phosphoenolpyruvate using GTP in the cytosol.",
      clinical: "Its induction by glucagon and cortisol is central to the hyperglycaemia of stress and diabetes.",
      highYield: "PEPCK is the rate-limiting step of gluconeogenesis.",
      exam: "Which step is rate-limiting in gluconeogenesis?",
    },
    {
      id: "g6pase",
      name: "Glucose-6-phosphatase",
      role: "Hydrolyses glucose-6-phosphate to free glucose for release into blood; present in liver and renal cortex, absent from muscle.",
      clinical: "von Gierke disease (type I glycogen storage disease) is its deficiency, causing severe fasting hypoglycaemia and hepatomegaly.",
      highYield: "Muscle cannot release free glucose because it lacks glucose-6-phosphatase.",
      exam: "Why does muscle glycogen not maintain blood glucose?",
    },
    {
      id: "f16bp",
      name: "Fructose-1,6-bisphosphatase",
      role: "Bypasses PFK-1; inhibited by fructose-2,6-bisphosphate and AMP, activated by citrate.",
      clinical: "Its deficiency causes fasting hypoglycaemia and lactic acidosis.",
      highYield: "F2,6BP activates glycolysis and inhibits gluconeogenesis — a single reciprocal signal.",
      exam: "How does fructose-2,6-bisphosphate affect gluconeogenesis?",
    },
    {
      id: "lactate",
      name: "Cori cycle",
      role: "Muscle converts glucose to lactate anaerobically; the liver reconverts lactate to glucose at the cost of 6 ATP per glucose.",
      clinical: "Explains why severe liver disease impairs lactate clearance and worsens lactic acidosis.",
      highYield: "Cori cycle = muscle lactate → hepatic glucose; it is energy-expensive but maintains glucose.",
      exam: "What is the Cori cycle, and why is it energetically costly?",
    },
    {
      id: "glucose",
      name: "Hepatic glucose output",
      role: "The liver supplies 90% of fasting glucose, initially by glycogenolysis (first 12-24 h) and then by gluconeogenesis.",
      clinical: "After ~24 h fasting, gluconeogenesis becomes the dominant source; prolonged starvation shifts to ketones and reduces protein catabolism.",
      highYield: "Glycogen stores last 12-24 h; gluconeogenesis sustains fasting thereafter.",
      exam: "How long do hepatic glycogen stores last in an average adult?",
    },
  ],
  quiz: [
    { question: "Name the four enzymes unique to gluconeogenesis.", answer: "Pyruvate carboxylase, PEP carboxykinase, fructose-1,6-bisphosphatase and glucose-6-phosphatase." },
    { question: "Which cofactor does pyruvate carboxylase require?", answer: "Biotin (with acetyl-CoA as an allosteric activator)." },
    { question: "Which two organs can release free glucose into blood?", answer: "Liver and renal cortex (they have glucose-6-phosphatase)." },
    { question: "Identify the rate-limiting enzyme of gluconeogenesis.", answer: "PEP carboxykinase.", nodeId: "pepck" },
  ],
};

const FATTY_ACIDS: DiagramSpec = {
  id: "fatty-acid-metabolism",
  title: "Fatty Acid Synthesis, Oxidation & Ketogenesis",
  subtitle: "Cytosolic synthesis, mitochondrial β-oxidation, hepatic ketones",
  kind: "pathway",
  visualizationType: "biochemistry-pathway",
  summary:
    "Compartmentalised diagram of lipid metabolism: acetyl-CoA carboxylase and fatty acid synthase building palmitate in the cytosol from citrate-derived acetyl-CoA and NADPH, the carnitine shuttle (CPT-1) importing fatty acids into mitochondria, beta-oxidation generating acetyl-CoA, NADH and FADH2, and hepatic ketogenesis with the ketone bodies used in fasting.",
  caption: "Pathway diagram of fatty acid metabolism — a reaction and compartment schematic.",
  objectives: [
    "State why synthesis is cytosolic and oxidation mitochondrial.",
    "Name the regulated enzymes and the allosteric signal that prevents a futile cycle.",
    "Explain ketogenesis in fasting and in uncontrolled diabetes.",
  ],
  nodes: [
    { id: "citrate", label: "Citrate shuttle", sub: "mitochondria → cytosol", x: 140, y: 140, w: 200, h: 78, color: "#38BDF8" },
    { id: "acc", label: "Acetyl-CoA carboxylase", sub: "biotin · citrate activates", x: 380, y: 140, w: 210, h: 84, color: "#F87171" },
    { id: "fas", label: "Fatty acid synthase", sub: "NADPH · palmitate C16", x: 640, y: 140, w: 200, h: 80, color: "#FBBF24" },
    { id: "cpt1", label: "CPT-1 carnitine shuttle", sub: "inhibited by malonyl-CoA", x: 640, y: 300, w: 220, h: 84, color: "#F472B6" },
    { id: "beta", label: "β-oxidation", sub: "acetyl-CoA + NADH + FADH2", x: 380, y: 320, w: 200, h: 82, color: "#34D399" },
    { id: "ketone", label: "Ketogenesis", sub: "HMG-CoA synthase · liver", x: 140, y: 320, w: 190, h: 80, color: "#A78BFA" },
    { id: "tissues", label: "Muscle, heart, brain", sub: "ketone bodies in fasting", x: 140, y: 470, w: 200, h: 78, color: "#60A5FA" },
    { id: "essential", label: "Essential fatty acids", sub: "linoleic · α-linolenic", x: 420, y: 500, w: 210, h: 74, color: "#94A3B8" },
  ],
  edges: [
    { from: "citrate", to: "acc" },
    { from: "acc", to: "fas" },
    { from: "fas", to: "cpt1", label: "fatty acyl-CoA" },
    { from: "cpt1", to: "beta" },
    { from: "beta", to: "ketone", label: "excess acetyl-CoA" },
    { from: "ketone", to: "tissues" },
    { from: "acc", to: "cpt1", label: "malonyl-CoA inhibits", dashed: true },
    { from: "essential", to: "fas", dashed: true },
  ],
  stages: [
    {
      id: "synthesis",
      label: "1 · Synthesis (cytosol)",
      description:
        "Citrate exported from mitochondria is cleaved to acetyl-CoA. Acetyl-CoA carboxylase (biotin) makes malonyl-CoA, the committed step, activated by citrate and inhibited by glucagon and palmitoyl-CoA. Fatty acid synthase uses NADPH to build palmitate (C16).",
      highlight: ["citrate", "acc", "fas"],
    },
    {
      id: "oxidation",
      label: "2 · Oxidation (mitochondria)",
      description:
        "Fatty acids are activated to acyl-CoA and imported by the carnitine shuttle, whose CPT-1 is inhibited by malonyl-CoA — so synthesis and oxidation cannot run at the same time. Beta-oxidation repeatedly cleaves two carbons, yielding acetyl-CoA, NADH and FADH2.",
      highlight: ["cpt1", "beta"],
    },
    {
      id: "ketones",
      label: "3 · Ketogenesis and fasting",
      description:
        "When hepatic acetyl-CoA exceeds TCA capacity (fasting, uncontrolled diabetes), HMG-CoA synthase converts it to acetoacetate, beta-hydroxybutyrate and acetone. Ketones are exported to muscle, heart and, after prolonged fasting, the brain. In diabetic ketoacidosis the excess causes a high-anion-gap metabolic acidosis with ketonuria.",
      highlight: ["ketone", "tissues"],
    },
  ],
  parts: [
    {
      id: "acc",
      name: "Acetyl-CoA carboxylase",
      role: "Biotin-dependent, rate-limiting enzyme of fatty acid synthesis converting acetyl-CoA to malonyl-CoA; activated by citrate, inhibited by palmitoyl-CoA and glucagon.",
      clinical: "Insulin induces ACC after a carbohydrate meal; biotin deficiency impairs fatty acid synthesis.",
      highYield: "ACC = committed step of lipogenesis, requires biotin and ATP.",
      exam: "Which enzyme commits acetyl-CoA to fatty acid synthesis?",
    },
    {
      id: "cpt1",
      name: "Carnitine palmitoyltransferase-1",
      role: "Rate-limiting step of mitochondrial fatty acid entry; converts acyl-CoA to acylcarnitine for transport across the inner membrane.",
      clinical: "CPT-1 deficiency causes hypoketotic hypoglycaemia and myopathy; deficiency of the carnitine transporter causes cardiomyopathy.",
      highYield: "Malonyl-CoA inhibits CPT-1 — the switch that prevents futile synthesis and oxidation together.",
      exam: "How is a futile cycle between synthesis and oxidation prevented?",
    },
    {
      id: "beta",
      name: "β-oxidation",
      role: "Four repeating reactions (oxidation, hydration, oxidation, thiolysis) each yielding one acetyl-CoA, one FADH2 and one NADH.",
      clinical: "MCAD deficiency presents in infancy with hypoketotic hypoglycaemia after fasting; accumulation of medium-chain dicarboxylic acids occurs.",
      highYield: "Fatty acids yield more ATP per carbon than glucose because they are more reduced.",
      exam: "Why does fat yield more energy per gram than carbohydrate?",
    },
    {
      id: "ketone",
      name: "Ketogenesis",
      role: "Hepatic mitochondrial HMG-CoA synthase and lyase convert acetyl-CoA to acetoacetate, which is reduced to beta-hydroxybutyrate; acetone is a minor volatile product.",
      clinical: "Diabetic ketoacidosis gives acetone breath, ketonuria and a high-anion-gap acidosis; alcoholic ketoacidosis occurs after a binge with poor intake.",
      highYield: "Ketone bodies are made only in the liver but used by extrahepatic tissues (the liver lacks thiophorase).",
      exam: "Why can the liver not use the ketone bodies it makes?",
    },
    {
      id: "fas",
      name: "Fatty acid synthase",
      role: "Multienzyme complex that adds two carbons per cycle using NADPH, releasing palmitate (16:0); further elongation and desaturation occur in the endoplasmic reticulum.",
      clinical: "Target of some anti-obesity and oncology research; NADPH comes from the pentose phosphate pathway and malic enzyme.",
      highYield: "Palmitate is the end product of cytosolic synthesis; essential fatty acids cannot be made.",
      exam: "Which two fatty acids are essential, and why?",
    },
    {
      id: "essential",
      name: "Essential fatty acids",
      role: "Linoleic (omega-6) and alpha-linolenic (omega-3) acids cannot be synthesised because humans lack the desaturases beyond carbon 9.",
      clinical: "Deficiency causes dermatitis, poor growth and impaired wound healing; omega-3 supplementation lowers triglycerides.",
      highYield: "Arachidonic acid is conditionally essential and is the precursor of eicosanoids.",
      exam: "Name the essential fatty acids and the eicosanoid precursor.",
    },
  ],
  quiz: [
    { question: "Which enzyme commits acetyl-CoA to fatty acid synthesis?", answer: "Acetyl-CoA carboxylase, making malonyl-CoA (biotin-dependent)." },
    { question: "What inhibits CPT-1, and why does that matter?", answer: "Malonyl-CoA inhibits CPT-1, preventing simultaneous synthesis and oxidation." },
    { question: "Why does uncontrolled diabetes cause ketoacidosis?", answer: "Insulin deficiency drives lipolysis and hepatic beta-oxidation beyond TCA capacity, so acetyl-CoA is diverted to ketones." },
    { question: "Identify the mitochondrial gatekeeper for fatty acid entry.", answer: "CPT-1 (carnitine palmitoyltransferase-1).", nodeId: "cpt1" },
  ],
};

const AMINO_ACIDS: DiagramSpec = {
  id: "amino-acid-metabolism",
  title: "Amino Acid Metabolism — Transamination & Urea Cycle",
  subtitle: "Nitrogen disposal and the classic enzyme defects",
  kind: "pathway",
  visualizationType: "biochemistry-pathway",
  summary:
    "Diagram of amino acid catabolism: transamination (ALT, AST) transferring nitrogen to alpha-ketoglutarate, glutamate dehydrogenase releasing ammonia, the five-step urea cycle in the liver, and the inherited defects — phenylketonuria, alkaptonuria, maple syrup urine disease, homocystinuria and urea cycle enzymopathies — with their biochemical signatures.",
  caption: "Pathway diagram of amino acid metabolism — a reaction schematic, not a molecular structure.",
  objectives: [
    "Trace nitrogen from amino acid to urea and name every urea cycle enzyme.",
    "Recognise the biochemical signature of the common inherited defects.",
    "Explain why hyperammonaemia causes encephalopathy.",
  ],
  nodes: [
    { id: "amino", label: "Amino acids", sub: "diet · endogenous protein", x: 130, y: 160, w: 190, h: 78, color: "#38BDF8" },
    { id: "transamination", label: "Transamination", sub: "ALT · AST · PLP (B6)", x: 360, y: 160, w: 200, h: 80, color: "#FBBF24" },
    { id: "glutamate", label: "Glutamate", sub: "glutamate dehydrogenase → NH3", x: 590, y: 160, w: 200, h: 80, color: "#34D399" },
    { id: "cps1", label: "Carbamoyl phosphate synthetase I", sub: "N-acetylglutamate · mitochondria", x: 820, y: 160, w: 240, h: 86, color: "#F87171" },
    { id: "otc", label: "Ornithine transcarbamylase", sub: "OTC · X-linked", x: 820, y: 320, w: 220, h: 80, color: "#FB923C" },
    { id: "ass", label: "Argininosuccinate synthetase / lyase", sub: "AS · AL", x: 590, y: 380, w: 230, h: 82, color: "#A78BFA" },
    { id: "arginase", label: "Arginase", sub: "→ urea + ornithine", x: 350, y: 380, w: 190, h: 78, color: "#F472B6" },
    { id: "urea", label: "Urea", sub: "excreted by kidney", x: 340, y: 520, w: 180, h: 66, color: "#94A3B8" },
    { id: "defects", label: "Classic defects", sub: "PKU · MSUD · homocystinuria · alkaptonuria", x: 130, y: 380, w: 190, h: 100, color: "#60A5FA" },
  ],
  edges: [
    { from: "amino", to: "transamination" },
    { from: "transamination", to: "glutamate" },
    { from: "glutamate", to: "cps1", label: "free NH3" },
    { from: "cps1", to: "otc" },
    { from: "otc", to: "ass" },
    { from: "ass", to: "arginase" },
    { from: "arginase", to: "urea" },
    { from: "defects", to: "transamination", dashed: true },
  ],
  stages: [
    {
      id: "nitrogen",
      label: "1 · Removing nitrogen",
      description:
        "Aminotransferases (ALT, AST) move the amino group to alpha-ketoglutarate, forming glutamate; pyridoxal phosphate (B6) is the cofactor. Glutamate dehydrogenase then releases free ammonia, and alanine carries nitrogen from muscle to liver.",
      highlight: ["amino", "transamination", "glutamate"],
    },
    {
      id: "urea-cycle",
      label: "2 · The urea cycle (liver)",
      description:
        "CPS I (activated by N-acetylglutamate) makes carbamoyl phosphate; OTC combines it with ornithine to form citrulline; argininosuccinate synthetase and lyase add aspartate and release fumarate; arginase splits arginine into urea and ornithine. Two nitrogens enter and one urea leaves.",
      highlight: ["cps1", "otc", "ass", "arginase", "urea"],
    },
    {
      id: "defects",
      label: "3 · Inherited defects",
      description:
        "PKU (phenylalanine hydroxylase, BH4): musty urine, fair skin, intellectual disability, treated with a low-phenylalanine diet. Alkaptonuria (homogentisate oxidase): dark urine and ochronosis. MSUD (branched-chain ketoacid dehydrogenase): maple-syrup urine. Homocystinuria (cystathionine beta-synthase): Marfanoid habitus with thrombosis. Urea cycle defects cause hyperammonaemia with encephalopathy and respiratory alkalosis.",
      highlight: ["defects", "otc", "cps1"],
    },
  ],
  parts: [
    {
      id: "transamination",
      name: "Transamination",
      role: "ALT (liver-specific) and AST (liver and muscle) transfer amino groups to alpha-ketoglutarate using pyridoxal phosphate.",
      clinical: "Raised ALT is more specific for hepatocellular injury; AST/ALT >2 suggests alcoholic hepatitis.",
      highYield: "ALT = alanine aminotransferase (liver); AST = aspartate aminotransferase (liver and muscle).",
      exam: "Which aminotransferase is more specific for the liver?",
    },
    {
      id: "cps1",
      name: "Carbamoyl phosphate synthetase I",
      role: "Mitochondrial rate-limiting enzyme of the urea cycle; requires N-acetylglutamate, made from glutamate and acetyl-CoA.",
      clinical: "Deficiency causes severe neonatal hyperammonaemia; N-acetylglutamate synthase deficiency responds to N-carbamylglutamate.",
      highYield: "CPS I is activated by N-acetylglutamate and is the rate-limiting urea cycle enzyme.",
      exam: "What activates CPS I?",
    },
    {
      id: "otc",
      name: "Ornithine transcarbamylase",
      role: "Mitochondrial enzyme converting carbamoyl phosphate and ornithine to citrulline; X-linked.",
      clinical: "The commonest urea cycle defect; affected boys present with hyperammonaemia, vomiting and encephalopathy, while carrier girls may be symptomatic. Orotic acid is high.",
      highYield: "OTC deficiency → high ammonia, high orotic acid, low citrulline (compare CPS I: low orotic acid).",
      exam: "Why is orotic acid raised in OTC deficiency but not in CPS I deficiency?",
    },
    {
      id: "arginase",
      name: "Arginase",
      role: "Final cytosolic enzyme producing urea and regenerating ornithine.",
      clinical: "Arginase deficiency causes progressive spastic diplegia with less severe hyperammonaemia; arginine is raised.",
      highYield: "Arginase is the only urea cycle enzyme in the cytosol apart from ASS and ASL.",
      exam: "Which urea cycle defect causes spastic diplegia?",
    },
    {
      id: "glutamate",
      name: "Glutamate dehydrogenase",
      role: "Releases free ammonia from glutamate in mitochondria; ammonia is toxic and must be captured as carbamoyl phosphate or glutamine.",
      clinical: "In liver failure ammonia accumulates, contributing to hepatic encephalopathy; lactulose and rifaximin reduce ammonia production.",
      highYield: "Ammonia detoxification: urea cycle in liver, glutamine in muscle and brain.",
      exam: "Why does lactulose help hepatic encephalopathy?",
    },
    {
      id: "defects",
      name: "Classic inherited defects",
      role: "Single-enzyme defects in phenylalanine, tyrosine, branched-chain amino acid and methionine pathways, and in the urea cycle.",
      clinical: "PKU is screened at birth; MSUD and urea cycle defects present with neonatal encephalopathy; alkaptonuria causes black urine and ochronotic arthritis.",
      highYield: "Guthrie test screens for PKU; maple syrup urine disease smells of burnt sugar.",
      exam: "Which defect causes dark urine on standing? (Alkaptonuria.)",
    },
  ],
  quiz: [
    { question: "Which two nitrogens enter the urea cycle, and in what molecules?", answer: "One from free ammonia (carbamoyl phosphate) and one from aspartate." },
    { question: "Which enzyme is deficient in PKU?", answer: "Phenylalanine hydroxylase (or its BH4 cofactor)." },
    { question: "What biochemical pattern suggests OTC deficiency?", answer: "Hyperammonaemia with raised orotic acid and low citrulline." },
    { question: "Identify the rate-limiting enzyme of the urea cycle.", answer: "Carbamoyl phosphate synthetase I.", nodeId: "cps1" },
  ],
};

const VITAMINS: DiagramSpec = {
  id: "vitamins-cofactors",
  title: "Vitamins — Function, Deficiency & Toxicity",
  subtitle: "Fat-soluble A, D, E, K · water-soluble B complex and C",
  kind: "chart",
  visualizationType: "biochemistry-pathway",
  summary:
    "Reference diagram of the vitamins grouped by solubility, with the coenzyme or physiological role of each, the classic deficiency syndrome, the best laboratory marker and the toxicity that follows excess of the fat-soluble vitamins.",
  caption: "Reference chart of vitamin function and deficiency — a study table, not a molecular model.",
  objectives: [
    "Match each vitamin to its coenzyme role and deficiency disease.",
    "Separate fat-soluble from water-soluble vitamins and explain the toxicity difference.",
    "Choose the laboratory test that confirms each deficiency.",
  ],
  nodes: [
    { id: "a", label: "Vitamin A", sub: "retinal · epithelium", x: 140, y: 130, w: 180, h: 78, color: "#FB923C" },
    { id: "d", label: "Vitamin D", sub: "calcitriol · calcium", x: 380, y: 130, w: 180, h: 78, color: "#FBBF24" },
    { id: "e", label: "Vitamin E", sub: "tocopherol · antioxidant", x: 620, y: 130, w: 190, h: 78, color: "#34D399" },
    { id: "k", label: "Vitamin K", sub: "γ-carboxylation · II VII IX X", x: 860, y: 130, w: 200, h: 80, color: "#60A5FA" },
    { id: "b1", label: "Thiamine (B1)", sub: "TPP · PDH, transketolase", x: 140, y: 300, w: 190, h: 80, color: "#F87171" },
    { id: "b3", label: "Niacin (B3)", sub: "NAD+/NADP+ · redox", x: 380, y: 300, w: 180, h: 78, color: "#A78BFA" },
    { id: "b12", label: "B12 & folate", sub: "DNA synthesis · methionine", x: 620, y: 300, w: 200, h: 80, color: "#F472B6" },
    { id: "c", label: "Vitamin C", sub: "collagen hydroxylation · antioxidant", x: 860, y: 300, w: 210, h: 80, color: "#38BDF8" },
    { id: "fat", label: "Fat-soluble (A, D, E, K)", sub: "stored in liver and fat · toxic in excess", x: 300, y: 470, w: 250, h: 80, color: "#94A3B8" },
    { id: "water", label: "Water-soluble (B, C)", sub: "excreted · deficiency develops fast", x: 640, y: 470, w: 240, h: 80, color: "#94A3B8" },
  ],
  edges: [
    { from: "fat", to: "a", dashed: true },
    { from: "fat", to: "d", dashed: true },
    { from: "fat", to: "e", dashed: true },
    { from: "fat", to: "k", dashed: true },
    { from: "water", to: "b1", dashed: true },
    { from: "water", to: "b3", dashed: true },
    { from: "water", to: "b12", dashed: true },
    { from: "water", to: "c", dashed: true },
  ],
  stages: [
    {
      id: "fat-soluble",
      label: "1 · Fat-soluble vitamins",
      description:
        "A, D, E and K require bile and fat absorption, are stored (mainly liver and adipose) and become toxic in excess. A: rhodopsin and epithelial integrity — night blindness, xerophthalmia, Bitot spots. D: calcium absorption — rickets, osteomalacia. E: antioxidant — haemolytic anaemia in prematurity. K: clotting factors II, VII, IX, X and proteins C and S — bleeding, reversed by vitamin K.",
      highlight: ["a", "d", "e", "k", "fat"],
    },
    {
      id: "water-soluble",
      label: "2 · Water-soluble vitamins",
      description:
        "B complex and C are not stored appreciably, so deficiency develops within weeks. Thiamine: beriberi and Wernicke-Korsakoff. Niacin: pellagra (dermatitis, diarrhoea, dementia). B12/folate: megaloblastic anaemia, with neurological signs only in B12 deficiency. C: scurvy with bleeding gums and perifollicular haemorrhage.",
      highlight: ["b1", "b3", "b12", "c", "water"],
    },
    {
      id: "testing",
      label: "3 · Confirming a deficiency",
      description:
        "Serum retinol for vitamin A; 25-hydroxyvitamin D for vitamin D; INR and factor levels for vitamin K; erythrocyte transketolase for thiamine; urinary methylmalonic acid and homocysteine for B12; serum folate and red cell folate for folate; ascorbate level and a dietary history for scurvy.",
      highlight: ["a", "d", "k", "b1", "b12", "c"],
    },
  ],
  parts: [
    {
      id: "a",
      name: "Vitamin A (retinol)",
      role: "11-cis-retinal is the chromophore of rhodopsin; retinoic acid regulates epithelial differentiation and immunity.",
      clinical: "Night blindness is the earliest sign; xerophthalmia, Bitot spots and keratomalacia follow. Excess causes raised intracranial pressure, hepatotoxicity and teratogenicity.",
      highYield: "Vitamin A deficiency is the leading preventable cause of childhood blindness worldwide.",
      exam: "What is the earliest clinical sign of vitamin A deficiency?",
    },
    {
      id: "d",
      name: "Vitamin D",
      role: "Calcitriol increases intestinal calcium and phosphate absorption and bone mineralisation; synthesised in skin and activated in liver then kidney.",
      clinical: "Deficiency causes rickets in children (cupping, rachitic rosary, bowing) and osteomalacia in adults; excess causes hypercalcaemia and nephrocalcinosis.",
      highYield: "25-OH-D is the storage form and the test of choice; 1,25-(OH)2-D is the active hormone.",
      exam: "Which form of vitamin D is measured to assess status?",
    },
    {
      id: "e",
      name: "Vitamin E (α-tocopherol)",
      role: "Lipid-soluble antioxidant protecting membrane phospholipids from peroxidation.",
      clinical: "Deficiency in prematurity or fat malabsorption causes haemolytic anaemia and peripheral neuropathy; excess may increase bleeding risk.",
      highYield: "Vitamin E deficiency causes spinocerebellar degeneration and haemolysis.",
      exam: "Which vitamin deficiency causes haemolytic anaemia of the newborn?",
    },
    {
      id: "k",
      name: "Vitamin K",
      role: "Cofactor for gamma-carboxylation of glutamate residues in factors II, VII, IX, X and proteins C and S.",
      clinical: "Deficiency causes prolonged prothrombin time and bleeding; warfarin blocks the vitamin K epoxide reductase cycle; neonates are prophylactically supplemented.",
      highYield: "Warfarin affects the extrinsic pathway first (PT/INR); vitamin K reverses it.",
      exam: "Which clotting factors depend on vitamin K?",
    },
    {
      id: "b1",
      name: "Thiamine (B1)",
      role: "Thiamine pyrophosphate is a cofactor for pyruvate dehydrogenase, alpha-ketoglutarate dehydrogenase, transketolase and branched-chain ketoacid dehydrogenase.",
      clinical: "Dry beriberi (peripheral neuropathy), wet beriberi (high-output cardiac failure) and Wernicke-Korsakoff syndrome; precipitated by glucose loading in alcoholics.",
      highYield: "Give thiamine before glucose in a malnourished patient to avoid Wernicke encephalopathy.",
      exam: "Why is thiamine given before a glucose infusion in alcoholics?",
    },
    {
      id: "b3",
      name: "Niacin (B3)",
      role: "Precursor of NAD+ and NADP+ for redox reactions and ADP-ribosylation.",
      clinical: "Pellagra: dermatitis (Casal necklace), diarrhoea, dementia and death. Hartnup disease and carcinoid syndrome also cause niacin deficiency.",
      highYield: "Tryptophan is a niacin precursor; carcinoid shunts tryptophan to serotonin and causes pellagra.",
      exam: "What are the four Ds of pellagra?",
    },
    {
      id: "b12",
      name: "Vitamin B12 and folate",
      role: "Both needed for one-carbon transfer and thymidylate synthesis; B12 also regenerates methionine synthase and keeps folate in its active form.",
      clinical: "Megaloblastic anaemia with hypersegmented neutrophils; B12 deficiency adds subacute combined degeneration of the cord. Folate deficiency is linked to neural tube defects.",
      highYield: "B12 deficiency raises methylmalonic acid and homocysteine; folate deficiency raises homocysteine only.",
      exam: "Which test distinguishes B12 from folate deficiency?",
    },
    {
      id: "c",
      name: "Vitamin C (ascorbate)",
      role: "Cofactor for prolyl and lysyl hydroxylase in collagen synthesis and a water-soluble antioxidant; also aids iron absorption.",
      clinical: "Scurvy: bleeding gums, perifollicular haemorrhage, poor wound healing, subperiosteal haemorrhage and anaemia.",
      highYield: "Vitamin C is required for collagen hydroxylation; deficiency causes capillary fragility.",
      exam: "Which enzyme requires vitamin C, and what is the consequence of its deficiency?",
    },
  ],
  quiz: [
    { question: "Which vitamins are fat-soluble, and why can they be toxic?", answer: "A, D, E and K; they are stored in liver and adipose tissue rather than excreted." },
    { question: "Which vitamin deficiency causes pellagra?", answer: "Niacin (B3) — dermatitis, diarrhoea and dementia." },
    { question: "Which laboratory test distinguishes B12 from folate deficiency?", answer: "Methylmalonic acid, raised only in B12 deficiency." },
    { question: "Identify the vitamin needed for gamma-carboxylation of clotting factors.", answer: "Vitamin K.", nodeId: "k" },
  ],
};

const ENZYMES: DiagramSpec = {
  id: "enzyme-kinetics",
  title: "Enzymes — Kinetics & Inhibition",
  subtitle: "Km, Vmax, competitive and non-competitive inhibition",
  kind: "pathway",
  visualizationType: "biochemistry-pathway",
  summary:
    "Diagram of enzyme kinetics: substrate binding and the enzyme-substrate complex, the Michaelis-Menten relationship, the meaning of Km and Vmax, Lineweaver-Burk transformation, and the effect of competitive, non-competitive and uncompetitive inhibitors, plus allosteric regulation and cofactors.",
  caption: "Kinetics diagram of enzyme behaviour — a graph-and-model schematic, not a molecular structure.",
  objectives: [
    "Define Km and Vmax and read them from a saturation curve.",
    "Predict how each inhibitor class changes Km and Vmax.",
    "Relate enzyme kinetics to drug action and to inborn errors.",
  ],
  nodes: [
    { id: "enzyme", label: "Enzyme", sub: "active site · specificity", x: 140, y: 170, w: 180, h: 78, color: "#38BDF8" },
    { id: "substrate", label: "Substrate", sub: "concentration [S]", x: 140, y: 330, w: 180, h: 74, color: "#FBBF24" },
    { id: "complex", label: "Enzyme-substrate complex", sub: "ES → product", x: 390, y: 250, w: 220, h: 82, color: "#A78BFA" },
    { id: "product", label: "Product", sub: "reaction velocity", x: 660, y: 170, w: 170, h: 74, color: "#34D399" },
    { id: "km", label: "Km", sub: "[S] at ½ Vmax · affinity", x: 660, y: 320, w: 180, h: 74, color: "#F472B6" },
    { id: "competitive", label: "Competitive inhibitor", sub: "↑ Km · Vmax unchanged", x: 380, y: 450, w: 220, h: 78, color: "#F87171" },
    { id: "noncompetitive", label: "Non-competitive", sub: "Km unchanged · ↓ Vmax", x: 650, y: 470, w: 200, h: 78, color: "#FB923C" },
    { id: "allosteric", label: "Allosteric regulation", sub: "activators / inhibitors away from active site", x: 880, y: 300, w: 200, h: 90, color: "#94A3B8" },
  ],
  edges: [
    { from: "enzyme", to: "complex" },
    { from: "substrate", to: "complex" },
    { from: "complex", to: "product" },
    { from: "complex", to: "km" },
    { from: "competitive", to: "complex", label: "competes at active site", dashed: true },
    { from: "noncompetitive", to: "enzyme", label: "binds elsewhere", dashed: true },
    { from: "allosteric", to: "enzyme", dashed: true },
  ],
  stages: [
    {
      id: "michaelis",
      label: "1 · Michaelis-Menten behaviour",
      description:
        "Velocity rises with substrate concentration and plateaus at Vmax when all enzyme is saturated. Km is the substrate concentration giving half of Vmax and is inversely related to affinity. At low [S] the reaction is first order; at high [S] it is zero order.",
      highlight: ["substrate", "complex", "km", "product"],
    },
    {
      id: "inhibition",
      label: "2 · Inhibition",
      description:
        "Competitive inhibitors bind the active site: Km rises, Vmax is unchanged, and inhibition is reversed by more substrate (methotrexate, statins). Non-competitive inhibitors bind elsewhere and lower Vmax without changing Km. Uncompetitive inhibitors bind only the ES complex and lower both.",
      highlight: ["competitive", "noncompetitive", "complex"],
    },
    {
      id: "regulation",
      label: "3 · Regulation in the body",
      description:
        "Allosteric effectors change enzyme shape and activity (F2,6BP on PFK-1), covalent modification (phosphorylation) switches enzymes on or off, and cofactors such as vitamins are required for catalysis. Enzyme concentration itself is regulated by induction and repression.",
      highlight: ["allosteric", "enzyme"],
    },
  ],
  parts: [
    {
      id: "km",
      name: "Km and affinity",
      role: "Km is the substrate concentration at half-maximal velocity; a low Km means high affinity. It is an intrinsic property of the enzyme and is unchanged by enzyme concentration.",
      clinical: "Hexokinase has a low Km (high affinity) and glucokinase a high Km, which is why glucokinase acts as a glucose sensor in beta cells and liver.",
      highYield: "Competitive inhibition increases Km with unchanged Vmax; non-competitive lowers Vmax with unchanged Km.",
      exam: "Which inhibitor raises Km but leaves Vmax unchanged?",
    },
    {
      id: "competitive",
      name: "Competitive inhibition",
      role: "Inhibitor resembles the substrate and occupies the active site reversibly; higher substrate overcomes it.",
      clinical: "Methotrexate inhibits dihydrofolate reductase, statins inhibit HMG-CoA reductase, and ethanol competitively inhibits methanol metabolism.",
      highYield: "Competitive inhibition: ↑ apparent Km, same Vmax, overcome by substrate.",
      exam: "Why is fomepizole used in methanol poisoning?",
    },
    {
      id: "noncompetitive",
      name: "Non-competitive inhibition",
      role: "Inhibitor binds a site other than the active site and reduces the number of functional enzyme molecules; increasing substrate does not reverse it.",
      clinical: "Heavy-metal binding and irreversible enzyme inhibitors (aspirin on COX, organophosphates on AChE) behave this way.",
      highYield: "Non-competitive: Vmax falls, Km unchanged, not overcome by substrate.",
      exam: "How does an irreversible inhibitor differ from a competitive one on a Lineweaver-Burk plot?",
    },
    {
      id: "allosteric",
      name: "Allosteric regulation",
      role: "Effectors bind regulatory sites and shift the enzyme between active and inactive conformations, often producing a sigmoid velocity curve in multi-subunit enzymes.",
      clinical: "F2,6BP activates PFK-1; ATP, citrate and NADH inhibit key enzymes of glycolysis and the TCA cycle.",
      highYield: "Allosteric enzymes show sigmoid kinetics and are the main points of metabolic regulation.",
      exam: "Why do allosteric enzymes have a sigmoid saturation curve?",
    },
    {
      id: "complex",
      name: "Enzyme-substrate complex",
      role: "Transient complex in which catalysis occurs; the active site lowers activation energy by proximity, orientation and acid-base or covalent catalysis.",
      clinical: "Inborn errors affect one step; measuring the substrate-to-product ratio localises the block.",
      highYield: "Enzymes lower activation energy but do not change the equilibrium constant.",
      exam: "Do enzymes change the equilibrium of a reaction?",
    },
  ],
  quiz: [
    { question: "What is Km, and what does a low Km mean?", answer: "The substrate concentration at half Vmax; a low Km indicates high affinity." },
    { question: "Which inhibitor class raises Km without changing Vmax?", answer: "Competitive inhibition." },
    { question: "How does non-competitive inhibition affect the Lineweaver-Burk plot?", answer: "The y-intercept (1/Vmax) rises while the x-intercept (−1/Km) is unchanged." },
    { question: "Identify the kinetic parameter that reflects enzyme affinity.", answer: "Km.", nodeId: "km" },
  ],
};

const DNA_REPLICATION: DiagramSpec = {
  id: "dna-replication",
  title: "DNA Replication & Repair",
  subtitle: "Semi-conservative synthesis and the repair pathways",
  kind: "pathway",
  visualizationType: "biochemistry-pathway",
  summary:
    "Diagram of DNA replication: origin recognition and helicase unwinding, primase and RNA primers, DNA polymerase III synthesising the leading strand continuously and the lagging strand as Okazaki fragments, polymerase I and ligase completing the strands, plus mismatch, base-excision, nucleotide-excision and double-strand break repair with the diseases caused by their failure.",
  caption: "Mechanism diagram of DNA replication and repair — a process schematic, not a molecular model.",
  objectives: [
    "Contrast leading and lagging strand synthesis and name each enzyme.",
    "Match each repair pathway to the lesion it fixes.",
    "Link repair defects to xeroderma pigmentosum, Lynch syndrome and Fanconi anaemia.",
  ],
  nodes: [
    { id: "origin", label: "Origin & helicase", sub: "unwinding · replication fork", x: 130, y: 170, w: 200, h: 80, color: "#38BDF8" },
    { id: "primase", label: "Primase", sub: "RNA primer", x: 360, y: 170, w: 170, h: 74, color: "#FBBF24" },
    { id: "leading", label: "Leading strand", sub: "DNA pol III · continuous 5'→3'", x: 590, y: 110, w: 220, h: 78, color: "#34D399" },
    { id: "lagging", label: "Lagging strand", sub: "Okazaki fragments", x: 590, y: 250, w: 200, h: 78, color: "#A78BFA" },
    { id: "ligase", label: "Ligase", sub: "seals nicks after pol I", x: 850, y: 180, w: 170, h: 74, color: "#F472B6" },
    { id: "mmr", label: "Mismatch repair", sub: "MSH2 · Lynch syndrome", x: 590, y: 400, w: 210, h: 78, color: "#F87171" },
    { id: "ner", label: "Nucleotide excision repair", sub: "UV dimers · xeroderma pigmentosum", x: 850, y: 400, w: 230, h: 84, color: "#FB923C" },
    { id: "dsb", label: "Double-strand break repair", sub: "HR / NHEJ · BRCA, Fanconi", x: 850, y: 530, w: 220, h: 74, color: "#94A3B8" },
  ],
  edges: [
    { from: "origin", to: "primase" },
    { from: "primase", to: "leading" },
    { from: "primase", to: "lagging" },
    { from: "leading", to: "ligase" },
    { from: "lagging", to: "ligase" },
    { from: "mmr", to: "origin", label: "corrects replication errors", dashed: true },
    { from: "ner", to: "leading", label: "removes UV damage", dashed: true },
    { from: "dsb", to: "origin", dashed: true },
  ],
  stages: [
    {
      id: "synthesis",
      label: "1 · Semi-conservative synthesis",
      description:
        "Helicase unwinds at the origin, topoisomerase relieves supercoiling and single-strand proteins stabilise the template. Primase lays an RNA primer, and DNA polymerase III extends 5'→3': continuously on the leading strand, and discontinuously as Okazaki fragments on the lagging strand. Polymerase I replaces primers and ligase seals the nicks.",
      highlight: ["origin", "primase", "leading", "lagging", "ligase"],
    },
    {
      id: "repair",
      label: "2 · Repair pathways",
      description:
        "Mismatch repair fixes replication errors (MSH2/MLH1). Base excision repair removes small damaged bases (uracil glycosylase). Nucleotide excision repair removes bulky adducts and UV pyrimidine dimers. Double-strand breaks are repaired by homologous recombination (BRCA1/2) or non-homologous end joining.",
      highlight: ["mmr", "ner", "dsb"],
    },
    {
      id: "clinical",
      label: "3 · When repair fails",
      description:
        "Mismatch repair loss causes Lynch syndrome (hereditary non-polyposis colorectal cancer) with microsatellite instability. Nucleotide excision repair loss causes xeroderma pigmentosum with photosensitivity and skin cancer. BRCA1/2 loss causes breast and ovarian cancer; Fanconi anaemia causes marrow failure and cancer susceptibility.",
      highlight: ["mmr", "ner", "dsb"],
    },
  ],
  parts: [
    {
      id: "leading",
      name: "Leading strand",
      role: "Synthesised continuously in the 5'→3' direction towards the replication fork by DNA polymerase III.",
      clinical: "Chain termination drugs (acyclovir, zidovudine) act on viral polymerases and arrest this synthesis.",
      highYield: "DNA polymerase reads the template 3'→5' and synthesises 5'→3', so only the leading strand is continuous.",
      exam: "Why is one strand synthesised continuously and the other in fragments?",
    },
    {
      id: "lagging",
      name: "Lagging strand and Okazaki fragments",
      role: "Primed repeatedly and synthesised away from the fork as short Okazaki fragments, joined by ligase.",
      clinical: "DNA ligase I deficiency causes immunodeficiency with radiosensitivity.",
      highYield: "Okazaki fragments are joined by DNA ligase after polymerase I removes the RNA primer.",
      exam: "Which enzyme joins Okazaki fragments?",
    },
    {
      id: "ner",
      name: "Nucleotide excision repair",
      role: "Recognises helix-distorting lesions such as UV pyrimidine dimers, excises a short oligonucleotide and resynthesises using the intact strand.",
      clinical: "Xeroderma pigmentosum causes severe photosensitivity, freckling and early skin cancers; Cockayne syndrome adds developmental delay.",
      highYield: "NER defect = xeroderma pigmentosum; avoid UV and screen for skin cancer.",
      exam: "Which repair pathway is defective in xeroderma pigmentosum?",
    },
    {
      id: "mmr",
      name: "Mismatch repair",
      role: "Detects mispaired bases and small insertion-deletion loops in newly synthesised DNA, excising the newer strand.",
      clinical: "Lynch syndrome (MSH2, MLH1, MSH6, PMS2): right-sided colorectal cancer, endometrial and ovarian cancer, microsatellite instability.",
      highYield: "MMR loss → microsatellite instability; test with immunohistochemistry or MSI testing.",
      exam: "Which hereditary cancer syndrome results from mismatch repair loss?",
    },
    {
      id: "dsb",
      name: "Double-strand break repair",
      role: "Homologous recombination uses a sister chromatid template (S/G2 phase); non-homologous end joining ligates broken ends directly and is error-prone.",
      clinical: "BRCA1/2 loss forces reliance on error-prone repair; PARP inhibitors exploit this synthetic lethality in ovarian and breast cancer.",
      highYield: "PARP inhibitors are selectively lethal to BRCA-mutant cells (synthetic lethality).",
      exam: "Why are PARP inhibitors effective in BRCA-mutant tumours?",
    },
    {
      id: "origin",
      name: "Replication origin and helicase",
      role: "Origins are AT-rich and licensed once per cell cycle; helicase (MCM complex) unwinds the duplex and topoisomerase relieves torsional stress.",
      clinical: "Quinolones inhibit bacterial DNA gyrase (topoisomerase II); etoposide inhibits human topoisomerase II.",
      highYield: "Topoisomerase inhibitors are the target of quinolones (bacterial) and etoposide (human).",
      exam: "Which enzyme do fluoroquinolones inhibit?",
    },
  ],
  quiz: [
    { question: "Which enzyme joins Okazaki fragments?", answer: "DNA ligase, after DNA polymerase I removes the RNA primer." },
    { question: "Which repair defect causes Lynch syndrome?", answer: "Mismatch repair (MSH2/MLH1), producing microsatellite instability." },
    { question: "Why are PARP inhibitors selectively toxic to BRCA-mutant cells?", answer: "Synthetic lethality: blocking a second repair pathway leaves the cell unable to repair double-strand breaks." },
    { question: "Identify the repair pathway that removes UV pyrimidine dimers.", answer: "Nucleotide excision repair.", nodeId: "ner" },
  ],
};

const PROTEIN_SYNTHESIS: DiagramSpec = {
  id: "protein-synthesis",
  title: "Protein Synthesis & Folding",
  subtitle: "Transcription → translation → folding → degradation",
  kind: "pathway",
  visualizationType: "biochemistry-pathway",
  summary:
    "Diagram of gene expression: RNA polymerase II transcription with capping, polyadenylation and splicing, ribosomal translation with tRNA and the genetic code, post-translational modification and chaperone-assisted folding, and ubiquitin-proteasome degradation, with the classic mutations and folding diseases at each step.",
  caption: "Pathway diagram of protein synthesis and folding — a process schematic, not a molecular structure.",
  objectives: [
    "Sequence transcription, RNA processing, translation and folding.",
    "Describe the effect of a point mutation, frameshift and splice-site mutation.",
    "Explain protein misfolding diseases and how the cell handles them.",
  ],
  nodes: [
    { id: "transcription", label: "Transcription", sub: "RNA polymerase II · TATA box", x: 140, y: 170, w: 200, h: 80, color: "#38BDF8" },
    { id: "processing", label: "RNA processing", sub: "5' cap · poly-A · splicing", x: 380, y: 170, w: 200, h: 80, color: "#FBBF24" },
    { id: "translation", label: "Translation", sub: "ribosome · tRNA · AUG", x: 620, y: 170, w: 190, h: 78, color: "#34D399" },
    { id: "folding", label: "Folding & modification", sub: "chaperones · glycosylation", x: 850, y: 170, w: 210, h: 82, color: "#A78BFA" },
    { id: "mutation", label: "Mutation types", sub: "missense · nonsense · frameshift", x: 620, y: 340, w: 210, h: 82, color: "#F87171" },
    { id: "misfold", label: "Misfolding disease", sub: "CFTR ΔF508 · α1-antitrypsin · prion", x: 850, y: 340, w: 230, h: 84, color: "#F472B6" },
    { id: "proteasome", label: "Ubiquitin-proteasome", sub: "degradation of misfolded protein", x: 620, y: 480, w: 220, h: 76, color: "#94A3B8" },
    { id: "function", label: "Functional protein", sub: "structure determines function", x: 380, y: 480, w: 200, h: 74, color: "#60A5FA" },
  ],
  edges: [
    { from: "transcription", to: "processing" },
    { from: "processing", to: "translation" },
    { from: "translation", to: "folding" },
    { from: "folding", to: "function" },
    { from: "mutation", to: "translation", label: "altered protein", dashed: true },
    { from: "misfold", to: "proteasome", label: "degraded", dashed: true },
    { from: "folding", to: "misfold" },
  ],
  stages: [
    {
      id: "transcription",
      label: "1 · Transcription and processing",
      description:
        "RNA polymerase II binds the promoter with transcription factors, synthesises pre-mRNA, then the transcript is capped at the 5' end, polyadenylated and spliced by the spliceosome. Mature mRNA is exported to the cytoplasm.",
      highlight: ["transcription", "processing"],
    },
    {
      id: "translation",
      label: "2 · Translation",
      description:
        "The ribosome initiates at AUG with the initiator tRNA, reads codons 5'→3' in the A, P and E sites, and terminates at a stop codon. tRNA charging by aminoacyl-tRNA synthetases enforces the genetic code; wobble allows one tRNA to read several codons.",
      highlight: ["translation"],
    },
    {
      id: "folding",
      label: "3 · Folding, modification and disposal",
      description:
        "Chaperones (HSP70, HSP90) guide folding; the endoplasmic reticulum applies quality control with glycosylation and disulfide bond formation. Misfolded proteins are ubiquitinated and destroyed by the proteasome. CFTR ΔF508 is degraded before reaching the membrane; prion protein converts normal PrP to an insoluble form.",
      highlight: ["folding", "misfold", "proteasome", "function"],
    },
  ],
  parts: [
    {
      id: "transcription",
      name: "RNA polymerase II",
      role: "Transcribes protein-coding genes; requires general transcription factors and a TATA box; inhibited by actinomycin D and alpha-amanitin.",
      clinical: "Alpha-amanitin from the death cap mushroom inhibits RNA polymerase II and causes fulminant hepatic failure.",
      highYield: "RNA pol I makes rRNA, pol II mRNA, pol III tRNA and 5S rRNA.",
      exam: "Which RNA polymerase is inhibited by alpha-amanitin?",
    },
    {
      id: "processing",
      name: "RNA processing",
      role: "5' cap for stability and translation, poly-A tail, and splicing out of introns by the spliceosome with snRNPs.",
      clinical: "Splice-site mutations cause beta-thalassaemia and some cases of familial dysautonomia; alternative splicing generates isoforms.",
      highYield: "Introns are removed by the spliceosome; mutations at splice sites are a common cause of thalassaemia.",
      exam: "What does the spliceosome recognise at an intron boundary?",
    },
    {
      id: "translation",
      name: "Ribosome and tRNA",
      role: "Ribosomal RNA catalyses peptide bond formation; tRNA brings amino acids and reads codons antiparallel to the mRNA.",
      clinical: "Many antibiotics target the bacterial ribosome (aminoglycosides 30S, macrolides 50S); diphtheria toxin ADP-ribosylates eEF2.",
      highYield: "Aminoglycosides bind the 30S subunit and cause misreading; chloramphenicol binds the 50S peptidyl transferase.",
      exam: "Which ribosomal subunit do aminoglycosides target?",
    },
    {
      id: "mutation",
      name: "Mutation types",
      role: "Missense changes one amino acid, nonsense creates a premature stop, frameshift alters all downstream codons, and silent mutations do not change the protein.",
      clinical: "Sickle cell disease is a missense mutation (Glu6Val in beta-globin); Duchenne dystrophy is a frameshift; familial hypercholesterolaemia is often a missense change in the LDL receptor.",
      highYield: "Frameshift and nonsense mutations usually cause loss of function; missense may be gain or loss.",
      exam: "Classify the sickle cell mutation.",
    },
    {
      id: "folding",
      name: "Protein folding and chaperones",
      role: "Chaperones prevent aggregation and guide folding; the unfolded protein response adjusts folding capacity or triggers apoptosis.",
      clinical: "Alpha-1-antitrypsin deficiency folds abnormally and accumulates in hepatocytes, causing cirrhosis, while the lungs lose antiprotease protection and develop emphysema.",
      highYield: "Misfolding can cause disease by loss of function or by toxic accumulation.",
      exam: "Why does alpha-1-antitrypsin deficiency cause both liver and lung disease?",
    },
    {
      id: "proteasome",
      name: "Ubiquitin-proteasome system",
      role: "Ubiquitin tags misfolded or short-lived proteins for ATP-dependent degradation by the 26S proteasome.",
      clinical: "Bortezomib inhibits the proteasome in multiple myeloma; defective degradation contributes to neurodegenerative disease.",
      highYield: "Ubiquitination targets proteins for proteasomal degradation; bortezomib is a proteasome inhibitor.",
      exam: "What does ubiquitination signal?",
    },
    {
      id: "function",
      name: "Structure-function relationship",
      role: "Primary sequence determines secondary, tertiary and quaternary structure, and structure determines function; post-translational modification fine-tunes activity.",
      clinical: "Haemoglobin S polymerises when deoxygenated because a surface valine allows hydrophobic interaction; enzyme activity depends on correct active-site geometry.",
      highYield: "Denaturation destroys function without breaking peptide bonds; proteolysis breaks them.",
      exam: "What is the difference between denaturation and hydrolysis?",
    },
  ],
  quiz: [
    { question: "Which RNA polymerase transcribes mRNA, and what inhibits it?", answer: "RNA polymerase II; alpha-amanitin inhibits it." },
    { question: "Which mutation type shifts the reading frame?", answer: "A frameshift — an insertion or deletion that is not a multiple of three bases." },
    { question: "Why does CFTR ΔF508 fail to reach the membrane?", answer: "It misfolds and is retained and degraded by ER quality control rather than trafficking to the apical membrane." },
    { question: "Identify the organelle that translates mRNA into protein.", answer: "The ribosome.", nodeId: "translation" },
  ],
};

// ── Pharmacology ────────────────────────────────────────────

const PHARMACOKINETICS: DiagramSpec = {
  id: "pharmacokinetics",
  title: "Pharmacokinetics — ADME, Vd & Clearance",
  subtitle: "First-order vs zero-order · loading and maintenance dose",
  kind: "pathway",
  visualizationType: "pharmacology-simulation",
  summary:
    "Diagram of drug disposition: absorption and first-pass metabolism (bioavailability), distribution and volume of distribution, hepatic and renal clearance, half-life and the approach to steady state, and the equations for loading and maintenance dose. Contrasts first-order elimination with saturable zero-order kinetics using phenytoin, ethanol and high-dose aspirin.",
  caption: "Pharmacokinetic diagram — a compartment and equation schematic, not patient data.",
  objectives: [
    "Define bioavailability, volume of distribution, clearance and half-life and relate them mathematically.",
    "Predict how many half-lives are needed to reach steady state or to eliminate a drug.",
    "Recognise the drugs that follow zero-order kinetics and why toxicity follows.",
  ],
  nodes: [
    { id: "dose", label: "Dose", sub: "route · formulation", x: 130, y: 160, w: 170, h: 74, color: "#38BDF8" },
    { id: "absorption", label: "Absorption", sub: "first-pass metabolism · F", x: 360, y: 160, w: 200, h: 80, color: "#FBBF24" },
    { id: "distribution", label: "Distribution", sub: "Vd = dose / [plasma]", x: 610, y: 160, w: 200, h: 80, color: "#34D399" },
    { id: "clearance", label: "Clearance", sub: "hepatic + renal · CL", x: 850, y: 160, w: 180, h: 78, color: "#F87171" },
    { id: "half-life", label: "Half-life", sub: "t½ = 0.693 × Vd / CL", x: 850, y: 320, w: 200, h: 80, color: "#A78BFA" },
    { id: "steadystate", label: "Steady state", sub: "4-5 half-lives", x: 610, y: 320, w: 190, h: 78, color: "#F472B6" },
    { id: "dosing", label: "Dosing", sub: "loading = Vd × target/F · maintenance = CL × target/F", x: 360, y: 340, w: 300, h: 90, color: "#60A5FA" },
    { id: "zero", label: "Zero order", sub: "phenytoin · ethanol · high-dose aspirin", x: 130, y: 360, w: 200, h: 86, color: "#FB923C" },
  ],
  edges: [
    { from: "dose", to: "absorption" },
    { from: "absorption", to: "distribution" },
    { from: "distribution", to: "clearance" },
    { from: "clearance", to: "half-life" },
    { from: "half-life", to: "steadystate" },
    { from: "steadystate", to: "dosing" },
    { from: "zero", to: "clearance", label: "saturated elimination", dashed: true },
  ],
  stages: [
    {
      id: "adme",
      label: "1 · Absorption and distribution",
      description:
        "Bioavailability F is the fraction of the dose reaching systemic circulation; oral drugs lose some to first-pass hepatic metabolism. Volume of distribution Vd = dose / plasma concentration: a large Vd means extensive tissue uptake (chloroquine, digoxin), a small Vd means the drug stays in plasma (heparin, warfarin).",
      highlight: ["dose", "absorption", "distribution"],
    },
    {
      id: "elimination",
      label: "2 · Clearance and half-life",
      description:
        "Clearance is the volume of plasma cleared per unit time (CL = dose rate / concentration). Half-life t½ = 0.693 × Vd / CL determines dosing frequency: about 4-5 half-lives to reach steady state and 4-5 to eliminate the drug. Loading dose depends on Vd; maintenance dose depends on CL and F.",
      highlight: ["clearance", "half-life", "steadystate", "dosing"],
    },
    {
      id: "zero-order",
      label: "3 · Saturable (zero-order) elimination",
      description:
        "Most drugs are eliminated first order (a constant fraction per unit time). Phenytoin, ethanol and high-dose aspirin saturate their enzymes, so a constant amount is eliminated per unit time; a small dose increase can then produce a large, unpredictable rise in plasma level and toxicity.",
      highlight: ["zero", "clearance"],
    },
  ],
  parts: [
    {
      id: "absorption",
      name: "Bioavailability and first-pass effect",
      role: "F = (amount reaching systemic circulation / dose) × 100%. Oral drugs absorbed into portal blood are partly inactivated by the liver before reaching the circulation.",
      clinical: "Nitroglycerin has almost no oral bioavailability and is given sublingually; propranolol and morphine have extensive first-pass metabolism.",
      highYield: "High first-pass effect → low oral bioavailability; sublingual and IV routes bypass it.",
      exam: "Why is glyceryl trinitrate given sublingually?",
    },
    {
      id: "distribution",
      name: "Volume of distribution",
      role: "Vd = amount of drug in body / plasma concentration; it is a theoretical volume relating dose to measured concentration.",
      clinical: "Large Vd drugs (tricyclics, digoxin) are poorly removed by dialysis; small Vd drugs (lithium, aspirin, aminoglycosides) are dialysable.",
      highYield: "Vd large → tissue-bound, not dialysable. Vd small → plasma-bound, dialysable.",
      exam: "Which overdose is amenable to haemodialysis, and why?",
    },
    {
      id: "clearance",
      name: "Clearance",
      role: "CL = (hepatic + renal clearance); hepatic clearance depends on liver blood flow and intrinsic enzyme activity, renal clearance on filtration and secretion.",
      clinical: "Dose reduction is needed in hepatic or renal impairment for drugs cleared by those routes (e.g. gentamicin in renal failure).",
      highYield: "CL determines the maintenance dose; Vd determines the loading dose.",
      exam: "Which parameter changes the loading dose and which changes the maintenance dose?",
    },
    {
      id: "half-life",
      name: "Half-life and steady state",
      role: "T½ is the time for plasma concentration to halve; steady state is reached after 4-5 half-lives regardless of dose.",
      clinical: "A long half-life allows once-daily dosing (amlodipine, digoxin); a short half-life needs frequent dosing or a sustained-release formulation.",
      highYield: "Steady state in 4-5 half-lives; ~94-97% of steady state by 5.",
      exam: "How many half-lives does it take to reach steady state?",
    },
    {
      id: "zero",
      name: "Zero-order kinetics",
      role: "Elimination enzymes are saturated, so the rate is constant and independent of concentration; half-life is not constant and rises with dose.",
      clinical: "Phenytoin toxicity from a small dose increase; ethanol elimination; high-dose aspirin shifts from first to zero order and causes salicylate toxicity.",
      highYield: "Zero order = saturation. Drugs: phenytoin, ethanol, salicylates at high dose, warfarin at high dose.",
      exam: "Why does a small increase in phenytoin dose cause toxicity?",
    },
    {
      id: "dosing",
      name: "Loading and maintenance dose",
      role: "Loading dose = (Vd × target concentration) / F; maintenance dose = (CL × target concentration × dosing interval) / F.",
      clinical: "Loading is used when a therapeutic level is needed immediately (digoxin, amiodarone, phenytoin); maintenance follows.",
      highYield: "Loading dose depends on Vd; maintenance dose depends on clearance.",
      exam: "Write the equations for loading and maintenance dose.",
    },
  ],
  quiz: [
    { question: "Which parameter determines the loading dose?", answer: "Volume of distribution (with bioavailability)." },
    { question: "How many half-lives to reach steady state?", answer: "About 4-5." },
    { question: "Name three drugs with zero-order kinetics.", answer: "Phenytoin, ethanol and high-dose aspirin." },
    { question: "Identify the parameter that describes the apparent space into which a drug distributes.", answer: "Volume of distribution.", nodeId: "distribution" },
  ],
};

const ANTIBIOTICS: DiagramSpec = {
  id: "antibiotics-mechanisms",
  title: "Antibiotics — Mechanisms of Action",
  subtitle: "Cell wall · protein synthesis · nucleic acid · folate · membrane",
  kind: "mechanism",
  visualizationType: "pharmacology-simulation",
  summary:
    "Mechanism diagram grouping antibacterials by target: cell wall (beta-lactams, vancomycin), 30S ribosome (aminoglycosides, tetracyclines), 50S ribosome (macrolides, chloramphenicol, clindamycin, linezolid), nucleic acid (quinolones, rifampicin), folate synthesis (sulfonamides, trimethoprim) and membrane (daptomycin, polymyxin), with the resistance mechanism and adverse effect of each group.",
  caption: "Mechanism chart of antibiotics — a target schematic, not a molecular model.",
  objectives: [
    "Group antibiotics by their molecular target.",
    "Match each group to its characteristic toxicity and resistance mechanism.",
    "Choose an agent for the common clinical scenarios tested in NEET-PG.",
  ],
  nodes: [
    { id: "wall", label: "Cell wall", sub: "peptidoglycan synthesis", x: 160, y: 150, w: 190, h: 82, color: "#38BDF8" },
    { id: "beta", label: "Beta-lactams", sub: "penicillins · cephalosporins · carbapenems", x: 400, y: 110, w: 250, h: 82, color: "#60A5FA" },
    { id: "vanco", label: "Vancomycin", sub: "binds D-Ala-D-Ala", x: 400, y: 230, w: 190, h: 74, color: "#818CF8" },
    { id: "30s", label: "30S ribosome", sub: "aminoglycosides · tetracyclines", x: 700, y: 110, w: 230, h: 82, color: "#34D399" },
    { id: "50s", label: "50S ribosome", sub: "macrolides · chloramphenicol · clindamycin", x: 700, y: 240, w: 260, h: 84, color: "#FBBF24" },
    { id: "dna", label: "DNA / RNA", sub: "quinolones (gyrase) · rifampicin (RNA pol)", x: 700, y: 380, w: 280, h: 84, color: "#F472B6" },
    { id: "folate", label: "Folate pathway", sub: "sulfonamides · trimethoprim", x: 400, y: 380, w: 230, h: 80, color: "#FB923C" },
    { id: "membrane", label: "Cell membrane", sub: "daptomycin · polymyxin", x: 160, y: 320, w: 200, h: 80, color: "#94A3B8" },
    { id: "resistance", label: "Resistance", sub: "beta-lactamase · efflux · target change", x: 160, y: 470, w: 230, h: 80, color: "#F87171" },
  ],
  edges: [
    { from: "beta", to: "wall" },
    { from: "vanco", to: "wall" },
    { from: "30s", to: "wall", dashed: true },
    { from: "50s", to: "30s", dashed: true },
    { from: "folate", to: "dna", label: "thymidine block", dashed: true },
    { from: "resistance", to: "beta", dashed: true },
    { from: "membrane", to: "wall", dashed: true },
  ],
  stages: [
    {
      id: "wall",
      label: "1 · Cell wall and membrane",
      description:
        "Beta-lactams (penicillins, cephalosporins, carbapenems) acylate penicillin-binding proteins and block peptidoglycan cross-linking — bactericidal, and antagonised by beta-lactamases. Vancomycin binds D-Ala-D-Ala and is reserved for MRSA and C. difficile. Daptomycin and polymyxin disrupt the membrane.",
      highlight: ["wall", "beta", "vanco", "membrane"],
    },
    {
      id: "protein",
      label: "2 · Protein synthesis",
      description:
        "Aminoglycosides bind the 30S subunit, cause misreading and are bactericidal (nephrotoxic, ototoxic). Tetracyclines block the A site and stain teeth. Macrolides, chloramphenicol, clindamycin and linezolid act on the 50S subunit — bacteriostatic except linezolid.",
      highlight: ["30s", "50s"],
    },
    {
      id: "nucleic",
      label: "3 · Nucleic acid and folate targets",
      description:
        "Fluoroquinolones inhibit DNA gyrase (topoisomerase II); rifampicin inhibits bacterial RNA polymerase and is used for tuberculosis and MRSA. Sulfonamides inhibit dihydropteroate synthase and trimethoprim inhibits dihydrofolate reductase — sequentially blocking folate synthesis. Resistance arises by enzymatic inactivation, efflux pumps, target modification and reduced permeability.",
      highlight: ["dna", "folate", "resistance"],
    },
  ],
  parts: [
    {
      id: "beta",
      name: "Beta-lactams",
      role: "Bind penicillin-binding proteins and inhibit transpeptidation of peptidoglycan; bactericidal, time-dependent killing.",
      clinical: "Hypersensitivity is common; beta-lactamase inhibitors (clavulanate, tazobactam, avibactam) extend spectrum. MRSA resistance is due to altered PBP2a (mecA).",
      highYield: "Beta-lactams are bactericidal and time-dependent; add an inhibitor for beta-lactamase producers.",
      exam: "What is the mechanism of MRSA resistance to methicillin?",
    },
    {
      id: "vanco",
      name: "Vancomycin",
      role: "Glycopeptide that binds D-Ala-D-Ala and blocks polymerisation and cross-linking; bactericidal against Gram-positives.",
      clinical: "Used for MRSA and oral vancomycin for C. difficile colitis; infusion reaction ('red man syndrome') from histamine release; nephrotoxic and ototoxic.",
      highYield: "Vancomycin is too large to cross the Gram-negative outer membrane — Gram-positive only.",
      exam: "Why is vancomycin inactive against Gram-negative organisms?",
    },
    {
      id: "30s",
      name: "30S inhibitors",
      role: "Aminoglycosides bind the 30S subunit and cause codon misreading and polysome disruption; tetracyclines block aminoacyl-tRNA binding to the A site.",
      clinical: "Aminoglycosides: nephrotoxicity, ototoxicity, neuromuscular blockade. Tetracyclines: teeth discolouration, photosensitivity, avoid in pregnancy and children.",
      highYield: "Aminoglycosides are concentration-dependent bactericidal with a post-antibiotic effect; monitor levels.",
      exam: "Which antibiotic class is contraindicated in children because of dental staining?",
    },
    {
      id: "50s",
      name: "50S inhibitors",
      role: "Macrolides block translocation, chloramphenicol blocks peptidyl transferase, clindamycin blocks translocation and linezolid blocks initiation.",
      clinical: "Macrolides prolong QT; chloramphenicol causes aplastic anaemia and grey baby syndrome; clindamycin predisposes to C. difficile.",
      highYield: "Chloramphenicol is bacteriostatic and causes dose-independent aplastic anaemia.",
      exam: "Which antibiotic causes grey baby syndrome?",
    },
    {
      id: "dna",
      name: "Nucleic acid inhibitors",
      role: "Fluoroquinolones inhibit DNA gyrase (and topoisomerase IV); rifampicin inhibits DNA-dependent RNA polymerase.",
      clinical: "Quinolones: tendinopathy, QT prolongation, avoid in children and pregnancy. Rifampicin: orange secretions, potent CYP inducer, hepatitis.",
      highYield: "Rifampicin is a strong CYP3A4 inducer and colours body fluids orange.",
      exam: "Why must rifampicin be combined with other drugs in tuberculosis?",
    },
    {
      id: "folate",
      name: "Folate synthesis inhibitors",
      role: "Sulfonamides are competitive inhibitors of dihydropteroate synthase; trimethoprim inhibits bacterial dihydrofolate reductase with much higher affinity than the human enzyme.",
      clinical: "Co-trimoxazole is used for Pneumocystis, nocardia and urinary infection; causes megaloblastic anaemia (give folinic acid), rash and hyperkalaemia.",
      highYield: "Sulfonamides + trimethoprim block sequential steps — synergistic bacteriostatic combination.",
      exam: "What is the rationale for combining a sulfonamide with trimethoprim?",
    },
    {
      id: "resistance",
      name: "Mechanisms of resistance",
      role: "Enzymatic inactivation (beta-lactamase, aminoglycoside-modifying enzymes), efflux pumps, target modification (PBP2a, ribosomal methylation) and reduced permeability.",
      clinical: "Extended-spectrum beta-lactamases and carbapenemases (NDM-1) limit treatment options; combination therapy reduces resistance emergence.",
      highYield: "erm methylation confers macrolide-lincosamide resistance; mecA confers methicillin resistance.",
      exam: "Name four mechanisms of antibiotic resistance.",
    },
  ],
  quiz: [
    { question: "Which antibiotic class inhibits dihydropteroate synthase?", answer: "Sulfonamides (folate synthesis inhibitors)." },
    { question: "Which agents inhibit the 30S ribosomal subunit?", answer: "Aminoglycosides and tetracyclines." },
    { question: "Why is vancomycin Gram-positive only?", answer: "It cannot cross the Gram-negative outer membrane." },
    { question: "Identify the target of fluoroquinolones.", answer: "DNA gyrase (topoisomerase II).", nodeId: "dna" },
  ],
};

const NSAIDS: DiagramSpec = {
  id: "nsaid-mechanism",
  title: "NSAIDs — COX Inhibition & Consequences",
  subtitle: "COX-1 vs COX-2 · the therapeutic / adverse trade-off",
  kind: "mechanism",
  visualizationType: "pharmacology-simulation",
  summary:
    "Mechanism diagram of NSAIDs: arachidonic acid released by phospholipase A2 is converted by COX-1 and COX-2 to prostaglandins and thromboxane. COX-1 maintains gastric mucosa, renal perfusion and platelet function, while COX-2 mediates inflammation, pain and fever — which explains both the therapeutic effect and the gastrointestinal, renal and cardiovascular adverse effects.",
  caption: "Mechanism diagram of NSAID action — a pathway schematic, not a molecular model.",
  objectives: [
    "Distinguish the roles of COX-1 and COX-2.",
    "Predict the adverse effects of non-selective versus COX-2-selective NSAIDs.",
    "Explain the antiplatelet action of low-dose aspirin.",
  ],
  nodes: [
    { id: "aa", label: "Arachidonic acid", sub: "phospholipase A2", x: 150, y: 250, w: 200, h: 80, color: "#FBBF24" },
    { id: "cox1", label: "COX-1", sub: "constitutive · housekeeping", x: 410, y: 140, w: 190, h: 80, color: "#38BDF8" },
    { id: "cox2", label: "COX-2", sub: "inducible · inflammation", x: 410, y: 350, w: 190, h: 80, color: "#F87171" },
    { id: "protection", label: "Gastric / renal / platelet", sub: "mucus, HCO3−, TBF2, perfusion", x: 700, y: 100, w: 240, h: 86, color: "#34D399" },
    { id: "inflammation", label: "Pain, fever, inflammation", sub: "PGE2 · PGI2", x: 700, y: 330, w: 230, h: 80, color: "#F472B6" },
    { id: "aspirin", label: "Aspirin", sub: "irreversible acetylation", x: 150, y: 450, w: 190, h: 76, color: "#A78BFA" },
    { id: "coxib", label: "COX-2 selective", sub: "celecoxib · less GI, more CV risk", x: 430, y: 500, w: 240, h: 76, color: "#FB923C" },
    { id: "adverse", label: "Adverse effects", sub: "gastritis · AKI · bronchospasm", x: 760, y: 500, w: 220, h: 80, color: "#94A3B8" },
  ],
  edges: [
    { from: "aa", to: "cox1" },
    { from: "aa", to: "cox2" },
    { from: "cox1", to: "protection" },
    { from: "cox2", to: "inflammation" },
    { from: "aspirin", to: "cox1", label: "blocks", dashed: true },
    { from: "aspirin", to: "cox2", dashed: true },
    { from: "coxib", to: "cox2", label: "selective block", dashed: true },
    { from: "protection", to: "adverse", label: "loss of protection", dashed: true },
  ],
  stages: [
    {
      id: "coxtwo",
      label: "1 · The two isoforms",
      description:
        "COX-1 is constitutive in gastric epithelium, kidney and platelets, producing protective prostaglandins and thromboxane A2. COX-2 is induced by inflammation and cytokines at sites of injury and in the kidney under stress. Both convert arachidonic acid to PGH2, the precursor of PGE2, PGI2 and TXA2.",
      highlight: ["aa", "cox1", "cox2"],
    },
    {
      id: "effect",
      label: "2 · Therapeutic effect and toxicity",
      description:
        "Blocking COX-2 reduces pain, fever and inflammation but also renal prostaglandin-dependent perfusion and prostacyclin-mediated vasoprotection. Blocking COX-1 removes gastric mucosal protection (gastritis, ulcer, bleeding), impairs platelet aggregation and reduces renal blood flow in volume depletion.",
      highlight: ["protection", "inflammation", "adverse"],
    },
    {
      id: "selectivity",
      label: "3 · Selectivity and special cases",
      description:
        "Low-dose aspirin irreversibly acetylates platelet COX-1 for the platelet's life, giving antiplatelet prophylaxis. COX-2 selective agents reduce gastrointestinal events but increase cardiovascular risk and are avoided after stroke or MI. NSAIDs are avoided in asthma with nasal polyps, in pregnancy near term (ductus closure) and in renal impairment.",
      highlight: ["aspirin", "coxib", "adverse"],
    },
  ],
  parts: [
    {
      id: "cox1",
      name: "COX-1",
      role: "Constitutive enzyme producing gastric protective prostaglandins, renal vasodilatory prostaglandins and platelet thromboxane A2.",
      clinical: "Inhibition causes dyspepsia, peptic ulcer and bleeding, and precipitates AKI in dehydration or with ACE inhibitors and diuretics.",
      highYield: "COX-1 = housekeeping. Aspirin irreversibly inhibits platelet COX-1 for the platelet lifespan (7-10 days).",
      exam: "Why does low-dose aspirin affect platelets but not gastric mucosa at low doses?",
    },
    {
      id: "cox2",
      name: "COX-2",
      role: "Induced at sites of inflammation; also constitutive in renal macula densa and vascular endothelium (prostacyclin).",
      clinical: "COX-2 selective inhibitors spare the stomach but remove endothelial prostacyclin, raising thrombotic risk; they also impair renal function and cause fluid retention.",
      highYield: "COX-2 selective: less GI bleeding, more myocardial infarction; avoid in established cardiovascular disease.",
      exam: "Why do coxibs increase cardiovascular risk?",
    },
    {
      id: "aspirin",
      name: "Aspirin",
      role: "Irreversibly acetylates serine-530 of COX-1 (and COX-2), blocking arachidonic acid access.",
      clinical: "Antiplatelet at 75-150 mg; analgesic and antipyretic at higher doses; avoided in children with viral illness (Reye syndrome); overdose causes a mixed respiratory alkalosis and metabolic acidosis.",
      highYield: "Aspirin is the only irreversible COX inhibitor in routine use; salicylate overdose causes tinnitus, hyperventilation and acidosis.",
      exam: "Why is aspirin contraindicated in children with influenza?",
    },
    {
      id: "adverse",
      name: "NSAID adverse effects",
      role: "Gastrointestinal erosion, renal hypoperfusion, sodium and water retention, bronchospasm in aspirin-sensitive asthma and impaired platelet function.",
      clinical: "Add a proton pump inhibitor for GI protection; avoid in CKD, heart failure and with anticoagulants.",
      highYield: "NSAID triad of harm: gut, kidney, platelets. Paracetamol is preferred in pregnancy and liver disease at therapeutic dose.",
      exam: "Which analgesic is safest in a patient with peptic ulcer disease? (Paracetamol.)",
    },
  ],
  quiz: [
    { question: "Why does aspirin have a long antiplatelet effect?", answer: "It irreversibly acetylates platelet COX-1, and platelets cannot synthesise new enzyme." },
    { question: "Which enzyme maintains gastric mucosal protection?", answer: "COX-1." },
    { question: "What is the main advantage and the main risk of a coxib?", answer: "Less gastrointestinal bleeding; increased cardiovascular thrombotic risk." },
    { question: "Identify the enzyme induced at sites of inflammation.", answer: "COX-2.", nodeId: "cox2" },
  ],
};

const BETA_BLOCKERS: DiagramSpec = {
  id: "beta-blockers",
  title: "Beta Blockers — Receptor Selectivity & Effects",
  subtitle: "β1 cardioselective vs non-selective vs vasodilating",
  kind: "mechanism",
  visualizationType: "pharmacology-simulation",
  summary:
    "Receptor diagram of beta-adrenergic blockade: β1 blockade reduces heart rate, contractility and renin release; β2 blockade causes bronchoconstriction and impairs glycogenolysis and peripheral vasodilation; third-generation agents add alpha blockade or nitric oxide-mediated vasodilation. Maps indications, contraindications and overdose management.",
  caption: "Receptor diagram of beta blockade — a pharmacology schematic, not a molecular model.",
  objectives: [
    "Separate β1 from β2 effects and name the drugs that are cardioselective.",
    "Match beta blockers to their evidence-based indications.",
    "List the contraindications and the treatment of overdose.",
  ],
  nodes: [
    { id: "b1", label: "β1 receptor", sub: "heart · kidney (renin)", x: 300, y: 150, w: 200, h: 80, color: "#F87171" },
    { id: "b2", label: "β2 receptor", sub: "bronchi · vessels · liver", x: 300, y: 340, w: 200, h: 80, color: "#38BDF8" },
    { id: "cardiac", label: "Cardiac effect", sub: "↓ HR · ↓ contractility · ↓ renin", x: 620, y: 120, w: 220, h: 80, color: "#FBBF24" },
    { id: "resp", label: "Bronchoconstriction", sub: "avoid in asthma", x: 620, y: 320, w: 200, h: 76, color: "#A78BFA" },
    { id: "selective", label: "Cardioselective", sub: "metoprolol · atenolol · bisoprolol", x: 110, y: 250, w: 190, h: 80, color: "#34D399" },
    { id: "nonselective", label: "Non-selective", sub: "propranolol · timolol", x: 110, y: 430, w: 180, h: 76, color: "#FB923C" },
    { id: "third", label: "Vasodilating", sub: "carvedilol (α1) · nebivolol (NO)", x: 620, y: 480, w: 230, h: 80, color: "#F472B6" },
  ],
  edges: [
    { from: "selective", to: "b1", label: "blocks at low dose" },
    { from: "nonselective", to: "b1" },
    { from: "nonselective", to: "b2" },
    { from: "b1", to: "cardiac" },
    { from: "b2", to: "resp" },
    { from: "third", to: "b1", dashed: true },
    { from: "third", to: "b2", dashed: true },
  ],
  stages: [
    {
      id: "cardiac",
      label: "1 · β1 effects",
      description:
        "β1 blockade slows the sinoatrial rate, reduces myocardial contractility and oxygen demand, and suppresses renin release. These effects treat angina, hypertension, post-MI remodelling, heart failure (bisoprolol, carvedilol, metoprolol succinate) and thyrotoxic symptoms.",
      highlight: ["b1", "cardiac"],
    },
    {
      id: "respiratory",
      label: "2 · β2 effects and selectivity",
      description:
        "β2 blockade causes bronchoconstriction (dangerous in asthma), impairs glycogenolysis and tremors, and reduces peripheral vasodilation. Cardioselectivity is dose-dependent and lost at high dose; non-selective agents also block β2 and are preferred in thyrotoxicosis, tremor and portal hypertension prophylaxis.",
      highlight: ["b2", "resp", "selective", "nonselective"],
    },
    {
      id: "safety",
      label: "3 · Contraindications and overdose",
      description:
        "Avoid in severe asthma, high-grade AV block, decompensated heart failure and cocaine-induced ischaemia. Abrupt withdrawal causes rebound angina or tachycardia. Overdose causes bradycardia, hypotension and hypoglycaemia; treat with atropine, glucagon and high-dose insulin-glucose.",
      highlight: ["cardiac", "resp", "third"],
    },
  ],
  parts: [
    {
      id: "b1",
      name: "β1 adrenergic receptor",
      role: "Gs-coupled; increases heart rate, conduction and contractility, and stimulates renin release from juxtaglomerular cells.",
      clinical: "Blockade slows AV conduction (useful in atrial fibrillation) and reduces mortality after MI and in heart failure.",
      highYield: "β1 = heart and renin. Cardioselective drugs: metoprolol, atenolol, bisoprolol.",
      exam: "Which beta blockers are cardioselective?",
    },
    {
      id: "b2",
      name: "β2 adrenergic receptor",
      role: "Gs-coupled; bronchodilation, vasodilation, glycogenolysis and tremor; also mediates uterine relaxation.",
      clinical: "β2 blockade worsens asthma and can mask hypoglycaemia in diabetes; non-selective agents impair recovery from hypoglycaemia.",
      highYield: "β2 = bronchi and vessels. Non-selective agents are contraindicated in asthma.",
      exam: "Why do non-selective beta blockers mask hypoglycaemia?",
    },
    {
      id: "nonselective",
      name: "Propranolol",
      role: "Non-selective β1 and β2 antagonist with membrane-stabilising activity.",
      clinical: "Used for thyrotoxicosis, migraine prophylaxis, essential tremor, portal hypertension and infantile haemangioma; contraindicated in asthma.",
      highYield: "Propranolol is the classic non-selective agent; it reduces portal pressure by splanchnic vasoconstriction.",
      exam: "Which beta blocker prevents variceal bleeding?",
    },
    {
      id: "third",
      name: "Vasodilating beta blockers",
      role: "Carvedilol blocks β1, β2 and α1; nebivolol is highly β1-selective and increases nitric oxide.",
      clinical: "Both are used in heart failure; carvedilol causes less sexual dysfunction and has antioxidant properties.",
      highYield: "Carvedilol and bisoprolol are the evidence-based beta blockers in heart failure.",
      exam: "Which two beta blockers improve mortality in heart failure?",
    },
  ],
  quiz: [
    { question: "Which receptor mediates bronchoconstriction when blocked?", answer: "The β2 receptor." },
    { question: "Name two cardioselective beta blockers.", answer: "Metoprolol and bisoprolol (also atenolol)." },
    { question: "What is the antidote for beta-blocker overdose?", answer: "Glucagon (with atropine and high-dose insulin-glucose for refractory cases)." },
    { question: "Identify the receptor whose blockade lowers renin release.", answer: "The β1 receptor.", nodeId: "b1" },
  ],
};

const ANTIHYPERTENSIVES: DiagramSpec = {
  id: "antihypertensives",
  title: "Antihypertensives — Targets & Choices",
  subtitle: "RAAS · calcium channels · diuretics · sympathetic tone",
  kind: "mechanism",
  visualizationType: "pharmacology-simulation",
  summary:
    "Drug-target diagram of antihypertensive therapy: ACE inhibitors and ARBs on the renin-angiotensin system, calcium channel blockers on vascular and cardiac L-type channels, thiazide and loop diuretics on the nephron, beta and alpha blockers on sympathetic tone, and vasodilators, with the comorbidity that makes each class first choice and the drugs used in hypertensive emergency.",
  caption: "Target diagram of antihypertensive drugs — a pharmacology schematic, not a clinical protocol.",
  objectives: [
    "Map each antihypertensive class to its molecular target.",
    "Choose first-line therapy by comorbidity.",
    "Recognise the adverse effect that limits each class.",
  ],
  nodes: [
    { id: "raas", label: "RAAS", sub: "ACEi · ARB · aliskiren", x: 160, y: 160, w: 190, h: 80, color: "#38BDF8" },
    { id: "ccb", label: "L-type Ca2+ channel", sub: "amlodipine · verapamil · diltiazem", x: 420, y: 160, w: 240, h: 82, color: "#FBBF24" },
    { id: "diuretic", label: "Nephron transporters", sub: "thiazide NCC · loop NKCC2", x: 710, y: 160, w: 240, h: 82, color: "#34D399" },
    { id: "sympathetic", label: "Sympathetic tone", sub: "β-blockers · α-blockers · central α2", x: 160, y: 360, w: 250, h: 82, color: "#F87171" },
    { id: "vasodilator", label: "Direct vasodilators", sub: "hydralazine · minoxidil", x: 460, y: 360, w: 220, h: 80, color: "#A78BFA" },
    { id: "emergency", label: "Hypertensive emergency", sub: "IV labetalol · nicardipine · GTN", x: 730, y: 360, w: 240, h: 84, color: "#F472B6" },
  ],
  edges: [
    { from: "raas", to: "emergency", dashed: true },
    { from: "ccb", to: "vasodilator", label: "vasodilation", dashed: true },
    { from: "diuretic", to: "raas", label: "↓ volume → ↑ renin", dashed: true },
    { from: "sympathetic", to: "vasodilator" },
    { from: "vasodilator", to: "emergency" },
  ],
  stages: [
    {
      id: "firstline",
      label: "1 · First-line by comorbidity",
      description:
        "ACE inhibitors/ARBs are first choice in diabetes, CKD with proteinuria and heart failure. Thiazides suit older patients and osteoporosis; calcium channel blockers suit isolated systolic hypertension and angina. Beta blockers are first choice after MI, in heart failure and in thyrotoxicosis; alpha blockers are added for prostatism.",
      highlight: ["raas", "ccb", "diuretic", "sympathetic"],
    },
    {
      id: "adverse",
      label: "2 · Adverse effects that limit each class",
      description:
        "ACE inhibitors cause dry cough (bradykinin) and hyperkalaemia and are contraindicated in pregnancy and bilateral renal artery stenosis. Thiazides cause hyponatraemia, hypokalaemia, hyperuricaemia and hyperglycaemia. Verapamil causes constipation and bradycardia; dihydropyridines cause ankle oedema and flushing. Minoxidil causes hirsutism and fluid retention.",
      highlight: ["raas", "ccb", "diuretic", "vasodilator"],
    },
    {
      id: "emergency",
      label: "3 · Hypertensive emergency",
      description:
        "Treat with titratable intravenous agents — labetalol, nicardipine, esmolol or glyceryl trinitrate — lowering mean arterial pressure by no more than 20-25% in the first hour (except aortic dissection and eclampsia). Sublingual nifedipine is avoided because of uncontrolled falls in pressure.",
      highlight: ["emergency"],
    },
  ],
  parts: [
    {
      id: "raas",
      name: "ACE inhibitors and ARBs",
      role: "ACE inhibitors block conversion of angiotensin I to II and reduce bradykinin breakdown; ARBs block the AT1 receptor directly.",
      clinical: "Renoprotective in diabetic nephropathy; cause hyperkalaemia, a rise in creatinine and angioedema (more with ACE inhibitors).",
      highYield: "ACE inhibitor cough is due to bradykinin; switch to an ARB. Both are contraindicated in pregnancy.",
      exam: "Why does an ACE inhibitor cause cough but an ARB does not?",
    },
    {
      id: "ccb",
      name: "Calcium channel blockers",
      role: "Dihydropyridines (amlodipine, nifedipine) dilate arterioles; non-dihydropyridines (verapamil, diltiazem) also slow the SA/AV node.",
      clinical: "Verapamil with a beta blocker risks complete heart block; dihydropyridines cause reflex tachycardia and ankle oedema.",
      highYield: "Non-dihydropyridines are negative inotropes and AV nodal blockers — avoid in heart failure and with beta blockers.",
      exam: "Which calcium channel blocker is safest in heart failure? (Amlodipine.)",
    },
    {
      id: "diuretic",
      name: "Thiazide and loop diuretics",
      role: "Thiazides inhibit NCC in the distal convoluted tubule; loop diuretics inhibit NKCC2 in the thick ascending limb, producing a stronger natriuresis.",
      clinical: "Thiazides cause hypokalaemia, hyponatraemia, hyperuricaemia and hypercalcaemia; loop diuretics cause hypocalcaemia and ototoxicity.",
      highYield: "Thiazides ↑ calcium reabsorption; loop diuretics ↓ it.",
      exam: "Which diuretic class is used for hypercalcaemia? (Loop diuretics, with fluids.)",
    },
    {
      id: "sympathetic",
      name: "Sympatholytic agents",
      role: "Beta blockers reduce cardiac output and renin; alpha-1 blockers dilate arterioles and relax the bladder neck; central alpha-2 agonists reduce sympathetic outflow.",
      clinical: "Alpha blockers cause first-dose hypotension; central agonists cause dry mouth and sedation and rebound hypertension on abrupt withdrawal.",
      highYield: "Alpha-1 blockers (tamsulosin, prazosin) also relieve benign prostatic obstruction.",
      exam: "Which antihypertensive is also used for prostatic symptoms?",
    },
    {
      id: "emergency",
      name: "Hypertensive emergency",
      role: "Requires controlled, titratable intravenous reduction of blood pressure to prevent cerebral, cardiac and renal injury.",
      clinical: "Labetalol and hydralazine are used in pregnancy; nitroprusside is avoided in renal failure (cyanide accumulation).",
      highYield: "Reduce MAP by ≤25% in the first hour; too-rapid reduction causes cerebral infarction.",
      exam: "Why is rapid blood pressure normalisation dangerous in chronic hypertension?",
    },
  ],
  quiz: [
    { question: "Which antihypertensives are first choice in diabetic nephropathy?", answer: "ACE inhibitors or ARBs." },
    { question: "Which class causes hypercalcaemia?", answer: "Thiazide diuretics." },
    { question: "How fast should blood pressure fall in a hypertensive emergency?", answer: "By no more than 20-25% of mean arterial pressure in the first hour." },
    { question: "Identify the target of ACE inhibitors.", answer: "Angiotensin-converting enzyme.", nodeId: "raas" },
  ],
};

const AUTONOMIC: DiagramSpec = {
  id: "autonomic-pharmacology",
  title: "Autonomic Pharmacology — Receptors & Drugs",
  subtitle: "Sympathetic and parasympathetic targets",
  kind: "mechanism",
  visualizationType: "pharmacology-simulation",
  summary:
    "Receptor map of the autonomic nervous system: nicotinic ganglion and neuromuscular junction, alpha-1, alpha-2, beta-1 and beta-2 adrenergic receptors, and muscarinic M2/M3 receptors, with the agonists and antagonists at each site and the organ response that results.",
  caption: "Receptor diagram of autonomic pharmacology — a schematic of targets, not a molecular model.",
  objectives: [
    "Match each autonomic receptor to its effector response.",
    "Choose the agonist or antagonist used for a given clinical effect.",
    "Predict the signs of cholinergic and adrenergic excess.",
  ],
  nodes: [
    { id: "ganglion", label: "Autonomic ganglion", sub: "nicotinic Nn · hexamethonium", x: 160, y: 150, w: 210, h: 82, color: "#94A3B8" },
    { id: "alpha1", label: "α1 receptor", sub: "vasoconstriction · mydriasis", x: 440, y: 90, w: 200, h: 76, color: "#F87171" },
    { id: "beta", label: "β1 / β2 receptors", sub: "heart · bronchi · vessels", x: 440, y: 210, w: 210, h: 80, color: "#FBBF24" },
    { id: "muscarinic", label: "Muscarinic M2 / M3", sub: "bradycardia · secretion · miosis", x: 440, y: 340, w: 230, h: 82, color: "#34D399" },
    { id: "nmj", label: "Neuromuscular junction", sub: "nicotinic Nm · suxamethonium", x: 160, y: 330, w: 230, h: 82, color: "#38BDF8" },
    { id: "drugs", label: "Key drugs", sub: "adrenaline · atropine · neostigmine", x: 740, y: 210, w: 210, h: 100, color: "#A78BFA" },
  ],
  edges: [
    { from: "ganglion", to: "alpha1" },
    { from: "ganglion", to: "beta" },
    { from: "ganglion", to: "muscarinic", dashed: true },
    { from: "nmj", to: "muscarinic", dashed: true },
    { from: "drugs", to: "alpha1", dashed: true },
    { from: "drugs", to: "beta", dashed: true },
    { from: "drugs", to: "muscarinic", dashed: true },
  ],
  stages: [
    {
      id: "sympathetic",
      label: "1 · Sympathetic (fight or flight)",
      description:
        "Preganglionic fibres release ACh at nicotinic ganglia; postganglionic fibres release noradrenaline onto α1 (vasoconstriction, mydriasis, bladder neck contraction), β1 (tachycardia, renin) and β2 (bronchodilation, vasodilation, glycogenolysis). Adrenal medulla releases adrenaline into the circulation.",
      highlight: ["ganglion", "alpha1", "beta"],
    },
    {
      id: "parasympathetic",
      label: "2 · Parasympathetic (rest and digest)",
      description:
        "Long preganglionic and short postganglionic fibres release ACh onto muscarinic M2 (bradycardia, AV block) and M3 (secretion, bronchoconstriction, miosis, bladder contraction, GI motility). Atropine blocks these effects; neostigmine raises ACh by inhibiting acetylcholinesterase.",
      highlight: ["muscarinic", "ganglion"],
    },
    {
      id: "drugs",
      label: "3 · Drugs and toxidromes",
      description:
        "Adrenaline (α and β) is used in anaphylaxis; noradrenaline (α1) in septic shock; salbutamol (β2) in asthma; atropine in bradycardia and organophosphate poisoning. Cholinergic excess causes SLUDGE and bradycardia; anticholinergic excess causes dry skin, mydriasis, urinary retention and delirium.",
      highlight: ["drugs", "muscarinic", "nmj"],
    },
  ],
  parts: [
    {
      id: "alpha1",
      name: "α1 adrenergic receptor",
      role: "Gq-coupled; increases intracellular calcium causing smooth muscle contraction — vasoconstriction, mydriasis, bladder neck and prostate contraction.",
      clinical: "Agonists (phenylephrine) raise blood pressure; antagonists (prazosin, tamsulosin) lower it and relieve prostatism, with first-dose hypotension.",
      highYield: "α1 = vasoconstriction; α1 blockers cause postural hypotension.",
      exam: "Which receptor mediates pupillary dilation?",
    },
    {
      id: "beta",
      name: "β1 and β2 receptors",
      role: "β1: tachycardia, increased contractility, renin release. β2: bronchodilation, vasodilation, glycogenolysis, uterine relaxation.",
      clinical: "Salbutamol (β2) treats asthma and delays labour; dobutamine (β1) supports cardiac output; non-selective beta blockers worsen asthma.",
      highYield: "β1 = heart; β2 = lungs and vessels. Salbutamol causes tremor and hypokalaemia.",
      exam: "Which beta receptor mediates bronchodilation and uterine relaxation?",
    },
    {
      id: "muscarinic",
      name: "Muscarinic receptors",
      role: "M2 slows the heart (Gi, ↓ cAMP); M3 drives secretion, smooth muscle contraction, miosis and bladder emptying (Gq).",
      clinical: "Atropine treats bradycardia and organophosphate poisoning; bethanechol relieves urinary retention; ipratropium bronchodilates.",
      highYield: "Atropine = antimuscarinic; neostigmine = acetylcholinesterase inhibitor reversing non-depolarising block.",
      exam: "Why does atropine cause dry mouth and blurred vision?",
    },
    {
      id: "nmj",
      name: "Neuromuscular nicotinic receptor",
      role: "Ligand-gated cation channel at the motor end plate; ACh binding depolarises the muscle fibre.",
      clinical: "Suxamethonium is a depolarising blocker; vecuronium and rocuronium are competitive non-depolarising blockers reversed by neostigmine or sugammadex.",
      highYield: "Suxamethonium causes fasciculations, hyperkalaemia and is contraindicated in burns and spinal injury after 24-48 h.",
      exam: "Which muscle relaxant is contraindicated in major burns, and why?",
    },
  ],
  quiz: [
    { question: "Which receptor mediates vasoconstriction?", answer: "The α1 adrenergic receptor." },
    { question: "Which drug reverses non-depolarising neuromuscular blockade?", answer: "Neostigmine (an acetylcholinesterase inhibitor) or sugammadex." },
    { question: "List the features of cholinergic excess.", answer: "SLUDGE: salivation, lacrimation, urination, diarrhoea, GI cramps, emesis, plus bradycardia, miosis and bronchorrhoea." },
    { question: "Identify the receptor blocked by atropine.", answer: "Muscarinic acetylcholine receptors.", nodeId: "muscarinic" },
  ],
};

const ANAESTHETICS: DiagramSpec = {
  id: "anaesthetic-agents",
  title: "Anaesthetic Agents — Induction, Maintenance, Relaxation",
  subtitle: "IV and inhalational agents · muscle relaxants · local anaesthetics",
  kind: "mechanism",
  visualizationType: "pharmacology-simulation",
  summary:
    "Diagram of general anaesthesia: intravenous induction agents and their haemodynamic profiles, inhalational agents and MAC, depolarising and non-depolarising muscle relaxants, local anaesthetics acting on voltage-gated Na+ channels with their pKa and adrenaline additives, and the two emergencies — malignant hyperthermia and anaphylaxis.",
  caption: "Mechanism diagram of anaesthetic pharmacology — a target schematic, not a clinical protocol.",
  objectives: [
    "Compare the intravenous induction agents by cardiovascular effect.",
    "Distinguish depolarising from non-depolarising blockade.",
    "Explain local anaesthetic toxicity and its treatment.",
  ],
  nodes: [
    { id: "iv", label: "IV induction", sub: "propofol · ketamine · etomidate · thiopentone", x: 200, y: 150, w: 280, h: 86, color: "#38BDF8" },
    { id: "inhalational", label: "Inhalational agents", sub: "sevoflurane · isoflurane · N2O · MAC", x: 560, y: 150, w: 250, h: 84, color: "#FBBF24" },
    { id: "relaxant", label: "Muscle relaxants", sub: "suxamethonium · rocuronium", x: 560, y: 320, w: 240, h: 84, color: "#A78BFA" },
    { id: "local", label: "Local anaesthetics", sub: "Na+ channel block · pKa · adrenaline", x: 200, y: 320, w: 270, h: 86, color: "#34D399" },
    { id: "mh", label: "Malignant hyperthermia", sub: "RYR1 · dantrolene", x: 200, y: 480, w: 240, h: 80, color: "#F87171" },
    { id: "safe", label: "Safety", sub: "airway · monitoring · anaphylaxis", x: 560, y: 480, w: 230, h: 78, color: "#FB923C" },
  ],
  edges: [
    { from: "iv", to: "inhalational", label: "induction → maintenance" },
    { from: "iv", to: "relaxant", label: "intubation" },
    { from: "inhalational", to: "mh", dashed: true },
    { from: "relaxant", to: "mh", dashed: true },
    { from: "local", to: "safe", dashed: true },
    { from: "mh", to: "safe", label: "recognition and treatment" },
  ],
  stages: [
    {
      id: "induction",
      label: "1 · Induction and maintenance",
      description:
        "Propofol causes hypotension and apnoea; ketamine preserves blood pressure and provides analgesia (useful in shock); etomidate is cardiovascularly stable but suppresses cortisol; thiopentone is avoided in porphyria. Inhalational agents are measured by MAC — the concentration preventing movement in 50% of patients.",
      highlight: ["iv", "inhalational"],
    },
    {
      id: "relaxants",
      label: "2 · Muscle relaxation",
      description:
        "Suxamethonium is a depolarising blocker causing fasciculations and hyperkalaemia, contraindicated in burns, spinal injury and hyperkalaemia. Non-depolarising agents (rocuronium, vecuronium) are competitive and reversed by neostigmine or sugammadex. Residual blockade must be excluded before extubation.",
      highlight: ["relaxant"],
    },
    {
      id: "local-toxicity",
      label: "3 · Local anaesthetics and emergencies",
      description:
        "Local anaesthetics block voltage-gated Na+ channels from the cytoplasmic side, so only the uncharged form crosses the membrane — inflamed acidic tissue reduces efficacy. Adrenaline prolongs the block and reduces systemic absorption. Toxicity causes perioral tingling, tinnitus, seizures and cardiac arrest (treat with lipid emulsion). Malignant hyperthermia presents with hypercapnia, rigidity and hyperthermia and is treated with dantrolene.",
      highlight: ["local", "mh", "safe"],
    },
  ],
  parts: [
    {
      id: "iv",
      name: "Intravenous induction agents",
      role: "Rapid onset within one arm-to-brain circulation; agents differ in haemodynamic effect and side-effect profile.",
      clinical: "Propofol: hypotension, injection pain, antiemetic. Ketamine: dissociative, sympathomimetic, hallucinations. Etomidate: adrenal suppression. Thiopentone: porphyria, extravasation injury.",
      highYield: "Ketamine is the induction agent of choice in hypovolaemic shock; etomidate suppresses cortisol.",
      exam: "Which induction agent is preferred in a shocked patient?",
    },
    {
      id: "inhalational",
      name: "Inhalational agents",
      role: "Volatile agents reduce synaptic transmission; potency is described by MAC, and blood-gas solubility determines speed of induction and recovery.",
      clinical: "Sevoflurane is non-pungent and preferred in children; halothane caused hepatitis and is obsolete; nitrous oxide is analgesic but causes diffusion hypoxia and expands gas-filled spaces.",
      highYield: "Lower blood solubility = faster induction and recovery (desflurane and sevoflurane).",
      exam: "What does MAC measure, and which agent has the lowest MAC?",
    },
    {
      id: "relaxant",
      name: "Neuromuscular blockers",
      role: "Suxamethonium activates the nicotinic receptor persistently (phase I block); non-depolarising agents compete with ACh.",
      clinical: "Suxamethonium causes hyperkalaemia, bradycardia, raised intraocular and intragastric pressure and triggers malignant hyperthermia.",
      highYield: "Suxamethonium is contraindicated 24-48 h after burns or spinal injury because of upregulated receptors and fatal hyperkalaemia.",
      exam: "Why does suxamethonium cause hyperkalaemia after burns?",
    },
    {
      id: "local",
      name: "Local anaesthetics",
      role: "Weak bases that block the inner mouth of voltage-gated Na+ channels; pKa determines the fraction of uncharged drug able to cross the membrane.",
      clinical: "Lidocaine is used for ventricular arrhythmias; bupivacaine is more cardiotoxic; adrenaline-containing solutions are avoided in digits and in combination with non-selective beta blockers.",
      highYield: "Inflammation lowers pH, so less uncharged drug crosses — local anaesthetics work poorly in abscesses.",
      exam: "Why does a local anaesthetic fail in an acidic abscess?",
    },
    {
      id: "mh",
      name: "Malignant hyperthermia",
      role: "Autosomal dominant RYR1 mutation with uncontrolled sarcoplasmic reticulum Ca2+ release triggered by volatile agents and suxamethonium.",
      clinical: "Rising end-tidal CO2, masseter spasm, rigidity, hyperthermia and rhabdomyolysis; treat by stopping the trigger, cooling, and dantrolene 2.5 mg/kg.",
      highYield: "Malignant hyperthermia: dantrolene blocks RYR1 Ca2+ release.",
      exam: "What is the first sign of malignant hyperthermia under anaesthesia? (Unexplained rising end-tidal CO2.)",
    },
  ],
  quiz: [
    { question: "Which induction agent is preferred in hypovolaemic shock?", answer: "Ketamine, because it preserves sympathetic tone and blood pressure." },
    { question: "What is the antidote for malignant hyperthermia?", answer: "Dantrolene, which blocks ryanodine receptor Ca2+ release." },
    { question: "Why is suxamethonium avoided after major burns?", answer: "Upregulated nicotinic receptors cause life-threatening hyperkalaemia." },
    { question: "Identify the channel blocked by local anaesthetics.", answer: "The voltage-gated Na+ channel.", nodeId: "local" },
  ],
};

const CVS_DRUGS: DiagramSpec = {
  id: "cvs-drugs",
  title: "Cardiovascular Drugs — Rhythm, Failure & Ischaemia",
  subtitle: "Vaughan-Williams classes · digoxin · nitrates",
  kind: "mechanism",
  visualizationType: "pharmacology-simulation",
  summary:
    "Diagram of cardiovascular pharmacology: Vaughan-Williams class I Na+ channel blockers, class II beta blockers, class III K+ channel blockers (amiodarone, sotalol), class IV calcium channel blockers, digoxin's Na+/K+-ATPase inhibition and vagotonic effect, and nitrates with their venodilation and tolerance.",
  caption: "Mechanism diagram of cardiovascular drugs — a target schematic, not a molecular model.",
  objectives: [
    "Classify antiarrhythmics by Vaughan-Williams class and target.",
    "Explain digoxin's mechanism and toxicity.",
    "Describe nitrate action, tolerance and the interaction with PDE-5 inhibitors.",
  ],
  nodes: [
    { id: "class1", label: "Class I — Na+ channels", sub: "lidocaine · flecainide", x: 180, y: 140, w: 230, h: 82, color: "#38BDF8" },
    { id: "class2", label: "Class II — β receptors", sub: "metoprolol · esmolol", x: 180, y: 300, w: 220, h: 80, color: "#FBBF24" },
    { id: "class3", label: "Class III — K+ channels", sub: "amiodarone · sotalol", x: 470, y: 140, w: 220, h: 82, color: "#A78BFA" },
    { id: "class4", label: "Class IV — Ca2+ channels", sub: "verapamil · diltiazem", x: 470, y: 300, w: 230, h: 82, color: "#34D399" },
    { id: "digoxin", label: "Digoxin", sub: "Na+/K+-ATPase · ↑ vagal tone", x: 760, y: 140, w: 200, h: 82, color: "#F472B6" },
    { id: "nitrate", label: "Nitrates", sub: "NO → venodilation · tolerance", x: 760, y: 300, w: 200, h: 78, color: "#FB923C" },
    { id: "monitoring", label: "Monitoring", sub: "QT · electrolytes · levels", x: 470, y: 460, w: 220, h: 78, color: "#94A3B8" },
  ],
  edges: [
    { from: "class1", to: "class3", label: "rhythm control", dashed: true },
    { from: "class2", to: "class4", dashed: true },
    { from: "class3", to: "monitoring" },
    { from: "digoxin", to: "monitoring" },
    { from: "nitrate", to: "monitoring", dashed: true },
    { from: "class4", to: "monitoring" },
  ],
  stages: [
    {
      id: "arrhythmia",
      label: "1 · Antiarrhythmics",
      description:
        "Class I blocks Na+ channels (slows phase 0), class II reduces sympathetic drive, class III prolongs repolarisation and QT, class IV blocks L-type calcium channels and slows AV conduction. Adenosine terminates AV nodal re-entry; amiodarone is the broadest agent but causes thyroid, lung and liver toxicity.",
      highlight: ["class1", "class2", "class3", "class4"],
    },
    {
      id: "failure",
      label: "2 · Heart failure and digoxin",
      description:
        "Digoxin inhibits Na+/K+-ATPase, raising intracellular Na+ and hence Ca2+ (positive inotropy), and increases vagal tone (slowing AV conduction). Toxicity is precipitated by hypokalaemia, hypomagnesaemia and renal failure and presents with nausea, xanthopsia and arrhythmias; treat with potassium, magnesium and digoxin-specific antibody.",
      highlight: ["digoxin", "monitoring"],
    },
    {
      id: "ischaemia",
      label: "3 · Ischaemia and nitrates",
      description:
        "Nitrates release nitric oxide, increase cGMP and cause venodilation, reducing preload and myocardial oxygen demand. Tolerance develops with continuous use (need a nitrate-free interval), and combining with PDE-5 inhibitors causes profound hypotension. Beta blockers and calcium channel blockers reduce demand and prevent angina.",
      highlight: ["nitrate", "class2", "class4"],
    },
  ],
  parts: [
    {
      id: "class3",
      name: "Class III — amiodarone",
      role: "Blocks K+ channels, prolonging repolarisation and refractoriness; also has class I, II and IV activity.",
      clinical: "Pulmonary fibrosis, thyroid dysfunction (hyper- or hypo-), corneal microdeposits, hepatotoxicity and blue-grey skin; monitor TSH, LFTs and chest imaging.",
      highYield: "Amiodarone causes both hyperthyroidism and hypothyroidism because of its iodine load and inhibits warfarin and digoxin metabolism.",
      exam: "Which monitoring is mandatory on long-term amiodarone?",
    },
    {
      id: "digoxin",
      name: "Digoxin",
      role: "Na+/K+-ATPase inhibition increases intracellular Ca2+ and contractility, and vagal stimulation slows AV conduction.",
      clinical: "Used in atrial fibrillation with heart failure; narrow therapeutic index; toxicity worsened by hypokalaemia and renal impairment.",
      highYield: "Digoxin toxicity: nausea, yellow-green vision, arrhythmias; treat with digoxin-specific Fab.",
      exam: "Which electrolyte abnormality precipitates digoxin toxicity?",
    },
    {
      id: "nitrate",
      name: "Nitrates",
      role: "Converted to nitric oxide, raising cGMP and relaxing venous smooth muscle; reduce preload and oxygen demand.",
      clinical: "Sublingual GTN for angina; tolerance with continuous use; sildenafil plus nitrate causes severe hypotension.",
      highYield: "Nitrates are contraindicated with PDE-5 inhibitors and in severe aortic stenosis.",
      exam: "Why must nitrates be given with a nitrate-free interval?",
    },
    {
      id: "class4",
      name: "Class IV — calcium channel blockers",
      role: "Verapamil and diltiazem block L-type channels in the SA and AV nodes, slowing conduction and reducing contractility.",
      clinical: "Useful for rate control in atrial fibrillation; avoided in heart failure and with beta blockers because of bradycardia and hypotension.",
      highYield: "Verapamil plus a beta blocker risks complete heart block.",
      exam: "Which antiarrhythmic class slows AV nodal conduction?",
    },
    {
      id: "monitoring",
      name: "Monitoring and interactions",
      role: "QT interval, potassium and magnesium, renal function and drug levels guide safe use of antiarrhythmics and digoxin.",
      clinical: "Amiodarone raises digoxin and warfarin levels; hypokalaemia increases the risk of torsades with class III agents.",
      highYield: "Correct K+ and Mg2+ before treating torsades; magnesium is the first-line treatment.",
      exam: "What is the first-line treatment for torsades de pointes?",
    },
  ],
  quiz: [
    { question: "Which Vaughan-Williams class blocks K+ channels and prolongs QT?", answer: "Class III (amiodarone, sotalol)." },
    { question: "How does digoxin increase contractility?", answer: "By inhibiting Na+/K+-ATPase, raising intracellular Na+ and thereby Ca2+ via the Na+/Ca2+ exchanger." },
    { question: "Which drug combination with nitrates causes severe hypotension?", answer: "PDE-5 inhibitors such as sildenafil." },
    { question: "Identify the ion channel blocked by class IV antiarrhythmics.", answer: "L-type calcium channels.", nodeId: "class4" },
  ],
};

// ── Microbiology ────────────────────────────────────────────

const BACTERIOLOGY: DiagramSpec = {
  id: "bacterial-structure",
  title: "Bacterial Structure, Toxins & Classification",
  subtitle: "Cell envelope · virulence factors · exotoxin vs endotoxin",
  kind: "mechanism",
  visualizationType: "microbiology-diagram",
  summary:
    "Labelled bacterial cell diagram: capsule, peptidoglycan cell wall with Gram-positive thick versus Gram-negative thin plus outer membrane, lipopolysaccharide, flagella, pili, spores and plasmids, with the exotoxin versus endotoxin comparison and the culture media used to identify the common pathogens.",
  caption: "Structure diagram of a bacterial cell — a schematic, not an electron micrograph.",
  objectives: [
    "Contrast Gram-positive and Gram-negative cell envelopes.",
    "Separate exotoxin from endotoxin by chemistry, effect and toxoid potential.",
    "Match the key pathogen to its virulence factor and culture medium.",
  ],
  nodes: [
    { id: "capsule", label: "Capsule", sub: "antiphagocytic · quellung", x: 200, y: 110, w: 190, h: 76, color: "#38BDF8" },
    { id: "wall", label: "Peptidoglycan wall", sub: "Gram-positive thick · Gram-negative thin", x: 200, y: 260, w: 250, h: 84, color: "#FBBF24" },
    { id: "lps", label: "Lipopolysaccharide", sub: "endotoxin · lipid A", x: 200, y: 420, w: 210, h: 80, color: "#F87171" },
    { id: "appendages", label: "Flagella & pili", sub: "motility · adhesion · conjugation", x: 520, y: 150, w: 240, h: 84, color: "#34D399" },
    { id: "spore", label: "Spore", sub: "Bacillus · Clostridium · resistant", x: 520, y: 300, w: 200, h: 78, color: "#A78BFA" },
    { id: "plasmid", label: "Plasmid", sub: "resistance · toxin genes", x: 520, y: 440, w: 200, h: 76, color: "#F472B6" },
    { id: "exotoxin", label: "Exotoxin", sub: "secreted · heat-labile · toxoid", x: 810, y: 150, w: 220, h: 84, color: "#FB923C" },
    { id: "media", label: "Culture media", sub: "blood · MacConkey · LJ · chocolate", x: 810, y: 380, w: 230, h: 90, color: "#94A3B8" },
  ],
  edges: [
    { from: "wall", to: "lps", label: "Gram-negative" },
    { from: "capsule", to: "wall" },
    { from: "appendages", to: "wall", dashed: true },
    { from: "plasmid", to: "exotoxin", label: "toxin genes", dashed: true },
    { from: "lps", to: "exotoxin", label: "compare", dashed: true },
    { from: "spore", to: "media", dashed: true },
  ],
  stages: [
    {
      id: "envelope",
      label: "1 · Cell envelope and Gram stain",
      description:
        "Gram-positive organisms have a thick peptidoglycan layer that retains crystal violet and teichoic acids. Gram-negative organisms have a thin peptidoglycan layer and an outer membrane containing lipopolysaccharide; the alcohol step washes out the stain, so they appear pink. Mycobacteria have mycolic acid and require Ziehl-Neelsen staining.",
      highlight: ["wall", "lps", "capsule"],
    },
    {
      id: "virulence",
      label: "2 · Virulence factors",
      description:
        "Capsule inhibits phagocytosis (pneumococcus, Klebsiella, meningococcus). Pili mediate adhesion and conjugation. Flagella provide motility (H antigen). Spores (Bacillus, Clostridium) survive heat and disinfectants. Plasmids and bacteriophages carry resistance and toxin genes.",
      highlight: ["capsule", "appendages", "spore", "plasmid"],
    },
    {
      id: "toxins",
      label: "3 · Exotoxin versus endotoxin",
      description:
        "Exotoxins are secreted proteins, heat-labile, highly specific and converted to toxoids (tetanus, diphtheria). Endotoxin is cell-wall lipopolysaccharide of Gram-negatives, heat-stable, released on lysis, and causes fever, hypotension and DIC through TLR4 — no toxoid is possible.",
      highlight: ["exotoxin", "lps", "media"],
    },
  ],
  parts: [
    {
      id: "capsule",
      name: "Capsule",
      role: "Polysaccharide layer that blocks complement deposition and phagocytosis; also mediates adherence.",
      clinical: "Encapsulated organisms: Streptococcus pneumoniae, Klebsiella, Haemophilus influenzae type b, Neisseria meningitidis, Cryptococcus. Quellung reaction identifies the capsule.",
      highYield: "Capsule = antiphagocytic. Conjugate vaccines against capsular polysaccharide are T-cell dependent.",
      exam: "Name four encapsulated bacteria and the stain that demonstrates the capsule.",
    },
    {
      id: "lps",
      name: "Lipopolysaccharide (endotoxin)",
      role: "Outer-membrane component; lipid A is the toxic moiety that activates TLR4 and triggers cytokine release.",
      clinical: "Causes fever, hypotension, disseminated intravascular coagulation and septic shock in Gram-negative bacteraemia; not neutralised by antibody.",
      highYield: "Endotoxin is heat-stable, toxoid cannot be made, and it is released by cell lysis — the reason rapid killing can transiently worsen shock.",
      exam: "Which part of LPS is toxic? (Lipid A.)",
    },
    {
      id: "spore",
      name: "Bacterial spore",
      role: "Metabolically inactive, dehydrated form with calcium dipicolinate and a keratin-like coat; resistant to heat, desiccation and many disinfectants.",
      clinical: "Bacillus anthracis, B. cereus and Clostridium species (tetani, perfringens, botulinum, difficile). Autoclaving at 121°C for 15-20 minutes kills spores.",
      highYield: "Spores survive boiling; autoclave is required. C. difficile spores persist on surfaces and resist alcohol.",
      exam: "Why is alcohol hand rub insufficient against C. difficile?",
    },
    {
      id: "exotoxin",
      name: "Exotoxin",
      role: "Secreted protein with specific action: cytotoxin, neurotoxin, enterotoxin or superantigen.",
      clinical: "Tetanospasmin blocks inhibitory transmitters; botulinum blocks ACh release; diphtheria toxin ADP-ribosylates eEF2; cholera toxin raises cAMP; toxic shock toxin is a superantigen.",
      highYield: "Exotoxins are heat-labile proteins and can be toxoided; endotoxin cannot.",
      exam: "Which toxin inhibits protein synthesis by ADP-ribosylation of eEF2?",
    },
    {
      id: "media",
      name: "Culture media",
      role: "Blood agar for fastidious organisms and haemolysis typing; MacConkey for lactose fermenters; chocolate agar for Haemophilus and Neisseria; Löwenstein-Jensen for mycobacteria.",
      clinical: "Lactose fermenters (E. coli, Klebsiella) form pink colonies on MacConkey; non-fermenters (Pseudomonas, Salmonella, Shigella) are pale.",
      highYield: "MacConkey: pink = lactose fermenter. LJ medium = tuberculosis. Chocolate agar = Haemophilus.",
      exam: "Which medium is used to culture Mycobacterium tuberculosis?",
    },
  ],
  quiz: [
    { question: "Which component of Gram-negative cell wall is the endotoxin?", answer: "Lipopolysaccharide, specifically lipid A." },
    { question: "Why can exotoxins be toxoided but endotoxin cannot?", answer: "Exotoxins are proteins whose structure can be denatured to retain antigenicity; endotoxin is a heat-stable lipopolysaccharide." },
    { question: "Which two genera form spores?", answer: "Bacillus and Clostridium." },
    { question: "Identify the structure that blocks phagocytosis.", answer: "The capsule.", nodeId: "capsule" },
  ],
};

const VIROLOGY: DiagramSpec = {
  id: "virology-hiv-hepatitis",
  title: "Virology — HIV Life Cycle & Hepatitis Serology",
  subtitle: "Replication targets and the serological window",
  kind: "mechanism",
  visualizationType: "microbiology-diagram",
  summary:
    "Diagram of HIV replication (gp120-CD4/CCR5 binding, reverse transcription, integration, transcription, assembly and budding) with the drug class acting at each step, alongside the clinical interpretation of hepatitis B serology (HBsAg, anti-HBs, anti-HBc IgM, HBeAg, HBV DNA) and hepatitis C diagnosis.",
  caption: "Mechanism diagram of viral replication and serology — a schematic, not a molecular model.",
  objectives: [
    "Order the steps of HIV replication and name a drug class for each.",
    "Interpret hepatitis B serology in acute, chronic and resolved infection.",
    "Explain the window period and why HBV DNA may be the only positive test.",
  ],
  nodes: [
    { id: "entry", label: "Entry", sub: "gp120 → CD4 + CCR5/CXCR4", x: 170, y: 160, w: 240, h: 84, color: "#38BDF8" },
    { id: "rt", label: "Reverse transcription", sub: "RNA → DNA · NRTIs, NNRTIs", x: 460, y: 160, w: 240, h: 84, color: "#FBBF24" },
    { id: "integration", label: "Integration", sub: "integrase · raltegravir", x: 750, y: 160, w: 210, h: 80, color: "#A78BFA" },
    { id: "assembly", label: "Assembly & budding", sub: "protease · ritonavir", x: 750, y: 320, w: 210, h: 80, color: "#F472B6" },
    { id: "hbv", label: "Hepatitis B serology", sub: "HBsAg · anti-HBc · HBeAg · DNA", x: 460, y: 340, w: 250, h: 86, color: "#34D399" },
    { id: "hcv", label: "Hepatitis C", sub: "anti-HCV · HCV RNA · DAA cure", x: 170, y: 340, w: 220, h: 82, color: "#FB923C" },
    { id: "vaccine", label: "Prevention", sub: "HBV vaccine · PrEP · PEP", x: 460, y: 500, w: 220, h: 76, color: "#94A3B8" },
  ],
  edges: [
    { from: "entry", to: "rt" },
    { from: "rt", to: "integration" },
    { from: "integration", to: "assembly" },
    { from: "hbv", to: "vaccine", label: "immunisation" },
    { from: "hcv", to: "hbv", label: "shared routes", dashed: true },
    { from: "assembly", to: "hbv", dashed: true },
  ],
  stages: [
    {
      id: "hiv",
      label: "1 · HIV replication and drug targets",
      description:
        "HIV gp120 binds CD4 and a co-receptor (CCR5 on macrophages, CXCR4 on T cells); gp41 mediates fusion (enfuvirtide). Reverse transcriptase makes proviral DNA (NRTIs, NNRTIs), integrase inserts it (raltegravir, dolutegravir), protease matures virions (ritonavir-boosted regimens). ART combines at least three agents from two classes.",
      highlight: ["entry", "rt", "integration", "assembly"],
    },
    {
      id: "hbv-serology",
      label: "2 · Hepatitis B serology",
      description:
        "HBsAg indicates infection; anti-HBs indicates immunity (vaccination or recovery); anti-HBc IgM indicates acute or recent infection and is the only marker in the window period; HBeAg and HBV DNA indicate high replication. Chronic infection: HBsAg positive beyond six months with anti-HBc IgG.",
      highlight: ["hbv", "vaccine"],
    },
    {
      id: "hcv",
      label: "3 · Hepatitis C and prevention",
      description:
        "Anti-HCV appears 6-12 weeks after exposure and does not distinguish current from past infection; HCV RNA confirms viraemia. Direct-acting antivirals now cure over 95%. HBV is prevented by vaccination and prevented from reactivation by prophylaxis during immunosuppression.",
      highlight: ["hcv", "vaccine"],
    },
  ],
  parts: [
    {
      id: "entry",
      name: "HIV entry",
      role: "gp120 binds CD4 and a chemokine co-receptor; gp41 inserts into the membrane and fuses the viral and cell membranes.",
      clinical: "CCR5-delta32 homozygotes are resistant to HIV; maraviroc blocks CCR5 and enfuvirtide blocks gp41 fusion.",
      highYield: "HIV targets CD4 T cells and macrophages; CD4 count <200/µL defines AIDS and triggers Pneumocystis prophylaxis.",
      exam: "Which co-receptor is used by macrophage-tropic HIV?",
    },
    {
      id: "rt",
      name: "Reverse transcriptase",
      role: "Converts the RNA genome into double-stranded DNA; it has no proofreading, so error rates are high and resistance emerges rapidly.",
      clinical: "NRTIs (tenofovir, emtricitabine) are chain terminators; NNRTIs (efavirenz, nevirapine) bind the enzyme directly. Zidovudine causes marrow suppression.",
      highYield: "Reverse transcriptase lacks proofreading — the basis of rapid HIV mutation and the need for combination therapy.",
      exam: "Why is HIV monotherapy never used?",
    },
    {
      id: "integration",
      name: "Integrase and protease",
      role: "Integrase inserts proviral DNA into the host genome; protease cleaves polyproteins into mature virion components.",
      clinical: "Integrase inhibitors (dolutegravir) are first-line; protease inhibitors are boosted with ritonavir and cause lipodystrophy and hyperlipidaemia.",
      highYield: "Protease inhibitors inhibit CYP3A4; ritonavir is used as a pharmacokinetic booster.",
      exam: "Which HIV drug class requires boosting with ritonavir, and why?",
    },
    {
      id: "hbv",
      name: "Hepatitis B serology",
      role: "HBsAg = surface antigen (infectivity); anti-HBs = immunity; anti-HBc IgM = acute infection; HBeAg = high replication; HBV DNA = viral load.",
      clinical: "Acute infection: HBsAg+, anti-HBc IgM+, HBeAg+. Window period: only anti-HBc IgM. Resolved: anti-HBs+ and anti-HBc IgG+. Chronic: HBsAg+ >6 months.",
      highYield: "Anti-HBc IgM is the single marker of acute infection and the sole marker in the window period. Anti-HBs alone means vaccination.",
      exam: "Which marker is positive in the window period?",
    },
    {
      id: "hcv",
      name: "Hepatitis C",
      role: "Flavivirus with high replication and no proofreading; anti-HCV is a screening test and HCV RNA confirms active infection.",
      clinical: "Chronic infection causes cirrhosis and hepatocellular carcinoma; direct-acting antivirals achieve cure in >95%.",
      highYield: "Anti-HCV does not indicate immunity — it may be present after clearance or persist with chronic infection.",
      exam: "Which test confirms active hepatitis C infection?",
    },
  ],
  quiz: [
    { question: "Which HIV enzyme inserts proviral DNA into the host genome?", answer: "Integrase." },
    { question: "Which hepatitis B marker is positive in the window period?", answer: "Anti-HBc IgM." },
    { question: "What does a positive anti-HBs alone indicate?", answer: "Immunity, typically from vaccination." },
    { question: "Identify the co-receptor used by macrophage-tropic HIV.", answer: "CCR5.", nodeId: "entry" },
  ],
};

const MYCOLOGY: DiagramSpec = {
  id: "mycology",
  title: "Mycology — Morphology & Clinical Groups",
  subtitle: "Yeasts · hyphae · dimorphism",
  kind: "mechanism",
  visualizationType: "microbiology-diagram",
  summary:
    "Diagram grouping fungal infections by site and morphology: dermatophytes (superficial, keratinophilic), Candida (yeast with pseudohyphae), Aspergillus (septate acute-angle hyphae), Cryptococcus (encapsulated yeast), Mucorales (broad ribbon-like hyphae) and the dimorphic systemic fungi, with the stain, culture and antigen test used for each and the antifungal that targets it.",
  caption: "Morphology diagram of medically important fungi — a schematic, not a histology image.",
  objectives: [
    "Describe the morphological feature that identifies each fungal group.",
    "Match each fungus to its classic clinical syndrome and host.",
    "Choose the antifungal class by target.",
  ],
  nodes: [
    { id: "derm", label: "Dermatophytes", sub: "Trichophyton · Microsporum", x: 170, y: 150, w: 210, h: 80, color: "#FBBF24" },
    { id: "candida", label: "Candida", sub: "yeast + pseudohyphae", x: 430, y: 150, w: 190, h: 78, color: "#34D399" },
    { id: "aspergillus", label: "Aspergillus", sub: "septate hyphae, 45° branching", x: 680, y: 150, w: 230, h: 82, color: "#38BDF8" },
    { id: "crypto", label: "Cryptococcus", sub: "encapsulated yeast · India ink", x: 170, y: 330, w: 210, h: 80, color: "#A78BFA" },
    { id: "mucor", label: "Mucorales", sub: "broad, ribbon-like, right-angle", x: 430, y: 330, w: 220, h: 80, color: "#F87171" },
    { id: "dimorphic", label: "Dimorphic fungi", sub: "Histoplasma · Blastomyces", x: 690, y: 330, w: 220, h: 80, color: "#FB923C" },
    { id: "drugs", label: "Antifungals", sub: "azoles · amphotericin · echinocandins", x: 430, y: 500, w: 260, h: 80, color: "#F472B6" },
  ],
  edges: [
    { from: "derm", to: "drugs", dashed: true },
    { from: "candida", to: "drugs", dashed: true },
    { from: "aspergillus", to: "drugs", dashed: true },
    { from: "crypto", to: "drugs", dashed: true },
    { from: "mucor", to: "drugs", dashed: true },
    { from: "dimorphic", to: "drugs", dashed: true },
  ],
  stages: [
    {
      id: "superficial",
      label: "1 · Superficial and mucosal",
      description:
        "Dermatophytes digest keratin and cause tinea capitis, corporis, cruris, pedis and onychomycosis; KOH mount shows branching septate hyphae. Candida is a normal commensal that becomes pathogenic with antibiotics, diabetes, catheters or immunosuppression, producing oral thrush, oesophagitis and candidaemia.",
      highlight: ["derm", "candida"],
    },
    {
      id: "invasive",
      label: "2 · Invasive and opportunistic",
      description:
        "Aspergillus causes allergic bronchopulmonary aspergillosis, aspergilloma and invasive disease in neutropenia. Cryptococcus causes meningitis in AIDS (India ink, cryptococcal antigen). Mucorales cause rapidly progressive rhino-orbital-cerebral disease in diabetic ketoacidosis and require urgent debridement.",
      highlight: ["aspergillus", "crypto", "mucor"],
    },
    {
      id: "antifungal",
      label: "3 · Antifungal targets",
      description:
        "Azoles inhibit 14-alpha-demethylase (ergosterol synthesis); amphotericin B binds ergosterol and forms pores (nephrotoxic); echinocandins inhibit beta-glucan synthase (Candida and Aspergillus); griseofulvin disrupts microtubules in dermatophytes; flucytosine is used with amphotericin for cryptococcal meningitis.",
      highlight: ["drugs", "dimorphic"],
    },
  ],
  parts: [
    {
      id: "aspergillus",
      name: "Aspergillus",
      role: "Septate hyphae with acute-angle (45°) branching invading blood vessels, causing thrombosis and infarction.",
      clinical: "Galactomannan antigen and CT halo sign are used for diagnosis; voriconazole is first-line.",
      highYield: "Acute-angle septate hyphae = Aspergillus; right-angle broad ribbon hyphae = Mucor.",
      exam: "How do Aspergillus and Mucor differ on microscopy?",
    },
    {
      id: "mucor",
      name: "Mucorales",
      role: "Broad, non-septate, ribbon-like hyphae with right-angle branching that invade vessels and cause necrosis.",
      clinical: "Diabetic ketoacidosis and iron overload predispose; treatment is urgent surgical debridement plus amphotericin B.",
      highYield: "Mucormycosis is a surgical emergency; control the underlying diabetes and acidosis.",
      exam: "Which metabolic state predisposes to mucormycosis?",
    },
    {
      id: "crypto",
      name: "Cryptococcus",
      role: "Encapsulated yeast; the polysaccharide capsule resists phagocytosis and is detected by latex agglutination or lateral flow.",
      clinical: "Meningitis in advanced HIV; India ink shows the capsule; treat with amphotericin B plus flucytosine then fluconazole.",
      highYield: "Cryptococcal antigen is the fastest diagnostic test; raised opening pressure needs repeated lumbar drainage.",
      exam: "Which stain demonstrates the cryptococcal capsule?",
    },
    {
      id: "candida",
      name: "Candida",
      role: "Yeast forming pseudohyphae; adheres to catheters and epithelial surfaces and forms biofilms.",
      clinical: "Oesophageal candidiasis is an AIDS-defining illness; candidaemia requires catheter removal and echinocandin therapy.",
      highYield: "Fluconazole for mucosal candidiasis; echinocandins for candidaemia and invasive disease.",
      exam: "Which antifungal class is first-line for invasive candidaemia?",
    },
  ],
  quiz: [
    { question: "Which fungal group shows broad, non-septate hyphae with right-angle branching?", answer: "Mucorales (mucormycosis)." },
    { question: "Which test detects cryptococcal capsular antigen?", answer: "Latex agglutination or lateral flow cryptococcal antigen (with India ink microscopy)." },
    { question: "What is the mechanism of amphotericin B?", answer: "It binds ergosterol and forms pores in the fungal membrane, causing leakage." },
    { question: "Identify the fungus with septate hyphae branching at 45 degrees.", answer: "Aspergillus.", nodeId: "aspergillus" },
  ],
};

const PARASITOLOGY: DiagramSpec = {
  id: "malaria-lifecycle",
  title: "Malaria — Life Cycle & Pathogenesis",
  subtitle: "Anopheles → hepatocyte → erythrocyte",
  kind: "pathway",
  visualizationType: "microbiology-diagram",
  summary:
    "Life-cycle diagram of Plasmodium: sporozoites injected by the female Anopheles mosquito enter hepatocytes (exo-erythrocytic stage), release merozoites that invade red cells, mature through ring, trophozoite and schizont stages, rupture to cause fever, and form gametocytes taken up by the next mosquito. Maps the species-specific features and the site of action of antimalarials.",
  caption: "Life-cycle diagram of malaria — a transmission schematic, not a blood film.",
  objectives: [
    "Trace the parasite from mosquito bite to red cell rupture.",
    "Distinguish P. falciparum features from the benign malarias.",
    "Match each antimalarial to the stage it targets.",
  ],
  nodes: [
    { id: "mosquito", label: "Female Anopheles", sub: "sporozoites injected", x: 160, y: 150, w: 210, h: 82, color: "#38BDF8" },
    { id: "liver", label: "Hepatocyte", sub: "exo-erythrocytic schizogony", x: 430, y: 150, w: 220, h: 82, color: "#FBBF24" },
    { id: "rbc", label: "Erythrocyte", sub: "ring → trophozoite → schizont", x: 720, y: 150, w: 230, h: 82, color: "#F87171" },
    { id: "rupture", label: "Rupture & fever", sub: "merozoites + haemozoin", x: 720, y: 340, w: 220, h: 80, color: "#FB923C" },
    { id: "gametocyte", label: "Gametocytes", sub: "taken up by mosquito", x: 430, y: 340, w: 210, h: 80, color: "#A78BFA" },
    { id: "hypnozoite", label: "Hypnozoites", sub: "P. vivax / P. ovale relapse", x: 160, y: 340, w: 210, h: 80, color: "#34D399" },
    { id: "drugs", label: "Drug targets", sub: "chloroquine · artesunate · primaquine", x: 440, y: 510, w: 280, h: 76, color: "#F472B6" },
  ],
  edges: [
    { from: "mosquito", to: "liver" },
    { from: "liver", to: "rbc" },
    { from: "liver", to: "hypnozoite", dashed: true },
    { from: "hypnozoite", to: "rbc", dashed: true },
    { from: "rbc", to: "rupture" },
    { from: "rupture", to: "rbc", label: "reinvasion", dashed: true },
    { from: "rupture", to: "gametocyte" },
    { from: "gametocyte", to: "mosquito" },
    { from: "drugs", to: "rbc", dashed: true },
  ],
  stages: [
    {
      id: "human",
      label: "1 · Human stages",
      description:
        "Sporozoites reach the liver within minutes and multiply asexually; P. vivax and P. ovale leave dormant hypnozoites that cause relapse. Merozoites invade red cells, mature from ring to trophozoite to schizont, and rupture synchronously to release merozoites and haemozoin — the cause of the periodic fever spike.",
      highlight: ["mosquito", "liver", "rbc", "rupture", "hypnozoite"],
    },
    {
      id: "falciparum",
      label: "2 · Falciparum severity",
      description:
        "P. falciparum infects red cells of all ages, so parasitaemia is high; knobs on the infected membrane cause cytoadherence and sequestration in capillaries, producing cerebral malaria, acidosis, hypoglycaemia and acute kidney injury. It has no hypnozoite stage and a banana-shaped gametocyte.",
      highlight: ["rbc", "rupture"],
    },
    {
      id: "treatment",
      label: "3 · Diagnosis and drug targets",
      description:
        "Thick and thin films with Giemsa stain, rapid antigen tests and PCR. Chloroquine affects the blood schizont (P. vivax); artemisinin-based combination therapy is first-line for falciparum; primaquine eradicates hypnozoites and gametocytes but requires G6PD testing.",
      highlight: ["drugs", "gametocyte", "hypnozoite"],
    },
  ],
  parts: [
    {
      id: "liver",
      name: "Exo-erythrocytic stage",
      role: "Sporozoites invade hepatocytes and multiply into thousands of merozoites; P. vivax and P. ovale additionally form dormant hypnozoites.",
      clinical: "Primaquine is the only agent that eradicates hypnozoites and prevents relapse; it causes haemolysis in G6PD deficiency.",
      highYield: "Hypnozoites occur only in P. vivax and P. ovale — the reason for primaquine.",
      exam: "Which two species cause relapse, and which drug prevents it?",
    },
    {
      id: "rbc",
      name: "Erythrocytic stage",
      role: "Merozoites invade red cells and digest haemoglobin, producing haemozoin pigment; the schizont releases 8-24 merozoites on rupture.",
      clinical: "Haemolysis and splenic sequestration cause anaemia and splenomegaly; P. falciparum causes high parasitaemia and severe disease.",
      highYield: "Ring forms and trophozoites are seen on the thin film; the thick film detects low parasitaemia.",
      exam: "Which species infects red cells of all ages and why does that matter?",
    },
    {
      id: "rupture",
      name: "Rupture and fever",
      role: "Synchronous schizont rupture releases merozoites, haemozoin and cytokines, producing the classic periodic fever.",
      clinical: "P. falciparum cytoadherence causes cerebral malaria, lactic acidosis and AKI; P. malariae causes nephrotic syndrome.",
      highYield: "Fever periodicity: tertian (vivax, falciparum) and quartan (malariae).",
      exam: "Which malaria species causes nephrotic syndrome? (P. malariae.)",
    },
    {
      id: "mosquito",
      name: "Mosquito stage",
      role: "Gametocytes are taken up during a blood meal and complete sexual reproduction in the mosquito midgut, producing sporozoites in the salivary glands.",
      clinical: "Vector control with insecticide-treated nets and indoor residual spraying; single-dose primaquine reduces gametocyte carriage.",
      highYield: "Only the female Anopheles transmits malaria; the mosquito is the definitive host (sexual stage).",
      exam: "In which host does sexual reproduction of Plasmodium occur?",
    },
  ],
  quiz: [
    { question: "Which malarial species form hypnozoites?", answer: "P. vivax and P. ovale." },
    { question: "Which drug eradicates hypnozoites, and what must be checked first?", answer: "Primaquine; check G6PD status to avoid haemolysis." },
    { question: "What causes the periodic fever in malaria?", answer: "Synchronous rupture of schizonts releasing merozoites and haemozoin." },
    { question: "Identify the stage that invades hepatocytes.", answer: "Sporozoites.", nodeId: "liver" },
  ],
};

const IMMUNOLOGY: DiagramSpec = {
  id: "hypersensitivity",
  title: "Hypersensitivity — Types I to IV",
  subtitle: "IgE · cytotoxic · immune complex · delayed",
  kind: "mechanism",
  visualizationType: "microbiology-diagram",
  summary:
    "Diagram of the four Gell-Coombs hypersensitivity reactions: type I IgE-mediated mast cell degranulation (anaphylaxis, atopy), type II antibody against cell-bound antigen (haemolysis, Goodpasture), type III immune-complex deposition (serum sickness, SLE, PSGN) and type IV T-cell mediated delayed hypersensitivity (contact dermatitis, TB, transplant rejection), with the timing and the test for each.",
  caption: "Mechanism diagram of hypersensitivity reactions — a classification schematic, not a histology image.",
  objectives: [
    "Classify a reaction by mechanism and timing.",
    "Name the antibody or cell responsible for each type.",
    "Choose the diagnostic test and the treatment for each type.",
  ],
  nodes: [
    { id: "type1", label: "Type I — immediate", sub: "IgE · mast cells · minutes", x: 180, y: 150, w: 220, h: 82, color: "#F87171" },
    { id: "type2", label: "Type II — cytotoxic", sub: "IgG/IgM on cell surface", x: 460, y: 150, w: 220, h: 82, color: "#FBBF24" },
    { id: "type3", label: "Type III — immune complex", sub: "deposition · hours", x: 740, y: 150, w: 220, h: 82, color: "#38BDF8" },
    { id: "type4", label: "Type IV — delayed", sub: "T cells · 48-72 h", x: 460, y: 360, w: 210, h: 82, color: "#34D399" },
    { id: "examples", label: "Classic examples", sub: "anaphylaxis · AIHA · serum sickness · contact dermatitis", x: 460, y: 520, w: 340, h: 72, color: "#A78BFA" },
    { id: "tests", label: "Tests & treatment", sub: "IgE · Coombs · complement · patch test", x: 180, y: 360, w: 230, h: 84, color: "#F472B6" },
  ],
  edges: [
    { from: "type1", to: "examples" },
    { from: "type2", to: "examples" },
    { from: "type3", to: "examples" },
    { from: "type4", to: "examples" },
    { from: "type1", to: "tests", dashed: true },
    { from: "type2", to: "tests", dashed: true },
    { from: "type3", to: "tests", dashed: true },
    { from: "type4", to: "tests", dashed: true },
  ],
  stages: [
    {
      id: "immediate",
      label: "1 · Immediate (types I-III)",
      description:
        "Type I: allergen cross-links IgE on mast cells, releasing histamine and leukotrienes within minutes (anaphylaxis, asthma, hay fever). Type II: IgG or IgM binds cell-surface antigen and fixes complement or recruits NK cells (autoimmune haemolysis, Goodpasture, rheumatic fever). Type III: antigen-antibody complexes deposit in vessels and glomeruli, activating complement hours later (serum sickness, SLE, PSGN).",
      highlight: ["type1", "type2", "type3"],
    },
    {
      id: "delayed",
      label: "2 · Delayed (type IV)",
      description:
        "Sensitised T cells release cytokines and activate macrophages 48-72 hours after antigen contact; this is the mechanism of the tuberculin (Mantoux) test, contact dermatitis, chronic transplant rejection and granuloma formation.",
      highlight: ["type4"],
    },
    {
      id: "diagnosis",
      label: "3 · Diagnosis and treatment",
      description:
        "Type I: serum tryptase and specific IgE, treated with adrenaline. Type II: direct Coombs test. Type III: low complement, circulating immune complexes and biopsy. Type IV: patch test and interferon-gamma release assay. Treatment follows the mechanism — antihistamines, steroids, plasmapheresis or immunosuppression.",
      highlight: ["tests", "examples"],
    },
  ],
  parts: [
    {
      id: "type1",
      name: "Type I — IgE mediated",
      role: "Allergen cross-links IgE on mast cells and basophils, causing degranulation with histamine, tryptase, leukotrienes and prostaglandins.",
      clinical: "Anaphylaxis, allergic rhinitis, asthma, food allergy; adrenaline is first-line because it reverses vasodilation and bronchospasm.",
      highYield: "Type I is the only hypersensitivity that is transferable by serum (IgE); the skin test is read in 15 minutes.",
      exam: "Which immunoglobulin mediates type I hypersensitivity?",
    },
    {
      id: "type2",
      name: "Type II — cytotoxic",
      role: "IgG or IgM binds antigen on a cell surface or basement membrane, fixing complement and causing lysis or dysfunction.",
      clinical: "Autoimmune haemolytic anaemia, immune thrombocytopenia, Goodpasture syndrome (anti-GBM), rheumatic fever, hyperacute transplant rejection. Direct Coombs test is positive.",
      highYield: "Type II is antibody against a fixed antigen; the direct Coombs test detects it.",
      exam: "Which test diagnoses autoimmune haemolysis?",
    },
    {
      id: "type3",
      name: "Type III — immune complex",
      role: "Circulating antigen-antibody complexes deposit in small vessels, activating complement and recruiting neutrophils.",
      clinical: "Serum sickness, SLE, post-streptococcal glomerulonephritis, polyarteritis nodosa; complement is low during active disease.",
      highYield: "Type III = antigen-antibody complex deposition with LOW complement (type II has normal complement).",
      exam: "How does type III differ from type II on complement testing?",
    },
    {
      id: "type4",
      name: "Type IV — delayed",
      role: "CD4 T cells and macrophages mediate the response, with CD8 cells causing direct cytotoxicity; onset is 48-72 hours.",
      clinical: "Tuberculin test, contact dermatitis (nickel, poison ivy), drug rash, chronic transplant rejection, coeliac disease.",
      highYield: "Type IV is cell-mediated and cannot be transferred by serum — only by T cells.",
      exam: "Which hypersensitivity type is the Mantoux test?",
    },
  ],
  quiz: [
    { question: "Which hypersensitivity type is mediated by IgE?", answer: "Type I (immediate) hypersensitivity." },
    { question: "Which type shows low complement during active disease?", answer: "Type III immune-complex disease." },
    { question: "When is the Mantoux test read, and which type is it?", answer: "At 48-72 hours; type IV delayed hypersensitivity." },
    { question: "Identify the antibody class that binds cell surfaces in type II reactions.", answer: "IgG or IgM.", nodeId: "type2" },
  ],
};

const STERILISATION: DiagramSpec = {
  id: "sterilisation",
  title: "Sterilisation & Disinfection",
  subtitle: "Autoclave · hot air · chemicals · radiation",
  kind: "procedure",
  visualizationType: "microbiology-diagram",
  summary:
    "Diagram of sterilisation methods and their targets: moist heat autoclaving at 121°C/15 psi/15 minutes for spores, hot air oven at 160°C for 2 hours for glassware, pasteurisation, ethylene oxide and glutaraldehyde for heat-labile equipment, radiation, filtration for solutions, and the monitoring and prion precautions each requires.",
  caption: "Procedure diagram of sterilisation methods — a method comparison, not a device photograph.",
  objectives: [
    "Choose the correct method for an instrument, fluid or surface.",
    "State the standard autoclave and hot air oven parameters.",
    "Explain why prions and spores change the choice of method.",
  ],
  nodes: [
    { id: "autoclave", label: "Autoclave", sub: "121°C · 15 psi · 15 min", x: 170, y: 150, w: 210, h: 82, color: "#38BDF8" },
    { id: "oven", label: "Hot air oven", sub: "160°C · 2 h · glassware", x: 440, y: 150, w: 200, h: 80, color: "#FBBF24" },
    { id: "chemical", label: "Chemical", sub: "glutaraldehyde · ethylene oxide", x: 700, y: 150, w: 220, h: 82, color: "#A78BFA" },
    { id: "physical", label: "Radiation & filtration", sub: "gamma · UV · 0.22 µm", x: 170, y: 340, w: 230, h: 82, color: "#34D399" },
    { id: "pasteur", label: "Pasteurisation", sub: "63°C 30 min / 72°C 15 s", x: 440, y: 340, w: 220, h: 80, color: "#FB923C" },
    { id: "prion", label: "Prions", sub: "resist standard autoclaving", x: 700, y: 340, w: 210, h: 82, color: "#F87171" },
    { id: "monitor", label: "Monitoring", sub: "spore test · Bowie-Dick · indicators", x: 440, y: 500, w: 260, h: 76, color: "#F472B6" },
  ],
  edges: [
    { from: "autoclave", to: "monitor" },
    { from: "oven", to: "monitor", dashed: true },
    { from: "chemical", to: "monitor", dashed: true },
    { from: "prion", to: "autoclave", label: "needs extended cycle", dashed: true },
    { from: "physical", to: "chemical", dashed: true },
  ],
  stages: [
    {
      id: "heat",
      label: "1 · Moist and dry heat",
      description:
        "Autoclaving uses saturated steam under pressure at 121°C for 15 minutes (or 134°C for 3 minutes) and kills spores by protein denaturation — the standard for surgical instruments, linen and media. A hot air oven at 160°C for 2 hours sterilises glassware, powders and oils that moisture would damage.",
      highlight: ["autoclave", "oven"],
    },
    {
      id: "low-temperature",
      label: "2 · Heat-labile items",
      description:
        "Ethylene oxide gas sterilises plastics and endoscopes; glutaraldehyde 2% is a cold disinfectant for endoscopes but is irritant; hydrogen peroxide plasma is used for instruments. Gamma radiation sterilises single-use disposables; filtration through 0.22 µm removes bacteria but not viruses or mycoplasma.",
      highlight: ["chemical", "physical"],
    },
    {
      id: "monitoring",
      label: "3 · Monitoring and prions",
      description:
        "Autoclave efficacy is checked with biological indicators (Geobacillus stearothermophilus spores), chemical indicators and the Bowie-Dick test for vacuum performance. Prions resist standard autoclaving and require 134°C for 18 minutes in sodium hydroxide or disposal of the instrument.",
      highlight: ["monitor", "prion"],
    },
  ],
  parts: [
    {
      id: "autoclave",
      name: "Autoclave",
      role: "Saturated steam under pressure denatures and coagulates proteins; the most reliable and commonly used steriliser.",
      clinical: "Used for surgical instruments, dressings, linen and culture media; unsuitable for heat-labile plastics and powders.",
      highYield: "Standard autoclave: 121°C, 15 psi, 15 minutes. Spores are killed by moist heat at a lower temperature than dry heat.",
      exam: "Which organism's spores are used to monitor an autoclave? (Geobacillus stearothermophilus.)",
    },
    {
      id: "oven",
      name: "Hot air oven",
      role: "Dry heat destroys organisms by oxidation and protein denaturation at 160°C for 2 hours.",
      clinical: "For glassware, metal instruments, oils, powders and talc; not for rubber, plastics or liquids.",
      highYield: "Dry heat needs a higher temperature and longer time than moist heat.",
      exam: "Which items are sterilised by hot air oven rather than autoclave?",
    },
    {
      id: "chemical",
      name: "Chemical sterilants",
      role: "Alkylating agents (ethylene oxide, glutaraldehyde) inactivate nucleic acids and proteins at low temperature.",
      clinical: "Ethylene oxide for heat-sensitive equipment; glutaraldehyde for endoscope disinfection; both require adequate contact time and ventilation.",
      highYield: "Glutaraldehyde is a high-level disinfectant, not a sporicide in routine short exposure; ethylene oxide is a true sterilant.",
      exam: "Which chemical is used to sterilise heat-labile endoscopes?",
    },
    {
      id: "prion",
      name: "Prion precautions",
      role: "Prion protein is extremely resistant to heat, radiation and standard disinfectants because it lacks nucleic acid.",
      clinical: "Instruments used on suspected Creutzfeldt-Jakob disease require 134°C for 18 minutes with sodium hydroxide, or incineration.",
      highYield: "Prions are the most resistant biological structures; standard autoclaving is insufficient.",
      exam: "Why are prions resistant to standard sterilisation?",
    },
  ],
  quiz: [
    { question: "What are the standard autoclave parameters?", answer: "121°C at 15 psi for 15 minutes (or 134°C for 3 minutes)." },
    { question: "Which method sterilises heat-labile endoscopes?", answer: "Ethylene oxide gas (or hydrogen peroxide plasma); glutaraldehyde is used for high-level disinfection." },
    { question: "Why are prions difficult to sterilise?", answer: "They are infectious proteins without nucleic acid and resist heat and chemical inactivation." },
    { question: "Identify the method that kills spores with moist heat under pressure.", answer: "Autoclaving.", nodeId: "autoclave" },
  ],
};

// ── Forensic medicine and community medicine ────────────────

const THANATOLOGY: DiagramSpec = {
  id: "postmortem-changes",
  title: "Thanatology — Postmortem Changes & Time of Death",
  subtitle: "Algor · livor · rigor · putrefaction",
  kind: "chart",
  visualizationType: "clinical-diagram",
  summary:
    "Timeline diagram of the postmortem changes used to estimate time since death: algor mortis (cooling), livor mortis (hypostasis and fixation), rigor mortis (onset and resolution), and the later putrefactive changes including adipocere and mummification, with the factors that accelerate or delay each.",
  caption: "Timeline diagram of postmortem changes — a medicolegal schematic, not a case record.",
  objectives: [
    "Sequence the postmortem changes and their usual time course.",
    "Use livor and rigor to reason about time and position of death.",
    "Name the factors that alter the rate of each change.",
  ],
  nodes: [
    { id: "algor", label: "Algor mortis", sub: "cooling ~1.5°C/h (varies)", x: 170, y: 160, w: 210, h: 82, color: "#38BDF8" },
    { id: "livor", label: "Livor mortis", sub: "hypostasis 2-4 h · fixed 6-8 h", x: 440, y: 160, w: 240, h: 82, color: "#A78BFA" },
    { id: "rigor", label: "Rigor mortis", sub: "onset 2-4 h · resolves 24-48 h", x: 740, y: 160, w: 230, h: 82, color: "#FBBF24" },
    { id: "putrefaction", label: "Putrefaction", sub: "marbling · green discolouration", x: 740, y: 350, w: 230, h: 82, color: "#34D399" },
    { id: "late", label: "Late changes", sub: "adipocere · mummification · skeletonisation", x: 440, y: 350, w: 260, h: 82, color: "#FB923C" },
    { id: "factors", label: "Modifying factors", sub: "temperature · BMI · sepsis · immersion", x: 170, y: 350, w: 240, h: 82, color: "#F87171" },
  ],
  edges: [
    { from: "algor", to: "livor" },
    { from: "livor", to: "rigor" },
    { from: "rigor", to: "putrefaction" },
    { from: "putrefaction", to: "late" },
    { from: "factors", to: "rigor", dashed: true },
    { from: "factors", to: "putrefaction", dashed: true },
  ],
  stages: [
    {
      id: "early",
      label: "1 · Early changes",
      description:
        "Algor mortis: the body cools until it matches ambient temperature, roughly 1.5°C per hour in the first hours (much faster in the elderly, thin or naked, slower in obesity and hot weather). Livor mortis: blood settles in dependent vessels, giving purple hypostasis in 2-4 hours that fixes by 6-8 hours; it does not develop over pressure points, which helps confirm position.",
      highlight: ["algor", "livor"],
    },
    {
      id: "rigor",
      label: "2 · Rigor mortis",
      description:
        "ATP depletion prevents myosin detachment from actin, so muscles stiffen from 2-4 hours, beginning in the face and jaw and spreading downwards; it resolves in 24-48 hours as proteolysis proceeds. Cold delays and heat accelerates rigor; it is absent in cachexia and in deaths with high muscle glycogen.",
      highlight: ["rigor"],
    },
    {
      id: "late",
      label: "3 · Late changes",
      description:
        "Putrefaction begins with green discolouration of the right iliac fossa and marbling of vessels; gas formation causes bloating and 'burping' of fluid. In wet, cold conditions adipocere forms; in dry heat mummification occurs; skeletonisation takes months to years.",
      highlight: ["putrefaction", "late", "factors"],
    },
  ],
  parts: [
    {
      id: "rigor",
      name: "Rigor mortis",
      role: "Stiffening from ATP depletion as cross-bridges cannot detach; starts in smaller muscles (face, jaw) and spreads to limbs.",
      clinical: "Used to estimate time since death, but heavily modified by temperature, age, muscle mass and activity before death.",
      highYield: "Rigor starts in 2-4 h and resolves in 24-48 h; cold delays, heat accelerates.",
      exam: "Why does rigor mortis resolve? (Proteolysis degrades the muscle proteins.)",
    },
    {
      id: "livor",
      name: "Livor mortis",
      role: "Gravity-dependent settling of blood in venules and capillaries after circulation stops.",
      clinical: "Fixed by 6-8 h; a pattern inconsistent with the scene suggests the body was moved. Cherry-red lividity suggests carbon monoxide poisoning.",
      highYield: "Livor fixes after 6-8 h; blanching disappears once fixed.",
      exam: "What does cherry-red livor suggest?",
    },
    {
      id: "putrefaction",
      name: "Putrefaction",
      role: "Bacterial and enzymatic decomposition producing gas, discolouration and liquefaction.",
      clinical: "Rate depends on temperature, humidity, body habitus and infection; it can be mistaken for antemortem injury.",
      highYield: "Putrefaction starts in the right iliac fossa (caecum) and produces marbling.",
      exam: "Where does putrefaction first appear, and why?",
    },
    {
      id: "algor",
      name: "Algor mortis",
      role: "Postmortem cooling until the body reaches ambient temperature.",
      clinical: "Only useful for early estimates; alcohol, sepsis, obesity and ambient conditions change the rate.",
      highYield: "Cooling is the least reliable of the early changes for estimating time of death.",
      exam: "Why is algor mortis unreliable in a febrile death?",
    },
  ],
  quiz: [
    { question: "When does livor mortis become fixed?", answer: "At about 6-8 hours after death." },
    { question: "Why does rigor mortis develop?", answer: "ATP depletion prevents myosin heads detaching from actin." },
    { question: "What does cherry-red lividity suggest?", answer: "Carbon monoxide poisoning." },
    { question: "Identify the first postmortem change to appear.", answer: "Algor mortis (cooling).", nodeId: "algor" },
  ],
};

const ASPHYXIA: DiagramSpec = {
  id: "asphyxial-deaths",
  title: "Asphyxial Deaths — Types and Findings",
  subtitle: "Hanging · strangulation · drowning · suffocation",
  kind: "chart",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram comparing the causes of asphyxial death — hanging, ligature and manual strangulation, smothering, choking, drowning and mechanical compression — with the shared signs of asphyxia (cyanosis, petechiae, congestion) and the specific findings that distinguish each, including ligature marks, hyoid fracture and diatom testing.",
  caption: "Medicolegal comparison diagram of asphyxial deaths — a schematic, not a case photograph.",
  objectives: [
    "Classify asphyxial deaths by mechanism.",
    "Name the non-specific signs of asphyxia.",
    "Distinguish hanging from strangulation and describe the drowning findings.",
  ],
  nodes: [
    { id: "hanging", label: "Hanging", sub: "ligature mark above thyroid", x: 170, y: 160, w: 190, h: 80, color: "#38BDF8" },
    { id: "strangulation", label: "Strangulation", sub: "ligature / manual · horizontal mark", x: 440, y: 160, w: 220, h: 82, color: "#F87171" },
    { id: "drowning", label: "Drowning", sub: "froth · founder's lung", x: 720, y: 160, w: 200, h: 78, color: "#34D399" },
    { id: "smothering", label: "Smothering / choking", sub: "mouth · airway obstruction", x: 170, y: 340, w: 220, h: 80, color: "#FBBF24" },
    { id: "signs", label: "Signs of asphyxia", sub: "cyanosis · petechiae · congestion", x: 440, y: 340, w: 230, h: 82, color: "#A78BFA" },
    { id: "evidence", label: "Distinguishing evidence", sub: "intradermal bruising · hyoid · diatoms", x: 720, y: 340, w: 240, h: 86, color: "#FB923C" },
  ],
  edges: [
    { from: "hanging", to: "signs" },
    { from: "strangulation", to: "signs" },
    { from: "drowning", to: "signs" },
    { from: "smothering", to: "signs" },
    { from: "signs", to: "evidence" },
  ],
  stages: [
    {
      id: "non-specific",
      label: "1 · Shared signs",
      description:
        "Cyanosis, facial congestion, petechial haemorrhages (Tardieu spots) in the conjunctivae and eyelids, and visceral congestion are non-specific and simply indicate a hypoxic death; they do not distinguish the mechanism.",
      highlight: ["signs"],
    },
    {
      id: "ligature",
      label: "2 · Hanging versus strangulation",
      description:
        "In hanging the ligature mark is oblique, high up between the thyroid cartilage and hyoid, and incomplete at the knot; death usually follows carotid compression and vagal reflex rather than airway occlusion. In strangulation the mark is horizontal and low, with bruising of neck muscles, hyoid cornua or thyroid cartilage fractures and signs of struggle.",
      highlight: ["hanging", "strangulation", "evidence"],
    },
    {
      id: "drowning",
      label: "3 · Drowning and smothering",
      description:
        "Drowning shows fine white froth in the airways, voluminous lungs, water in the stomach and diatoms in tissues when death occurred in water. Smothering leaves no specific marks but may show abrasions around the mouth or nose; choking shows a foreign body in the airway.",
      highlight: ["drowning", "smothering"],
    },
  ],  parts: [
    {
      id: "hanging",
      name: "Hanging",
      role: "Pressure from a noose under the weight of the body; venous congestion and cerebral hypoxia are commoner mechanisms than airway occlusion.",
      clinical: "Oblique, incomplete ligature mark above the thyroid cartilage; hyoid fracture is uncommon compared with strangulation.",
      highYield: "Hanging mark is oblique and high; strangulation mark is horizontal and low.",
      exam: "Why is the ligature mark in hanging incomplete at the knot?",
    },
    {
      id: "strangulation",
      name: "Strangulation",
      role: "Ligature or manual compression of the neck by another person, often with signs of struggle.",
      clinical: "Horizontal mark, intradermal bruising, nail scratches, hyoid or thyroid cartilage fracture; ligature may still be present.",
      highYield: "Fracture of the hyoid bone is more typical of strangulation than of hanging.",
      exam: "Which findings favour strangulation over hanging?",
    },
    {
      id: "drowning",
      name: "Drowning",
      role: "Entry of water into the airway causing hypoxia; the mechanism includes aspiration, laryngospasm and surfactant washout.",
      clinical: "Fine white froth at the mouth, watery lungs, diatom detection in bone marrow and organs after true antemortem drowning.",
      highYield: "Diatoms in the marrow and organs indicate antemortem drowning — they circulate only with a beating heart.",
      exam: "Why must diatoms be found in organs, not only the lungs?",
    },
    {
      id: "signs",
      name: "Signs of asphyxia",
      role: "Cyanosis, congestion and petechiae reflect hypoxia and raised venous pressure.",
      clinical: "Tardieu spots are seen in the conjunctivae, eyelids and face; they are not specific to asphyxia and require careful interpretation.",
      highYield: "Petechiae = Tardieu spots; non-specific but supportive of an asphyxial mechanism.",
      exam: "What are Tardieu spots?",
    },
  ],
  quiz: [
    { question: "Which ligature mark pattern suggests hanging?", answer: "An oblique, incomplete mark high in the neck above the thyroid cartilage." },
    { question: "What finding confirms antemortem drowning?", answer: "Diatoms in organs and bone marrow, not just the lungs." },
    { question: "Why are petechiae not diagnostic of asphyxia?", answer: "They occur in any hypoxic or venous-pressure death and are non-specific." },
    { question: "Identify the neck structure more commonly fractured in strangulation than hanging.", answer: "The hyoid bone.", nodeId: "strangulation" },
  ],
};

const WOUNDS: DiagramSpec = {
  id: "wound-types",
  title: "Mechanical Injuries — Wound Types & Ageing",
  subtitle: "Abrasion · contusion · laceration · incised · firearm",
  kind: "chart",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of mechanical injuries: abrasion, contusion, laceration, incised wound, stab wound and firearm injury, each with its defining features and the antemortem versus postmortem distinction, plus the colour sequence used to age a bruise and the characteristics that separate entry from exit gunshot wounds.",
  caption: "Comparison diagram of mechanical injuries — a schematic, not a clinical photograph.",
  objectives: [
    "Identify each wound type from its defining features.",
    "Age a bruise and distinguish antemortem from postmortem injury.",
    "Separate entry from exit firearm wounds.",
  ],
  nodes: [
    { id: "abrasion", label: "Abrasion", sub: "epidermal · graze · direction", x: 160, y: 150, w: 190, h: 78, color: "#38BDF8" },
    { id: "contusion", label: "Contusion", sub: "intact skin · bruise", x: 420, y: 150, w: 190, h: 78, color: "#A78BFA" },
    { id: "laceration", label: "Laceration", sub: "tissue bridges · blunt force", x: 680, y: 150, w: 200, h: 78, color: "#FBBF24" },
    { id: "incised", label: "Incised wound", sub: "clean edges · longer than deep", x: 160, y: 330, w: 210, h: 82, color: "#34D399" },
    { id: "stab", label: "Stab wound", sub: "deeper than long · tract", x: 420, y: 330, w: 200, h: 80, color: "#F472B6" },
    { id: "firearm", label: "Firearm wound", sub: "entry · exit · soot · tattooing", x: 680, y: 330, w: 220, h: 84, color: "#FB923C" },
    { id: "ageing", label: "Ageing injuries", sub: "bruise colour · granulation · healing", x: 420, y: 500, w: 240, h: 78, color: "#94A3B8" },
  ],
  edges: [
    { from: "abrasion", to: "ageing" },
    { from: "contusion", to: "ageing" },
    { from: "laceration", to: "ageing" },
    { from: "incised", to: "ageing" },
    { from: "stab", to: "ageing" },
    { from: "firearm", to: "ageing" },
  ],
  stages: [
    {
      id: "blunt",
      label: "1 · Blunt-force injuries",
      description:
        "Abrasions are superficial epidermal loss that indicates the direction of movement; contusions are extravasated blood with intact skin; lacerations tear tissue and leave tissue bridges with abraded margins — the bridge is the feature that distinguishes a laceration from an incised wound.",
      highlight: ["abrasion", "contusion", "laceration"],
    },
    {
      id: "sharp",
      label: "2 · Sharp-force and firearm injuries",
      description:
        "Incised wounds are longer than deep with clean margins; stab wounds are deeper than long and may show a hilt mark; firearm entry wounds are circular with an inverted margin, soot and tattooing at close range, while exit wounds are larger, everted and lack soot.",
      highlight: ["incised", "stab", "firearm"],
    },
    {
      id: "ageing",
      label: "3 · Ageing and vitality",
      description:
        "A bruise passes through red-purple (1-3 days), blue (3-5), green (5-7), yellow (7-10) and resolves by 2-3 weeks, though this is only a rough guide. Vital reactions — bleeding, clot, neutrophil infiltration and healing — prove the injury occurred antemortem.",
      highlight: ["ageing", "contusion"],
    },
  ],
  parts: [
    {
      id: "incised",
      name: "Incised wound versus laceration",
      role: "A sharp edge divides tissue cleanly; blunt force tears tissue irregularly.",
      clinical: "An incised wound is longer than deep, with clean margins and no tissue bridges; a laceration has ragged, abraded margins with bridges and hair bulbs crushed.",
      highYield: "Tissue bridges = laceration (blunt). Absence of bridges = incised wound (sharp).",
      exam: "How do you distinguish a laceration from an incised wound?",
    },
    {
      id: "firearm",
      name: "Firearm wounds",
      role: "The projectile damages tissue by crushing, cavitation and, at close range, by burning gases and powder.",
      clinical: "Entry: circular, inverted margins, abrasion collar, soot and tattooing within range. Exit: larger, irregular, everted, no soot. Rifling marks and powder distribution help estimate range.",
      highYield: "Soot can be washed off; tattooing (powder in the dermis) cannot.",
      exam: "Which feature distinguishes soot from tattooing?",
    },
    {
      id: "contusion",
      name: "Contusion",
      role: "Blunt force ruptures vessels while the skin remains intact, so blood collects in the tissues.",
      clinical: "Site may not correspond to the point of impact because blood tracks along fascial planes; a bruise around the eye may follow a skull fracture.",
      highYield: "Bruise colour changes: red-blue → green → yellow; interpretation is only approximate.",
      exam: "Why may a bruise appear away from the site of impact?",
    },
    {
      id: "ageing",
      name: "Ageing an injury",
      role: "The inflammatory and healing response gives a rough timeline: neutrophils within hours, macrophages by days, granulation tissue and fibrosis later.",
      clinical: "Histology and haemosiderin staining refine the estimate; a lack of vital reaction suggests a postmortem injury.",
      highYield: "Antemortem injury shows bleeding, clot and inflammation; postmortem injury does not.",
      exam: "What proves an injury was inflicted during life?",
    },
  ],
  quiz: [
    { question: "Which wound type shows tissue bridges?", answer: "A laceration from blunt force." },
    { question: "How does a stab wound differ from an incised wound?", answer: "A stab wound is deeper than it is long, with a tract; an incised wound is longer than deep." },
    { question: "Which gunshot feature cannot be washed away?", answer: "Tattooing (powder embedded in the dermis)." },
    { question: "Identify the wound produced by a clean sharp edge.", answer: "An incised wound.", nodeId: "incised" },
  ],
};

const POISONS: DiagramSpec = {
  id: "common-poisons",
  title: "Common Poisons — Mechanism & Antidote",
  subtitle: "Organophosphate · paracetamol · methanol · CO · lead",
  kind: "mechanism",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram pairing the common acute poisonings with their mechanism, toxidrome and specific antidote: organophosphate cholinesterase inhibition, paracetamol NAPQI glutathione depletion, methanol and ethylene glycol toxic metabolites, carbon monoxide carboxyhaemoglobin, cyanide cytochrome oxidase block, lead and arsenic enzyme inhibition, and opioid and benzodiazepine overdose.",
  caption: "Mechanism diagram of common poisons and antidotes — a revision schematic.",
  objectives: [
    "Recognise the toxidrome of each common poison.",
    "Match each poison to its antidote and the reason for it.",
    "Explain the biochemical mechanism of organophosphate and paracetamol toxicity.",
  ],
  nodes: [
    { id: "op", label: "Organophosphate", sub: "AChE inhibition · DUMBELS", x: 160, y: 150, w: 220, h: 84, color: "#F87171" },
    { id: "para", label: "Paracetamol", sub: "NAPQI · glutathione depletion", x: 430, y: 150, w: 220, h: 84, color: "#FBBF24" },
    { id: "alcohol", label: "Methanol / ethylene glycol", sub: "formate · oxalate", x: 700, y: 150, w: 230, h: 84, color: "#38BDF8" },
    { id: "co", label: "Carbon monoxide", sub: "carboxyhaemoglobin", x: 160, y: 330, w: 210, h: 80, color: "#A78BFA" },
    { id: "cyanide", label: "Cyanide", sub: "cytochrome oxidase block", x: 430, y: 330, w: 200, h: 78, color: "#34D399" },
    { id: "metals", label: "Lead & arsenic", sub: "heme synthesis · neuropathy", x: 700, y: 330, w: 210, h: 80, color: "#FB923C" },
    { id: "antidotes", label: "Antidotes", sub: "atropine · NAC · fomepizole · hydroxocobalamin", x: 430, y: 500, w: 340, h: 74, color: "#F472B6" },
  ],
  edges: [
    { from: "op", to: "antidotes" },
    { from: "para", to: "antidotes" },
    { from: "alcohol", to: "antidotes" },
    { from: "co", to: "antidotes" },
    { from: "cyanide", to: "antidotes" },
    { from: "metals", to: "antidotes" },
  ],
  stages: [
    {
      id: "cholinergic",
      label: "1 · Cholinergic and metabolic poisons",
      description:
        "Organophosphates phosphorylate acetylcholinesterase, causing SLUDGE/DUMBELS: salivation, lacrimation, urination, diarrhoea, bronchospasm, bradycardia, miosis and fasciculations; treat with atropine and pralidoxime. Paracetamol is metabolised to NAPQI, which depletes glutathione and causes centrilobular necrosis 3-4 days later; N-acetylcysteine replenishes glutathione.",
      highlight: ["op", "para"],
    },
    {
      id: "toxic-alcohols",
      label: "2 · Toxic alcohols, CO and cyanide",
      description:
        "Methanol is oxidised to formate (blindness, metabolic acidosis) and ethylene glycol to oxalate (renal failure, oxalate crystals); fomepizole or ethanol blocks alcohol dehydrogenase, and haemodialysis removes the toxin. Carbon monoxide binds haemoglobin with 200-fold affinity, giving cherry-red blood and carboxyhaemoglobin on co-oximetry; give high-flow oxygen. Cyanide blocks cytochrome oxidase, causing lactic acidosis with normal PaO2 — give hydroxocobalamin.",
      highlight: ["alcohol", "co", "cyanide"],
    },
    {
      id: "metals",
      label: "3 · Heavy metals",
      description:
        "Lead inhibits ALA dehydratase and ferrochelatase, causing microcytic anaemia with basophilic stippling, a blue gum line, wrist drop and abdominal colic; treat with chelators (calcium disodium edetate, DMSA). Arsenic causes garlic breath, rice-water stools and melanosis; dimercaprol is the chelator.",
      highlight: ["metals", "antidotes"],
    },
  ],
  parts: [
    {
      id: "op",
      name: "Organophosphate poisoning",
      role: "Irreversible acetylcholinesterase inhibition causes acetylcholine excess at muscarinic, nicotinic and CNS synapses.",
      clinical: "Bradycardia, miosis, bronchorrhoea, fasciculations and weakness; death from respiratory failure. Atropine reverses muscarinic effects; pralidoxime reactivates the enzyme if given early.",
      highYield: "Atropine until secretions dry (not until pupils dilate); pralidoxime must be given before ageing of the enzyme.",
      exam: "Why does atropine not reverse fasciculations?",
    },
    {
      id: "para",
      name: "Paracetamol overdose",
      role: "Saturation of glucuronidation and sulfation shunts the drug to CYP2E1, producing NAPQI, which depletes glutathione and destroys hepatocytes.",
      clinical: "Often asymptomatic for 24 h, then nausea and right upper quadrant pain; hepatotoxicity peaks at 72-96 h. Use the Rumack-Matthew nomogram and give N-acetylcysteine early.",
      highYield: "NAC works best within 8 hours; the antidote replenishes glutathione and detoxifies NAPQI.",
      exam: "Which enzyme produces the toxic metabolite of paracetamol?",
    },
    {
      id: "alcohol",
      name: "Methanol and ethylene glycol",
      role: "Alcohol dehydrogenase converts both to toxic acids — formate and oxalate.",
      clinical: "Methanol: visual loss, severe metabolic acidosis with an elevated osmolal gap. Ethylene glycol: renal failure, hypocalcaemia, envelope-shaped oxalate crystals.",
      highYield: "Fomepizole or ethanol blocks alcohol dehydrogenase; haemodialysis removes the parent alcohol and acids.",
      exam: "Which antidote blocks alcohol dehydrogenase?",
    },
    {
      id: "co",
      name: "Carbon monoxide",
      role: "Binds haemoglobin with high affinity, shifting the oxygen dissociation curve left and inhibiting cytochrome oxidase.",
      clinical: "Headache, confusion, syncope; cherry-red skin is a late and unreliable sign; pulse oximetry is falsely normal, so measure carboxyhaemoglobin.",
      highYield: "Give 100% oxygen; hyperbaric oxygen for severe poisoning or pregnancy.",
      exam: "Why is SpO2 normal in carbon monoxide poisoning?",
    },
  ],
  quiz: [
    { question: "Which antidote reactivates acetylcholinesterase?", answer: "Pralidoxime, given early before enzyme ageing." },
    { question: "Which metabolite causes paracetamol hepatotoxicity?", answer: "NAPQI, formed by CYP2E1." },
    { question: "Which poison causes a normal PaO2 with severe lactic acidosis?", answer: "Cyanide, through cytochrome oxidase inhibition." },
    { question: "Identify the antidote that blocks alcohol dehydrogenase.", answer: "Fomepizole (or ethanol).", nodeId: "alcohol" },
  ],
};

const EPIDEMIOLOGY: DiagramSpec = {
  id: "study-designs",
  title: "Epidemiological Study Designs",
  subtitle: "Descriptive · case-control · cohort · RCT",
  kind: "pathway",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram comparing study designs: descriptive studies, cross-sectional surveys, case-control (outcome to exposure), cohort (exposure to outcome) and randomised controlled trials, with the measure of association each yields (prevalence, odds ratio, relative risk, risk difference), their biases and where each sits on the evidence hierarchy.",
  caption: "Design comparison diagram of epidemiological studies — a methods schematic.",
  objectives: [
    "Choose the appropriate design for a given research question.",
    "Match each design to its measure of association.",
    "Recognise the characteristic bias of each design.",
  ],
  nodes: [
    { id: "descriptive", label: "Descriptive", sub: "person · place · time", x: 160, y: 150, w: 190, h: 78, color: "#94A3B8" },
    { id: "cross", label: "Cross-sectional", sub: "exposure + outcome at one time", x: 420, y: 150, w: 220, h: 80, color: "#38BDF8" },
    { id: "casecontrol", label: "Case-control", sub: "outcome → exposure · OR", x: 160, y: 330, w: 210, h: 82, color: "#FBBF24" },
    { id: "cohort", label: "Cohort", sub: "exposure → outcome · RR", x: 420, y: 330, w: 210, h: 80, color: "#34D399" },
    { id: "rct", label: "Randomised trial", sub: "allocation · causality", x: 690, y: 330, w: 200, h: 80, color: "#A78BFA" },
    { id: "measures", label: "Measures", sub: "prevalence · OR · RR · ARR · NNT", x: 420, y: 500, w: 260, h: 78, color: "#F472B6" },
  ],
  edges: [
    { from: "descriptive", to: "cross" },
    { from: "cross", to: "casecontrol", dashed: true },
    { from: "casecontrol", to: "cohort" },
    { from: "cohort", to: "rct" },
    { from: "casecontrol", to: "measures", dashed: true },
    { from: "cohort", to: "measures", dashed: true },
    { from: "rct", to: "measures", dashed: true },
  ],
  stages: [
    {
      id: "observational",
      label: "1 · Descriptive and cross-sectional",
      description:
        "Descriptive studies generate hypotheses by time, place and person. A cross-sectional survey measures exposure and outcome simultaneously and yields prevalence, but cannot establish temporality — it is the design used for a community health survey.",
      highlight: ["descriptive", "cross"],
    },
    {
      id: "analytic",
      label: "2 · Case-control and cohort",
      description:
        "Case-control studies start from the outcome and look back at exposure: fast and cheap for rare diseases, giving an odds ratio, but vulnerable to recall and selection bias. Cohort studies follow exposure to outcome, giving incidence and relative risk, and can establish temporality but are costly and lose subjects to follow-up.",
      highlight: ["casecontrol", "cohort"],
    },
    {
      id: "experimental",
      label: "3 · Randomised trials",
      description:
        "Random allocation balances known and unknown confounders, giving the strongest causal inference. Blinding reduces observation bias, intention-to-treat analysis preserves randomisation, and results are expressed as relative risk reduction, absolute risk reduction and number needed to treat.",
      highlight: ["rct", "measures"],
    },
  ],
  parts: [
    {
      id: "casecontrol",
      name: "Case-control study",
      role: "Selects cases with disease and controls without, then compares past exposure; efficient for rare outcomes.",
      clinical: "Cannot give incidence; the measure is the odds ratio, which approximates relative risk only when the disease is rare.",
      highYield: "Case-control = odds ratio, retrospective, best for rare disease. Main bias: recall and selection.",
      exam: "Which measure of association comes from a case-control study?",
    },
    {
      id: "cohort",
      name: "Cohort study",
      role: "Follows exposed and unexposed groups forward to compare incidence; can be prospective or retrospective.",
      clinical: "Yields relative risk, attributable risk and incidence; subject to loss to follow-up and confounding.",
      highYield: "Cohort = relative risk, prospective, best for rare exposures and for calculating incidence.",
      exam: "Why can a cohort but not a case-control study measure incidence?",
    },
    {
      id: "rct",
      name: "Randomised controlled trial",
      role: "Random allocation to intervention or control removes confounding at baseline; blinding removes observer and participant bias.",
      clinical: "The reference standard for efficacy; analysed by intention to treat, with results as ARR and NNT.",
      highYield: "Randomisation addresses confounding; blinding addresses bias; intention-to-treat preserves the benefit of randomisation.",
      exam: "What does intention-to-treat analysis protect?",
    },
    {
      id: "measures",
      name: "Measures of association",
      role: "Prevalence = existing cases/total; incidence = new cases/person-time; RR = incidence in exposed/incidence in unexposed; OR = odds of exposure in cases/odds in controls.",
      clinical: "Attributable risk = incidence in exposed minus unexposed; population attributable fraction estimates the disease burden removable by eliminating the exposure.",
      highYield: "RR is for cohort and trial; OR is for case-control. ARR and NNT come from trials.",
      exam: "Which measure estimates the effect of removing a risk factor from the population?",
    },
  ],
  quiz: [
    { question: "Which design yields an odds ratio?", answer: "A case-control study." },
    { question: "Which design best establishes causality?", answer: "A randomised controlled trial." },
    { question: "What is the main bias of a case-control study?", answer: "Recall and selection bias." },
    { question: "Identify the design that follows exposure forward to outcome.", answer: "A cohort study.", nodeId: "cohort" },
  ],
};

const BIOSTATISTICS: DiagramSpec = {
  id: "screening-test-2x2",
  title: "Diagnostic Test Performance — the 2×2 Table",
  subtitle: "Sensitivity · specificity · predictive values",
  kind: "chart",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of the 2×2 table relating test result to true disease status, defining sensitivity, specificity, positive and negative predictive values, likelihood ratios and accuracy, and showing how prevalence changes the predictive values while sensitivity and specificity remain constant.",
  caption: "Concept diagram of diagnostic test statistics — a methods schematic.",
  objectives: [
    "Calculate sensitivity, specificity and predictive values from a 2×2 table.",
    "Explain why prevalence changes PPV but not sensitivity.",
    "Choose a test by its purpose — screening versus confirmation.",
  ],
  nodes: [
    { id: "tp", label: "True positive", sub: "disease + test +", x: 170, y: 160, w: 190, h: 78, color: "#34D399" },
    { id: "fp", label: "False positive", sub: "no disease + test +", x: 420, y: 160, w: 190, h: 78, color: "#FBBF24" },
    { id: "fn", label: "False negative", sub: "disease + test -", x: 170, y: 320, w: 190, h: 78, color: "#F87171" },
    { id: "tn", label: "True negative", sub: "no disease + test -", x: 420, y: 320, w: 190, h: 78, color: "#38BDF8" },
    { id: "sens", label: "Sensitivity / specificity", sub: "SnNout · SpPin", x: 690, y: 160, w: 240, h: 84, color: "#A78BFA" },
    { id: "ppv", label: "Predictive values", sub: "depend on prevalence", x: 690, y: 320, w: 230, h: 82, color: "#F472B6" },
  ],
  edges: [
    { from: "tp", to: "sens" },
    { from: "tn", to: "sens" },
    { from: "tp", to: "ppv" },
    { from: "fp", to: "ppv" },
    { from: "fn", to: "ppv", dashed: true },
    { from: "sens", to: "ppv", label: "prevalence shifts PPV", dashed: true },
  ],
  stages: [
    {
      id: "intrinsic",
      label: "1 · Intrinsic properties",
      description:
        "Sensitivity = TP/(TP+FN) — the proportion of diseased people detected; specificity = TN/(TN+FP) — the proportion of healthy people correctly cleared. Both are properties of the test and do not change with prevalence. A highly sensitive test is used to rule out disease (SnNout); a highly specific test confirms it (SpPin).",
      highlight: ["tp", "tn", "sens"],
    },
    {
      id: "predictive",
      label: "2 · Predictive values",
      description:
        "PPV = TP/(TP+FP) — the chance a positive result is correct; NPV = TN/(TN+FN) — the chance a negative result is correct. Both depend on prevalence: in a low-prevalence population even a specific test produces many false positives, so PPV falls.",
      highlight: ["fp", "fn", "ppv"],
    },
    {
      id: "likelihood",
      label: "3 · Likelihood ratios and screening",
      description:
        "Positive likelihood ratio = sensitivity/(1 − specificity); negative LR = (1 − sensitivity)/specificity. LRs above 10 or below 0.1 meaningfully change probability. Screening tests need high sensitivity and a treatable disease with a detectable preclinical phase (Wilson-Jungner criteria).",
      highlight: ["sens", "ppv"],
    },
  ],
  parts: [
    {
      id: "sens",
      name: "Sensitivity and specificity",
      role: "Sensitivity detects disease among the diseased; specificity excludes disease among the healthy.",
      clinical: "Cut-off choice trades one for the other; a lower threshold raises sensitivity and lowers specificity. The ROC curve plots this trade-off and the area under it summarises overall discrimination.",
      highYield: "Sensitivity and specificity are prevalence-independent. SnNout: a sensitive test that is negative rules out. SpPin: a specific test that is positive rules in.",
      exam: "Which test property is unaffected by prevalence?",
    },
    {
      id: "ppv",
      name: "Predictive values",
      role: "PPV and NPV translate a test result into the probability of disease in the patient in front of you.",
      clinical: "Rare disease → low PPV even with a good test; common disease → higher PPV. This is why screening in the general population generates false positives.",
      highYield: "As prevalence rises, PPV rises and NPV falls; sensitivity and specificity stay the same.",
      exam: "Why does a screening programme generate many false positives?",
    },
    {
      id: "fp",
      name: "False positives and negatives",
      role: "A false positive causes anxiety, further testing and cost; a false negative gives false reassurance and delays diagnosis.",
      clinical: "Screening prioritises sensitivity to avoid missing disease; confirmatory tests prioritise specificity.",
      highYield: "Screening test = high sensitivity; confirmatory test = high specificity.",
      exam: "Which error matters more in a screening programme and why?",
    },
    {
      id: "tn",
      name: "Accuracy and agreement",
      role: "Accuracy = (TP+TN)/total; kappa measures agreement beyond chance between observers or tests.",
      clinical: "Accuracy alone can mislead when disease is rare, because a test that calls everyone healthy can still be highly accurate.",
      highYield: "Kappa >0.8 is excellent agreement; 0.6-0.8 good; <0.4 poor.",
      exam: "Why is accuracy a poor summary when prevalence is very low?",
    },
  ],
  quiz: [
    { question: "Which values depend on disease prevalence?", answer: "Positive and negative predictive values." },
    { question: "A highly sensitive test that is negative does what?", answer: "Rules out disease (SnNout)." },
    { question: "How is specificity calculated?", answer: "TN/(TN+FP)." },
    { question: "Identify the cell that lowers positive predictive value.", answer: "The false positive.", nodeId: "fp" },
  ],
};

// ── Clinical subjects ───────────────────────────────────────

const DIABETES: DiagramSpec = {
  id: "diabetes",
  title: "Diabetes Mellitus — Mechanism to Complications",
  subtitle: "β-cell failure · insulin resistance · complications",
  kind: "mechanism",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of diabetes pathophysiology: autoimmune β-cell destruction in type 1 versus insulin resistance with relative deficiency in type 2, the acute decompensations (DKA and hyperosmolar state), and the microvascular and macrovascular complications with the monitoring that detects them.",
  caption: "Mechanism diagram of diabetes — a pathophysiology schematic.",
  objectives: [
    "Distinguish type 1 from type 2 diabetes by mechanism.",
    "Separate DKA from hyperosmolar hyperglycaemic state.",
    "Link chronic hyperglycaemia to each microvascular complication.",
  ],
  nodes: [
    { id: "beta", label: "β-cell failure", sub: "type 1: autoimmune", x: 170, y: 150, w: 200, h: 80, color: "#38BDF8" },
    { id: "resistance", label: "Insulin resistance", sub: "type 2: obesity, ectopic fat", x: 420, y: 150, w: 220, h: 82, color: "#FBBF24" },
    { id: "acute", label: "Acute decompensation", sub: "DKA · HHS", x: 700, y: 150, w: 200, h: 80, color: "#F87171" },
    { id: "micro", label: "Microvascular", sub: "retina · kidney · nerve", x: 170, y: 340, w: 200, h: 82, color: "#A78BFA" },
    { id: "macro", label: "Macrovascular", sub: "CAD · stroke · PAD", x: 420, y: 340, w: 200, h: 80, color: "#FB923C" },
    { id: "monitor", label: "Monitoring", sub: "HbA1c · albuminuria · foot · lipids", x: 700, y: 340, w: 230, h: 84, color: "#34D399" },
  ],
  edges: [
    { from: "beta", to: "acute" },
    { from: "resistance", to: "acute", dashed: true },
    { from: "beta", to: "micro" },
    { from: "resistance", to: "macro" },
    { from: "micro", to: "monitor" },
    { from: "macro", to: "monitor" },
  ],
  stages: [
    {
      id: "pathogenesis",
      label: "1 · Why glucose rises",
      description:
        "Type 1: T-cell mediated β-cell destruction with absolute insulin deficiency, islet autoantibodies (GAD65, IA-2) and ketosis-prone presentation. Type 2: insulin resistance in muscle, liver and fat with compensatory hyperinsulinaemia until β-cells fail; glucagon remains inappropriately high, driving hepatic glucose output.",
      highlight: ["beta", "resistance"],
    },
    {
      id: "acute",
      label: "2 · Acute decompensation",
      description:
        "DKA: insulin deficiency with counter-regulatory hormone excess → lipolysis → ketones → anion-gap metabolic acidosis, Kussmaul breathing and ketotic breath; total body potassium is depleted even when serum K+ is normal or high. HHS: enough insulin to suppress ketogenesis but not hyperglycaemia → profound dehydration and hyperosmolality with minimal ketosis.",
      highlight: ["acute"],
    },
    {
      id: "chronic",
      label: "3 · Chronic complications",
      description:
        "Non-enzymatic glycation, polyol and PKC pathways damage small vessels: retinopathy (microaneurysms, neovascularisation), nephropathy (albuminuria, Kimmelstiel-Wilson nodules) and neuropathy (stocking-glove sensory loss, autonomic). Accelerated atherosclerosis causes coronary, cerebrovascular and peripheral disease; the foot combines neuropathy, ischaemia and infection.",
      highlight: ["micro", "macro", "monitor"],
    },
  ],
  parts: [
    {
      id: "acute",
      name: "DKA versus HHS",
      role: "Both result from insulin deficiency plus stress hormones; ketone production separates them.",
      clinical: "DKA: glucose usually 250-600 mg/dL, pH <7.3, bicarbonate low, ketones positive, K+ may be high despite total-body depletion. HHS: glucose often >600 mg/dL, osmolality >320, minimal ketones, profound dehydration and altered consciousness.",
      highYield: "In DKA, insulin drives K+ into cells — check and replace potassium before or with insulin when K+ is below 5.3 mEq/L, and never give bicarbonate routinely.",
      exam: "Why can serum potassium be normal in DKA despite total body depletion?",
    },
    {
      id: "micro",
      name: "Microvascular complications",
      role: "Chronic hyperglycaemia injures capillary endothelium and pericytes in retina, glomerulus and nerve.",
      clinical: "Retinopathy is the commonest cause of blindness in working age; nephropathy is screened with urine albumin-creatinine ratio; neuropathy causes loss of protective sensation and autonomic symptoms.",
      highYield: "Annual retinal screening, urinary albumin and foot examination are the three microvascular screening tests.",
      exam: "Which finding marks early diabetic nephropathy?",
    },
    {
      id: "resistance",
      name: "Insulin resistance and treatment logic",
      role: "Resistance raises hepatic glucose output and reduces muscle uptake; treatment targets both weight and insulin sensitivity.",
      clinical: "Metformin lowers hepatic gluconeogenesis and is first-line; SGLT2 inhibitors and GLP-1 agonists add cardiovascular and renal benefit; insulin is required in type 1 and in catabolic or pregnant states.",
      highYield: "Metformin is contraindicated in severe renal impairment and stopped before contrast; SGLT2 inhibitors cause euglycaemic DKA.",
      exam: "Which drug class reduces cardiovascular events but can cause euglycaemic ketoacidosis?",
    },
  ],
  quiz: [
    { question: "What distinguishes DKA from HHS?", answer: "Significant ketone production and metabolic acidosis in DKA; HHS has marked hyperosmolality with minimal ketosis." },
    { question: "Why must potassium be checked before insulin in DKA?", answer: "Insulin shifts potassium into cells and can precipitate fatal hypokalaemia." },
    { question: "Which test detects early diabetic nephropathy?", answer: "Urine albumin-to-creatinine ratio." },
    { question: "Which complication is separated from HHS by ketone production?", answer: "Diabetic ketoacidosis.", nodeId: "acute" },
  ],
};

const CAD: DiagramSpec = {
  id: "coronary-artery-disease",
  title: "Coronary Artery Disease & Acute Coronary Syndrome",
  subtitle: "Plaque · ischaemia · infarction · reperfusion",
  kind: "pathway",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of coronary atherosclerosis from endothelial injury and plaque formation through stable angina, plaque rupture and acute coronary syndrome, with the ECG and troponin findings, the reperfusion strategy and the secondary prevention that follows.",
  caption: "Pathway diagram of coronary artery disease — a clinical schematic.",
  objectives: [
    "Trace the progression from fatty streak to plaque rupture.",
    "Separate stable angina, NSTEMI and STEMI by ECG and biomarker.",
    "State the time window and contraindications for thrombolysis.",
  ],
  nodes: [
    { id: "plaque", label: "Atherosclerotic plaque", sub: "LDL · foam cells · fibrous cap", x: 170, y: 150, w: 220, h: 84, color: "#FBBF24" },
    { id: "stable", label: "Stable angina", sub: "fixed stenosis · demand ischaemia", x: 430, y: 150, w: 210, h: 82, color: "#38BDF8" },
    { id: "rupture", label: "Plaque rupture", sub: "thrombus · ACS", x: 700, y: 150, w: 200, h: 80, color: "#F87171" },
    { id: "ecg", label: "ECG & troponin", sub: "ST elevation · NSTEMI · unstable", x: 700, y: 340, w: 220, h: 82, color: "#A78BFA" },
    { id: "reperfusion", label: "Reperfusion", sub: "PCI <90 min · thrombolysis <30 min", x: 430, y: 340, w: 240, h: 84, color: "#34D399" },
    { id: "secondary", label: "Secondary prevention", sub: "statin · antiplatelet · β-blocker · ACEi", x: 170, y: 340, w: 250, h: 84, color: "#FB923C" },
  ],
  edges: [
    { from: "plaque", to: "stable" },
    { from: "plaque", to: "rupture" },
    { from: "rupture", to: "ecg" },
    { from: "ecg", to: "reperfusion" },
    { from: "reperfusion", to: "secondary" },
    { from: "stable", to: "secondary", dashed: true },
  ],
  stages: [
    {
      id: "atheroma",
      label: "1 · Atherogenesis",
      description:
        "Endothelial injury with LDL retention, monocyte recruitment and foam-cell formation creates a fatty streak, then a fibrous cap over a lipid core. A stable, thick-capped plaque limits flow and causes angina only when demand rises; a thin-capped, lipid-rich plaque is vulnerable to rupture.",
      highlight: ["plaque", "stable"],
    },
    {
      id: "acs",
      label: "2 · Acute coronary syndrome",
      description:
        "Rupture exposes tissue factor, activating platelets and the coagulation cascade. Complete occlusion causes transmural infarction with ST elevation; partial occlusion or distal embolisation causes NSTEMI or unstable angina. Troponin rises 3-6 hours after onset; a normal troponin with typical pain and dynamic ECG change is unstable angina.",
      highlight: ["rupture", "ecg"],
    },
    {
      id: "management",
      label: "3 · Reperfusion and prevention",
      description:
        "Primary PCI within 90 minutes of first medical contact is the preferred reperfusion; thrombolysis is used within 12 hours when PCI is unavailable and is contraindicated in active bleeding, recent stroke, aortic dissection and severe hypertension. Dual antiplatelet therapy, statin, beta blocker and ACE inhibitor reduce recurrence.",
      highlight: ["reperfusion", "secondary"],
    },
  ],
  parts: [
    {
      id: "rupture",
      name: "Plaque rupture",
      role: "Inflammatory thinning of the fibrous cap exposes the lipid core and tissue factor, triggering thrombus formation.",
      clinical: "Presents as sudden prolonged chest pain at rest; the culprit lesion is often only moderately stenotic before rupture.",
      highYield: "Most infarcts arise from plaques that were not severely stenotic — rupture, not gradual narrowing, causes the event.",
      exam: "Why does a mild stenosis sometimes cause a myocardial infarction?",
    },
    {
      id: "ecg",
      name: "ECG and troponin",
      role: "ST elevation localises transmural injury; ST depression and T inversion indicate subendocardial ischaemia; troponin I/T is the most sensitive necrosis marker.",
      clinical: "Inferior STEMI (II, III, aVF) may need right-sided leads; a new left bundle branch block can be a STEMI equivalent.",
      highYield: "Troponin rises in 3-6 h, peaks at 24 h and stays elevated for 7-10 days; it also rises in pulmonary embolism, sepsis and renal failure.",
      exam: "Which enzyme remains elevated longest after infarction?",
    },
    {
      id: "reperfusion",
      name: "Reperfusion",
      role: "Restores flow to salvageable myocardium; time is muscle, so delay directly increases infarct size.",
      clinical: "Thrombolysis is most effective in the first 2 hours; arrange rescue PCI if there is no reperfusion. Watch for reperfusion arrhythmias.",
      highYield: "Door-to-balloon <90 min; door-to-needle <30 min. Thrombolysis is contraindicated in aortic dissection.",
      exam: "What is the absolute contraindication to thrombolysis in chest pain?",
    },
  ],
  quiz: [
    { question: "What causes an acute coronary syndrome?", answer: "Rupture or erosion of an atherosclerotic plaque with superimposed thrombosis." },
    { question: "When is thrombolysis contraindicated?", answer: "Aortic dissection, active bleeding, recent stroke or neurosurgery, and severe uncontrolled hypertension." },
    { question: "Which leads show an inferior STEMI?", answer: "II, III and aVF." },
    { question: "Identify the structure whose rupture triggers the thrombus.", answer: "The fibrous cap of the atherosclerotic plaque.", nodeId: "rupture" },
  ],
};

const LIVER_DISEASE: DiagramSpec = {
  id: "cirrhosis-portal-hypertension",
  title: "Liver Disease — Fibrosis to Portal Hypertension",
  subtitle: "Injury · fibrosis · portal pressure · decompensation",
  kind: "pathway",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of chronic liver disease: hepatocyte injury with stellate-cell activation and fibrosis progressing to cirrhosis, the resulting portal hypertension with varices, ascites, splenomegaly and encephalopathy, and the surveillance and management of each complication including hepatocellular carcinoma.",
  caption: "Pathway diagram of chronic liver disease and its complications — a clinical schematic.",
  objectives: [
    "Explain how stellate-cell activation produces cirrhosis.",
    "Link portal hypertension to each clinical complication.",
    "State the surveillance and first-line treatment for varices and ascites.",
  ],
  nodes: [
    { id: "injury", label: "Chronic injury", sub: "alcohol · HBV/HCV · NAFLD", x: 170, y: 150, w: 220, h: 84, color: "#FBBF24" },
    { id: "fibrosis", label: "Fibrosis → cirrhosis", sub: "stellate cells · nodules", x: 430, y: 150, w: 220, h: 82, color: "#FB923C" },
    { id: "portal", label: "Portal hypertension", sub: "HVPG >5 mmHg", x: 700, y: 150, w: 220, h: 82, color: "#F87171" },
    { id: "varices", label: "Varices", sub: "bleed · band ligation", x: 170, y: 340, w: 200, h: 80, color: "#38BDF8" },
    { id: "ascites", label: "Ascites & SBP", sub: "SAAG · albumin · ascitic PMN", x: 430, y: 340, w: 220, h: 84, color: "#A78BFA" },
    { id: "enceph", label: "Encephalopathy", sub: "ammonia · lactulose · rifaximin", x: 700, y: 340, w: 230, h: 82, color: "#34D399" },
    { id: "hcc", label: "HCC surveillance", sub: "6-monthly ultrasound ± AFP", x: 430, y: 500, w: 240, h: 76, color: "#F472B6" },
  ],
  edges: [
    { from: "injury", to: "fibrosis" },
    { from: "fibrosis", to: "portal" },
    { from: "portal", to: "varices" },
    { from: "portal", to: "ascites" },
    { from: "portal", to: "enceph" },
    { from: "fibrosis", to: "hcc", dashed: true },
  ],
  stages: [
    {
      id: "fibrogenesis",
      label: "1 · From injury to cirrhosis",
      description:
        "Hepatocyte injury activates Kupffer cells and hepatic stellate cells, which transform into myofibroblasts and deposit collagen in the space of Disse. Sinusoidal capillarisation and regenerative nodules distort architecture, raising intrahepatic resistance; the result is cirrhosis with synthetic failure (albumin, clotting factors) and impaired detoxification.",
      highlight: ["injury", "fibrosis"],
    },
    {
      id: "portal-htn",
      label: "2 · Portal hypertension",
      description:
        "Portal pressure above 10 mmHg produces portosystemic collaterals — oesophageal and gastric varices, caput medusae and haemorrhoids — plus splenomegaly with thrombocytopenia. Variceal bleeding is treated with vasoactive drugs, antibiotics and endoscopic band ligation, with TIPS for refractory cases.",
      highlight: ["portal", "varices"],
    },
    {
      id: "decompensation",
      label: "3 · Decompensation",
      description:
        "Ascites is driven by splanchnic vasodilation and RAAS activation; a serum-ascites albumin gradient ≥1.1 g/dL indicates portal hypertension, and ascitic neutrophils >250/mm³ diagnose spontaneous bacterial peritonitis. Encephalopathy follows ammonia and inflammation; lactulose and rifaximin reduce recurrence. Six-monthly ultrasound screens for hepatocellular carcinoma.",
      highlight: ["ascites", "enceph", "hcc"],
    },
  ],
  parts: [
    {
      id: "varices",
      name: "Oesophageal varices",
      role: "Collateral veins in the submucosa dilate as portal pressure rises; thin-walled varices rupture under pressure.",
      clinical: "Acute bleeding: resuscitate, start a vasoactive agent and prophylactic antibiotics, then band ligate within 12-24 hours. Non-selective beta blockers prevent first bleeding.",
      highYield: "Prophylactic antibiotics in variceal bleeding reduce mortality, not just infection.",
      exam: "What is the first-line endoscopic treatment for bleeding oesophageal varices?",
    },
    {
      id: "ascites",
      name: "Ascites and SBP",
      role: "Splanchnic vasodilation reduces effective volume, activating RAAS and causing sodium and water retention.",
      clinical: "SAAG ≥1.1 g/dL = portal hypertensive ascites; <1.1 suggests peritoneal malignancy or tuberculosis. Diagnostic paracentesis is mandatory in every admission with ascites.",
      highYield: "Ascitic PMN >250/mm³ = SBP; treat with a third-generation cephalosporin and albumin 1.5 g/kg.",
      exam: "Which value on ascitic fluid analysis diagnoses spontaneous bacterial peritonitis?",
    },
    {
      id: "enceph",
      name: "Hepatic encephalopathy",
      role: "Impaired hepatic clearance of ammonia and gut-derived toxins plus systemic inflammation alter neurotransmission.",
      clinical: "Asterixis, inverted sleep pattern, disorientation and fetor hepaticus; precipitants include infection, bleeding, constipation, hypokalaemia and sedatives.",
      highYield: "Lactulose is first-line; rifaximin reduces recurrence. Look for and treat the precipitant.",
      exam: "Which electrolyte disturbance precipitates hepatic encephalopathy?",
    },
  ],
  quiz: [
    { question: "Which cell drives hepatic fibrosis?", answer: "The hepatic stellate cell, which transforms into a myofibroblast." },
    { question: "What ascitic PMN count defines SBP?", answer: "More than 250 neutrophils/mm³." },
    { question: "What surveillance is offered in cirrhosis for HCC?", answer: "Six-monthly ultrasound, with or without alpha-fetoprotein." },
    { question: "Identify the venous collaterals that bleed in portal hypertension.", answer: "Oesophageal varices.", nodeId: "varices" },
  ],
};

const NEURO_EMERGENCIES: DiagramSpec = {
  id: "stroke-neuro-emergencies",
  title: "Stroke & Neurological Emergencies",
  subtitle: "Ischaemia · haemorrhage · raised ICP · status",
  kind: "pathway",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of neurological emergencies: ischaemic stroke with the thrombolysis and thrombectomy windows, haemorrhagic stroke, raised intracranial pressure with its herniation risk, status epilepticus and the neuromuscular emergencies (Guillain-Barré and myasthenic crisis) with the airway decisions each requires.",
  caption: "Pathway diagram of neurological emergencies — a clinical schematic.",
  objectives: [
    "Distinguish ischaemic from haemorrhagic stroke and state the treatment window.",
    "Recognise raised intracranial pressure and its emergency management.",
    "Sequence the management of status epilepticus.",
  ],
  nodes: [
    { id: "ischaemic", label: "Ischaemic stroke", sub: "thrombus · penumbra", x: 170, y: 150, w: 210, h: 82, color: "#38BDF8" },
    { id: "haemorrhagic", label: "Haemorrhagic stroke", sub: "ICH · SAH · BP control", x: 430, y: 150, w: 220, h: 82, color: "#F87171" },
    { id: "reperfusion", label: "Reperfusion", sub: "thrombolysis ≤4.5 h · thrombectomy ≤24 h", x: 700, y: 150, w: 250, h: 82, color: "#34D399" },
    { id: "icp", label: "Raised ICP", sub: "headache · vomiting · bradycardia", x: 170, y: 340, w: 210, h: 82, color: "#A78BFA" },
    { id: "status", label: "Status epilepticus", sub: "benzodiazepine → levetiracetam", x: 430, y: 340, w: 230, h: 82, color: "#FBBF24" },
    { id: "neuromuscular", label: "Neuromuscular crisis", sub: "GBS · myasthenia · IVIG", x: 700, y: 340, w: 230, h: 82, color: "#FB923C" },
  ],
  edges: [
    { from: "ischaemic", to: "reperfusion" },
    { from: "haemorrhagic", to: "icp", dashed: true },
    { from: "icp", to: "status", dashed: true },
    { from: "status", to: "neuromuscular", dashed: true },
  ],
  stages: [
    {
      id: "stroke",
      label: "1 · Stroke",
      description:
        "Ischaemic stroke: a thrombus or embolus occludes a vessel, leaving a core of infarction surrounded by salvageable penumbra. Non-contrast CT excludes haemorrhage; thrombolysis with alteplase is given within 4.5 hours of onset when there is no contraindication, and mechanical thrombectomy up to 24 hours in selected large-vessel occlusion. Haemorrhagic stroke needs blood pressure control and reversal of anticoagulation.",
      highlight: ["ischaemic", "haemorrhagic", "reperfusion"],
    },
    {
      id: "icp",
      label: "2 · Raised intracranial pressure",
      description:
        "Headache, vomiting, papilloedema, bradycardia and hypertension (Cushing response) with declining consciousness indicate raised ICP. Elevate the head, give mannitol or hypertonic saline, ensure normocapnia, and avoid hypotension and hypoxia; a fixed dilated pupil signals herniation and needs urgent decompression.",
      highlight: ["icp"],
    },
    {
      id: "seizure",
      label: "3 · Status epilepticus and neuromuscular crisis",
      description:
        "Status epilepticus: a seizure lasting over 5 minutes; give a benzodiazepine, then a second dose, then levetiracetam, valproate or phenytoin, and anaesthetise if refractory. Guillain-Barré causes ascending areflexic weakness with albuminocytological dissociation; myasthenic crisis causes Fatigable bulbar weakness — both may need ventilation and IVIG or plasma exchange.",
      highlight: ["status", "neuromuscular"],
    },
  ],  parts: [
    {
      id: "ischaemic",
      name: "Ischaemic stroke",
      role: "Sudden focal deficit from arterial occlusion; the penumbra is electrically silent but viable and is the target of reperfusion.",
      clinical: "Anterior circulation: hemiparesis, aphasia, gaze deviation. Posterior: vertigo, diplopia, ataxia. Aspirin is started after 24 hours post-thrombolysis; thrombectomy benefits large-vessel occlusion.",
      highYield: "Time is brain: thrombolysis window 4.5 h. Exclude haemorrhage by CT before thrombolysis.",
      exam: "What must be excluded before giving thrombolysis?",
    },
    {
      id: "icp",
      name: "Raised intracranial pressure",
      role: "The skull is a closed box; added volume (blood, oedema, tumour, CSF) raises pressure and reduces cerebral perfusion.",
      clinical: "Cushing triad (hypertension, bradycardia, irregular respiration) is a late sign; avoid lumbar puncture when raised ICP is suspected because of herniation risk.",
      highYield: "CPP = MAP − ICP; treat with head-up positioning, hypertonic therapy and normocapnia.",
      exam: "Why is lumbar puncture contraindicated in suspected raised ICP?",
    },
    {
      id: "status",
      name: "Status epilepticus",
      role: "Failure of seizure termination causes excitotoxic injury; duration beyond 5 minutes defines operational status.",
      clinical: "Check glucose immediately; correct hypoglycaemia, hyponatraemia and hypocalcaemia; look for infection, stroke or drug withdrawal.",
      highYield: "Benzodiazepine first, then a second benzodiazepine, then a second-line antiseizure drug; anaesthesia if refractory.",
      exam: "What is the first drug given in status epilepticus after glucose check?",
    },
  ],
  quiz: [
    { question: "Within what time must thrombolysis be given in ischaemic stroke?", answer: "Within 4.5 hours of symptom onset." },
    { question: "What is the Cushing triad?", answer: "Hypertension, bradycardia and irregular respiration — a late sign of raised ICP." },
    { question: "What is the first-line drug in status epilepticus?", answer: "A benzodiazepine (IV lorazepam or diazepam)." },
    { question: "Identify the salvageable tissue at risk in stroke.", answer: "The penumbra.", nodeId: "ischaemic" },
  ],
};

const INFECTIOUS: DiagramSpec = {
  id: "sepsis-tb-dengue",
  title: "Infectious Disease Emergencies — Sepsis, TB, Dengue",
  subtitle: "Bundles · granuloma · plasma leak",
  kind: "pathway",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of three high-yield infections: sepsis with the hour-1 bundle and source control, tuberculosis with granuloma formation, latency and the drugs by sterilising versus bactericidal action, and dengue with its critical plasma-leak phase and warning signs.",
  caption: "Clinical pathway diagram of sepsis, tuberculosis and dengue.",
  objectives: [
    "Apply the sepsis bundle and choose empirical antibiotics by source.",
    "Explain latency and reactivation in tuberculosis.",
    "Identify the dengue critical phase by warning signs and lab trends.",
  ],
  nodes: [
    { id: "sepsis", label: "Sepsis", sub: "SOFA · lactate · cultures", x: 170, y: 150, w: 200, h: 80, color: "#F87171" },
    { id: "bundle", label: "Hour-1 bundle", sub: "cultures · antibiotics · fluids", x: 420, y: 150, w: 230, h: 82, color: "#FB923C" },
    { id: "tb", label: "Tuberculosis", sub: "granuloma · latency", x: 170, y: 340, w: 200, h: 80, color: "#38BDF8" },
    { id: "tbdrugs", label: "Anti-TB drugs", sub: "HRZE · sterilising vs bactericidal", x: 420, y: 340, w: 240, h: 82, color: "#A78BFA" },
    { id: "dengue", label: "Dengue", sub: "febrile → critical → recovery", x: 700, y: 340, w: 210, h: 82, color: "#FBBF24" },
    { id: "warning", label: "Warning signs", sub: "rising Hct · platelets · pain", x: 700, y: 150, w: 220, h: 82, color: "#34D399" },
  ],
  edges: [
    { from: "sepsis", to: "bundle" },
    { from: "tb", to: "tbdrugs" },
    { from: "dengue", to: "warning" },
    { from: "bundle", to: "warning", dashed: true },
  ],
  stages: [
    {
      id: "sepsis-stage",
      label: "1 · Sepsis",
      description:
        "Life-threatening organ dysfunction from a dysregulated response to infection, identified by a rise in SOFA score. Take cultures before antibiotics, measure lactate, give broad-spectrum antibiotics within one hour, and give crystalloid 30 mL/kg for hypotension or lactate ≥4 mmol/L, with vasopressors to keep MAP ≥65 mmHg.",
      highlight: ["sepsis", "bundle"],
    },
    {
      id: "tb-stage",
      label: "2 · Tuberculosis",
      description:
        "Inhaled bacilli are phagocytosed by macrophages but survive, recruiting T cells to form a caseating granuloma. Latent infection is contained but viable; reactivation follows immunosuppression. Isoniazid and rifampicin are bactericidal, pyrazinamide sterilises acidic intracellular bacilli, and ethambutol prevents resistance.",
      highlight: ["tb", "tbdrugs"],
    },
    {
      id: "dengue-stage",
      label: "3 · Dengue",
      description:
        "Following a febrile phase, plasma leakage occurs around defervescence with rising haematocrit, falling platelets, abdominal pain, vomiting and bleeding — this is when shock develops. Recovery follows with reabsorption of fluid; avoid unnecessary NSAIDs and give judicious crystalloid.",
      highlight: ["dengue", "warning"],
    },
  ],
  parts: [
    {
      id: "bundle",
      name: "Sepsis bundle",
      role: "Early recognition and rapid source control determine survival.",
      clinical: "Cultures, lactate, broad-spectrum antibiotics and fluid resuscitation within one hour; drain abscesses and remove infected devices.",
      highYield: "Every hour of delay in antibiotics in septic shock increases mortality.",
      exam: "What are the components of the hour-1 sepsis bundle?",
    },
    {
      id: "tbdrugs",
      name: "Anti-tubercular drugs",
      role: "Combination therapy prevents resistance and targets different bacterial populations.",
      clinical: "Isoniazid causes peripheral neuropathy (give pyridoxine) and hepatitis; rifampicin induces CYP450 and colours secretions orange; ethambutol causes optic neuritis; pyrazinamide causes hyperuricaemia.",
      highYield: "Rifampicin is a potent enzyme inducer — it reduces oral contraceptive and antiretroviral levels.",
      exam: "Which anti-TB drug causes optic neuritis?",
    },
    {
      id: "warning",
      name: "Dengue warning signs",
      role: "Markers of plasma leakage that predict shock.",
      clinical: "Persistent vomiting, abdominal pain, mucosal bleeding, lethargy, hepatomegaly, rising haematocrit with falling platelets.",
      highYield: "The critical phase is around defervescence, not at peak fever.",
      exam: "When during dengue illness does plasma leakage occur?",
    },
  ],
  quiz: [
    { question: "Within what time should antibiotics be given in septic shock?", answer: "Within one hour of recognition." },
    { question: "Which anti-TB drug induces cytochrome P450?", answer: "Rifampicin." },
    { question: "Which dengue phase carries the risk of shock?", answer: "The critical (plasma-leak) phase around defervescence." },
  ],
};

const HERNIA: DiagramSpec = {
  id: "hernia-types",
  title: "Abdominal Wall Hernias",
  subtitle: "Inguinal · femoral · umbilical · complications",
  kind: "chart",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of abdominal wall hernias by location and anatomy: indirect and direct inguinal hernia relative to the inferior epigastric vessels and deep ring, femoral hernia below the inguinal ligament, umbilical and incisional hernias, with the examination findings, the complication sequence (reducible → irreducible → obstructed → strangulated) and repair principles.",
  caption: "Anatomical comparison diagram of abdominal wall hernias.",
  objectives: [
    "Distinguish indirect from direct inguinal hernia anatomically.",
    "Identify femoral hernia and its strangulation risk.",
    "Recognise strangulation and its urgency.",
  ],
  nodes: [
    { id: "indirect", label: "Indirect inguinal", sub: "through deep ring · lateral to vessels", x: 170, y: 150, w: 240, h: 84, color: "#38BDF8" },
    { id: "direct", label: "Direct inguinal", sub: "Hesselbach triangle · medial", x: 440, y: 150, w: 230, h: 82, color: "#34D399" },
    { id: "femoral", label: "Femoral", sub: "below inguinal ligament · femoral canal", x: 700, y: 150, w: 220, h: 82, color: "#F87171" },
    { id: "other", label: "Umbilical / incisional", sub: "defect in linea alba or scar", x: 170, y: 340, w: 230, h: 82, color: "#A78BFA" },
    { id: "complication", label: "Complications", sub: "irreducible → obstructed → strangulated", x: 440, y: 340, w: 260, h: 82, color: "#FB923C" },
    { id: "repair", label: "Repair", sub: "tension-free mesh · emergency resection", x: 440, y: 500, w: 240, h: 76, color: "#F472B6" },
  ],
  edges: [
    { from: "indirect", to: "complication" },
    { from: "direct", to: "complication" },
    { from: "femoral", to: "complication" },
    { from: "other", to: "complication" },
    { from: "complication", to: "repair" },
  ],
  stages: [
    {
      id: "inguinal",
      label: "1 · Inguinal hernia",
      description:
        "Indirect hernia passes through the deep ring lateral to the inferior epigastric vessels, often into the scrotum, and is due to a patent processus vaginalis. Direct hernia bulges through Hesselbach triangle medial to the vessels, from acquired posterior wall weakness, and rarely descends into the scrotum.",
      highlight: ["indirect", "direct"],
    },
    {
      id: "femoral",
      label: "2 · Femoral and ventral hernias",
      description:
        "Femoral hernia passes below the inguinal ligament through the femoral canal, is commoner in women and has the highest risk of strangulation because of the narrow, rigid ring. Umbilical and incisional hernias arise through the linea alba or a surgical scar.",
      highlight: ["femoral", "other"],
    },
    {
      id: "complicated",
      label: "3 · Complications and repair",
      description:
        "A hernia becomes irreducible when contents cannot be reduced, obstructed when bowel lumen is blocked, and strangulated when blood supply is cut off — indicated by tenderness, erythema, systemic signs and absent cough impulse. Strangulation requires emergency surgery with bowel resection; elective repair uses a tension-free mesh.",
      highlight: ["complication", "repair"],
    },
  ],
  parts: [
    {
      id: "indirect",
      name: "Indirect inguinal hernia",
      role: "Congenital patent processus vaginalis allowing contents through the deep ring.",
      clinical: "Commonest hernia overall, especially in young males; descends into scrotum; deep ring occlusion test controls it.",
      highYield: "Indirect = lateral to inferior epigastric vessels, through the deep ring, can strangulate.",
      exam: "How do you distinguish indirect from direct inguinal hernia clinically?",
    },
    {
      id: "femoral",
      name: "Femoral hernia",
      role: "Contents pass through the femoral ring below the inguinal ligament.",
      clinical: "More common in women, often presents as an emergency with obstruction; the femoral ring is narrow so strangulation is frequent.",
      highYield: "Femoral hernia has the highest strangulation rate and is repaired urgently even when asymptomatic.",
      exam: "Which hernia lies below and lateral to the pubic tubercle?",
    },
    {
      id: "complication",
      name: "Strangulation",
      role: "Compromised venous then arterial supply leads to ischaemia and perforation.",
      clinical: "Pain out of proportion, tenderness, erythema, fever and tachycardia; do not attempt forceful reduction.",
      highYield: "Strangulated hernia = emergency laparotomy; do not reduce forcibly.",
      exam: "What are the signs of strangulation in a hernia?",
    },
  ],
  quiz: [
    { question: "Which hernia is lateral to the inferior epigastric vessels?", answer: "Indirect inguinal hernia." },
    { question: "Which hernia has the highest risk of strangulation?", answer: "Femoral hernia." },
    { question: "What is the management of a strangulated hernia?", answer: "Emergency surgery with resection of non-viable bowel." },
  ],
};

const PREECLAMPSIA: DiagramSpec = {
  id: "preeclampsia",
  title: "Hypertensive Disorders of Pregnancy",
  subtitle: "Placental ischaemia · HELLP · eclampsia",
  kind: "pathway",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of pre-eclampsia from abnormal trophoblast invasion and placental ischaemia through endothelial dysfunction, hypertension and proteinuria to severe features, HELLP syndrome and eclampsia, with the antihypertensive and magnesium sulphate management and the timing of delivery.",
  caption: "Pathway diagram of hypertensive disease in pregnancy.",
  objectives: [
    "Explain the placental origin of pre-eclampsia.",
    "Recognise severe features and HELLP syndrome.",
    "State the role of magnesium sulphate and the definitive treatment.",
  ],
  nodes: [
    { id: "placenta", label: "Abnormal placentation", sub: "shallow invasion · ischaemia", x: 170, y: 150, w: 230, h: 82, color: "#38BDF8" },
    { id: "endothelial", label: "Endothelial dysfunction", sub: "sFlt-1 · vasoconstriction", x: 440, y: 150, w: 240, h: 82, color: "#FBBF24" },
    { id: "severe", label: "Severe features", sub: "BP ≥160/110 · symptoms · labs", x: 710, y: 150, w: 240, h: 84, color: "#F87171" },
    { id: "hellp", label: "HELLP", sub: "haemolysis · liver · platelets", x: 170, y: 340, w: 210, h: 82, color: "#A78BFA" },
    { id: "eclampsia", label: "Eclampsia", sub: "seizures · magnesium", x: 440, y: 340, w: 210, h: 82, color: "#FB923C" },
    { id: "delivery", label: "Delivery", sub: "definitive treatment", x: 710, y: 340, w: 200, h: 78, color: "#34D399" },
  ],
  edges: [
    { from: "placenta", to: "endothelial" },
    { from: "endothelial", to: "severe" },
    { from: "severe", to: "hellp" },
    { from: "severe", to: "eclampsia" },
    { from: "eclampsia", to: "delivery" },
    { from: "hellp", to: "delivery" },
  ],
  stages: [
    {
      id: "placental",
      label: "1 · Placental origin",
      description:
        "Failure of the second wave of trophoblast invasion leaves spiral arteries poorly remodelled, producing placental ischaemia. The placenta releases anti-angiogenic factors (sFlt-1, soluble endoglin) that cause widespread endothelial dysfunction — the reason delivery is the only cure.",
      highlight: ["placenta", "endothelial"],
    },
    {
      id: "severe-features",
      label: "2 · Severe features and HELLP",
      description:
        "Severe features: BP ≥160/110 mmHg, platelet count <100,000, impaired liver function, progressive renal insufficiency, pulmonary oedema, new headache or visual disturbance. HELLP is haemolysis, elevated liver enzymes and low platelets, with right upper quadrant pain and risk of hepatic rupture.",
      highlight: ["severe", "hellp"],
    },
    {
      id: "management",
      label: "3 · Seizure prevention and delivery",
      description:
        "Magnesium sulphate prevents and treats eclamptic seizures (watch for loss of reflexes, oliguria and respiratory depression; calcium gluconate is the antidote). Labetalol, hydralazine or nifedipine control blood pressure. Delivery is indicated at 37 weeks, or sooner with severe features, after steroids for fetal lung maturity.",
      highlight: ["eclampsia", "delivery"],
    },
  ],
  parts: [
    {
      id: "eclampsia",
      name: "Magnesium sulphate",
      role: "A CNS depressant that reduces neuronal excitability and prevents seizure spread; it also causes vasodilation.",
      clinical: "Give a loading dose then an infusion; monitor reflexes, respiratory rate and urine output. Toxicity is reversed by calcium gluconate.",
      highYield: "Magnesium sulphate is the drug of choice for eclampsia — not diazepam or phenytoin.",
      exam: "What is the antidote for magnesium toxicity?",
    },
    {
      id: "hellp",
      name: "HELLP syndrome",
      role: "Microangiopathic haemolysis, hepatocellular injury and consumptive thrombocytopenia from endothelial damage.",
      clinical: "Right upper quadrant or epigastric pain, nausea and malaise; schistocytes on film, raised LDH and transaminases, low platelets.",
      highYield: "HELLP may occur without hypertension or proteinuria; platelets below 100,000 is a severe feature.",
      exam: "Which laboratory triad defines HELLP?",
    },
    {
      id: "delivery",
      name: "Timing of delivery",
      role: "Delivery removes the ischaemic placenta, the source of the anti-angiogenic drive.",
      clinical: "Plan delivery at 37 weeks for pre-eclampsia without severe features; earlier with severe features, HELLP, eclampsia or fetal compromise. Continue postpartum monitoring for 48-72 hours.",
      highYield: "Eclampsia can occur up to 4 weeks postpartum — keep magnesium cover in high-risk patients.",
      exam: "What is the definitive treatment for pre-eclampsia?",
    },
  ],
  quiz: [
    { question: "What is the drug of choice for eclamptic seizures?", answer: "Magnesium sulphate." },
    { question: "Which triad defines HELLP?", answer: "Haemolysis, elevated liver enzymes and low platelets." },
    { question: "Why is delivery curative?", answer: "It removes the ischaemic placenta releasing anti-angiogenic factors." },
  ],
};

const PPH: DiagramSpec = {
  id: "postpartum-haemorrhage",
  title: "Postpartum Haemorrhage — Causes & Resuscitation",
  subtitle: "The four Ts · stepwise escalation",
  kind: "procedure",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of postpartum haemorrhage organised by the four Ts — tone, trauma, tissue and thrombin — with the stepwise response from uterine massage and uterotonics through balloon tamponade, compression sutures, arterial embolisation and hysterectomy, plus the transfusion and tranexamic acid strategy.",
  caption: "Procedure diagram of postpartum haemorrhage management.",
  objectives: [
    "Classify causes of PPH using the four Ts.",
    "Order the escalation of mechanical and surgical measures.",
    "State the role of tranexamic acid and blood products.",
  ],
  nodes: [
    { id: "tone", label: "Tone", sub: "uterine atony · commonest", x: 170, y: 150, w: 190, h: 78, color: "#F87171" },
    { id: "trauma", label: "Trauma", sub: "laceration · rupture · inversion", x: 400, y: 150, w: 210, h: 80, color: "#FBBF24" },
    { id: "tissue", label: "Tissue", sub: "retained placenta · accreta", x: 640, y: 150, w: 200, h: 78, color: "#38BDF8" },
    { id: "thrombin", label: "Thrombin", sub: "coagulopathy · abruption", x: 170, y: 330, w: 200, h: 80, color: "#A78BFA" },
    { id: "medical", label: "Uterotonics & TXA", sub: "oxytocin · carboprost · misoprostol", x: 400, y: 330, w: 250, h: 84, color: "#34D399" },
    { id: "surgical", label: "Escalation", sub: "balloon · B-Lynch · embolisation", x: 690, y: 330, w: 250, h: 86, color: "#FB923C" },
  ],
  edges: [
    { from: "tone", to: "medical" },
    { from: "trauma", to: "surgical" },
    { from: "tissue", to: "surgical" },
    { from: "thrombin", to: "medical", dashed: true },
    { from: "medical", to: "surgical" },
  ],
  stages: [
    {
      id: "causes",
      label: "1 · The four Ts",
      description:
        "Tone: uterine atony accounts for most primary PPH and is commoner after prolonged labour, multiple pregnancy, polyhydramnios and grand multiparity. Trauma: genital tract lacerations, uterine rupture, inversion. Tissue: retained placenta or morbidly adherent placenta. Thrombin: pre-existing or acquired coagulopathy.",
      highlight: ["tone", "trauma", "tissue", "thrombin"],
    },
    {
      id: "first-line",
      label: "2 · First-line response",
      description:
        "Call for help, assess tone and bleeding, and give uterine massage with oxytocin; add carboprost (avoid in asthma) or misoprostol. Give tranexamic acid 1 g within 3 hours, secure two large-bore lines, cross-match and keep the patient warm.",
      highlight: ["medical"],
    },
    {
      id: "escalation",
      label: "3 · Escalation",
      description:
        "If bleeding continues, use an intrauterine balloon, then compression sutures (B-Lynch) or uterine artery ligation, then radiological embolisation, and finally hysterectomy. Transfuse in a balanced ratio with fibrinogen replacement.",
      highlight: ["surgical"],
    },
  ],
  parts: [
    {
      id: "tone",
      name: "Uterine atony",
      role: "The uterus fails to contract and the placental bed vessels remain open.",
      clinical: "Soft, enlarged uterus with heavy bleeding; treat with massage and escalating uterotonics.",
      highYield: "Atony is the commonest cause of primary PPH; oxytocin is first-line.",
      exam: "What is the commonest cause of postpartum haemorrhage?",
    },
    {
      id: "medical",
      name: "Uterotonics and tranexamic acid",
      role: "Oxytocin, carboprost, misoprostol and ergometrine stimulate myometrial contraction; TXA inhibits fibrinolysis.",
      clinical: "Carboprost is contraindicated in asthma; ergometrine is avoided in hypertension; TXA reduces mortality when given within 3 hours.",
      highYield: "Give TXA within 3 hours of birth for PPH — it reduces death due to bleeding.",
      exam: "Which uterotonic must be avoided in asthma?",
    },
    {
      id: "surgical",
      name: "Surgical escalation",
      role: "Mechanical compression and devascularisation control bleeding when drugs fail.",
      clinical: "Balloon tamponade, B-Lynch sutures, uterine artery ligation, embolisation, and hysterectomy as the last resort.",
      highYield: "Do not delay hysterectomy in uncontrolled atony; delay increases mortality.",
      exam: "What is the last surgical resort in refractory PPH?",
    },
  ],
  quiz: [
    { question: "What are the four Ts of PPH?", answer: "Tone, trauma, tissue and thrombin." },
    { question: "Within what time should TXA be given?", answer: "Within 3 hours of birth." },
    { question: "Which uterotonic is contraindicated in asthma?", answer: "Carboprost, a prostaglandin F2 alpha analogue." },
  ],
};

// ── Surgery: hepatobiliary, stoma, thyroid, trauma ──────────

const PSC: DiagramSpec = {
  id: "psc",
  title: "Primary Sclerosing Cholangitis",
  subtitle: "Inflammatory strictures · MRCP beading",
  kind: "pathway",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of primary sclerosing cholangitis linking the ulcerative colitis association to concentric peri-ductal fibrosis, multifocal intrahepatic and extrahepatic strictures with the MRCP beading and pruning pattern, cholangiocarcinoma surveillance and liver transplantation as the only cure.",
  caption: "Schematic pathway of PSC from inflammation to stricturing, cancer risk and transplant.",
  objectives: [
    "Describe the ductal pathology and the MRCP appearance of PSC.",
    "Link PSC with ulcerative colitis and colorectal cancer risk.",
    "Identify the cholangiocarcinoma risk and the only curative treatment.",
  ],
  nodes: [
    { id: "intra", label: "Intrahepatic ducts", sub: "onion-skin periductal fibrosis", x: 175, y: 140, w: 240, h: 82, color: "#38BDF8" },
    { id: "extra", label: "Extrahepatic ducts", sub: "multifocal strictures", x: 450, y: 140, w: 230, h: 82, color: "#FBBF24" },
    { id: "mrcp", label: "MRCP", sub: "beaded · pruned · beaded", x: 715, y: 140, w: 200, h: 80, color: "#A78BFA" },
    { id: "ibd", label: "Ulcerative colitis", sub: "present in 70-80%", x: 175, y: 330, w: 230, h: 80, color: "#34D399" },
    { id: "cca", label: "Cholangiocarcinoma", sub: "lifetime risk 10-15%", x: 450, y: 330, w: 230, h: 82, color: "#F87171" },
    { id: "transplant", label: "Liver transplant", sub: "only curative option", x: 715, y: 330, w: 210, h: 80, color: "#FB923C" },
  ],
  edges: [
    { from: "intra", to: "extra" },
    { from: "extra", to: "mrcp" },
    { from: "ibd", to: "intra", dashed: true, label: "association" },
    { from: "extra", to: "cca" },
    { from: "intra", to: "cca" },
    { from: "cca", to: "transplant" },
    { from: "extra", to: "transplant", dashed: true },
  ],
  stages: [
    {
      id: "pathology",
      label: "1 · Ductal inflammation and fibrosis",
      description:
        "A lymphocytic portal inflammation progresses to concentric ('onion-skin') periductal fibrosis, obliterating small ducts. Both the intrahepatic and extrahepatic ducts are involved, but in a patchy, multifocal distribution — hence the alternating stricture and normal-calibre segments seen on imaging.",
      highlight: ["intra", "extra"],
    },
    {
      id: "workup",
      label: "2 · Diagnosis",
      description:
        "Cholestatic jaundice, pruritus and fatigue with raised alkaline phosphatase; p-ANCA is often positive but AMA is negative (unlike primary biliary cholangitis). MRCP is the first-line investigation and shows multifocal strictures with beading and pruning. ERCP is reserved for dominant strictures needing stenting or brush cytology.",
      highlight: ["mrcp", "ibd"],
    },
    {
      id: "prognosis",
      label: "3 · Cancer risk and transplant",
      description:
        "PSC carries a 10-15% lifetime risk of cholangiocarcinoma, often within the first year of diagnosis, plus a markedly increased risk of gallbladder and colorectal carcinoma in patients with colitis. There is no medical therapy that alters the disease course; ursodeoxycholic acid gives symptomatic benefit only. Liver transplantation is the only cure and is indicated for recurrent cholangitis, intractable pruritus or end-stage disease.",
      highlight: ["cca", "transplant"],
    },
  ],
  parts: [
    {
      id: "mrcp",
      name: "MRCP appearance",
      role: "Magnetic resonance cholangiopancreatography shows the biliary tree non-invasively, demonstrating multifocal short strictures with intervening dilatation.",
      clinical: "Beading and pruning of both intrahepatic and extrahepatic ducts with a normal-calibre pancreatic duct. A dominant stricture suggests cholangiocarcinoma and needs brush cytology.",
      highYield: "PSC: multifocal strictures with beading on MRCP, p-ANCA positive, AMA negative — the opposite of PBC.",
      exam: "Show the MRCP and ask which duct disease produces beading of both intrahepatic and extrahepatic ducts.",
    },
    {
      id: "ibd",
      name: "Ulcerative colitis association",
      role: "PSC coexists with ulcerative colitis in most patients through shared immune dysregulation of the gut-liver axis.",
      clinical: "Colitis in PSC is often right-sided or pan-colonic and quiescent; screening colonoscopy with biopsies is needed because the colorectal cancer risk is higher than in colitis alone.",
      highYield: "80% of PSC has IBD (usually UC); 5% of UC has PSC. Proctocolectomy does not cure PSC.",
      exam: "Why does colectomy not cure PSC?",
    },
    {
      id: "cca",
      name: "Cholangiocarcinoma risk",
      role: "Chronic cholestasis and ductal inflammation drive malignant transformation of the biliary epithelium.",
      clinical: "Sudden weight loss, worsening jaundice or a new dominant stricture in known PSC. CA 19-9 plus MRCP annually; brush cytology and FISH improve detection.",
      highYield: "Screen for cholangiocarcinoma at diagnosis and yearly; gallbladder polyps in PSC are an indication for cholecystectomy.",
      exam: "What is the commonest cause of death in PSC?",
    },
  ],
  quiz: [
    { question: "Which imaging sign is characteristic of PSC?", answer: "Multifocal strictures with beading on MRCP.", nodeId: "mrcp" },
    { question: "Which colitis is associated with PSC?", answer: "Ulcerative colitis, in about 80%.", nodeId: "ibd" },
    { question: "What is the only curative treatment for PSC?", answer: "Liver transplantation." },
  ],
};

const STOMA: DiagramSpec = {
  id: "stoma",
  title: "Ileostomy & Colostomy — Types and Complications",
  subtitle: "Site, construction and what goes wrong",
  kind: "procedure",
  visualizationType: "procedure-simulation",
  summary:
    "Diagram comparing end and loop ileostomy with end colostomy (including Hartmann's procedure), the effluent and electrolyte consequences by site, and the complications — prolapse, retraction, stenosis, parastomal hernia and high-output failure.",
  caption: "Schematic comparison of stoma types and their complications.",
  objectives: [
    "Distinguish end from loop stomas and ileostomy from colostomy.",
    "Predict effluent volume and electrolyte loss from the stoma site.",
    "Recognise and manage early and late stoma complications.",
  ],
  nodes: [
    { id: "end-ileo", label: "End ileostomy", sub: "panproctocolectomy · FAP", x: 160, y: 150, w: 220, h: 82, color: "#38BDF8" },
    { id: "loop-ileo", label: "Loop ileostomy", sub: "temporary defunctioning", x: 420, y: 150, w: 220, h: 82, color: "#34D399" },
    { id: "end-colo", label: "End colostomy", sub: "Hartmann's · APER", x: 680, y: 150, w: 220, h: 82, color: "#FBBF24" },
    { id: "output", label: "Effluent by site", sub: "ileum watery · colon formed", x: 160, y: 330, w: 220, h: 80, color: "#A78BFA" },
    { id: "high-output", label: "High-output stoma", sub: ">1.5 L/day · Na⁺ loss", x: 420, y: 330, w: 220, h: 82, color: "#F87171" },
    { id: "complications", label: "Complications", sub: "prolapse · retraction · hernia", x: 680, y: 330, w: 220, h: 84, color: "#FB923C" },
  ],
  edges: [
    { from: "end-ileo", to: "output" },
    { from: "loop-ileo", to: "output" },
    { from: "end-colo", to: "output" },
    { from: "output", to: "high-output" },
    { from: "end-ileo", to: "complications", dashed: true },
    { from: "end-colo", to: "complications", dashed: true },
  ],
  stages: [
    {
      id: "types",
      label: "1 · End versus loop",
      description:
        "An end stoma is the divided bowel brought out as a single lumen — permanent after panproctocolectomy for FAP or after abdominoperineal resection. A loop stoma brings a loop to the surface and opens it, leaving two lumens; it is temporary and protects a distal anastomosis. A Hartmann's procedure leaves an end colostomy with an overseen rectal stump.",
      highlight: ["end-ileo", "loop-ileo", "end-colo"],
    },
    {
      id: "physiology",
      label: "2 · Effluent and electrolytes",
      description:
        "An ileostomy produces 500-1000 mL of watery, enzyme-rich effluent; the colon's water absorption is lost, so sodium and magnesium depletion are common and the urine output falls. A colostomy produces semiformed stool, so electrolyte disturbance is unusual. Output above 1.5 L/day constitutes a high-output stoma and risks acute kidney injury.",
      highlight: ["output", "high-output"],
    },
    {
      id: "complications",
      label: "3 · Complications",
      description:
        "Early: ischaemia, retraction, mucocutaneous separation, ileus. Late: prolapse, stenosis, parastomal hernia, skin excoriation and fistula. High-output ileostomy is managed with oral rehydration solution, loperamide, omeprazole and a low-fibre diet, with parenteral support if it persists.",
      highlight: ["complications", "high-output"],
    },
  ],
  parts: [
    {
      id: "end-ileo",
      name: "End ileostomy",
      role: "The terminal ileum is divided and its proximal end brought through the abdominal wall, permanently diverting all small bowel effluent.",
      clinical: "Sited in the right iliac fossa through the rectus sheath; spouted to protect the skin. Permanent after panproctocolectomy.",
      highYield: "End ileostomy is permanent; loop ileostomy is the usual temporary defunctioning stoma.",
      exam: "Which stoma follows panproctocolectomy for familial adenomatous polyposis?",
    },
    {
      id: "high-output",
      name: "High-output stoma",
      role: "Loss of colonic absorption plus a short residual bowel produces large-volume effluent with sodium, potassium and magnesium loss.",
      clinical: "Output >1.5 L/day, thirst, postural hypotension, low urine sodium and rising creatinine. Treat with oral rehydration solution (high sodium, low glucose), loperamide, codeine and a proton pump inhibitor; restrict hypotonic fluids.",
      highYield: "First-line treatment of a high-output ileostomy is a glucose-saline oral rehydration solution, not plain water.",
      exam: "A patient with a new ileostomy has output of 2 L/day and a creatinine that has doubled. What do you do?",
    },
    {
      id: "end-colo",
      name: "End colostomy",
      role: "The divided colon is brought out as a single permanent lumen, most often after abdominoperineal excision or as the first stage of Hartmann's procedure.",
      clinical: "Sited in the left iliac fossa, flushed with the skin. The rectal stump left in Hartmann's must be surveyed for malignancy and can be reversed in selected patients.",
      highYield: "Hartmann's procedure = end colostomy plus an overseen rectal stump; it is often left permanent in the emergency setting.",
      exam: "What are the two components of a Hartmann's procedure?",
    },
    {
      id: "complications",
      name: "Stoma complications",
      role: "Tension, ischaemia, poor fascial fixation or chronic raised intra-abdominal pressure produce structural failure of the stoma.",
      clinical: "Retraction from tension or ischaemia needs revision; prolapse is reduced and belt-supported; parastomal hernia is repaired only if symptomatic; stenosis presents with colicky pain and narrow stools.",
      highYield: "Parastomal hernia is the commonest late complication; most are managed conservatively with a support belt.",
      exam: "What is the commonest late complication of a colostomy?",
    },
  ],
  quiz: [
    { question: "Why does an ileostomy cause sodium depletion?", answer: "Loss of colonic water and sodium absorption, with 0.5-1 L of sodium-rich effluent daily." },
    { question: "Which stoma is created in a Hartmann's procedure?", answer: "An end colostomy with an overseen rectal stump.", nodeId: "end-colo" },
    { question: "What is the first-line fluid for a high-output ileostomy?", answer: "A glucose-saline oral rehydration solution." },
  ],
};

const THYROID: DiagramSpec = {
  id: "thyroid",
  title: "Thyroid Surgery — Nerves and Complications",
  subtitle: "What lies in the tracheo-oesophageal groove",
  kind: "anatomy",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of the operative anatomy of thyroidectomy: the lobe and its blood supply, the recurrent laryngeal and external branch of the superior laryngeal nerves, the parathyroid glands and their blood supply, plus post-operative haematoma, airway obstruction and hypocalcaemia.",
  caption: "Schematic operative anatomy of the thyroid with the structures at risk.",
  objectives: [
    "Name the nerves at risk and the deficit from injury to each.",
    "Explain why parathyroid function depends on the inferior thyroid artery.",
    "Recognise post-thyroidectomy haematoma as an airway emergency.",
  ],
  nodes: [
    { id: "lobe", label: "Thyroid lobe", sub: "Berry's ligament · Zuckerkandl", x: 175, y: 150, w: 230, h: 82, color: "#38BDF8" },
    { id: "steps", label: "Operative sequence", sub: "vessels first · capsule close", x: 450, y: 150, w: 230, h: 82, color: "#A78BFA" },
    { id: "para", label: "Parathyroid glands", sub: "superior · inferior", x: 720, y: 150, w: 210, h: 80, color: "#34D399" },
    { id: "rln", label: "Recurrent laryngeal", sub: "hoarseness · both = stridor", x: 175, y: 335, w: 230, h: 82, color: "#F87171" },
    { id: "ebsln", label: "External laryngeal branch", sub: "cricothyroid · pitch loss", x: 450, y: 335, w: 230, h: 82, color: "#FBBF24" },
    { id: "airway", label: "Post-op airway", sub: "haematoma · tracheomalacia", x: 720, y: 335, w: 210, h: 82, color: "#FB923C" },
  ],
  edges: [
    { from: "steps", to: "lobe" },
    { from: "lobe", to: "para" },
    { from: "lobe", to: "rln" },
    { from: "lobe", to: "ebsln" },
    { from: "para", to: "airway", dashed: true },
    { from: "rln", to: "airway", dashed: true },
  ],
  stages: [
    {
      id: "anatomy",
      label: "1 · Structures at risk",
      description:
        "The recurrent laryngeal nerve runs in the tracheo-oesophageal groove, closely related to the inferior thyroid artery and to Berry's ligament as it enters the larynx behind the cricothyroid joint. The external branch of the superior laryngeal nerve runs with the superior thyroid artery to supply cricothyroid. The superior parathyroids lie near the cricothyroid junction, the inferior parathyroids near the lower pole.",
      highlight: ["lobe", "rln", "ebsln", "para"],
    },
    {
      id: "technique",
      label: "2 · Technique that protects them",
      description:
        "Ligate the superior thyroid artery close to the gland to spare the external branch, and the inferior thyroid artery away from the gland (capsular ligation) to preserve parathyroid supply. Identify the recurrent laryngeal nerve in the groove before dividing Berry's ligament; avoid routine ligation of the inferior thyroid artery trunk.",
      highlight: ["steps", "lobe"],
    },
    {
      id: "complications",
      label: "3 · Post-operative complications",
      description:
        "Haematoma in the closed neck causes stridor and rapidly progressive airway obstruction — open the wound at the bedside and return to theatre. Bilateral recurrent laryngeal nerve injury causes stridor and needs reintubation or tracheostomy. Hypocalcaemia from transient or permanent parathyroid injury presents with perioral tingling and carpopedal spasm at 24-72 hours. Thyroid storm and permanent hypothyroidism are late concerns.",
      highlight: ["rln", "para", "airway"],
    },
  ],
  parts: [
    {
      id: "rln",
      name: "Recurrent laryngeal nerve",
      role: "Branches of the vagus supplying all intrinsic laryngeal muscles except cricothyroid; the right hooks the subclavian artery, the left the aortic arch.",
      clinical: "Unilateral injury causes hoarseness and a weak cough; bilateral injury causes stridor from abducted cords and needs immediate airway management.",
      highYield: "The left recurrent laryngeal nerve is longer and loops under the aortic arch — it is injured in thoracic as well as thyroid disease.",
      exam: "Why is vocal cord paralysis commoner on the left in mediastinal disease?",
    },
    {
      id: "ebsln",
      name: "External branch of the superior laryngeal nerve",
      role: "Supplies cricothyroid, which tenses the vocal cords; it runs with the superior thyroid artery.",
      clinical: "Injury causes loss of high-pitched phonation — singers and teachers lose their upper register rather than becoming hoarse.",
      highYield: "Ligate the superior thyroid artery close to the gland to preserve the external laryngeal nerve.",
      exam: "A singer complains of losing high notes after thyroidectomy. Which nerve is injured?",
    },
    {
      id: "para",
      name: "Parathyroid glands",
      role: "Secrete parathyroid hormone, which raises serum calcium by bone resorption, renal reabsorption and activation of vitamin D.",
      clinical: "Devascularisation or inadvertent removal gives hypocalcaemia with perioral numbness, Chvostek and Trousseau signs; treat with intravenous calcium gluconate then oral calcium and calcitriol.",
      highYield: "Preserve the parathyroids with their blood supply from the inferior thyroid artery; hypocalcaemia peaks at 24-72 hours.",
      exam: "What does Trousseau's sign indicate after thyroidectomy?",
    },
  ],
  quiz: [
    { question: "Which nerve injury causes loss of high-pitched voice?", answer: "The external branch of the superior laryngeal nerve.", nodeId: "ebsln" },
    { question: "What is the immediate management of a post-thyroidectomy haematoma with stridor?", answer: "Open the wound at the bedside to release the haematoma and return to theatre." },
    { question: "When does post-thyroidectomy hypocalcaemia typically present?", answer: "At 24-72 hours, with perioral tingling and carpopedal spasm." },
  ],
};

const TRAUMA: DiagramSpec = {
  id: "trauma",
  title: "Trauma & Burns — Primary Survey to Definitive Care",
  subtitle: "ABCDE · shock · Parkland",
  kind: "procedure",
  visualizationType: "procedure-simulation",
  summary:
    "Diagram of the trauma resuscitation sequence: primary survey with catastrophic haemorrhage control, haemorrhagic shock classes and the role of FAST, the burns assessment with Parkland formula and rule of nines, damage-control resuscitation and the secondary survey.",
  caption: "Schematic of the trauma and burns resuscitation pathway.",
  objectives: [
    "Run the primary survey in the correct order and state what is treated at each step.",
    "Grade haemorrhagic shock and choose blood products over crystalloid.",
    "Calculate burn fluid requirements and recognise inhalation injury.",
  ],
  nodes: [
    { id: "primary", label: "Primary survey", sub: "catastrophic bleed · ABCDE", x: 170, y: 145, w: 240, h: 84, color: "#F87171" },
    { id: "shock", label: "Haemorrhagic shock", sub: "classes I-IV · blood products", x: 455, y: 145, w: 240, h: 84, color: "#FBBF24" },
    { id: "fast", label: "FAST / eFAST", sub: "pericardium · Morison · pelvis", x: 740, y: 145, w: 220, h: 82, color: "#38BDF8" },
    { id: "burns", label: "Burns", sub: "rule of nines · Parkland", x: 170, y: 335, w: 240, h: 82, color: "#FB923C" },
    { id: "damage", label: "Damage control", sub: "stop bleeding · permissive hypotension", x: 455, y: 335, w: 260, h: 84, color: "#A78BFA" },
    { id: "secondary", label: "Secondary survey", sub: "head-to-toe · log roll", x: 740, y: 335, w: 220, h: 82, color: "#34D399" },
  ],
  edges: [
    { from: "primary", to: "shock" },
    { from: "primary", to: "fast" },
    { from: "shock", to: "damage" },
    { from: "fast", to: "damage" },
    { from: "burns", to: "shock", dashed: true },
    { from: "damage", to: "secondary" },
  ],
  stages: [
    {
      id: "primary-survey",
      label: "1 · Primary survey",
      description:
        "Catastrophic haemorrhage control first (tourniquet, packing), then Airway with cervical spine protection, Breathing with chest decompression for tension pneumothorax, Circulation with two large-bore lines, Disability (GCS, pupils) and Exposure with prevention of hypothermia. Reassess after every intervention.",
      highlight: ["primary", "fast"],
    },
    {
      id: "shock",
      label: "2 · Shock and resuscitation",
      description:
        "Class I loss <15% (normal pulse and BP), class II 15-30% (tachycardia, narrow pulse pressure), class III 30-40% (hypotension, tachypnoea, confusion), class IV >40% (marked hypotension, anuria). Give blood products in a balanced ratio, tranexamic acid within 3 hours, and allow permissive hypotension until bleeding is controlled. FAST detects free fluid in the pericardium, hepatorenal recess, splenorenal recess and pelvis.",
      highlight: ["shock", "damage"],
    },
    {
      id: "burns",
      label: "3 · Burns and definitive care",
      description:
        "Estimate burn surface area with the rule of nines (head 9, each arm 9, each leg 18, front trunk 18, back trunk 18, perineum 1) and give Ringer lactate 4 mL/kg/% burn over 24 hours, half in the first 8 hours from the time of injury. Suspect inhalation injury with facial burns, soot, hoarseness or stridor — intubate early. Then complete the secondary survey and proceed to definitive imaging and surgery.",
      highlight: ["burns", "secondary"],
    },
  ],
  parts: [
    {
      id: "shock",
      name: "Haemorrhagic shock classes",
      role: "Progressive loss of circulating volume reduces preload and cardiac output; compensation shifts from tachycardia to frank hypotension.",
      clinical: "Class I <750 mL, II 750-1500 mL with tachycardia, III 1500-2000 mL with hypotension and confusion, IV >2000 mL with anuria. Base deficit and lactate track severity.",
      highYield: "A narrow pulse pressure with tachycardia is an early sign of class II haemorrhage, before the systolic pressure falls.",
      exam: "A trauma patient has pulse 120, BP 100/85 and mild confusion. Which shock class?",
    },
    {
      id: "fast",
      name: "FAST examination",
      role: "Focused ultrasonography detects free fluid in dependent cavities as a surrogate for haemorrhage at the bedside.",
      clinical: "Four windows: subxiphoid (pericardium), right upper quadrant (hepatorenal/Morison's pouch), left upper quadrant (splenorenal) and suprapubic (pelvis). eFAST adds thoracic windows for pneumothorax.",
      highYield: "In a haemodynamically unstable patient, a positive FAST is an indication for immediate laparotomy without CT.",
      exam: "Which FAST window detects a pericardial effusion?",
    },
    {
      id: "burns",
      name: "Burns resuscitation",
      role: "Thermal injury causes capillary leak and plasma loss proportional to burn surface area, peaking at 8-12 hours.",
      clinical: "Parkland formula: 4 mL/kg/% TBSA Ringer lactate in 24 hours, half in the first 8 hours from injury. Urine output target 0.5 mL/kg/h in adults, 1 mL/kg/h in children. Do not apply the formula to electrical burns or inhalational injury alone.",
      highYield: "Start the clock at the time of the burn, not at arrival — the first 8 hours are already running.",
      exam: "A 70 kg man has 30% burns arriving 2 hours after injury. What is the fluid rate for the next 6 hours?",
    },
  ],
  quiz: [
    { question: "What is the first step of the primary survey in major trauma?", answer: "Control catastrophic haemorrhage, then assess airway with cervical spine protection." },
    { question: "Which fluid and volume does the Parkland formula prescribe?", answer: "Ringer lactate 4 mL/kg/% burn over 24 hours, half in the first 8 hours.", nodeId: "burns" },
    { question: "What does a positive FAST in an unstable patient indicate?", answer: "Immediate laparotomy for presumed intra-abdominal haemorrhage.", nodeId: "fast" },
  ],
};

// ── Pediatrics: resuscitation, nutrition, immunisation, seizures ──

const NRP: DiagramSpec = {
  id: "nrp",
  title: "Neonatal Resuscitation — The First Minutes",
  subtitle: "Warm · dry · stimulate → PPV → compressions",
  kind: "procedure",
  visualizationType: "procedure-simulation",
  summary:
    "Diagram of the neonatal resuscitation algorithm: the initial assessment at birth, initial steps of warmth, drying, stimulation and positioning, positive pressure ventilation guided by SpO2 and heart rate, chest compressions at 3:1, adrenaline and volume through an umbilical venous catheter, and post-resuscitation care.",
  caption: "Schematic of the neonatal resuscitation sequence.",
  objectives: [
    "State the three questions asked at birth.",
    "Choose the correct interface, rate and pressure for positive pressure ventilation.",
    "Sequence compressions, adrenaline and volume expansion.",
  ],
  nodes: [
    { id: "birth", label: "Birth", sub: "term? tone? breathing?", x: 165, y: 150, w: 220, h: 82, color: "#38BDF8" },
    { id: "initial", label: "Initial steps", sub: "warm · dry · stimulate · position", x: 430, y: 150, w: 250, h: 84, color: "#34D399" },
    { id: "ppv", label: "Positive pressure ventilation", sub: "40-60/min · SpO2 targets", x: 715, y: 150, w: 240, h: 84, color: "#FBBF24" },
    { id: "compressions", label: "Chest compressions", sub: "3:1 · 90 compressions/min", x: 165, y: 340, w: 230, h: 84, color: "#F87171" },
    { id: "drugs", label: "Adrenaline / volume", sub: "UVC · 0.1-0.3 mL/kg", x: 430, y: 340, w: 240, h: 84, color: "#A78BFA" },
    { id: "post", label: "Post-resuscitation", sub: "glucose · temperature · NICU", x: 715, y: 340, w: 240, h: 82, color: "#FB923C" },
  ],
  edges: [
    { from: "birth", to: "initial" },
    { from: "initial", to: "ppv" },
    { from: "ppv", to: "compressions" },
    { from: "compressions", to: "drugs" },
    { from: "drugs", to: "post" },
    { from: "ppv", to: "post", dashed: true, label: "if responding" },
  ],
  stages: [
    {
      id: "assessment",
      label: "1 · Assessment at birth",
      description:
        "Ask three questions: is the baby term, what is the tone, and is it breathing or crying? A vigorous term baby with good tone goes skin-to-skin with delayed cord clamping. Any 'no' means initial steps under a radiant warmer: provide warmth, dry, stimulate, position the head neutral, clear secretions only if obstructing, and reassess heart rate and breathing.",
      highlight: ["birth", "initial"],
    },
    {
      id: "ventilation",
      label: "2 · Ventilation is the priority",
      description:
        "Apnoea or gasping, or heart rate below 100, needs positive pressure ventilation with a self-inflating bag or T-piece at 40-60 breaths per minute, starting at 21-30% oxygen for term babies and 21-30% titrated by preductal SpO2 (target ~60% at 1 minute, 80% at 5 minutes, 85-95% by 10 minutes). Most bradycardia in newborns corrects with effective ventilation, so check mask seal, position and secretions before escalating.",
      highlight: ["ppv"],
    },
    {
      id: "escalation",
      label: "3 · Compressions and drugs",
      description:
        "If heart rate stays below 60 after 30 seconds of effective ventilation, start chest compressions over the lower third of the sternum with a 3:1 compression-to-ventilation ratio (90 compressions and 30 breaths per minute), increasing oxygen to 100%. If the rate is still below 60, give adrenaline 0.1-0.3 mL/kg of 1:10,000 intravenously through an umbilical venous catheter and consider 10 mL/kg of normal saline for hypovolaemia. Recheck the rate every 60 seconds.",
      highlight: ["compressions", "drugs"],
    },
  ],
  parts: [
    {
      id: "ppv",
      name: "Positive pressure ventilation",
      role: "Delivers tidal volumes of 4-6 mL/kg to overcome apnoea and lung fluid, correcting the hypoxia-driven bradycardia.",
      clinical: "Use a T-piece or self-inflating bag with a tight mask seal; rate 40-60/min. A rising heart rate is the best indicator of effective ventilation, not chest rise alone.",
      highYield: "Ventilation, not compressions or drugs, is the single most effective intervention in neonatal resuscitation.",
      exam: "The heart rate is 70 after 30 seconds of effective ventilation. What next?",
    },
    {
      id: "compressions",
      name: "Chest compressions",
      role: "Provide circulation when myocardial oxygen delivery is inadequate despite ventilation, at a 3:1 ratio reflecting the newborn's higher respiratory rate.",
      clinical: "Two-thumb technique encircling the chest, lower third of the sternum, depth one-third of the anteroposterior diameter, 90 compressions with 30 breaths per minute.",
      highYield: "Neonatal ratio is 3:1; paediatric and adult resuscitation use 15:2 and 30:2 respectively.",
      exam: "What compression-to-ventilation ratio is used in a newborn?",
    },
    {
      id: "drugs",
      name: "Adrenaline and volume",
      role: "Adrenaline increases cardiac output and peripheral vasoconstriction; volume replaces blood lost from placental abruption or feto-maternal haemorrhage.",
      clinical: "Adrenaline 0.1-0.3 mL/kg of 1:10,000 IV via UVC, repeated every 3-5 minutes. Normal saline 10 mL/kg over 5-10 minutes if pallor with weak pulses and a history of blood loss.",
      highYield: "The umbilical vein is the route of choice in a newborn — it is large, accessible and safe.",
      exam: "Which dose of adrenaline is given intravenously to a newborn?",
    },
  ],
  quiz: [
    { question: "Which three questions are asked at birth?", answer: "Is the baby term, what is the tone, and is it breathing or crying?" },
    { question: "What is the compression-to-ventilation ratio in a newborn?", answer: "3:1 — 90 compressions and 30 breaths per minute.", nodeId: "compressions" },
    { question: "What is the adrenaline dose in neonatal resuscitation?", answer: "0.1-0.3 mL/kg of 1:10,000 intravenously.", nodeId: "drugs" },
  ],
};

const MALNUTRITION: DiagramSpec = {
  id: "malnutrition",
  title: "Severe Acute Malnutrition — Kwashiorkor & Marasmus",
  subtitle: "Classify → stabilise → rehabilitate",
  kind: "pathway",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of severe acute malnutrition: assessment by weight-for-height and oedema, the marasmus and kwashiorkor phenotypes, the complications of hypoglycaemia, hypothermia, infection and electrolyte disturbance, and the two-phase WHO management of stabilisation with F-75 and rehabilitation with F-100.",
  caption: "Schematic of the classification and phased management of severe acute malnutrition.",
  objectives: [
    "Classify severe acute malnutrition using weight-for-height and oedema.",
    "Contrast the clinical features of marasmus and kwashiorkor.",
    "Sequence the stabilisation and rehabilitation phases and avoid refeeding syndrome.",
  ],
  nodes: [
    { id: "assess", label: "Assessment", sub: "weight-for-height · oedema", x: 170, y: 145, w: 230, h: 84, color: "#38BDF8" },
    { id: "marasmus", label: "Marasmus", sub: "<70% W/H · no oedema", x: 445, y: 145, w: 210, h: 80, color: "#FBBF24" },
    { id: "kwashiorkor", label: "Kwashiorkor", sub: "oedema · flaky-paint skin", x: 700, y: 145, w: 230, h: 82, color: "#FB923C" },
    { id: "complications", label: "Complications", sub: "hypoglycaemia · sepsis · hypothermia", x: 170, y: 335, w: 250, h: 84, color: "#F87171" },
    { id: "stabilise", label: "Stabilisation", sub: "F-75 · antibiotics · warmth", x: 455, y: 335, w: 230, h: 84, color: "#A78BFA" },
    { id: "rehab", label: "Rehabilitation", sub: "F-100 · catch-up growth", x: 710, y: 335, w: 220, h: 80, color: "#34D399" },
  ],
  edges: [
    { from: "assess", to: "marasmus" },
    { from: "assess", to: "kwashiorkor" },
    { from: "marasmus", to: "complications" },
    { from: "kwashiorkor", to: "complications" },
    { from: "complications", to: "stabilise" },
    { from: "stabilise", to: "rehab" },
  ],
  stages: [
    {
      id: "classification",
      label: "1 · Classification",
      description:
        "Severe acute malnutrition is weight-for-height below -3 SD (or <70% of expected), mid-upper arm circumference below 115 mm, or bilateral pitting oedema. Marasmus is severe wasting without oedema; kwashiorkor is oedema with relatively preserved weight, often with hair and skin changes and an enlarged fatty liver.",
      highlight: ["assess", "marasmus", "kwashiorkor"],
    },
    {
      id: "complications",
      label: "2 · Why they die",
      description:
        "Hypoglycaemia from depleted glycogen and impaired gluconeogenesis, hypothermia from loss of insulating fat, and silent infection because the inflammatory response is blunted. Electrolyte disturbances (potassium and magnesium depletion, sodium overload) and anaemia are usual; heart failure can follow over-rapid feeding.",
      highlight: ["complications"],
    },
    {
      id: "management",
      label: "3 · Stabilise then rehabilitate",
      description:
        "Stabilisation (days 1-7): treat hypoglycaemia with 10% glucose, keep warm, give broad-spectrum antibiotics, correct dehydration with ReSoMal (low sodium, high potassium) and feed F-75 at 100 kcal/kg/day in small frequent feeds. Rehabilitation (week 2+): transition to F-100 at 150-220 kcal/kg/day for catch-up growth, add iron only after stabilisation, and give vitamin A, zinc and measles vaccination before discharge.",
      highlight: ["stabilise", "rehab"],
    },
  ],
  parts: [
    {
      id: "marasmus",
      name: "Marasmus",
      role: "Chronic deficiency of energy and protein with severe wasting of muscle and subcutaneous fat, and no oedema.",
      clinical: "Weight below 70% of expected, loss of buccal and gluteal fat, 'old man' facies, irritability with a good appetite, no skin or hair changes.",
      highYield: "Marasmus has no oedema; kwashiorkor is defined by oedema and may occur at a normal weight-for-height.",
      exam: "How do you distinguish marasmus from kwashiorkor at the bedside?",
    },
    {
      id: "kwashiorkor",
      name: "Kwashiorkor",
      role: "Predominantly protein deficiency with relative energy excess, causing hypoalbuminaemia, reduced plasma oncotic pressure and oedema.",
      clinical: "Bilateral pitting oedema, flaky-paint dermatosis, depigmented sparse hair, moon face, an enlarged fatty liver, apathy and anorexia.",
      highYield: "Oedema is the sine qua non of kwashiorkor; the fatty liver is due to impaired apolipoprotein synthesis.",
      exam: "Why is the liver enlarged in kwashiorkor?",
    },
    {
      id: "rehab",
      name: "Rehabilitation and refeeding",
      role: "F-100 provides 100 kcal per 100 mL with adequate protein for rapid catch-up growth once appetite and infection are controlled.",
      clinical: "Increase feeds gradually; watch for refeeding syndrome (hypophosphataemia, hypokalaemia, cardiac failure) and for heart failure from fluid overload. Iron is withheld until the rehabilitation phase.",
      highYield: "Give F-75 during stabilisation and F-100 during rehabilitation — never start F-100 in an unstable child.",
      exam: "Why is iron deferred in the early management of severe malnutrition?",
    },
  ],
  quiz: [
    { question: "Which sign defines kwashiorkor?", answer: "Bilateral pitting oedema.", nodeId: "kwashiorkor" },
    { question: "Which feed is used during stabilisation?", answer: "F-75 at about 100 kcal/kg/day.", nodeId: "rehab" },
    { question: "Which fluid is used to rehydrate a malnourished child?", answer: "ReSoMal — low sodium, high potassium — because total body sodium is high despite low serum sodium." },
  ],
};

const IMMUNISATION: DiagramSpec = {
  id: "immunisation",
  title: "Immunisation Schedule — India",
  subtitle: "Birth to adolescence",
  kind: "pathway",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of the Indian national immunisation schedule from birth (BCG, OPV-0, hepatitis B-0) through the primary series at 6, 10 and 14 weeks (pentavalent, OPV, rotavirus, IPV) to measles-rubella at 9-12 months, boosters at 16-24 months and school-age tetanus-diphtheria.",
  caption: "Schematic timeline of the Universal Immunisation Programme schedule.",
  objectives: [
    "Recall the vaccines given at each visit in the Indian schedule.",
    "Explain why live vaccines are deferred in immunodeficiency and pregnancy.",
    "Identify the vaccines that are contraindicated in symptomatic HIV or pregnancy.",
  ],
  nodes: [
    { id: "birth", label: "At birth", sub: "BCG · OPV-0 · HepB-0", x: 150, y: 145, w: 210, h: 82, color: "#38BDF8" },
    { id: "six", label: "6 weeks", sub: "Penta-1 · OPV-1 · Rota-1", x: 395, y: 145, w: 220, h: 82, color: "#34D399" },
    { id: "ten", label: "10 & 14 weeks", sub: "Penta · OPV · Rota · IPV", x: 640, y: 145, w: 230, h: 84, color: "#FBBF24" },
    { id: "nine", label: "9-12 months", sub: "MR-1 · JE-1 · PCV-B", x: 150, y: 335, w: 220, h: 82, color: "#A78BFA" },
    { id: "sixteen", label: "16-24 months", sub: "MR-2 · DPT-B1 · OPV-B", x: 400, y: 335, w: 230, h: 84, color: "#FB923C" },
    { id: "school", label: "5-6 and 10-16 years", sub: "DPT-B2 · Td", x: 660, y: 335, w: 220, h: 82, color: "#F87171" },
  ],
  edges: [
    { from: "birth", to: "six" },
    { from: "six", to: "ten" },
    { from: "ten", to: "nine" },
    { from: "nine", to: "sixteen" },
    { from: "sixteen", to: "school" },
  ],
  stages: [
    {
      id: "birth-dose",
      label: "1 · Birth doses",
      description:
        "BCG intradermal over the left deltoid, oral polio zero dose, and hepatitis B birth dose within 24 hours — the last is critical for preventing perinatal transmission. BCG protects against disseminated tuberculosis and tuberculous meningitis in infants.",
      highlight: ["birth"],
    },
    {
      id: "primary-series",
      label: "2 · Primary series",
      description:
        "At 6 weeks and again at 10 and 14 weeks: pentavalent (DPT plus hepatitis B plus Haemophilus influenzae type b), oral polio, rotavirus and pneumococcal conjugate vaccine, with fractional-dose IPV added at 6 and 14 weeks. Completing all three pentavalent doses is what gives durable diphtheria and tetanus protection.",
      highlight: ["six", "ten"],
    },
    {
      id: "boosters",
      label: "3 · Measles and boosters",
      description:
        "Measles-rubella first dose at 9-12 months (earlier doses may be missed by maternal antibody), Japanese encephalitis in endemic districts, then MR-2 with DPT and OPV boosters at 16-24 months. DPT booster 2 at 5-6 years and tetanus-diphtheria at 10 and 16 years complete the schedule. Live vaccines (BCG, OPV, MR) are avoided in pregnancy and severe immunodeficiency.",
      highlight: ["nine", "sixteen", "school"],
    },
  ],
  parts: [
    {
      id: "birth",
      name: "Birth dose vaccination",
      role: "Provides early protection before exposure: BCG for tuberculosis, OPV-0 for intestinal immunity and hepatitis B for perinatal transmission.",
      clinical: "Give hepatitis B within 24 hours of birth; if the mother is HBsAg positive, also give immunoglobulin. BCG is given intradermally and leaves a scar.",
      highYield: "Hepatitis B birth dose must be given within 24 hours — delay markedly reduces efficacy.",
      exam: "Which vaccines are given at birth in India?",
    },
    {
      id: "nine",
      name: "Measles-rubella",
      role: "Live attenuated vaccine given once maternal antibody has waned, providing durable immunity to measles and rubella.",
      clinical: "Two doses are required; the second at 16-24 months closes primary vaccine failure. Contraindicated in pregnancy and severe immunodeficiency, including symptomatic HIV.",
      highYield: "Measles vaccine is given at 9 months, not earlier, because maternal IgG neutralises it.",
      exam: "Why is the first measles dose delayed to 9 months?",
    },
    {
      id: "school",
      name: "School-age boosters",
      role: "Restores waning immunity to diphtheria and tetanus, the two components that persist as the DPT series fades.",
      clinical: "DPT booster at 5-6 years and tetanus-diphtheria at 10 and 16 years; pregnant women receive Td/Tdap.",
      highYield: "Tetanus in a neonate reflects failure of the mother's immunisation, not the infant's.",
      exam: "Which vaccine prevents neonatal tetanus?",
    },
  ],
  quiz: [
    { question: "Within what time must the hepatitis B birth dose be given?", answer: "Within 24 hours of birth.", nodeId: "birth" },
    { question: "At what age is the first measles-rubella dose given?", answer: "9-12 months.", nodeId: "nine" },
    { question: "Which live vaccines are avoided in pregnancy?", answer: "BCG, oral polio and measles-rubella." },
  ],
};

const FEBRILE: DiagramSpec = {
  id: "febrile-seizure",
  title: "Febrile Seizures — Simple, Complex and Counselling",
  subtitle: "6 months to 5 years · exclude CNS infection",
  kind: "pathway",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of febrile seizures: the age window and exclusion of CNS infection, the mechanism in the immature brain, simple versus complex features, acute management and the counselling points about recurrence and later epilepsy risk.",
  caption: "Schematic of febrile seizure classification, mechanism and management.",
  objectives: [
    "Distinguish simple from complex febrile seizures.",
    "Explain the age dependence and genetic contribution.",
    "Counsel parents about recurrence and epilepsy risk.",
  ],
  nodes: [
    { id: "age", label: "Age 6 months - 5 years", sub: "fever · no CNS infection", x: 175, y: 145, w: 250, h: 84, color: "#38BDF8" },
    { id: "mechanism", label: "Mechanism", sub: "immature brain · cytokines", x: 465, y: 145, w: 230, h: 82, color: "#A78BFA" },
    { id: "simple", label: "Simple", sub: "<15 min · generalised · once", x: 175, y: 335, w: 220, h: 82, color: "#34D399" },
    { id: "complex", label: "Complex", sub: ">15 min · focal · recurrent", x: 445, y: 335, w: 230, h: 84, color: "#FB923C" },
    { id: "management", label: "Acute management", sub: "recovery position · antipyretic", x: 720, y: 335, w: 230, h: 84, color: "#FBBF24" },
    { id: "counselling", label: "Counselling", sub: "recurrence 30% · epilepsy 1-2%", x: 720, y: 145, w: 230, h: 84, color: "#F87171" },
  ],
  edges: [
    { from: "age", to: "mechanism" },
    { from: "age", to: "simple" },
    { from: "age", to: "complex" },
    { from: "simple", to: "management" },
    { from: "complex", to: "management" },
    { from: "management", to: "counselling" },
    { from: "mechanism", to: "counselling", dashed: true },
  ],
  stages: [
    {
      id: "definition",
      label: "1 · Definition and exclusion",
      description:
        "A febrile seizure is a seizure with fever (temperature usually above 38 °C) in a child aged 6 months to 5 years, without evidence of intracranial infection, metabolic disturbance or a previous afebrile seizure. Meningitis must be excluded by clinical assessment, and by lumbar puncture if there are meningeal signs, altered consciousness or in the very young infant.",
      highlight: ["age", "mechanism"],
    },
    {
      id: "classification",
      label: "2 · Simple versus complex",
      description:
        "Simple: generalised, lasts under 15 minutes and occurs at most once in 24 hours. Complex: focal, longer than 15 minutes, or repeated within 24 hours — these need closer evaluation and an EEG. Febrile status epilepticus is a seizure over 30 minutes and requires immediate benzodiazepines.",
      highlight: ["simple", "complex"],
    },
    {
      id: "advice",
      label: "3 · Management and counselling",
      description:
        "Place the child in the recovery position, do not restrain or insert anything in the mouth, give an antipyretic for comfort (it does not prevent recurrence), and treat the febrile illness. Continuous prophylactic anticonvulsants are not indicated for simple febrile seizures. Recurrence occurs in about 30% (higher with early age of onset and family history), and later epilepsy risk is about 1-2%, rising with complex features.",
      highlight: ["management", "counselling"],
    },
  ],
  parts: [
    {
      id: "simple",
      name: "Simple febrile seizure",
      role: "A generalised seizure lasting under 15 minutes, occurring once in 24 hours, in a neurologically normal child with fever.",
      clinical: "No investigation is routinely needed if the child returns to baseline; look for the source of fever. Antipyretics do not prevent recurrence.",
      highYield: "Simple febrile seizures do not require long-term anticonvulsants and do not cause brain damage.",
      exam: "A child has a 5-minute generalised seizure with fever and recovers fully. What investigation is needed?",
    },
    {
      id: "complex",
      name: "Complex febrile seizure",
      role: "Focal onset, duration over 15 minutes or recurrence within 24 hours suggests a lower seizure threshold or an underlying structural or metabolic cause.",
      clinical: "Warrants neurological examination, EEG and consideration of neuroimaging; exclude meningitis, encephalitis and electrolyte disturbance.",
      highYield: "Complex features raise the risk of later epilepsy to roughly 4-6%, versus 1-2% with simple seizures.",
      exam: "Which features make a febrile seizure complex?",
    },
    {
      id: "counselling",
      name: "Parental counselling",
      role: "Explains the benign nature of simple febrile seizures and prevents over-treatment and injury during future events.",
      clinical: "Teach the recovery position, when to call for help (over 5 minutes, breathing difficulty, no recovery), that the child need not be kept indoors or away from school, and that antipyretics are for comfort only.",
      highYield: "Recurrence risk is about 30%; the risk of epilepsy after a simple febrile seizure is only slightly above the population baseline.",
      exam: "What advice do you give parents after a first simple febrile seizure?",
    },
  ],
  quiz: [
    { question: "What age range defines febrile seizures?", answer: "6 months to 5 years." },
    { question: "Which features define a complex febrile seizure?", answer: "Focal onset, duration over 15 minutes, or recurrence within 24 hours.", nodeId: "complex" },
    { question: "What is the recurrence risk after a first febrile seizure?", answer: "About 30%." },
  ],
};

// ── Obstetrics: maternal physiology, labour, cervix cancer, infertility ──

const MATERNAL_PHYS: DiagramSpec = {
  id: "maternal-physiology",
  title: "Maternal-Fetal Physiology",
  subtitle: "What changes and what it explains",
  kind: "mechanism",
  visualizationType: "physiology-simulation",
  summary:
    "Diagram of the maternal adaptations of pregnancy: plasma volume and red cell mass, cardiac output and the fall in peripheral resistance, uteroplacental blood flow, the 50% rise in glomerular filtration, the respiratory changes of increased tidal volume with reduced functional residual capacity, and the hypercoagulable state.",
  caption: "Schematic of maternal cardiovascular, renal, respiratory and haematological adaptation.",
  objectives: [
    "Quantify the main maternal adaptations and when they occur.",
    "Explain dilutional anaemia and the fall in blood pressure in mid-pregnancy.",
    "Link the hypercoagulable state and reduced FRC to clinical risk.",
  ],
  nodes: [
    { id: "volume", label: "Blood volume", sub: "plasma +45% · RBC +25%", x: 165, y: 145, w: 240, h: 84, color: "#F87171" },
    { id: "cardiac", label: "Cardiac output", sub: "+30-50% · SVR falls", x: 445, y: 145, w: 230, h: 82, color: "#FB923C" },
    { id: "uterine", label: "Uteroplacental flow", sub: "~600 mL/min at term", x: 715, y: 145, w: 230, h: 82, color: "#38BDF8" },
    { id: "renal", label: "Renal adaptation", sub: "GFR +50% · creatinine falls", x: 165, y: 335, w: 230, h: 84, color: "#34D399" },
    { id: "respiratory", label: "Respiratory", sub: "TV up · FRC -20%", x: 445, y: 335, w: 230, h: 82, color: "#A78BFA" },
    { id: "coagulation", label: "Coagulation", sub: "fibrinogen up · VTE risk ×5", x: 715, y: 335, w: 230, h: 82, color: "#FBBF24" },
  ],
  edges: [
    { from: "volume", to: "cardiac" },
    { from: "cardiac", to: "uterine" },
    { from: "volume", to: "renal" },
    { from: "uterine", to: "respiratory", dashed: true },
    { from: "volume", to: "coagulation", dashed: true },
  ],
  stages: [
    {
      id: "cardiovascular",
      label: "1 · Volume and circulation",
      description:
        "Plasma volume rises by 45% from 6 weeks and peaks at 32-34 weeks; red cell mass rises only 20-25%, producing physiological (dilutional) anaemia with a normal MCV. Cardiac output rises 30-50% by increased stroke volume and heart rate, while systemic vascular resistance falls, so blood pressure is lowest in mid-pregnancy. The uterus and placenta receive about 600-800 mL/min at term.",
      highlight: ["volume", "cardiac", "uterine"],
    },
    {
      id: "renal-resp",
      label: "2 · Renal and respiratory changes",
      description:
        "Glomerular filtration rises 50%, so creatinine and urea fall to about 45 and 15 mg/dL; mild glycosuria and proteinuria can be physiological. Tidal volume rises 40% with unchanged respiratory rate, giving a chronic respiratory alkalosis with compensatory renal bicarbonate loss. Functional residual capacity falls 20% and oxygen consumption rises, so desaturation during apnoea is rapid.",
      highlight: ["renal", "respiratory"],
    },
    {
      id: "clinical",
      label: "3 · Clinical consequences",
      description:
        "Aortocaval compression after 20 weeks drops venous return when supine — the supine hypotension syndrome, corrected by left lateral tilt. Pregnancy is hypercoagulable (fibrinogen, factors VII, VIII, X, reduced protein S), giving a five-fold venous thromboembolism risk. Plasma protein binding falls and hepatic clearance and renal excretion rise, so drug doses often need adjustment.",
      highlight: ["coagulation", "cardiac"],
    },
  ],
  parts: [
    {
      id: "volume",
      name: "Plasma volume expansion",
      role: "Expands circulating volume to perfuse the uteroplacental bed and buffer blood loss at delivery.",
      clinical: "Haemoglobin falls to 10-11 g/dL with a normal MCV — physiological anaemia of pregnancy. A haemoglobin below 10 g/dL needs iron studies rather than assumption.",
      highYield: "Plasma volume rises more than red cell mass, so haemoglobin and haematocrit fall while total body iron requirement rises to about 1000 mg.",
      exam: "Why is a haemoglobin of 10.5 g/dL physiological at 30 weeks?",
    },
    {
      id: "renal",
      name: "Renal adaptation",
      role: "Increased renal plasma flow and glomerular filtration clear the added metabolic load of the fetus.",
      clinical: "Creatinine 0.4-0.6 mg/dL and urea 8-10 mg/dL at term; values normal outside pregnancy may be renal impairment in pregnancy. Dilatation of the ureters from progesterone and compression predisposes to pyelonephritis.",
      highYield: "A creatinine of 0.9 mg/dL in pregnancy is abnormal — the upper limit is about 0.8.",
      exam: "What creatinine is normal at term in pregnancy?",
    },
    {
      id: "coagulation",
      name: "Hypercoagulable state",
      role: "Rising fibrinogen and clotting factors with falling anticoagulant proteins prepare for haemostasis at delivery.",
      clinical: "Five-fold rise in venous thromboembolism, highest postpartum; prophylaxis with low molecular weight heparin for prior VTE, thrombophilia or after caesarean with additional risk factors.",
      highYield: "Pregnancy is a hypercoagulable state: fibrinogen rises to 400-600 mg/dL and D-dimer is normally elevated.",
      exam: "Why is D-dimer unhelpful in suspected pulmonary embolism in pregnancy?",
    },
  ],
  quiz: [
    { question: "Why does haemoglobin fall in pregnancy?", answer: "Plasma volume rises more than red cell mass, producing dilutional anaemia.", nodeId: "volume" },
    { question: "What happens to functional residual capacity?", answer: "It falls by about 20% while tidal volume rises." },
    { question: "What is the supine hypotension syndrome and how is it corrected?", answer: "Aortocaval compression after 20 weeks, corrected by left lateral tilt." },
  ],
};

const ABNORMAL_LABOUR: DiagramSpec = {
  id: "abnormal-labour",
  title: "Abnormal Labour & Dystocia",
  subtitle: "Powers · passenger · passage",
  kind: "pathway",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of dystocia by the three Ps: uterine inertia, fetal malposition and macrosomia, and pelvic or soft-tissue obstruction, progressing to obstructed labour with Bandl's ring and rupture, the HELPERR sequence for shoulder dystocia, and operative delivery.",
  caption: "Schematic of the causes and escalation of obstructed labour.",
  objectives: [
    "Classify dystocia using the three Ps.",
    "Recognise the signs of obstructed labour and its complications.",
    "Recall the HELPERR manoeuvres for shoulder dystocia.",
  ],
  nodes: [
    { id: "powers", label: "Powers", sub: "hypotonic · hypertonic inertia", x: 165, y: 145, w: 220, h: 82, color: "#38BDF8" },
    { id: "passenger", label: "Passenger", sub: "OP position · macrosomia", x: 435, y: 145, w: 220, h: 82, color: "#FBBF24" },
    { id: "passage", label: "Passage", sub: "contracted pelvis · fibroid", x: 705, y: 145, w: 220, h: 82, color: "#A78BFA" },
    { id: "obstructed", label: "Obstructed labour", sub: "Bandl's ring · rupture", x: 165, y: 335, w: 230, h: 84, color: "#F87171" },
    { id: "shoulder", label: "Shoulder dystocia", sub: "HELPERR · McRoberts", x: 435, y: 335, w: 230, h: 84, color: "#FB923C" },
    { id: "operative", label: "Operative delivery", sub: "ventouse · forceps · caesarean", x: 705, y: 335, w: 240, h: 84, color: "#34D399" },
  ],
  edges: [
    { from: "powers", to: "obstructed" },
    { from: "passenger", to: "obstructed" },
    { from: "passage", to: "obstructed" },
    { from: "obstructed", to: "shoulder" },
    { from: "obstructed", to: "operative" },
    { from: "shoulder", to: "operative", dashed: true },
  ],
  stages: [
    {
      id: "three-ps",
      label: "1 · The three Ps",
      description:
        "Powers: hypotonic inertia gives weak, infrequent contractions with slow dilatation; hypertonic inertia gives painful, frequent contractions with poor progress and fetal distress. Passenger: occipitoposterior position, brow or face presentation, macrosomia and hydrocephalus. Passage: a contracted pelvis (android, anthropoid), cervical dystocia, fibroids or a full bladder.",
      highlight: ["powers", "passenger", "passage"],
    },
    {
      id: "obstruction",
      label: "2 · Obstructed labour",
      description:
        "A Bandl's ring (a visible retraction ring between upper and lower segments), continuous pain, maternal tachycardia and dehydration, and a fetal heart rate that becomes abnormal. Unrelieved, it progresses to uterine rupture, vesicovaginal fistula from prolonged pressure necrosis, and fetal death. Management is resuscitation and caesarean section, never oxytocin.",
      highlight: ["obstructed"],
    },
    {
      id: "shoulder-dystocia",
      label: "3 · Shoulder dystocia and operative delivery",
      description:
        "Shoulder dystocia: the head delivers but the anterior shoulder impacts. Call for help, McRoberts' position with suprapubic pressure (HELPERR), then internal rotation of the shoulders, delivery of the posterior arm and, last, the Zavanelli manoeuvre or cleidotomy. Never apply fundal pressure. Operative vaginal delivery needs a fully dilated cervix, engaged head, empty bladder and no cephalopelvic disproportion.",
      highlight: ["shoulder", "operative"],
    },
  ],
  parts: [
    {
      id: "obstructed",
      name: "Obstructed labour",
      role: "Mechanical obstruction prevents descent despite adequate contractions, causing sustained pressure on the lower segment and bladder base.",
      clinical: "Bandl's ring, maternal exhaustion and fever, oliguria, caput succedaneum and moulding. Deliver by caesarean after resuscitation; oxytocin is contraindicated.",
      highYield: "Oxytocin in obstructed labour causes uterine rupture — the treatment is caesarean section.",
      exam: "What is Bandl's ring and what does it signify?",
    },
    {
      id: "shoulder",
      name: "Shoulder dystocia",
      role: "Impaction of the anterior shoulder behind the symphysis pubis after delivery of the head, from macrosomia, diabetes or a narrow pelvis.",
      clinical: "The 'turtle sign' with failure of restitution. McRoberts' position plus suprapubic pressure resolves most; then rotational manoeuvres and posterior arm delivery. Anticipate brachial plexus injury and hypoxic injury.",
      highYield: "Fundal pressure is contraindicated in shoulder dystocia — it worsens impaction and causes uterine rupture.",
      exam: "List the HELPERR manoeuvres in order.",
    },
    {
      id: "powers",
      name: "Uterine inertia",
      role: "Ineffective myometrial contraction slows cervical dilatation below the expected 1 cm/hour in the active phase.",
      clinical: "Assess with a partograph; correct dehydration and give amniotomy plus oxytocin for hypotonic inertia only after excluding obstruction. Hypertonic inertia is treated with analgesia and tocolysis.",
      highYield: "Active-phase arrest is dilatation slower than 1 cm/hour or no change over 2 hours with adequate contractions.",
      exam: "How do you distinguish hypotonic from hypertonic uterine inertia?",
    },
  ],
  quiz: [
    { question: "What is the first manoeuvre in shoulder dystocia?", answer: "McRoberts' position with suprapubic pressure.", nodeId: "shoulder" },
    { question: "What does a Bandl's ring indicate?", answer: "Obstructed labour with impending uterine rupture.", nodeId: "obstructed" },
    { question: "Which drug is contraindicated in obstructed labour?", answer: "Oxytocin — it may cause uterine rupture." },
  ],
};

const CA_CERVIX: DiagramSpec = {
  id: "ca-cervix",
  title: "Carcinoma Cervix — HPV to Staging",
  subtitle: "Transformation zone · FIGO · treatment",
  kind: "pathway",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of cervical carcinogenesis from high-risk HPV 16 and 18 infection of the transformation zone through CIN grades to invasive squamous carcinoma, with screening by cytology, HPV testing and VIA, FIGO staging and the choice between surgery and chemoradiation.",
  caption: "Schematic of cervical cancer pathogenesis, screening, staging and treatment.",
  objectives: [
    "Explain why the transformation zone is the site of origin.",
    "Sequence screening options and their role in prevention.",
    "Choose treatment by stage, including fertility-sparing options.",
  ],
  nodes: [
    { id: "hpv", label: "HPV 16 / 18", sub: "E6 and E7 · p53 and Rb", x: 165, y: 145, w: 230, h: 84, color: "#F87171" },
    { id: "tz", label: "Transformation zone", sub: "squamocolumnar junction", x: 440, y: 145, w: 230, h: 84, color: "#38BDF8" },
    { id: "cin", label: "CIN 1 → CIN 3", sub: "dysplasia · HSIL", x: 715, y: 145, w: 210, h: 82, color: "#FBBF24" },
    { id: "screening", label: "Screening", sub: "Pap · HPV · VIA", x: 165, y: 335, w: 210, h: 82, color: "#34D399" },
    { id: "stage", label: "FIGO stage", sub: "I cervix · II vagina · III wall", x: 430, y: 335, w: 240, h: 84, color: "#A78BFA" },
    { id: "treatment", label: "Treatment", sub: "surgery vs chemoradiation", x: 710, y: 335, w: 230, h: 84, color: "#FB923C" },
  ],
  edges: [
    { from: "hpv", to: "tz" },
    { from: "tz", to: "cin" },
    { from: "cin", to: "stage" },
    { from: "screening", to: "cin", dashed: true, label: "detects" },
    { from: "stage", to: "treatment" },
  ],
  stages: [
    {
      id: "pathogenesis",
      label: "1 · HPV and the transformation zone",
      description:
        "High-risk HPV 16 and 18 integrate into host DNA; E6 degrades p53 and E7 inactivates Rb, removing cell-cycle checkpoints. The squamocolumnar junction migrates with oestrogen, and the active transformation zone is where metaplastic epithelium is most vulnerable. Persistence over years gives CIN 1 (low grade) then CIN 2-3 (high grade) before invasion; most HPV infections clear spontaneously.",
      highlight: ["hpv", "tz", "cin"],
    },
    {
      id: "screening",
      label: "2 · Screening and prevention",
      description:
        "Cytology from age 21-25 every 3 years, HPV testing every 5 years from 30 (primary HPV screening is more sensitive), or visual inspection with acetic acid where cytology is unavailable. Quadrivalent and nonavalent HPV vaccines prevent infection with the commonest oncogenic types when given before exposure. CIN 2-3 is treated by large loop excision of the transformation zone.",
      highlight: ["screening"],
    },
    {
      id: "staging",
      label: "3 · Stage and treatment",
      description:
        "FIGO: I confined to cervix (IA microscopic, IB clinically visible), II beyond cervix but not to pelvic wall or lower third of vagina, III to pelvic wall or lower third of vagina or hydronephrosis, IV bladder or rectal mucosa or distant spread. IA1 needs cone biopsy or simple hysterectomy; IB1-IIA radical hysterectomy with pelvic node dissection (fertility-sparing trachelectomy in selected IB1); IIB and above chemoradiation with cisplatin.",
      highlight: ["stage", "treatment"],
    },
  ],
  parts: [
    {
      id: "hpv",
      name: "HPV oncoproteins",
      role: "E6 and E7 inactivate the tumour suppressors p53 and retinoblastoma protein, driving uncontrolled proliferation.",
      clinical: "HPV 16 and 18 cause about 70% of cervical cancers; types 6 and 11 cause anogenital warts. Co-factors include smoking, immunosuppression, multiparity and long-term oral contraceptives.",
      highYield: "HPV 16 is the commonest oncogenic type; E6 targets p53 and E7 targets Rb.",
      exam: "Which viral proteins drive cervical carcinogenesis?",
    },
    {
      id: "tz",
      name: "Transformation zone",
      role: "The squamocolumnar junction where metaplastic squamous epithelium replaces columnar epithelium under oestrogenic drive — the site where HPV initiates cancer.",
      clinical: "The junction migrates with age and parity, so the transformation zone is on the ectocervix in young women and recedes into the canal after menopause. Colposcopy targets it after an abnormal smear.",
      highYield: "Nearly all cervical cancers arise at the transformation zone, not in the native squamous or columnar epithelium.",
      exam: "Why does cervical cancer arise at the squamocolumnar junction?",
    },
    {
      id: "screening",
      name: "Screening tests",
      role: "Detects pre-invasive disease in the transformation zone so it can be treated before invasion.",
      clinical: "Pap smear sensitivity about 55-60%, HPV testing about 95% with lower specificity. Any abnormal result needs colposcopy and directed biopsy; VIA is used in low-resource settings.",
      highYield: "HPV testing has higher sensitivity but lower specificity than cytology; screen from 30 years every 5 years.",
      exam: "Why is HPV testing preferred to cytology for primary screening?",
    },
    {
      id: "stage",
      name: "FIGO staging",
      role: "Clinical staging determines whether surgery or chemoradiation is appropriate.",
      clinical: "Stage IB1 (up to 2 cm) may be treated by radical hysterectomy or trachelectomy; stage IIB with parametrial involvement is treated by chemoradiation because surgery cannot clear the parametrium.",
      highYield: "Stage IIB and above is treated with concurrent cisplatin chemoradiation, not radical surgery.",
      exam: "A 2 cm cervical tumour with no parametrial involvement. Stage and treatment?",
    },
  ],
  quiz: [
    { question: "Which HPV proteins inactivate p53 and Rb?", answer: "E6 inactivates p53 and E7 inactivates Rb.", nodeId: "hpv" },
    { question: "Which zone of the cervix gives rise to squamous carcinoma?", answer: "The transformation zone at the squamocolumnar junction.", nodeId: "tz" },
    { question: "What is the treatment for stage IIB cervical cancer?", answer: "Concurrent chemoradiation with cisplatin." },
  ],
};

const INFERTILITY: DiagramSpec = {
  id: "infertility",
  title: "Infertility — Causes, Workup and Treatment",
  subtitle: "Ovulatory · tubal · male factor",
  kind: "pathway",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of the infertility workup organised by the three main causes — ovulatory dysfunction, tubal and pelvic disease and male factor — with the investigations (semen analysis, ovulation assessment, hysterosalpingography, early follicular FSH and AMH) and the treatment ladder from ovulation induction to intrauterine insemination and IVF or ICSI.",
  caption: "Schematic of infertility causes, investigations and assisted reproduction.",
  objectives: [
    "Define infertility and list its causes in order of frequency.",
    "Select first-line investigations for each partner.",
    "Match the cause to the treatment, including when ICSI is required.",
  ],
  nodes: [
    { id: "ovulatory", label: "Ovulatory", sub: "PCOS · thyroid · prolactin", x: 160, y: 145, w: 230, h: 82, color: "#FBBF24" },
    { id: "tubal", label: "Tubal & pelvic", sub: "PID · endometriosis", x: 430, y: 145, w: 220, h: 80, color: "#38BDF8" },
    { id: "male", label: "Male factor", sub: "count · motility · morphology", x: 690, y: 145, w: 220, h: 82, color: "#A78BFA" },
    { id: "workup", label: "Workup", sub: "semen · HSG · day 2 FSH", x: 160, y: 335, w: 230, h: 84, color: "#34D399" },
    { id: "induction", label: "Ovulation induction", sub: "letrozole · clomiphene", x: 430, y: 335, w: 220, h: 84, color: "#FB923C" },
    { id: "art", label: "IUI → IVF / ICSI", sub: "tubal block · severe male", x: 690, y: 335, w: 230, h: 84, color: "#F87171" },
  ],
  edges: [
    { from: "ovulatory", to: "workup" },
    { from: "tubal", to: "workup" },
    { from: "male", to: "workup" },
    { from: "workup", to: "induction" },
    { from: "induction", to: "art" },
    { from: "tubal", to: "art", dashed: true },
    { from: "male", to: "art", dashed: true },
  ],
  stages: [
    {
      id: "causes",
      label: "1 · Causes",
      description:
        "Infertility is failure to conceive after 12 months of regular unprotected intercourse. Ovulatory dysfunction accounts for about a quarter (PCOS, hyperprolactinaemia, thyroid disease, premature ovarian insufficiency), tubal and pelvic disease for another quarter (previous pelvic infection, endometriosis, adhesions), male factor for 25-30%, and up to a fifth is unexplained.",
      highlight: ["ovulatory", "tubal", "male"],
    },
    {
      id: "investigation",
      label: "2 · Investigation",
      description:
        "Semen analysis is the first test and must be repeated after 3 months if abnormal. Document ovulation with a mid-luteal progesterone or a cycle diary; tubal patency by hysterosalpingography or laparoscopy with dye. Day 2-5 FSH and AMH assess ovarian reserve; screen for thyroid disease and hyperprolactinaemia. Laparoscopy is reserved for suspected endometriosis or unexplained failure.",
      highlight: ["workup"],
    },
    {
      id: "treatment",
      label: "3 · Treatment ladder",
      description:
        "Correct the cause: weight loss in PCOS, dopamine agonist for prolactinoma, thyroid replacement. Ovulation induction with letrozole (now first-line in PCOS) or clomiphene, with metformin added in insulin-resistant PCOS. Intrauterine insemination for mild male factor or unexplained infertility. IVF for tubal disease, endometriosis and failed lesser treatments; ICSI for severe male factor. Surgery (adhesiolysis, excision of endometriosis, myomectomy) where anatomy is the problem.",
      highlight: ["induction", "art"],
    },
  ],
  parts: [
    {
      id: "ovulatory",
      name: "Ovulatory dysfunction",
      role: "Absent or irregular ovulation reduces the number of oocytes available for fertilisation.",
      clinical: "Oligomenorrhoea with hirsutism suggests PCOS; galactorrhoea suggests hyperprolactinaemia; hot flushes with high FSH suggest premature ovarian insufficiency.",
      highYield: "Letrozole, not clomiphene, is first-line for ovulation induction in PCOS and gives higher live birth rates.",
      exam: "A woman with PCOS and a BMI of 34 wants to conceive. First step?",
    },
    {
      id: "workup",
      name: "Infertility workup",
      role: "Establishes whether ovulation occurs, whether the tubes are patent and whether sperm are adequate before treatment is chosen.",
      clinical: "Semen analysis first; mid-luteal progesterone or a cycle diary for ovulation; hysterosalpingography for tubal patency; day 2-5 FSH and AMH for reserve; thyroid function and prolactin. Laparoscopy is reserved for suspected endometriosis.",
      highYield: "Semen analysis is the first investigation in every couple, because male factor is present in nearly half.",
      exam: "Which single test should be ordered first in the infertile couple?",
    },
    {
      id: "induction",
      name: "Ovulation induction",
      role: "Restores regular ovulation in anovulatory women, the commonest reversible cause of infertility.",
      clinical: "Letrozole is first-line in PCOS (higher live birth rate than clomiphene); clomiphene is an alternative, with metformin added in insulin resistance. Dopamine agonists shrink prolactinomas and levothyroxine corrects hypothyroidism.",
      highYield: "Weight loss of 5-10% can restore ovulation in obese PCOS before any drug is started.",
      exam: "A woman with PCOS and BMI 36 wants to conceive. What is the first step?",
    },
    {
      id: "male",
      name: "Male factor infertility",
      role: "Reduced sperm count, motility or normal morphology limits fertilisation; azoospermia may be obstructive or non-obstructive.",
      clinical: "WHO 2021 reference limits: volume 1.4 mL, concentration 16 million/mL, total motility 42%, normal forms 4%. Varicocele, hypogonadism, obstruction and genetic causes need evaluation.",
      highYield: "A normal semen analysis needs 3 months to reflect a change, because spermatogenesis takes about 74 days.",
      exam: "What are the WHO lower reference limits for sperm concentration and motility?",
    },
    {
      id: "art",
      name: "IVF and ICSI",
      role: "Controlled ovarian stimulation with oocyte retrieval, fertilisation in vitro and embryo transfer bypasses tubal disease and severe male factor.",
      clinical: "ICSI injects a single sperm into the oocyte, indicated for severe oligospermia, prior failed fertilisation or surgically retrieved sperm. Risks: ovarian hyperstimulation syndrome, multiple pregnancy.",
      highYield: "Tubal blockage is an indication for IVF; severe male factor is an indication for ICSI.",
      exam: "When is ICSI preferred to conventional IVF?",
    },
  ],
  quiz: [
    { question: "Which investigation is done first in the infertile couple?", answer: "Semen analysis.", nodeId: "workup" },
    { question: "Which drug is first-line for ovulation induction in PCOS?", answer: "Letrozole.", nodeId: "induction" },
    { question: "Which cause of infertility is treated by IVF rather than ovulation induction?", answer: "Bilateral tubal blockage.", nodeId: "art" },
  ],
};

// ── Orthopaedics: spine trauma, bone tumours ────────────────

const SPINE_INJURIES: DiagramSpec = {
  id: "spine-injuries",
  title: "Spine Injuries — Clearance and Cord Syndromes",
  subtitle: "Mechanism · stability · neurology",
  kind: "procedure",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of spinal injury assessment: mechanism and the three-column stability concept, cervical spine clearance with in-line immobilisation, the cord syndromes (anterior, central, Brown-Séquard, posterior), neurogenic versus spinal shock, and the timing of imaging and decompression.",
  caption: "Schematic of spinal trauma assessment and cord syndromes.",
  objectives: [
    "Describe cervical spine clearance in an alert versus an obtunded patient.",
    "Distinguish the cord syndromes by their deficit pattern.",
    "Differentiate neurogenic from spinal shock and manage each.",
  ],
  nodes: [
    { id: "mechanism", label: "Mechanism", sub: "flexion · burst · distraction", x: 165, y: 145, w: 230, h: 82, color: "#F87171" },
    { id: "clearance", label: "C-spine clearance", sub: "NEXUS · in-line immobilisation", x: 440, y: 145, w: 240, h: 84, color: "#38BDF8" },
    { id: "cord", label: "Cord syndromes", sub: "anterior · central · Brown-Séquard", x: 720, y: 145, w: 240, h: 84, color: "#A78BFA" },
    { id: "shock", label: "Neurogenic shock", sub: "bradycardia + hypotension", x: 165, y: 335, w: 240, h: 84, color: "#FBBF24" },
    { id: "imaging", label: "Imaging", sub: "CT first · MRI for cord", x: 445, y: 335, w: 230, h: 82, color: "#34D399" },
    { id: "decompress", label: "Decompression", sub: "early surgery · steroids no", x: 715, y: 335, w: 230, h: 84, color: "#FB923C" },
  ],
  edges: [
    { from: "mechanism", to: "clearance" },
    { from: "clearance", to: "cord" },
    { from: "cord", to: "shock" },
    { from: "clearance", to: "imaging" },
    { from: "imaging", to: "decompress" },
  ],
  stages: [
    {
      id: "assessment",
      label: "1 · Mechanism and clearance",
      description:
        "Assume instability until excluded. Clear the cervical spine clinically in an alert, sober patient without distracting injury who has no midline tenderness, no neurological deficit, can rotate the neck 45 degrees each way, and has a normal CT if imaging is done. NEXUS and the Canadian C-spine rule identify low-risk patients. An obtunded patient needs a CT, with MRI if there is a neurological deficit or the CT is equivocal.",
      highlight: ["mechanism", "clearance"],
    },
    {
      id: "syndromes",
      label: "2 · Cord syndromes",
      description:
        "Anterior cord syndrome: loss of motor power and pain and temperature with preserved proprioception (anterior spinal artery). Central cord: arm weakness greater than leg, often with hyperextension in a stenotic canal. Brown-Séquard: ipsilateral motor and proprioceptive loss with contralateral pain and temperature loss. Posterior cord: loss of vibration and proprioception with preserved motor.",
      highlight: ["cord"],
    },
    {
      id: "management",
      label: "3 · Shock and definitive care",
      description:
        "Neurogenic shock is hypotension with bradycardia from loss of sympathetic tone above T6 — treat with fluids and vasopressors, and atropine for bradycardia. Spinal shock is the transient loss of reflexes and flaccidity below the lesion. High-dose methylprednisolone is not recommended. Early decompression within 24 hours improves neurological outcome in incomplete cervical injury.",
      highlight: ["shock", "decompress"],
    },
  ],
  parts: [
    {
      id: "shock",
      name: "Neurogenic shock",
      role: "Interruption of sympathetic outflow above T6 removes vasoconstrictor tone and cardiac acceleration.",
      clinical: "Hypotension with bradycardia and warm peripheries — unlike haemorrhagic shock, which gives tachycardia and cold peripheries. Treat with fluids, noradrenaline and atropine.",
      highYield: "Neurogenic shock = hypotension + bradycardia; haemorrhagic shock = hypotension + tachycardia.",
      exam: "A tetraplegic patient is hypotensive at 80/50 with a pulse of 48. Diagnosis?",
    },
    {
      id: "cord",
      name: "Cord syndromes",
      role: "The pattern of sparing localises the injury within the cord's transverse cross-section.",
      clinical: "Anterior cord syndrome has the worst prognosis; central cord often improves in the legs first. Sacral sparing indicates an incomplete lesion and a better prognosis.",
      highYield: "Central cord syndrome is the commonest incomplete cord syndrome, typically after hyperextension in an elderly stenotic spine.",
      exam: "Arm weakness greater than leg weakness after a fall. Which syndrome?",
    },
    {
      id: "clearance",
      name: "Cervical spine clearance",
      role: "Clinical rules identify patients who can be safely mobilised without imaging, avoiding unnecessary radiation and collar complications.",
      clinical: "NEXUS: no midline tenderness, no neurological deficit, normal alertness, no intoxication, no distracting injury. Canadian rule adds age and mechanism. Remove the collar only after clearance; prolonged collars cause pressure sores.",
      highYield: "An alert, sober, neurologically intact patient without midline tenderness can be cleared clinically without imaging.",
      exam: "What are the NEXUS low-risk criteria?",
    },
  ],
  quiz: [
    { question: "Which cord syndrome spares proprioception but loses pain and temperature?", answer: "Anterior cord syndrome.", nodeId: "cord" },
    { question: "How does neurogenic shock differ from haemorrhagic shock?", answer: "Neurogenic shock has bradycardia with hypotension; haemorrhagic shock has tachycardia.", nodeId: "shock" },
    { question: "Is high-dose methylprednisolone recommended in acute spinal cord injury?", answer: "No — the evidence does not support it." },
  ],
};

const BONE_TUMOURS: DiagramSpec = {
  id: "bone-tumours",
  title: "Bone Tumours — Age, Site and Radiographic Pattern",
  subtitle: "Epiphysis · metaphysis · diaphysis",
  kind: "pathway",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram matching bone tumours to age and skeletal site: giant cell tumour in the epiphysis, osteosarcoma and osteochondroma in the metaphysis, Ewing sarcoma and lymphoma in the diaphysis, myeloma and metastases in the axial skeleton, with the radiographic patterns and the biopsy principle.",
  caption: "Schematic classification of bone tumours by age and site.",
  objectives: [
    "Place the common bone tumours by age and skeletal site.",
    "Describe the characteristic radiographic pattern of each.",
    "State the principles of biopsy and referral for suspected sarcoma.",
  ],
  nodes: [
    { id: "epiphysis", label: "Epiphysis", sub: "giant cell tumour", x: 160, y: 145, w: 210, h: 82, color: "#FBBF24" },
    { id: "metaphysis", label: "Metaphysis", sub: "osteosarcoma · osteochondroma", x: 415, y: 145, w: 240, h: 84, color: "#F87171" },
    { id: "diaphysis", label: "Diaphysis", sub: "Ewing sarcoma · lymphoma", x: 690, y: 145, w: 230, h: 84, color: "#38BDF8" },
    { id: "axial", label: "Axial skeleton", sub: "myeloma · metastases", x: 160, y: 335, w: 230, h: 82, color: "#A78BFA" },
    { id: "pattern", label: "Radiographic pattern", sub: "sunburst · onion skin · soap bubble", x: 425, y: 335, w: 260, h: 84, color: "#34D399" },
    { id: "biopsy", label: "Biopsy principle", sub: "refer to sarcoma centre first", x: 715, y: 335, w: 230, h: 84, color: "#FB923C" },
  ],
  edges: [
    { from: "epiphysis", to: "pattern" },
    { from: "metaphysis", to: "pattern" },
    { from: "diaphysis", to: "pattern" },
    { from: "axial", to: "pattern" },
    { from: "pattern", to: "biopsy" },
  ],
  stages: [
    {
      id: "age-site",
      label: "1 · Age and site",
      description:
        "First decade: Ewing sarcoma and osteochondroma. Second decade: osteosarcoma (around the knee) and Ewing sarcoma (diaphysis of long bones, pelvis). Third to fourth decade: giant cell tumour, characteristically epiphyseal and extending to the subarticular bone. Over 40: myeloma and metastatic disease in the axial skeleton. A bone tumour in the epiphysis is a giant cell tumour until proven otherwise.",
      highlight: ["epiphysis", "metaphysis", "diaphysis", "axial"],
    },
    {
      id: "imaging",
      label: "2 · Radiographic pattern",
      description:
        "Osteosarcoma shows a destructive metaphyseal lesion with periosteal new bone — the sunburst appearance and Codman's triangle. Ewing sarcoma gives a permeative diaphyseal lesion with onion-skin periosteal reaction and a large soft-tissue mass. Giant cell tumour is an expansile, lytic 'soap bubble' lesion reaching the subarticular plate. Osteochondroma is a bony exostosis continuous with the cortex.",
      highlight: ["pattern"],
    },
    {
      id: "management",
      label: "3 · Biopsy and referral",
      description:
        "Refer any suspected sarcoma to a specialist centre before biopsy, because an ill-placed biopsy contaminates compartments and may necessitate amputation. Staging includes MRI of the whole bone, CT chest and bone scan or PET. Treatment is neoadjuvant chemotherapy then limb-salvage resection with wide margins; Ewing sarcoma is chemosensitive and treated with chemotherapy plus local control.",
      highlight: ["biopsy"],
    },
  ],
  parts: [
    {
      id: "metaphysis",
      name: "Osteosarcoma",
      role: "A malignant tumour of osteoid-producing cells arising in the metaphysis of a growing long bone, most often around the knee.",
      clinical: "Adolescent with deep bone pain and a swelling; radiograph shows a destructive lesion with sunburst periosteal reaction and Codman's triangle. Metastasises to the lungs.",
      highYield: "Osteosarcoma peaks in the second decade and metastasises haematogenously to the lung; Paget's disease is the risk factor in the elderly.",
      exam: "What does Codman's triangle represent?",
    },
    {
      id: "epiphysis",
      name: "Giant cell tumour",
      role: "A locally aggressive tumour of multinucleated osteoclast-like giant cells occurring after epiphyseal closure.",
      clinical: "20-40 years, epiphysial, expansile lytic 'soap bubble' lesion around the knee or distal radius. Treated by curettage with bone grafting or cement, with a high local recurrence rate.",
      highYield: "Giant cell tumour is the classic epiphyseal lesion in a skeletally mature patient; it recurs locally but rarely metastasises.",
      exam: "Which bone tumour classically arises in the epiphysis?",
    },
    {
      id: "biopsy",
      name: "Biopsy principle",
      role: "Histology provides the diagnosis, but the biopsy track must lie within the compartment that will be resected.",
      clinical: "Refer to a specialist sarcoma centre before biopsy. An ill-placed biopsy contaminates a second compartment and can convert a limb-salvage resection into an amputation.",
      highYield: "Never biopsy a suspected bone sarcoma before referral — the biopsy tract is excised en bloc with the tumour.",
      exam: "Why is a suspected bone sarcoma referred before biopsy?",
    },
    {
      id: "diaphysis",
      name: "Ewing sarcoma",
      role: "A small round blue cell tumour of neuroectodermal origin with a characteristic t(11;22) translocation.",
      clinical: "Child with fever, pain and a diaphyseal permeative lesion with onion-skin periosteal reaction; can mimic osteomyelitis. Chemotherapy plus local control gives the best survival.",
      highYield: "Ewing sarcoma = diaphysis + onion-skin periosteal reaction + t(11;22); it is radiosensitive but treated with chemotherapy.",
      exam: "A child with a diaphyseal lesion and fever — how do you distinguish Ewing sarcoma from osteomyelitis?",
    },
  ],
  quiz: [
    { question: "Which tumour characteristically arises in the epiphysis after growth plate closure?", answer: "Giant cell tumour.", nodeId: "epiphysis" },
    { question: "Which periosteal reaction is typical of Ewing sarcoma?", answer: "Onion-skin appearance in the diaphysis.", nodeId: "diaphysis" },
    { question: "Where should a suspected bone sarcoma be biopsied?", answer: "At a specialist sarcoma centre, after referral, to avoid contaminating compartments.", nodeId: "biopsy" },
  ],
};

// ── Ophthalmology: glaucoma, cataract, retinal detachment ───

const GLAUCOMA: DiagramSpec = {
  id: "glaucoma",
  title: "Glaucoma — Outflow, Cupping and Treatment",
  subtitle: "Open angle vs angle closure",
  kind: "mechanism",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of glaucoma: aqueous production by the ciliary body and outflow through the trabecular meshwork and canal of Schlemm, the distinction between open-angle and angle-closure glaucoma, optic disc cupping and field loss, and the medical, laser and surgical treatment ladder.",
  caption: "Schematic of aqueous dynamics and the two glaucoma mechanisms.",
  objectives: [
    "Trace aqueous humour from production to outflow.",
    "Distinguish open-angle from angle-closure glaucoma clinically.",
    "Match severity to the treatment ladder and know the acute management of angle closure.",
  ],
  nodes: [
    { id: "ciliary", label: "Ciliary body", sub: "aqueous production", x: 160, y: 145, w: 210, h: 82, color: "#38BDF8" },
    { id: "meshwork", label: "Trabecular meshwork", sub: "canal of Schlemm", x: 415, y: 145, w: 240, h: 84, color: "#34D399" },
    { id: "open", label: "Open angle", sub: "IOP rises insidiously", x: 700, y: 145, w: 220, h: 82, color: "#FBBF24" },
    { id: "closure", label: "Angle closure", sub: "acute · painful · mid-dilated", x: 160, y: 335, w: 230, h: 84, color: "#F87171" },
    { id: "disc", label: "Optic disc cupping", sub: "C/D ratio · field loss", x: 430, y: 335, w: 230, h: 82, color: "#A78BFA" },
    { id: "treatment", label: "Treatment ladder", sub: "drops · laser · surgery", x: 705, y: 335, w: 230, h: 84, color: "#FB923C" },
  ],
  edges: [
    { from: "ciliary", to: "meshwork" },
    { from: "meshwork", to: "open" },
    { from: "meshwork", to: "closure", dashed: true },
    { from: "open", to: "disc" },
    { from: "closure", to: "disc" },
    { from: "disc", to: "treatment" },
  ],
  stages: [
    {
      id: "aqueous",
      label: "1 · Aqueous dynamics",
      description:
        "The ciliary epithelium secretes aqueous humour by active transport at about 2.5 microlitres per minute. It flows through the pupil into the anterior chamber and leaves mostly through the trabecular meshwork into the canal of Schlemm (about 90%), with a small uveoscleral route. Intraocular pressure is set by the balance of secretion and outflow resistance; raised resistance in the meshwork is the final common pathway of glaucoma.",
      highlight: ["ciliary", "meshwork"],
    },
    {
      id: "mechanisms",
      label: "2 · Open angle versus closure",
      description:
        "Open-angle glaucoma is painless, bilateral and progressive with an open, normal-appearing angle; risk rises with age, myopia, family history, diabetes and African ancestry. Angle closure follows pupillary block: a mid-dilated pupil bows the iris forward, closing the angle. Acute angle closure presents with severe pain, headache, halos, nausea, a fixed mid-dilated pupil, corneal oedema and a shallow anterior chamber.",
      highlight: ["open", "closure"],
    },
    {
      id: "management",
      label: "3 · Disc damage and treatment",
      description:
        "Progressive retinal ganglion cell loss produces disc cupping (cup-to-disc ratio above 0.5 or asymmetry above 0.2), nasal step and arcuate scotomas on perimetry. Treatment lowers intraocular pressure: prostaglandin analogues (latanoprost) increase uveoscleral outflow and are first-line, then beta-blockers, alpha agonists and carbonic anhydrase inhibitors; laser trabeculoplasty and trabecular surgery for progression. Acute angle closure is an emergency: intravenous acetazolamide, topical beta-blocker and pilocarpine, then laser peripheral iridotomy to the fellow eye as well.",
      highlight: ["disc", "treatment"],
    },
  ],
  parts: [
    {
      id: "meshwork",
      name: "Trabecular meshwork",
      role: "A sieve-like drainage channel whose resistance determines intraocular pressure; degeneration here causes primary open-angle glaucoma.",
      clinical: "Gonioscopy shows an open angle in primary open-angle glaucoma. Pigment dispersion and pseudoexfoliation deposit material in the meshwork and raise resistance.",
      highYield: "Aqueous drains mainly through the trabecular meshwork into the canal of Schlemm; prostaglandins act on the uveoscleral route instead.",
      exam: "Which structure is the main site of outflow resistance?",
    },
    {
      id: "closure",
      name: "Acute angle closure",
      role: "Pupillary block pushes the peripheral iris against the cornea, abruptly obstructing outflow and raising pressure above 40 mmHg.",
      clinical: "Painful red eye with halos, nausea, cloudy cornea, fixed mid-dilated pupil and a hard globe. Treat urgently with acetazolamide, topical drops and pilocarpine, then laser iridotomy to both eyes.",
      highYield: "Pilocarpine is used after the pressure starts to fall — a fully ischaemic iris will not respond to it.",
      exam: "Why is pilocarpine sometimes ineffective in acute angle closure?",
    },
    {
      id: "disc",
      name: "Optic disc cupping",
      role: "Loss of retinal ganglion cell axons enlarges the cup and thins the neuroretinal rim, producing characteristic field defects.",
      clinical: "Cup-to-disc ratio above 0.5, asymmetry above 0.2, bayoneting of vessels and disc haemorrhage. Field loss begins as a nasal step then an arcuate scotoma, and eventually central island loss.",
      highYield: "A cup-to-disc ratio above 0.5 or asymmetry above 0.2 with a compatible field defect is glaucomatous damage.",
      exam: "Which disc finding suggests glaucomatous optic neuropathy?",
    },
    {
      id: "treatment",
      name: "Treatment ladder",
      role: "Lowering intraocular pressure slows retinal ganglion cell loss, the only modifiable risk factor.",
      clinical: "Prostaglandin analogue first-line (bedtime, may darken iris and lengthen lashes); beta-blockers avoided in asthma and heart block; acetazolamide is short-term only. Laser trabeculoplasty for open-angle, iridotomy for closure, trabeculectomy for uncontrolled pressure.",
      highYield: "Latanoprost is first-line for open-angle glaucoma because it gives the greatest pressure reduction with once-daily dosing.",
      exam: "Which glaucoma drug is contraindicated in asthma?",
    },
  ],
  quiz: [
    { question: "Which pathway does a prostaglandin analogue enhance?", answer: "Uveoscleral outflow.", nodeId: "treatment" },
    { question: "What is the definitive treatment for acute angle closure after pressure control?", answer: "Laser peripheral iridotomy, in both eyes.", nodeId: "closure" },
    { question: "Which disc finding suggests glaucomatous damage?", answer: "Cupping with a cup-to-disc ratio above 0.5 or asymmetry above 0.2.", nodeId: "disc" },
  ],
};

const CATARACT: DiagramSpec = {
  id: "cataract",
  title: "Cataract — Types, Surgery and Complications",
  subtitle: "Lens opacity · phacoemulsification · IOL",
  kind: "procedure",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of cataract: the types (nuclear sclerotic, cortical, posterior subcapsular, congenital), causes and risk factors, the surgical sequence of phacoemulsification with intraocular lens implantation, and the complications including posterior capsule opacification and endophthalmitis.",
  caption: "Schematic of cataract types and the cataract surgery pathway.",
  objectives: [
    "Classify cataracts by morphology and cause.",
    "Describe the steps and choices in cataract surgery.",
    "Recognise the early and late post-operative complications.",
  ],
  nodes: [
    { id: "types", label: "Types", sub: "nuclear · cortical · PSC", x: 160, y: 145, w: 220, h: 82, color: "#38BDF8" },
    { id: "causes", label: "Causes", sub: "age · diabetes · steroids", x: 425, y: 145, w: 220, h: 82, color: "#FBBF24" },
    { id: "biometry", label: "Biometry", sub: "axial length · IOL power", x: 690, y: 145, w: 220, h: 82, color: "#A78BFA" },
    { id: "phaco", label: "Phacoemulsification", sub: "capsulorhexis · emulsify", x: 160, y: 335, w: 230, h: 84, color: "#34D399" },
    { id: "iol", label: "Intraocular lens", sub: "in-the-bag · monofocal", x: 430, y: 335, w: 220, h: 82, color: "#FB923C" },
    { id: "complications", label: "Complications", sub: "PCO · endophthalmitis", x: 690, y: 335, w: 230, h: 84, color: "#F87171" },
  ],
  edges: [
    { from: "types", to: "causes" },
    { from: "causes", to: "biometry" },
    { from: "biometry", to: "phaco" },
    { from: "phaco", to: "iol" },
    { from: "iol", to: "complications" },
  ],
  stages: [
    {
      id: "classification",
      label: "1 · Types and causes",
      description:
        "Nuclear sclerotic cataract yellows and hardens the lens and causes index myopia (second sight). Cortical cataract gives radial spoke-like opacities and glare. Posterior subcapsular cataract causes early glare and reading difficulty and is typical of diabetes and corticosteroid use. Causes: ageing (commonest), diabetes, uveitis, trauma, ionising radiation, hypocalcaemia and galactosaemia; congenital forms from rubella and galactosaemia.",
      highlight: ["types", "causes"],
    },
    {
      id: "surgery",
      label: "2 · Surgery",
      description:
        "Biometry measures axial length and corneal curvature to calculate intraocular lens power. Under topical anaesthesia: clear corneal incision, continuous curvilinear capsulorhexis, hydrodissection, phacoemulsification of the nucleus, aspiration of cortex and implantation of a foldable lens in the capsular bag. Surgery is indicated when vision limits daily activity, not at a fixed visual acuity.",
      highlight: ["biometry", "phaco", "iol"],
    },
    {
      id: "complications",
      label: "3 · Complications",
      description:
        "Early: corneal oedema, raised pressure, wound leak, endophthalmitis (pain and vision loss days after surgery — needs intravitreal antibiotics from a vitreous tap) and retinal detachment. Late: posterior capsule opacification in up to a third, treated by YAG laser capsulotomy, and cystoid macular oedema. Posterior capsule rupture with vitreous loss raises the risk of detachment and endophthalmitis.",
      highlight: ["complications"],
    },
  ],
  parts: [
    {
      id: "types",
      name: "Cataract morphology",
      role: "Opacification of the crystalline lens scatters light and reduces contrast and visual acuity.",
      clinical: "Nuclear sclerosis causes gradual blurring with myopic shift; cortical causes glare and monocular diplopia; posterior subcapsular causes disproportionate difficulty in bright light and near vision.",
      highYield: "Posterior subcapsular cataract is the classic complication of long-term corticosteroid use and of diabetes.",
      exam: "Which cataract type causes 'second sight'?",
    },
    {
      id: "biometry",
      name: "Biometry and IOL power",
      role: "Axial length and corneal curvature predict the effective lens position and therefore the intraocular lens power needed for emmetropia.",
      clinical: "Optical biometry (partial coherence interferometry) is more accurate than ultrasound. A previous refractive surgery or a very long or short eye makes the calculation less predictable.",
      highYield: "A bad refractive outcome after cataract surgery is most often a biometry or IOL formula error, not surgical technique.",
      exam: "Which measurements determine intraocular lens power?",
    },
    {
      id: "phaco",
      name: "Phacoemulsification",
      role: "Ultrasound fragments the nucleus through a small incision, allowing foldable lens implantation and rapid recovery.",
      clinical: "Requires an intact posterior capsule; a dense brunescent nucleus may need extracapsular extraction. Capsulorhexis size and centration determine lens position.",
      highYield: "A small self-sealing incision means no sutures and less astigmatism, which is why phacoemulsification replaced extracapsular extraction.",
      exam: "What are the steps of phacoemulsification?",
    },
    {
      id: "complications",
      name: "Post-operative complications",
      role: "Surgical trauma, capsule breach and bacterial contamination produce the main post-operative problems.",
      clinical: "Endophthalmitis presents with pain, redness and falling vision over 1-4 days — take a vitreous sample and give intravitreal vancomycin and ceftazidime. Posterior capsule opacification is treated with Nd:YAG capsulotomy.",
      highYield: "Endophthalmitis is the most feared complication; posterior capsule opacification is the commonest late one.",
      exam: "A patient has pain and vision loss 3 days after cataract surgery. What is the diagnosis and treatment?",
    },
  ],
  quiz: [
    { question: "Which cataract type is associated with long-term steroid use?", answer: "Posterior subcapsular cataract.", nodeId: "types" },
    { question: "How is posterior capsule opacification treated?", answer: "Nd:YAG laser capsulotomy.", nodeId: "complications" },
    { question: "Which measurement determines intraocular lens power?", answer: "Axial length and corneal curvature (biometry), with the IOL formula.", nodeId: "biometry" },
  ],
};

const RETINAL_DETACH: DiagramSpec = {
  id: "retinal-detachment",
  title: "Retinal Detachment — Types and Repair",
  subtitle: "Rhegmatogenous · tractional · exudative",
  kind: "pathway",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of retinal detachment: the three mechanisms, predisposing peripheral retinal breaks and lattice degeneration, the symptoms of flashes, floaters and a curtain, the distinction from posterior vitreous detachment, and the surgical options of pneumatic retinopexy, scleral buckling and vitrectomy.",
  caption: "Schematic of retinal detachment mechanisms and repair.",
  objectives: [
    "Distinguish the three types of retinal detachment.",
    "Recognise the symptoms of a retinal break and the urgency of review.",
    "Match the detachment type to the surgical repair.",
  ],
  nodes: [
    { id: "pvd", label: "Posterior vitreous detachment", sub: "flashes · floaters", x: 160, y: 145, w: 250, h: 84, color: "#38BDF8" },
    { id: "break", label: "Retinal break", sub: "horseshoe · lattice · dialysis", x: 450, y: 145, w: 230, h: 84, color: "#FBBF24" },
    { id: "rhegmatogenous", label: "Rhegmatogenous", sub: "fluid through the break", x: 715, y: 145, w: 220, h: 82, color: "#F87171" },
    { id: "tractional", label: "Tractional", sub: "diabetes · PVR", x: 160, y: 335, w: 210, h: 80, color: "#A78BFA" },
    { id: "exudative", label: "Exudative", sub: "tumour · inflammation", x: 400, y: 335, w: 210, h: 80, color: "#34D399" },
    { id: "surgery", label: "Repair", sub: "buckle · vitrectomy · gas", x: 640, y: 335, w: 240, h: 84, color: "#FB923C" },
  ],
  edges: [
    { from: "pvd", to: "break" },
    { from: "break", to: "rhegmatogenous" },
    { from: "rhegmatogenous", to: "surgery" },
    { from: "tractional", to: "surgery" },
    { from: "exudative", to: "surgery", dashed: true, label: "treat cause first" },
  ],
  stages: [
    {
      id: "mechanisms",
      label: "1 · Three mechanisms",
      description:
        "Rhegmatogenous: a full-thickness break allows vitreous fluid into the subretinal space; preceded by posterior vitreous detachment, commoner with myopia, aphakia and lattice degeneration. Tractional: fibrovascular membranes (proliferative diabetic retinopathy, retinopathy of prematurity) pull the retina off without a break. Exudative: fluid accumulates from tumour, inflammation or choroidal neovascularisation, with no break — the retina shifts with posture.",
      highlight: ["rhegmatogenous", "tractional", "exudative"],
    },
    {
      id: "presentation",
      label: "2 · Presentation",
      description:
        "Photopsia (flashes) from vitreous traction, a shower of floaters from pigment or blood, and a progressive peripheral curtain or shadow. Central vision is lost late unless the macula detaches. Any acute flashes with floaters needs dilated fundoscopy; a visible break with subretinal fluid is an emergency. Posterior vitreous detachment alone gives flashes and floaters without a field defect.",
      highlight: ["pvd", "break"],
    },
    {
      id: "repair",
      label: "3 · Repair",
      description:
        "Rhegmatogenous: laser or cryopexy for a flat break with a gas bubble (pneumatic retinopexy) for a single superior break, scleral buckle for multiple or inferior breaks, or pars plana vitrectomy with gas or silicone oil for complex cases. Tractional: vitrectomy with membrane peeling, often with anti-VEGF pretreatment. Exudative: treat the underlying cause — no surgery. Macula-off detachment needs surgery within days.",
      highlight: ["surgery"],
    },
  ],
  parts: [
    {
      id: "rhegmatogenous",
      name: "Rhegmatogenous detachment",
      role: "A retinal break lets liquefied vitreous enter the subretinal space and lifts the neurosensory retina from the pigment epithelium.",
      clinical: "Horseshoe tears at the vitreous base, lattice degeneration and dialysis; high myopia and previous cataract surgery are risk factors. Treat urgently to preserve the macula.",
      highYield: "A superior temporal horseshoe tear is the commonest rhegmatogenous break; the patient notices flashes and floaters before the field defect.",
      exam: "What symptoms precede a rhegmatogenous detachment?",
    },
    {
      id: "exudative",
      name: "Exudative detachment",
      role: "Fluid accumulates beneath the retina without a break, from choroidal tumour, inflammation or choroidal neovascularisation.",
      clinical: "The retina shifts with posture (shifting fluid), and there is no break on examination. Treat the underlying cause — steroids for inflammation, anti-VEGF for neovascularisation; surgery has no role.",
      highYield: "Exudative detachment has no retinal break, so neither buckling nor gas tamponade will help.",
      exam: "Which detachment shifts with posture and has no break?",
    },
    {
      id: "tractional",
      name: "Tractional detachment",
      role: "Fibrovascular proliferation contracts and pulls the retina away without a break, typically in proliferative diabetic retinopathy.",
      clinical: "Gradual, often central-involving visual loss in a diabetic with vitreous haemorrhage; the retina is concave and taut. Needs vitrectomy with delamination.",
      highYield: "Tractional detachment occurs without a retinal break, so pneumatic retinopexy cannot treat it.",
      exam: "Why is laser alone insufficient for tractional detachment?",
    },
    {
      id: "surgery",
      name: "Surgical repair",
      role: "Closes the break and apposes the retina to the pigment epithelium until a permanent adhesion forms.",
      clinical: "Scleral buckle indents the wall; vitrectomy removes vitreous and membranes with gas or oil tamponade; pneumatic retinopexy injects gas in clinic. Post-operative positioning matters, and gas is a contraindication to air travel.",
      highYield: "A patient with a gas bubble must not fly until it resorbs — expansion causes acute glaucoma.",
      exam: "What post-operative advice follows intravitreal gas?",
    },
  ],
  quiz: [
    { question: "Which detachment type has no retinal break?", answer: "Exudative detachment.", nodeId: "exudative" },
    { question: "What is the first symptom of a retinal tear?", answer: "Photopsia (flashes) with a sudden shower of floaters." },
    { question: "Which detachment is treated by vitrectomy with membrane peeling?", answer: "Tractional detachment, usually from proliferative diabetic retinopathy.", nodeId: "tractional" },
  ],
};

// ── ENT: instruments, hearing loss, sinusitis, larynx ──────

const ENT_INSTRUMENTS: DiagramSpec = {
  id: "ent-instruments",
  title: "ENT Instruments — What Each One Is For",
  subtitle: "Examination · endoscopy · operating set",
  kind: "anatomy",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of the core ENT instrument set grouped by purpose: the tuning fork for Rinne and Weber testing, the Thudichum nasal speculum, the Vienna aural speculum, the operating microscope, the Hopkins rod endoscope and the microdebrider, with the structure each one examines and its examination or operative use.",
  caption: "Labelled catalogue of the core ENT examination and operative instruments.",
  objectives: [
    "Match each instrument to the structure it examines.",
    "Recall the frequency of the tuning fork and the tests it supports.",
    "Identify the endoscopic and microdebrider instruments and their indications.",
  ],
  nodes: [
    { id: "tuning", label: "Tuning fork", sub: "512 Hz · Rinne · Weber", x: 160, y: 145, w: 220, h: 82, color: "#38BDF8" },
    { id: "nasal", label: "Nasal speculum", sub: "Thudichum · vestibule", x: 425, y: 145, w: 220, h: 82, color: "#34D399" },
    { id: "aural", label: "Aural speculum", sub: "Vienna · largest fit", x: 690, y: 145, w: 220, h: 82, color: "#FBBF24" },
    { id: "microscope", label: "Operating microscope", sub: "tympanoplasty · stapes", x: 160, y: 335, w: 230, h: 84, color: "#A78BFA" },
    { id: "endoscope", label: "Hopkins rod endoscope", sub: "0° · 30° · 70°", x: 430, y: 335, w: 240, h: 84, color: "#FB923C" },
    { id: "debrider", label: "Microdebrider", sub: "FESS · polypectomy", x: 710, y: 335, w: 220, h: 82, color: "#F87171" },
  ],
  edges: [
    { from: "tuning", to: "aural", dashed: true, label: "hearing tests" },
    { from: "nasal", to: "endoscope" },
    { from: "aural", to: "microscope" },
    { from: "endoscope", to: "debrider" },
  ],
  stages: [
    {
      id: "examination",
      label: "1 · Clinic examination",
      description:
        "A 512 Hz tuning fork is used because it falls in the speech frequencies and decays slowly. The Thudichum speculum opens the nasal vestibule with the blade along the septum; the Vienna aural speculum is chosen as the largest that fits the canal to straighten its cartilaginous bend. Always examine the better ear first.",
      highlight: ["tuning", "nasal", "aural"],
    },
    {
      id: "diagnostic",
      label: "2 · Diagnostic instruments",
      description:
        "Hopkins rod endoscopes use rod-lens optics to give a bright, wide view through a narrow shaft; 0° looks straight ahead, 30° into the frontal sinus and 70° around the maxillary sinus or nasopharynx. A flexible nasendoscope is used for the larynx and pharynx in outpatients.",
      highlight: ["endoscope"],
    },
    {
      id: "operative",
      label: "3 · Operative set",
      description:
        "The operating microscope is essential for tympanoplasty, stapedotomy and cochlear implantation. The microdebrider cuts and aspirates tissue at the same time, which is why it is used in functional endoscopic sinus surgery and powered polypectomy. Other essentials: headlight, Jobson-Horne probe, Frazier suction, and bipolar diathermy for epistaxis.",
      highlight: ["microscope", "debrider"],
    },
  ],
  parts: [
    {
      id: "tuning",
      name: "Tuning fork",
      role: "Produces a pure tone to compare air and bone conduction, distinguishing conductive from sensorineural loss.",
      clinical: "Rinne: air conduction greater than bone conduction is normal or sensorineural; bone greater than air means conductive loss. Weber lateralises to the affected ear in conductive loss and to the better ear in sensorineural loss.",
      highYield: "Weber lateralises to the diseased ear in conductive loss but away from it in sensorineural loss.",
      exam: "A patient lateralises the Weber to the right and has a negative right Rinne. What is the diagnosis?",
    },
    {
      id: "endoscope",
      name: "Rigid endoscope",
      role: "Rod-lens optics transmit a wide, bright image along a narrow rigid shaft for examination of concealed spaces.",
      clinical: "Angled scopes inspect recesses the 0° scope cannot reach: 30° for the frontal recess, 70° for the maxillary antrostomy and nasopharynx. Complications of FESS include orbital entry and cerebrospinal fluid leak.",
      highYield: "The 70° scope is the one that looks around corners — into the maxillary sinus and nasopharynx.",
      exam: "Which endoscope angle is used to inspect the maxillary sinus through a middle meatal antrostomy?",
    },
    {
      id: "microscope",
      name: "Operating microscope",
      role: "Provides binocular, coaxial illumination and magnification of the tympanic membrane and ossicles.",
      clinical: "Essential for stapedotomy, tympanoplasty and cochlear implantation, and used for pinna and nasal reconstructive work. A beam-splitter allows an assistant or camera view.",
      highYield: "Middle-ear surgery is microscope surgery because the working distance is millimetres and depth perception is essential.",
      exam: "Which instrument is indispensable for stapedotomy?",
    },
  ],
  quiz: [
    { question: "Which frequency tuning fork is standard in ENT?", answer: "512 Hz.", nodeId: "tuning" },
    { question: "Which scope angle looks into the maxillary sinus?", answer: "70 degrees.", nodeId: "endoscope" },
    { question: "What does a negative Rinne test mean?", answer: "Bone conduction exceeds air conduction, indicating conductive hearing loss." },
  ],
};

const HEARING_LOSS: DiagramSpec = {
  id: "hearing-loss",
  title: "Hearing Loss — Conductive vs Sensorineural",
  subtitle: "Rinne · Weber · audiogram",
  kind: "pathway",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram separating conductive from sensorineural hearing loss by site of lesion, tuning-fork tests, tympanometry and audiogram shape, with the causes of each, the red flags for a retrocochlear lesion and the rehabilitation options from hearing aid to cochlear implant.",
  caption: "Schematic decision pathway for conductive and sensorineural hearing loss.",
  objectives: [
    "Localise a hearing loss to conductive or sensorineural using tuning forks and audiometry.",
    "List the causes of each type in order of frequency.",
    "Recognise the red flags for a retrocochlear lesion and choose rehabilitation.",
  ],
  nodes: [
    { id: "conductive", label: "Conductive", sub: "outer or middle ear · air-bone gap", x: 165, y: 145, w: 230, h: 84, color: "#38BDF8" },
    { id: "sensorineural", label: "Sensorineural", sub: "cochlea or nerve", x: 440, y: 145, w: 230, h: 82, color: "#FBBF24" },
    { id: "tests", label: "Tuning fork & audiogram", sub: "Rinne · Weber · PTA", x: 715, y: 145, w: 240, h: 84, color: "#34D399" },
    { id: "retrocochlear", label: "Retrocochlear red flags", sub: "asymmetry · tinnitus · imbalance", x: 165, y: 335, w: 250, h: 84, color: "#F87171" },
    { id: "presbycusis", label: "Presbycusis", sub: "bilateral high-frequency", x: 450, y: 335, w: 230, h: 82, color: "#A78BFA" },
    { id: "rehab", label: "Rehabilitation", sub: "aid · implant · BAHA", x: 715, y: 335, w: 230, h: 84, color: "#FB923C" },
  ],
  edges: [
    { from: "conductive", to: "tests" },
    { from: "sensorineural", to: "tests" },
    { from: "sensorineural", to: "retrocochlear" },
    { from: "sensorineural", to: "presbycusis" },
    { from: "tests", to: "rehab" },
  ],
  stages: [
    {
      id: "localisation",
      label: "1 · Localise the lesion",
      description:
        "Conductive loss: a normal bone conduction with reduced air conduction, a negative Rinne in the affected ear, a Weber lateralising to the affected ear, and an air-bone gap on audiometry with a normal or type B/C tympanogram. Causes: wax, otitis externa, tympanic membrane perforation, otosclerosis (Carhart's notch at 2 kHz) and cholesteatoma.",
      highlight: ["conductive", "tests"],
    },
    {
      id: "sensorineural",
      label: "2 · Sensorineural loss",
      description:
        "Both air and bone conduction are reduced with no air-bone gap; Rinne is positive and the Weber lateralises to the better ear. Cochlear causes: presbycusis, noise-induced (4 kHz notch), ototoxic drugs (aminoglycosides, cisplatin, loop diuretics), Meniere's disease and mumps. Retrocochlear causes: acoustic neuroma and other cerebellopontine angle tumours.",
      highlight: ["sensorineural", "retrocochlear", "presbycusis"],
    },
    {
      id: "management",
      label: "3 · Investigate and rehabilitate",
      description:
        "Unilateral sensorineural loss, disproportionate speech discrimination loss or tinnitus and imbalance suggest a retrocochlear lesion — image with gadolinium-enhanced MRI of the internal auditory meatus. Sudden sensorineural loss is an emergency treated with high-dose steroids within 72 hours. Conductive loss is often surgically correctable; sensorineural loss is rehabilitated with a hearing aid, bone-anchored implant or cochlear implant.",
      highlight: ["retrocochlear", "rehab"],
    },
  ],
  parts: [
    {
      id: "conductive",
      name: "Conductive hearing loss",
      role: "Obstruction or stiffness in the outer or middle ear attenuates sound before it reaches the cochlea.",
      clinical: "Rinne negative in the affected ear, Weber lateralised towards it, air-bone gap with preserved bone conduction. Commonest causes: wax, effusion, perforation, otosclerosis, cholesteatoma.",
      highYield: "A conductive loss lateralises the Weber to the affected ear and gives a negative Rinne on that side.",
      exam: "A patient hears better with the fork on the mastoid than beside the ear on the right. What does this mean?",
    },
    {
      id: "retrocochlear",
      name: "Retrocochlear lesion",
      role: "Compression of the cochlear nerve or auditory pathways degrades speech discrimination out of proportion to pure-tone thresholds.",
      clinical: "Unilateral progressive sensorineural loss with tinnitus, imbalance and a disproportionately poor speech discrimination score; acoustic neuroma is the classic cause. MRI with gadolinium is the investigation of choice.",
      highYield: "Acoustic neuroma is a vestibular schwannoma of the vestibular division of CN VIII — it causes unilateral sensorineural loss, not a conductive loss.",
      exam: "Which tumour presents with unilateral sensorineural hearing loss and tinnitus?",
    },
    {
      id: "rehab",
      name: "Rehabilitation",
      role: "Restores audibility and speech understanding by amplifying sound or bypassing the damaged cochlea.",
      clinical: "Hearing aids for mild to severe loss; bone-anchored implants for conductive loss or single-sided deafness; cochlear implants for severe to profound bilateral sensorineural loss, best results when implanted early in prelingual children.",
      highYield: "Cochlear implants bypass hair cells and stimulate the spiral ganglion — they work even when hair cells are destroyed, but not when the nerve is absent.",
      exam: "When is a cochlear implant indicated rather than a hearing aid?",
    },
  ],
  quiz: [
    { question: "How does the Weber test behave in a right conductive loss?", answer: "It lateralises to the right, the affected ear.", nodeId: "conductive" },
    { question: "Which investigation diagnoses an acoustic neuroma?", answer: "Gadolinium-enhanced MRI of the internal auditory meatus.", nodeId: "retrocochlear" },
    { question: "What is the commonest cause of bilateral high-frequency sensorineural loss in the elderly?", answer: "Presbycusis." },
  ],
};

const SINUSITIS: DiagramSpec = {
  id: "sinusitis",
  title: "Sinusitis — Drainage and Complications",
  subtitle: "Ostiomeatal complex · acute vs chronic",
  kind: "pathway",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of rhinosinusitis: obstruction of the ostiomeatal complex and mucociliary failure, the four sinus groups and their drainage, acute versus chronic disease, the orbital and intracranial complications including Pott's puffy tumour, and functional endoscopic sinus surgery.",
  caption: "Schematic of sinus drainage, disease and its complications.",
  objectives: [
    "Explain why the ostiomeatal complex is the key to sinus disease.",
    "Distinguish acute from chronic rhinosinusitis clinically.",
    "Recognise orbital and intracranial complications early.",
  ],
  nodes: [
    { id: "omc", label: "Ostiomeatal complex", sub: "final common drainage pathway", x: 165, y: 145, w: 250, h: 84, color: "#FBBF24" },
    { id: "sinuses", label: "Four sinus groups", sub: "maxillary · ethmoid · frontal · sphenoid", x: 450, y: 145, w: 280, h: 84, color: "#38BDF8" },
    { id: "acute", label: "Acute rhinosinusitis", sub: "<4 weeks · viral then bacterial", x: 165, y: 330, w: 240, h: 84, color: "#34D399" },
    { id: "chronic", label: "Chronic rhinosinusitis", sub: ">12 weeks · polyps", x: 445, y: 330, w: 230, h: 84, color: "#A78BFA" },
    { id: "complications", label: "Complications", sub: "orbit · Pott's puffy tumour", x: 715, y: 330, w: 240, h: 84, color: "#F87171" },
    { id: "fess", label: "FESS", sub: "antrostomy · polypectomy", x: 715, y: 145, w: 220, h: 82, color: "#FB923C" },
  ],
  edges: [
    { from: "omc", to: "sinuses" },
    { from: "sinuses", to: "acute" },
    { from: "sinuses", to: "chronic" },
    { from: "acute", to: "complications" },
    { from: "chronic", to: "fess" },
    { from: "complications", to: "fess", dashed: true },
  ],
  stages: [
    {
      id: "anatomy",
      label: "1 · Drainage anatomy",
      description:
        "The maxillary, anterior ethmoid and frontal sinuses drain through the middle meatus via the ostiomeatal complex, the narrowest part of the pathway between the uncinate process, ethmoid bulla and middle turbinate. The posterior ethmoid and sphenoid drain to the superior meatus. Obstruction and mucosal swelling of this complex, together with impaired ciliary clearance, set up every sinus infection.",
      highlight: ["omc", "sinuses"],
    },
    {
      id: "disease",
      label: "2 · Acute and chronic disease",
      description:
        "Acute: nasal obstruction, purulent discharge, facial pain and fever for under 4 weeks; viral for the first 10 days, then bacterial (Streptococcus pneumoniae, Haemophilus influenzae, Moraxella). Chronic: symptoms over 12 weeks with mucosal thickening and polyps; associated with asthma, aspirin sensitivity and allergic fungal disease.",
      highlight: ["acute", "chronic"],
    },
    {
      id: "escalation",
      label: "3 · Complications and surgery",
      description:
        "Orbital: periorbital cellulitis and an orbital subperiosteal abscess — proptosis with restricted eye movement. Frontal sinus: Pott's puffy tumour, a subperiosteal abscess of the frontal bone. Intracranial: meningitis, extradural abscess and cavernous sinus thrombosis. FESS opens the ostiomeatal complex, removes polyps and clears disease when medical therapy fails; orbital and intracranial complications need emergency drainage.",
      highlight: ["complications", "fess"],
    },
  ],
  parts: [
    {
      id: "omc",
      name: "Ostiomeatal complex",
      role: "A common drainage channel for the maxillary, anterior ethmoid and frontal sinuses; obstruction here causes disease in all three.",
      clinical: "Swelling from a viral infection, allergy or anatomic narrowing blocks drainage. Medical therapy is decongestant, saline irrigation and intranasal steroid; surgery opens the complex when this fails.",
      highYield: "A problem in the ostiomeatal complex produces disease in the maxillary, anterior ethmoid and frontal sinuses together — never isolated.",
      exam: "Which structures drain through the middle meatus?",
    },
    {
      id: "complications",
      name: "Orbital and intracranial complications",
      role: "The ethmoid roof (lamina papyracea) and frontal sinus posterior table separate infection from the orbit and cranium.",
      clinical: "Orbital cellulitis gives fever, proptosis, ophthalmoplegia and reduced vision; cavernous sinus thrombosis gives bilateral ophthalmoplegia and a dilated pupil. Pott's puffy tumour is a frontal subperiosteal abscess with forehead swelling.",
      highYield: "Pott's puffy tumour is the osteomyelitis/subperiosteal abscess of the frontal bone, not a tumour.",
      exam: "A child with frontal swelling and fever after sinusitis. What is the diagnosis?",
    },
    {
      id: "chronic",
      name: "Chronic rhinosinusitis",
      role: "Persistent mucosal inflammation over 12 weeks with oedema, polyps and eosinophilic infiltrate in the subgroups with asthma and aspirin sensitivity.",
      clinical: "Nasal obstruction, anterior or posterior discharge, facial pressure and hyposmia; manage with saline, intranasal steroid and antibiotic for exacerbations, then FESS with polypectomy.",
      highYield: "Aspirin-exacerbated respiratory disease = asthma + nasal polyps + sensitivity to aspirin and NSAIDs.",
      exam: "What triad defines aspirin-exacerbated respiratory disease?",
    },
  ],
  quiz: [
    { question: "Which three sinuses drain through the ostiomeatal complex?", answer: "Maxillary, anterior ethmoid and frontal sinuses.", nodeId: "omc" },
    { question: "What is Pott's puffy tumour?", answer: "A subperiosteal abscess of the frontal bone from frontal sinusitis.", nodeId: "complications" },
    { question: "Which sinus drains into the superior meatus?", answer: "The posterior ethmoid (with the sphenoid draining into the sphenoethmoidal recess)." },
  ],
};

const LARYNX: DiagramSpec = {
  id: "laryngeal-carcinoma",
  title: "Laryngeal Carcinoma — Site, Staging and Surgery",
  subtitle: "Glottic · supraglottic · subglottic",
  kind: "pathway",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of laryngeal cancer by subsite: glottic tumours presenting early with hoarseness and spreading to nodes late, supraglottic tumours presenting late with nodal spread early because of rich lymphatic drainage, subglottic tumours being rare. Includes the risk factors, the staging principles and treatment from laser excision to total laryngectomy with neck dissection and tracheostomy.",
  caption: "Schematic of laryngeal carcinoma subsites, spread and treatment.",
  objectives: [
    "Explain why glottic cancer presents early but supraglottic cancer presents late.",
    "Relate lymphatic drainage to the pattern of nodal spread.",
    "Outline treatment from transoral laser to laryngectomy and the rehabilitation of voice.",
  ],
  nodes: [
    { id: "glottic", label: "Glottic", sub: "hoarseness early · nodes late", x: 160, y: 145, w: 230, h: 84, color: "#34D399" },
    { id: "supraglottic", label: "Supraglottic", sub: "silent · bilateral nodes", x: 430, y: 145, w: 230, h: 84, color: "#F87171" },
    { id: "subglottic", label: "Subglottic", sub: "rare · stridor late", x: 700, y: 145, w: 220, h: 82, color: "#A78BFA" },
    { id: "risk", label: "Risk factors", sub: "smoking · alcohol · HPV", x: 160, y: 335, w: 230, h: 82, color: "#FBBF24" },
    { id: "staging", label: "Staging and nodes", sub: "TNM · level II-VI", x: 430, y: 335, w: 240, h: 84, color: "#38BDF8" },
    { id: "treatment", label: "Treatment", sub: "laser · laryngectomy · RT", x: 710, y: 335, w: 230, h: 84, color: "#FB923C" },
  ],
  edges: [
    { from: "risk", to: "glottic" },
    { from: "risk", to: "supraglottic" },
    { from: "glottic", to: "staging" },
    { from: "supraglottic", to: "staging" },
    { from: "subglottic", to: "staging" },
    { from: "staging", to: "treatment" },
  ],
  stages: [
    {
      id: "subsites",
      label: "1 · Subsite behaviour",
      description:
        "Glottic cancer causes hoarseness while the tumour is still small, so it presents at an early stage; the vocal cords have sparse lymphatics, so nodal spread is late and usually ipsilateral. Supraglottic cancer causes only a muffled voice or throat discomfort and has rich bilateral lymphatic drainage, so it presents with neck nodes. Subglottic cancer is rare, hidden and presents with stridor.",
      highlight: ["glottic", "supraglottic", "subglottic"],
    },
    {
      id: "risk",
      label: "2 · Risk factors and diagnosis",
      description:
        "Smoking and alcohol act synergistically; other factors are laryngeal papillomatosis, previous radiotherapy, asbestos and gastro-oesophageal reflux. Flexible nasendoscopy with biopsy is diagnostic; CT or MRI of the neck and chest imaging stage the disease. Any persistent hoarseness over 3 weeks in a smoker needs urgent laryngoscopy.",
      highlight: ["risk", "glottic"],
    },
    {
      id: "surgery",
      label: "3 · Treatment and rehabilitation",
      description:
        "Early glottic disease is treated by transoral laser microsurgery or radiotherapy with good voice preservation. Advanced disease needs total laryngectomy with neck dissection levels II-VI and post-operative radiotherapy, or chemoradiation for organ preservation. Total laryngectomy means a permanent tracheostoma, loss of nasal airflow and a need for voice rehabilitation with an oesophageal voice, tracheo-oesophageal prosthesis or electrolarynx.",
      highlight: ["staging", "treatment"],
    },
  ],
  parts: [
    {
      id: "glottic",
      name: "Glottic carcinoma",
      role: "Arising on the vocal cords where early disease changes the voice but lymphatics are sparse.",
      clinical: "Persistent hoarseness, often in a smoker; the anterior commissure and posterior commissure are sites of spread. Early disease is treated by laser cordectomy with clear margins.",
      highYield: "Glottic cancer presents early because hoarseness is an early symptom, and spreads to nodes late because the cords have few lymphatics.",
      exam: "Why does glottic carcinoma have a better prognosis than supraglottic carcinoma?",
    },
    {
      id: "supraglottic",
      name: "Supraglottic carcinoma",
      role: "Arising above the ventricle where rich lymphatic drainage allows early bilateral nodal metastasis and late mucosal symptoms.",
      clinical: "Muffled 'hot potato' voice, dysphagia and a neck lump; the epiglottis, false cords and aryepiglottic folds are involved. Treat with supraglottic laryngectomy or chemoradiation plus neck dissection.",
      highYield: "Supraglottic cancer presents with neck nodes because it has bilateral lymphatics and no early voice change.",
      exam: "A patient presents with a painless neck lump and a muffled voice. Where is the primary?",
    },
    {
      id: "treatment",
      name: "Laryngectomy and voice",
      role: "Removes the larynx and separates the airway from the pharynx, and requires planned voice rehabilitation.",
      clinical: "A permanent end tracheostoma, loss of normal nasal breathing and smell, and the need for an oesophageal voice, a tracheo-oesophageal voice prosthesis or an electrolarynx. Neck dissection at levels II-VI, and post-operative radiotherapy for adverse features.",
      highYield: "Total laryngectomy means the patient breathes through a permanent stoma — the airway is no longer continuous with the nose and mouth.",
      exam: "What are the consequences of total laryngectomy for breathing and voice?",
    },
  ],
  quiz: [
    { question: "Why does supraglottic carcinoma present late?", answer: "Because it causes no early voice change and rich lymphatics let it present with neck nodes.", nodeId: "supraglottic" },
    { question: "What is the definitive treatment for early glottic carcinoma?", answer: "Transoral laser excision with clear margins, or radiotherapy.", nodeId: "glottic" },
    { question: "How long must hoarseness persist in a smoker before urgent laryngoscopy?", answer: "More than 3 weeks." },
  ],
};

// ── Dermatology: leprosy, scabies, lupus, psoriasis ─────────

const LEPROSY: DiagramSpec = {
  id: "leprosy",
  title: "Leprosy — Spectrum and Treatment",
  subtitle: "Tuberculoid to lepromatous · reactions",
  kind: "pathway",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of leprosy along the Ridley-Jopling spectrum from tuberculoid to lepromatous disease, showing how the cell-mediated response determines the number of bacilli and the number of lesions, the nerve thickening and deformity, type 1 and type 2 reactions, and multidrug therapy.",
  caption: "Schematic of the leprosy spectrum and its treatment.",
  objectives: [
    "Explain the relation between cell-mediated immunity and the disease spectrum.",
    "Describe nerve involvement and the resulting deformity.",
    "Distinguish type 1 from type 2 reactions and state multidrug therapy.",
  ],
  nodes: [
    { id: "mlepr", label: "Mycobacterium leprae", sub: "obligate intracellular · cool skin", x: 160, y: 145, w: 240, h: 84, color: "#38BDF8" },
    { id: "tt", label: "Tuberculoid (TT/BT)", sub: "strong CMI · few bacilli", x: 440, y: 145, w: 230, h: 84, color: "#34D399" },
    { id: "ll", label: "Lepromatous (BL/LL)", sub: "weak CMI · many bacilli", x: 710, y: 145, w: 230, h: 84, color: "#F87171" },
    { id: "nerve", label: "Nerve thickening", sub: "ulnar · common peroneal", x: 160, y: 335, w: 230, h: 84, color: "#FB923C" },
    { id: "reactions", label: "Lepra reactions", sub: "type 1 · type 2 (ENL)", x: 440, y: 335, w: 230, h: 84, color: "#A78BFA" },
    { id: "mdt", label: "Multidrug therapy", sub: "rifampicin · dapsone · clofazimine", x: 710, y: 335, w: 250, h: 84, color: "#FBBF24" },
  ],
  edges: [
    { from: "mlepr", to: "tt" },
    { from: "mlepr", to: "ll" },
    { from: "tt", to: "nerve" },
    { from: "ll", to: "reactions" },
    { from: "tt", to: "mdt" },
    { from: "ll", to: "mdt" },
    { from: "nerve", to: "reactions", dashed: true },
  ],
  stages: [
    {
      id: "spectrum",
      label: "1 · The immunological spectrum",
      description:
        "Mycobacterium leprae prefers cool skin and peripheral nerves and divides slowly. Strong Th1 cell-mediated immunity confines it to a few well-defined lesions with many lymphocytes (tuberculoid), while weak Th2 immunity allows unchecked multiplication with many symmetrical lesions and a high bacillary load (lepromatous, leonine facies, madarosis).",
      highlight: ["mlepr", "tt", "ll"],
    },
    {
      id: "nerves",
      label: "2 · Nerves and deformity",
      description:
        "Nerves thicken and become tender: the ulnar nerve at the elbow, the common peroneal at the knee, the posterior tibial, facial and great auricular. Sensory loss leads to unrecognised burns and ulcers, then claw hand, foot drop, lagophthalmos with corneal ulceration, and the trophic changes of the classic deformities.",
      highlight: ["nerve"],
    },
    {
      id: "treatment",
      label: "3 · Reactions and multidrug therapy",
      description:
        "Type 1 (reversal) reaction: existing lesions become inflamed with nerve pain and new palsy, treated with corticosteroids and continued multidrug therapy. Type 2 (erythema nodosum leprosum): crops of tender nodules with fever and iridocyclitis, treated with thalidomide or clofazimine and steroids. Multidrug therapy: rifampicin monthly plus dapsone daily for paucibacillary disease, with clofazimine added for multibacillary disease; WHO regimens for 6 or 12 months.",
      highlight: ["reactions", "mdt"],
    },
  ],
  parts: [
    {
      id: "tt",
      name: "Tuberculoid leprosy",
      role: "A brisk Th1 response contains the organism within a few hypopigmented, anaesthetic plaques with a raised border and central healing.",
      clinical: "One to five well-defined lesions, nerve thickening early and asymmetrical, and slit-skin smears negative. Paucibacillary disease is treated with rifampicin and dapsone for 6 months.",
      highYield: "Tuberculoid disease has few lesions and few bacilli but early, severe nerve damage because the immune response itself injures the nerve.",
      exam: "How do you distinguish tuberculoid from lepromatous leprosy?",
    },
    {
      id: "ll",
      name: "Lepromatous leprosy",
      role: "A weak Th2 response permits widespread multiplication with symmetrical macules, nodules and a high bacillary load.",
      clinical: "Many symmetrical lesions, leonine facies, loss of eyebrows and eyelashes, saddle-nose deformity, gynaecomastia and testicular atrophy; slit-skin smears strongly positive. Multibacillary disease is treated with rifampicin, dapsone and clofazimine for 12 months.",
      highYield: "Lepromatous disease is multibacillary and highly infectious to contacts through nasal secretions, unlike paucibacillary disease.",
      exam: "Which form of leprosy causes leonine facies and madarosis?",
    },
    {
      id: "mdt",
      name: "Multidrug therapy",
      role: "Combined bactericidal drugs prevent resistance and relapse; rifampicin is the key bactericidal agent, dapsone and clofazimine are bacteriostatic.",
      clinical: "Paucibacillary disease: rifampicin monthly plus dapsone daily for 6 months. Multibacillary disease: rifampicin monthly plus dapsone and clofazimine daily for 12 months. Clofazimine causes skin pigmentation; dapsone causes haemolysis in G6PD deficiency.",
      highYield: "Rifampicin is given monthly, not daily, because of its high bactericidal activity against M. leprae; dapsone is the daily component.",
      exam: "What is the WHO multidrug regimen for multibacillary leprosy?",
    },
    {
      id: "reactions",
      name: "Lepra reactions",
      role: "Immune reactions to released antigens cause acute inflammation of skin and nerves during or after treatment.",
      clinical: "Type 1 is a delayed hypersensitivity reaction with painful nerve swelling and new palsy — treat urgently with corticosteroids to prevent deformity. Type 2 is an immune-complex reaction with crops of erythema nodosum and systemic features — treat with thalidomide, clofazimine or steroids.",
      highYield: "A painful, newly thickened nerve with new weakness during treatment is a type 1 reaction and needs steroids, not a change of antibiotics.",
      exam: "A patient on multidrug therapy develops painful nerves and foot drop. What is happening?",
    },
  ],
  quiz: [
    { question: "Why does tuberculoid leprosy have few lesions?", answer: "Strong Th1 cell-mediated immunity contains the bacilli.", nodeId: "tt" },
    { question: "Which drug is added for multibacillary disease?", answer: "Clofazimine, with rifampicin and dapsone.", nodeId: "mdt" },
    { question: "What is the treatment for a type 1 lepra reaction?", answer: "Corticosteroids, with continued multidrug therapy.", nodeId: "reactions" },
  ],
};

const SCABIES: DiagramSpec = {
  id: "scabies",
  title: "Scabies — Mite, Burrows and Treatment",
  subtitle: "Sarcoptes scabiei · permethrin · contacts",
  kind: "pathway",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of scabies: the mite burrowing in the stratum corneum, person-to-person transmission by prolonged skin contact, the itchy papules and burrows in the web spaces, wrists and genitalia, crusted Norwegian scabies in immunosuppression, and treatment with permethrin or ivermectin plus simultaneous treatment of contacts and fomites.",
  caption: "Schematic of scabies infestation and its management.",
  objectives: [
    "Describe where the mite lives and how it is transmitted.",
    "Recognise the distribution and nocturnal itch of scabies.",
    "State the treatment of the patient, contacts and fomites.",
  ],
  nodes: [
    { id: "mite", label: "Sarcoptes scabiei", sub: "burrows in stratum corneum", x: 160, y: 145, w: 240, h: 84, color: "#F87171" },
    { id: "spread", label: "Transmission", sub: "prolonged skin contact", x: 440, y: 145, w: 230, h: 82, color: "#38BDF8" },
    { id: "rash", label: "Burrows and papules", sub: "web spaces · wrists · areolae", x: 710, y: 145, w: 250, h: 84, color: "#FBBF24" },
    { id: "norwegian", label: "Crusted scabies", sub: "immunosuppression · huge load", x: 160, y: 335, w: 230, h: 84, color: "#A78BFA" },
    { id: "diagnosis", label: "Diagnosis", sub: "scraping · dermoscopy", x: 440, y: 335, w: 230, h: 82, color: "#34D399" },
    { id: "treatment", label: "Treatment", sub: "permethrin · ivermectin · contacts", x: 710, y: 335, w: 250, h: 84, color: "#FB923C" },
  ],
  edges: [
    { from: "mite", to: "spread" },
    { from: "spread", to: "rash" },
    { from: "mite", to: "norwegian", dashed: true },
    { from: "rash", to: "diagnosis" },
    { from: "diagnosis", to: "treatment" },
    { from: "norwegian", to: "treatment", dashed: true },
  ],
  stages: [
    {
      id: "infestation",
      label: "1 · The mite and transmission",
      description:
        "The female mite burrows into the stratum corneum, lays eggs and leaves faeces along the track; the allergic reaction to these develops over 4-6 weeks on first infestation but within days on re-infestation. Transmission is by prolonged skin-to-skin contact — sexual contact, bed-sharing, household crowding — not by brief handshakes.",
      highlight: ["mite", "spread"],
    },
    {
      id: "clinical",
      label: "2 · Clinical picture",
      description:
        "Intense itch that is worse at night, with papules, excoriation and fine wavy burrows in the finger web spaces, flexor wrists, axillae, areolae, umbilicus, genitalia and buttocks. The face and scalp are spared in adults but involved in infants. Crusted (Norwegian) scabies in immunosuppression, Down syndrome or institutional care carries millions of mites and is highly infectious.",
      highlight: ["rash", "norwegian"],
    },
    {
      id: "treatment",
      label: "3 · Treat the patient and everyone else",
      description:
        "Permethrin 5% cream from the neck down, washed off after 8-14 hours, repeated after 7 days; or oral ivermectin 200 micrograms/kg repeated after 14 days. Treat all close contacts at the same time even if asymptomatic, and wash bedding and clothing at 60 °C or seal them for 72 hours. Post-scabetic itch can persist for weeks without reinfestation.",
      highlight: ["treatment", "diagnosis"],
    },
  ],
  parts: [
    {
      id: "mite",
      name: "Sarcoptes scabiei",
      role: "An eight-legged mite that completes its whole life cycle on human skin, burrowing into the stratum corneum to lay eggs.",
      clinical: "The mite is invisible to the naked eye; the burrow is a 1-10 mm wavy grey line ending in a vesicle. It survives away from the host for 24-72 hours, which determines how fomites are managed.",
      highYield: "Scabies is diagnosed by finding the mite, eggs or faeces on light-microscopy of a burrow scraping, or by dermoscopy showing the 'delta-wing jet' sign.",
      exam: "How is scabies confirmed?",
    },
    {
      id: "treatment",
      name: "Scabicidal treatment",
      role: "Kills the mite and its eggs; permethrin disrupts the mite's sodium channels while ivermectin paralyses it through glutamate-gated chloride channels.",
      clinical: "Permethrin is safe in pregnancy and children over 2 months; ivermectin is avoided in pregnancy and in children under 15 kg. Treat contacts simultaneously and repeat treatment after one week to kill newly hatched mites.",
      highYield: "Everyone in the household must be treated at the same time — treating only the itchy patient guarantees reinfestation.",
      exam: "Why is a second treatment course given one week after the first?",
    },
    {
      id: "norwegian",
      name: "Crusted scabies",
      role: "Failure of the usual immune response allows uncontrolled mite multiplication in thick hyperkeratotic scale.",
      clinical: "Generalised crusted plaques with minimal itch, occurring in HIV, malignancy, malnourished or institutionalised patients; a single crust can hold thousands of mites. Needs combined topical and oral treatment and isolation.",
      highYield: "Crusted scabies is the highly infectious form and may be misdiagnosed as psoriasis because itch is minimal.",
      exam: "A patient with HIV has widespread hyperkeratotic crusts and little itch. What is the diagnosis?",
    },
  ],
  quiz: [
    { question: "Where are scabies burrows classically found?", answer: "Finger web spaces, flexor wrists, axillae, areolae, umbilicus and genitalia.", nodeId: "mite" },
    { question: "When is the second scabies treatment given?", answer: "After 7 days (14 days for ivermectin), and contacts are treated at the same time.", nodeId: "treatment" },
    { question: "Which form of scabies is most infectious?", answer: "Crusted (Norwegian) scabies.", nodeId: "norwegian" },
  ],
};

const SLE: DiagramSpec = {
  id: "lupus-erythematosus",
  title: "Lupus Erythematosus — Skin to System",
  subtitle: "Discoid · subacute · systemic",
  kind: "pathway",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of lupus erythematosus: chronic discoid skin disease, subacute cutaneous lupus, and systemic lupus erythematosus with its malar rash, photosensitivity, mucocutaneous and haematological features, renal involvement, autoantibodies, and treatment from photoprotection and hydroxychloroquine to steroids and immunosuppression.",
  caption: "Schematic of the lupus erythematosus spectrum and its management.",
  objectives: [
    "Distinguish discoid, subacute and systemic lupus.",
    "Match the autoantibodies to the clinical pattern.",
    "Identify renal involvement and the treatment ladder.",
  ],
  nodes: [
    { id: "discoid", label: "Discoid lupus", sub: "scarring plaques · sun-exposed", x: 160, y: 145, w: 230, h: 84, color: "#38BDF8" },
    { id: "subacute", label: "Subacute cutaneous", sub: "annular · psoriasiform", x: 440, y: 145, w: 240, h: 84, color: "#FBBF24" },
    { id: "systemic", label: "Systemic lupus", sub: "malar rash · multi-system", x: 720, y: 145, w: 220, h: 82, color: "#F87171" },
    { id: "antibodies", label: "Autoantibodies", sub: "ANA · dsDNA · Sm", x: 160, y: 335, w: 230, h: 84, color: "#A78BFA" },
    { id: "renal", label: "Lupus nephritis", sub: "proteinuria · casts", x: 440, y: 335, w: 230, h: 82, color: "#34D399" },
    { id: "treatment", label: "Treatment", sub: "sun block · hydroxychloroquine · steroids", x: 710, y: 335, w: 250, h: 84, color: "#FB923C" },
  ],
  edges: [
    { from: "discoid", to: "systemic", dashed: true },
    { from: "subacute", to: "systemic" },
    { from: "systemic", to: "antibodies" },
    { from: "systemic", to: "renal" },
    { from: "antibodies", to: "treatment" },
    { from: "renal", to: "treatment" },
  ],
  stages: [
    {
      id: "spectrum",
      label: "1 · Cutaneous spectrum",
      description:
        "Discoid lupus: well-demarcated, scarring, hyperkeratotic plaques on sun-exposed skin with follicular plugging and pigmentary change; about 5% progress to systemic disease. Subacute cutaneous lupus: widespread non-scarring annular or psoriasiform lesions, strongly photosensitive and associated with anti-Ro. Systemic lupus has a malar (butterfly) rash sparing the nasolabial folds, photosensitivity, oral ulcers and non-scarring alopecia.",
      highlight: ["discoid", "subacute", "systemic"],
    },
    {
      id: "systemic-features",
      label: "2 · Systemic involvement and antibodies",
      description:
        "Joints (non-erosive), serositis (pleuritis, pericarditis), haematology (haemolytic anaemia, leucopenia, thrombocytopenia), neuropsychiatric lupus and antiphospholipid syndrome. ANA is sensitive but not specific; anti-dsDNA and anti-Sm are specific, anti-Ro with subacute disease and neonatal lupus, anti-histone with drug-induced lupus. Lupus nephritis presents with proteinuria, haematuria and red cell casts and is classified by biopsy.",
      highlight: ["antibodies", "renal", "systemic"],
    },
    {
      id: "management",
      label: "3 · Treatment",
      description:
        "All patients: photoprotection, vitamin D and hydroxychloroquine (also reduces flares and thrombosis). Acute flares and nephritis: corticosteroids, with mycophenolate or cyclophosphamide for severe renal disease. Biologics such as belimumab and anifrolumab for refractory disease; avoid sulfonamides and check for antiphospholipid antibodies before pregnancy.",
      highlight: ["treatment"],
    },
  ],
  parts: [
    {
      id: "systemic",
      name: "Systemic lupus erythematosus",
      role: "Immune-complex deposition in skin, kidney, joints and serosa produces the multisystem disease.",
      clinical: "Malar rash sparing the nasolabial folds, photosensitivity, oral ulcers, arthritis, serositis, cytopenias and renal disease; ACR or SLICC criteria are used for classification.",
      highYield: "The malar rash of lupus spares the nasolabial folds, which distinguishes it from seborrhoeic dermatitis and rosacea.",
      exam: "Which facial rash spares the nasolabial folds?",
    },
    {
      id: "antibodies",
      name: "Autoantibody profile",
      role: "Autoantibodies against nuclear antigens form immune complexes and mark particular disease patterns.",
      clinical: "ANA is positive in nearly all but is non-specific; anti-dsDNA correlates with nephritis and disease activity; anti-Sm is specific; anti-Ro causes subacute disease, neonatal lupus and congenital heart block. Anti-histone suggests drug-induced lupus.",
      highYield: "Anti-dsDNA and anti-Sm are specific for SLE; anti-histone points to drug-induced lupus (hydralazine, procainamide).",
      exam: "Which antibody is most specific for SLE and which correlates with nephritis?",
    },
    {
      id: "treatment",
      name: "Treatment of lupus",
      role: "Immunosuppression controls the autoimmune response; hydroxychloroquine reduces flares and thrombotic risk.",
      clinical: "All patients: sun protection, vitamin D and hydroxychloroquine. Acute flares and nephritis: corticosteroids with mycophenolate or cyclophosphamide. Belimumab and anifrolumab for refractory disease. Avoid sulfonamides and check antiphospholipid antibodies before pregnancy.",
      highYield: "Hydroxychloroquine is continued long term in SLE because it reduces flares and thrombotic events; it also needs annual retinal screening.",
      exam: "Which drug is given to every patient with SLE and why?",
    },
    {
      id: "renal",
      name: "Lupus nephritis",
      role: "Immune-complex glomerular deposition causes proteinuria, haematuria and progressive renal impairment.",
      clinical: "Screen with urinalysis and protein-to-creatinine ratio; biopsy for classification (classes I-VI). Class III and IV (proliferative) need corticosteroids with mycophenolate or cyclophosphamide.",
      highYield: "Sterile pyuria with proteinuria and red cell casts in a young woman suggests lupus nephritis until proven otherwise.",
      exam: "Which biopsy class of lupus nephritis is treated with immunosuppression?",
    },
  ],
  quiz: [
    { question: "Which rash spares the nasolabial folds?", answer: "The malar rash of systemic lupus erythematosus.", nodeId: "systemic" },
    { question: "Which antibody is associated with neonatal lupus and congenital heart block?", answer: "Anti-Ro (SSA).", nodeId: "antibodies" },
    { question: "What is the first-line systemic treatment for chronic cutaneous lupus?", answer: "Hydroxychloroquine with photoprotection.", nodeId: "treatment" },
  ],
};

const PSORIASIS: DiagramSpec = {
  id: "psoriasis",
  title: "Psoriasis — Morphology and Treatment Ladder",
  subtitle: "Plaque · guttate · pustular · erythrodermic",
  kind: "pathway",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of psoriasis: accelerated epidermal turnover, the clinical variants from chronic plaque to guttate, pustular and erythrodermic disease, the Auspitz sign, Koebner phenomenon and nail pitting, psoriatic arthritis, and the treatment ladder from topical agents through phototherapy to methotrexate and biologics.",
  caption: "Schematic of psoriasis variants and the stepwise treatment ladder.",
  objectives: [
    "Describe the pathogenesis and the signs that support the diagnosis.",
    "Distinguish the clinical variants and their triggers.",
    "Climb the treatment ladder and recognise psoriatic arthritis.",
  ],
  nodes: [
    { id: "pathogenesis", label: "Pathogenesis", sub: "turnover 3-5 days · Th17/IL-23", x: 160, y: 145, w: 240, h: 84, color: "#F87171" },
    { id: "plaque", label: "Chronic plaque", sub: "extensor surfaces · silvery scale", x: 440, y: 145, w: 250, h: 84, color: "#38BDF8" },
    { id: "variants", label: "Other variants", sub: "guttate · pustular · erythrodermic", x: 715, y: 145, w: 240, h: 84, color: "#FBBF24" },
    { id: "signs", label: "Bedside signs", sub: "Auspitz · Koebner · pitting", x: 160, y: 335, w: 230, h: 82, color: "#34D399" },
    { id: "arthritis", label: "Psoriatic arthritis", sub: "DIP · dactylitis · enthesitis", x: 440, y: 335, w: 240, h: 84, color: "#A78BFA" },
    { id: "treatment", label: "Treatment ladder", sub: "topical · phototherapy · biologic", x: 715, y: 335, w: 240, h: 84, color: "#FB923C" },
  ],
  edges: [
    { from: "pathogenesis", to: "plaque" },
    { from: "plaque", to: "variants" },
    { from: "plaque", to: "signs" },
    { from: "plaque", to: "arthritis", dashed: true },
    { from: "signs", to: "treatment" },
    { from: "arthritis", to: "treatment" },
  ],
  stages: [
    {
      id: "pathogenesis",
      label: "1 · Pathogenesis and morphology",
      description:
        "A Th1/Th17 and IL-23 driven immune response accelerates keratinocyte proliferation, so the epidermis turns over in 3-5 days instead of 28 and the stratum corneum is retained as silvery scale over a well-demarcated erythematous plaque. Favoured sites are the extensor surfaces of elbows, knees and scalp, the sacrum and the nails.",
      highlight: ["pathogenesis", "plaque"],
    },
    {
      id: "variants",
      label: "2 · Variants and bedside signs",
      description:
        "Guttate psoriasis: multiple small drop-like lesions after streptococcal pharyngitis, especially in children. Pustular: sterile pustules on palms and soles, or generalised with fever. Erythrodermic: over 90% of the body surface, a dermatological emergency. Auspitz sign (pinpoint bleeding on scale removal), Koebner phenomenon (lesions at trauma), oil-drop nail discolouration and pitting support the diagnosis.",
      highlight: ["variants", "signs"],
    },
    {
      id: "treatment",
      label: "3 · Treatment ladder and arthritis",
      description:
        "Topical: emollients, topical corticosteroids and vitamin D analogues, with coal tar or dithranol. Phototherapy (narrowband UVB, PUVA) for extensive disease. Systemic: methotrexate for severe disease and psoriatic arthritis, ciclosporin, acitretin and apremilast; biologics against TNF, IL-17 and IL-23 for refractory disease. Up to 30% have arthritis with DIP involvement, dactylitis and enthesitis, often HLA-B27 associated.",
      highlight: ["treatment", "arthritis"],
    },
  ],
  parts: [
    {
      id: "plaque",
      name: "Chronic plaque psoriasis",
      role: "Accelerated keratinocyte turnover produces thick silvery scale over well-demarcated erythema.",
      clinical: "Symmetrical plaques on the extensor surfaces of elbows and knees, scalp, sacrum and umbilicus, with nail pitting. Auspitz sign, Koebner phenomenon and a symmetrical distribution are characteristic.",
      highYield: "Removing the scale gives pinpoint bleeding (Auspitz sign), and trauma induces new lesions (Koebner phenomenon).",
      exam: "What does the Auspitz sign describe?",
    },
    {
      id: "variants",
      name: "Guttate and pustular variants",
      role: "Exogenous triggers — streptococcal infection, drugs and stress — shift the disease pattern.",
      clinical: "Guttate lesions 1-2 weeks after pharyngitis in children, generalised pustular psoriasis with fever and hypocalcaemia, and erythrodermic disease with thermoregulatory failure.",
      highYield: "Guttate psoriasis after sore throat in a child is a classic exam vignette; generalised pustular psoriasis is a medical emergency.",
      exam: "A child develops sudden small drop-like plaques 2 weeks after a sore throat. What is the diagnosis and treatment?",
    },
    {
      id: "treatment",
      name: "Treatment ladder",
      role: "Steps up from topical agents to narrowband UVB and systemic immunosuppression according to extent and arthritis.",
      clinical: "Methotrexate treats severe disease and psoriatic arthritis; screen for hepatitis and monitor liver as well as alcohol intake. Biologics (TNF, IL-17, IL-23 inhibitors) are for refractory disease; avoid systemic steroids for ordinary plaque disease because of rebound.",
      highYield: "Systemic corticosteroids are avoided in plaque psoriasis — withdrawal can trigger generalised pustular disease.",
      exam: "Which disease-modifying drug is first-line for severe psoriasis with arthritis?",
    },
  ],
  quiz: [
    { question: "What is the Auspitz sign?", answer: "Pinpoint bleeding when the scale of a psoriasis plaque is removed.", nodeId: "plaque" },
    { question: "Which infection precipitates guttate psoriasis?", answer: "Streptococcal pharyngitis.", nodeId: "variants" },
    { question: "Which systemic drug is used for psoriasis with arthritis?", answer: "Methotrexate.", nodeId: "treatment" },
  ],
};

// ── Psychiatry: mental state exam to drugs ────────────

const PSYCHOPATHOLOGY: DiagramSpec = {
  id: "psychopathology",
  title: "Psychopathology — The Mental State Examination",
  subtitle: "What to describe and what it means",
  kind: "chart",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of the mental state examination domains — appearance and behaviour, speech, mood and affect, thought form and content, perception, cognition and insight — with the psychopathology described in each and the organic-versus-functional distinction.",
  caption: "Structured map of the psychiatric mental state examination.",
  objectives: [
    "Describe each domain of the mental state examination in order.",
    "Recognise formal thought disorder and delusional content.",
    "Use the examination to separate organic from functional illness.",
  ],
  nodes: [
    { id: "appearance", label: "Appearance & behaviour", sub: "grooming · eye contact · psychomotor", x: 160, y: 140, w: 240, h: 84, color: "#38BDF8" },
    { id: "speech", label: "Speech", sub: "rate · volume · pressure", x: 445, y: 140, w: 220, h: 82, color: "#34D399" },
    { id: "mood", label: "Mood & affect", sub: "subjective · objective · congruent", x: 700, y: 140, w: 240, h: 84, color: "#FBBF24" },
    { id: "thought", label: "Thought", sub: "form: flight · content: delusion", x: 160, y: 330, w: 240, h: 84, color: "#A78BFA" },
    { id: "perception", label: "Perception", sub: "illusion · hallucination", x: 445, y: 330, w: 220, h: 82, color: "#FB923C" },
    { id: "cognition", label: "Cognition & insight", sub: "MMSE · judgement · organic clues", x: 700, y: 330, w: 240, h: 84, color: "#F87171" },
  ],
  edges: [
    { from: "appearance", to: "speech" },
    { from: "speech", to: "mood" },
    { from: "mood", to: "thought" },
    { from: "thought", to: "perception" },
    { from: "perception", to: "cognition" },
  ],
  stages: [
    {
      id: "objective",
      label: "1 · Observed domains",
      description:
        "Appearance and behaviour: dress, hygiene, eye contact, rapport, psychomotor activity and catatonic features. Speech: rate, volume, quantity, pressure of speech (mania) or poverty (depression). Mood is the patient's own report; affect is the observed emotional tone, and congruency describes whether it matches the stated mood.",
      highlight: ["appearance", "speech", "mood"],
    },
    {
      id: "thought-perception",
      label: "2 · Thought and perception",
      description:
        "Formal thought disorder: circumstantiality, tangentiality, flight of ideas, loosening of associations, word salad, neologisms, perseveration and thought block. Content: delusions (persecutory, grandiose, reference, control, guilt, nihilistic), obsessions and overvalued ideas. Perception: illusions (misinterpretation of a real stimulus) and hallucinations (perception without a stimulus).",
      highlight: ["thought", "perception"],
    },
    {
      id: "organic",
      label: "3 · Organic versus functional",
      description:
        "Disorientation, fluctuating attention, clouded consciousness, visual or tactile hallucinations, early memory loss and neurological signs point to an organic cause (delirium, dementia, substance use). Preserved orientation with auditory hallucinations, intact cognition and insight into being ill favour a functional psychosis.",
      highlight: ["cognition", "perception"],
    },
  ],
  parts: [
    {
      id: "mood",
      name: "Mood and affect",
      role: "Mood is the sustained emotional state the patient reports; affect is the outward expression observed during the interview.",
      clinical: "Describe mood in the patient's own words, then affect by quality, range, reactivity and congruency. Flat affect suggests schizophrenia or severe depression; labile affect suggests organic disease; incongruous affect (smiling while describing grief) suggests schizophrenia.",
      highYield: "Mood is subjective and affect is objective; congruency describes whether the observed affect matches the stated mood.",
      exam: "A patient says she feels hopeless but laughs throughout the interview. How do you describe the affect?",
    },
    {
      id: "thought",
      name: "Thought disorder",
      role: "Form describes how thoughts are connected and content describes what is believed; both are assessed from speech.",
      clinical: "Flight of ideas with pressure of speech in mania; loosening of associations with derailment in schizophrenia; thought insertion, withdrawal or broadcasting are passivity phenomena.",
      highYield: "Formal thought disorder (derailment, neologisms) is characteristic of schizophrenia; flight of ideas is typical of mania.",
      exam: "A patient's speech jumps between unrelated topics with invented words. Which domain is abnormal?",
    },
    {
      id: "cognition",
      name: "Cognition and insight",
      role: "Orientation, attention, memory and executive function localise a cognitive deficit; insight describes awareness of illness.",
      clinical: "Fluctuating attention with disorientation suggests delirium; progressive short-term memory loss with preserved alertness suggests dementia. Poor insight is common in psychosis and in mania; preserved insight favours anxiety or depression.",
      highYield: "Delirium is distinguished from dementia by fluctuating attention and clouded consciousness, not by the severity of memory loss.",
      exam: "How do you distinguish delirium from dementia at the bedside?",
    },
    {
      id: "perception",
      name: "Hallucination versus illusion",
      role: "An illusion misinterprets an existing stimulus; a hallucination occurs without any external stimulus.",
      clinical: "Auditory hallucinations in schizophrenia are often third-person or commenting; visual hallucinations suggest organic disease, delirium tremens or Lewy body dementia; tactile ('formication') suggests stimulant intoxication.",
      highYield: "Visual hallucinations point to an organic cause, while auditory hallucinations are the commonest in functional psychosis.",
      exam: "A patient sees insects crawling on the skin with no stimulus. What is this called and what does it suggest?",
    },
  ],
  quiz: [
    { question: "What is the difference between mood and affect?", answer: "Mood is the patient's subjective report; affect is the observed emotional expression.", nodeId: "mood" },
    { question: "Which perceptual abnormality occurs without a stimulus?", answer: "A hallucination.", nodeId: "perception" },
    { question: "Which domain distinguishes delirium from dementia?", answer: "Attention and orientation — fluctuating in delirium.", nodeId: "cognition" },
  ],
};

const PERCEPTION: DiagramSpec = {
  id: "perception-disorders",
  title: "Disorders of Perception",
  subtitle: "Illusion · hallucination · special phenomena",
  kind: "chart",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of perceptual disorders: illusions, true hallucinations by modality (auditory, visual, tactile, olfactory and gustatory), pseudo-hallucinations, and the special phenomena of autoscopy, phantom limb and synaesthesia, with the conditions each suggests.",
  caption: "Classification chart of perceptual disorders.",
  objectives: [
    "Separate illusion, hallucination and pseudo-hallucination.",
    "Link each modality of hallucination to its likely cause.",
    "Recognise the special perceptual phenomena in exams.",
  ],
  nodes: [
    { id: "illusion", label: "Illusion", sub: "misinterpreted real stimulus", x: 165, y: 145, w: 240, h: 84, color: "#38BDF8" },
    { id: "hallucination", label: "Hallucination", sub: "no external stimulus", x: 450, y: 145, w: 230, h: 84, color: "#F87171" },
    { id: "pseudo", label: "Pseudo-hallucination", sub: "in inner space · insight kept", x: 720, y: 145, w: 240, h: 84, color: "#A78BFA" },
    { id: "auditory", label: "Auditory", sub: "schizophrenia · third person", x: 160, y: 330, w: 220, h: 82, color: "#FBBF24" },
    { id: "visual", label: "Visual", sub: "delirium · Lewy body · DTs", x: 420, y: 330, w: 230, h: 84, color: "#FB923C" },
    { id: "special", label: "Special phenomena", sub: "autoscopy · phantom · synaesthesia", x: 690, y: 330, w: 260, h: 84, color: "#34D399" },
  ],
  edges: [
    { from: "illusion", to: "auditory", dashed: true },
    { from: "hallucination", to: "auditory" },
    { from: "hallucination", to: "visual" },
    { from: "hallucination", to: "special" },
    { from: "pseudo", to: "auditory", dashed: true },
  ],
  stages: [
    {
      id: "definition",
      label: "1 · Definitions",
      description:
        "A true hallucination is a perception without any external object, occurring in outer objective space, and is experienced as real. An illusion is a misinterpretation of a real external stimulus (a shadow seen as a figure). A pseudo-hallucination is perceived in inner subjective space, is recognised as unreal, and is under voluntary control.",
      highlight: ["illusion", "hallucination", "pseudo"],
    },
    {
      id: "modality",
      label: "2 · Hallucinations by modality",
      description:
        "Auditory: third-person, commenting or commanding voices in schizophrenia; elementary sounds in organic disease. Visual: delirium, alcohol withdrawal, Lewy body dementia, occipital lesions and migraine. Tactile: formication with stimulants and alcohol withdrawal. Olfactory and gustatory: temporal lobe epilepsy and psychosis.",
      highlight: ["auditory", "visual"],
    },
    {
      id: "special",
      label: "3 · Special phenomena",
      description:
        "Autoscopy: seeing one's own body from outside. Phantom limb: persistent perception of an amputated limb. Synaesthesia: stimulation of one sense evoking another. Charles Bonnet syndrome: formed visual hallucinations with preserved insight in visual loss. Hypnagogic and hypnopompic hallucinations occur at sleep onset or offset.",
      highlight: ["special"],
    },
  ],
  parts: [
    {
      id: "hallucination",
      name: "Hallucination",
      role: "A perception generated without an external stimulus, in outer space and experienced as real.",
      clinical: "Ask about modality, timing, insight and accompanying delirium. Command hallucinations are a suicide risk and need urgent assessment; a first episode in later life warrants organic investigation.",
      highYield: "Auditory hallucinations are the commonest in schizophrenia, but visual hallucinations strongly suggest an organic cause.",
      exam: "A 70-year-old with Parkinson's disease develops vivid formed visual hallucinations with preserved insight. Diagnosis?",
    },
    {
      id: "pseudo",
      name: "Pseudo-hallucination",
      role: "A vivid perception in inner subjective space that the patient recognises as unreal and can influence voluntarily.",
      clinical: "Described as 'in my mind's eye' rather than out in the world; retained insight distinguishes it from a true hallucination. Occurs in fatigue, bereavement, personality disorder and some functional illness.",
      highYield: "Location in inner space, retained insight and voluntary control separate a pseudo-hallucination from a true hallucination.",
      exam: "How do you distinguish a pseudo-hallucination from a true hallucination?",
    },
    {
      id: "visual",
      name: "Visual hallucinations",
      role: "Generated by cortical or brainstem dysfunction, from delirium to Lewy body disease and occipital lesions.",
      clinical: "Fluctuating, well-formed and detailed in Lewy body dementia; Lilliputian (small people) in alcohol withdrawal; teichopsia with migraine; hemianopic in occipital lesions. Charles Bonnet syndrome occurs with visual loss and preserved insight.",
      highYield: "Visual hallucinations with fluctuating cognition and parkinsonism suggest Lewy body dementia, not Alzheimer's disease.",
      exam: "Which dementia causes recurrent detailed visual hallucinations?",
    },
    {
      id: "special",
      name: "Autoscopy and phantom phenomena",
      role: "Mismatch between the body schema and sensory input produces the perception of a body part or the self that is not there.",
      clinical: "Autoscopy (heautoscopy) occurs in schizophrenia, temporal lobe epilepsy, migraine and parietal lesions. Phantom limb follows amputation and is treated with mirror therapy, gabapentin or a prosthesis.",
      highYield: "Phantom limb pain is cortical reorganisation, not a sign of wound complications.",
      exam: "What is autoscopy?",
    },
  ],
  quiz: [
    { question: "What is a pseudo-hallucination?", answer: "A perception in inner space, recognised as unreal and under voluntary control.", nodeId: "pseudo" },
    { question: "Which hallucination modality suggests an organic cause?", answer: "Visual hallucinations.", nodeId: "visual" },
    { question: "What is formication?", answer: "Tactile hallucinations of insects crawling on the skin.", nodeId: "hallucination" },
  ],
};

const SCHIZOPHRENIA: DiagramSpec = {
  id: "schizophrenia",
  title: "Schizophrenia — Symptoms, Diagnosis and Treatment",
  subtitle: "Dopamine · positive and negative symptoms",
  kind: "pathway",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of schizophrenia: the dopamine and glutamate hypotheses, positive, negative and cognitive symptom clusters, Schneider's first-rank symptoms, diagnostic duration criteria, antipsychotic treatment from typical to clozapine, and the side-effect and prognosis profile.",
  caption: "Schematic of schizophrenia from mechanism to treatment.",
  objectives: [
    "Group symptoms into positive, negative and cognitive clusters.",
    "Apply the diagnostic criteria and exclude organic causes.",
    "Choose antipsychotic treatment and recognise its side-effects.",
  ],
  nodes: [
    { id: "mechanism", label: "Mechanism", sub: "mesolimbic dopamine · glutamate", x: 165, y: 145, w: 240, h: 84, color: "#A78BFA" },
    { id: "positive", label: "Positive symptoms", sub: "delusions · hallucinations", x: 450, y: 145, w: 230, h: 84, color: "#F87171" },
    { id: "negative", label: "Negative symptoms", sub: "avolition · blunted affect", x: 720, y: 145, w: 230, h: 84, color: "#38BDF8" },
    { id: "cognitive", label: "Cognitive symptoms", sub: "attention · working memory", x: 165, y: 330, w: 230, h: 84, color: "#FBBF24" },
    { id: "diagnosis", label: "Diagnosis", sub: "6 months · exclude organic", x: 435, y: 330, w: 230, h: 84, color: "#34D399" },
    { id: "treatment", label: "Treatment", sub: "atypical · clozapine", x: 705, y: 330, w: 230, h: 84, color: "#FB923C" },
  ],
  edges: [
    { from: "mechanism", to: "positive" },
    { from: "mechanism", to: "negative" },
    { from: "positive", to: "diagnosis" },
    { from: "negative", to: "diagnosis" },
    { from: "cognitive", to: "diagnosis" },
    { from: "diagnosis", to: "treatment" },
  ],
  stages: [
    {
      id: "symptoms",
      label: "1 · Symptom clusters",
      description:
        "Positive: delusions, hallucinations, disorganised speech and behaviour. Negative: affective flattening, alogia, avolition, anhedonia and social withdrawal, which predict poorer function. Cognitive: impaired attention, working memory and executive function. Schneider's first-rank symptoms are audible thoughts, voices arguing or commenting, thought insertion, withdrawal or broadcasting, made feelings, impulses or acts, and delusional perception.",
      highlight: ["positive", "negative", "cognitive"],
    },
    {
      id: "diagnosis",
      label: "2 · Diagnosis",
      description:
        "Continuous signs for at least 6 months with at least 1 month of active symptoms, and functional decline. Exclude substance use, temporal lobe epilepsy, delirium, Wilson's disease and other organic causes with history, examination and targeted tests. Prodrome and the at-risk mental state precede the first episode by months to years.",
      highlight: ["diagnosis"],
    },
    {
      id: "treatment",
      label: "3 · Treatment and prognosis",
      description:
        "Atypicals (risperidone, olanzapine, quetiapine) are first-line because extrapyramidal effects are fewer; clozapine is for treatment resistance but needs blood monitoring for agranulocytosis. Long-acting injectables help adherence. Psychosocial treatment includes CBT for psychosis, family intervention and supported employment. About 20% have a chronic course; early treatment and shorter duration of untreated psychosis improve outcome.",
      highlight: ["treatment", "mechanism"],
    },
  ],
  parts: [
    {
      id: "positive",
      name: "Positive symptoms",
      role: "Excess of normal function from mesolimbic dopamine hyperactivity and aberrant salience.",
      clinical: "Persecutory delusions and auditory hallucinations; respond best to dopamine blockade. Command hallucinations and delusions of control raise the risk of violence and suicide.",
      highYield: "Positive symptoms respond to antipsychotics; negative and cognitive symptoms respond poorly and predict function.",
      exam: "A patient believes thoughts are being inserted into his head. What is this called?",
    },
    {
      id: "diagnosis",
      name: "Diagnostic criteria",
      role: "Requires sustained psychotic symptoms with functional decline and exclusion of organic and substance causes.",
      clinical: "Continuous signs for 6 months with at least 1 month of active symptoms; exclude substance use, temporal lobe epilepsy, delirium and metabolic disease. First-episode psychosis needs baseline bloods, urine drug screen and consideration of imaging.",
      highYield: "A brief psychotic episode lasting under 1 month is not schizophrenia; schizophreniform disorder lasts 1-6 months.",
      exam: "What is the minimum duration of symptoms required for schizophrenia?",
    },
    {
      id: "treatment",
      name: "Antipsychotic treatment",
      role: "D2 receptor blockade in the mesolimbic pathway controls positive symptoms.",
      clinical: "Typicals cause extrapyramidal effects and hyperprolactinaemia; atypicals add 5-HT2A blockade and cause weight gain, diabetes and QT prolongation. Clozapine is for refractory disease; monitor for agranulocytosis and myocarditis.",
      highYield: "Clozapine is the only antipsychotic with proven efficacy in treatment-resistant schizophrenia, and it requires regular white cell counts.",
      exam: "A patient has failed two antipsychotics. What is the next step and what monitoring is required?",
    },
    {
      id: "negative",
      name: "Negative symptoms",
      role: "Reduction of normal function, linked to hypofrontality and to glutamate and dopamine deficits rather than to dopamine excess.",
      clinical: "Apathy, blunted affect, poverty of speech and social withdrawal may be primary or secondary to positive symptoms, depression, extrapyramidal effects or institutionalisation. They are the main determinant of long-term disability.",
      highYield: "Negative symptoms are a better predictor of long-term outcome than positive symptoms, and respond poorly to antipsychotics.",
      exam: "Which symptom cluster predicts long-term function in schizophrenia?",
    },
  ],
  quiz: [
    { question: "What duration of continuous symptoms is needed to diagnose schizophrenia?", answer: "At least 6 months, with at least 1 month of active symptoms.", nodeId: "diagnosis" },
    { question: "Which drug is used in treatment-resistant schizophrenia?", answer: "Clozapine, with regular white cell monitoring.", nodeId: "treatment" },
    { question: "What are Schneider's first-rank symptoms?", answer: "Audible thoughts, arguing or commenting voices, thought insertion, withdrawal or broadcasting, made feelings, impulses or acts, and delusional perception.", nodeId: "positive" },
  ],
};

const MOOD: DiagramSpec = {
  id: "mood-disorders",
  title: "Mood Disorders — Depression to Bipolar",
  subtitle: "Criteria · bipolar I and II · treatment",
  kind: "pathway",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of mood disorders: the depressive episode criteria and the mania criteria, bipolar I versus bipolar II, postpartum psychosis and suicide risk, and the treatment from SSRIs and psychotherapy to lithium, ECT and mood stabilisers.",
  caption: "Schematic of mood disorder diagnosis and treatment.",
  objectives: [
    "Apply the symptom criteria for a depressive and a manic episode.",
    "Distinguish bipolar I from bipolar II.",
    "Choose treatment by polarity and assess suicide risk.",
  ],
  nodes: [
    { id: "depression", label: "Depressive episode", sub: "2 weeks · 5 of 9 symptoms", x: 165, y: 145, w: 240, h: 84, color: "#38BDF8" },
    { id: "mania", label: "Manic episode", sub: "1 week · elevated mood", x: 450, y: 145, w: 230, h: 84, color: "#F87171" },
    { id: "bipolar", label: "Bipolar I / II", sub: "mania vs hypomania", x: 720, y: 145, w: 220, h: 82, color: "#FBBF24" },
    { id: "risk", label: "Suicide risk", sub: "plan · intent · means", x: 165, y: 330, w: 220, h: 82, color: "#A78BFA" },
    { id: "postpartum", label: "Postpartum disorders", sub: "blues · depression · psychosis", x: 425, y: 330, w: 240, h: 84, color: "#FB923C" },
    { id: "treatment", label: "Treatment", sub: "SSRI · lithium · ECT", x: 705, y: 330, w: 230, h: 84, color: "#34D399" },
  ],
  edges: [
    { from: "depression", to: "bipolar" },
    { from: "mania", to: "bipolar" },
    { from: "depression", to: "risk", dashed: true },
    { from: "depression", to: "treatment" },
    { from: "bipolar", to: "treatment" },
    { from: "postpartum", to: "treatment", dashed: true },
  ],
  stages: [
    {
      id: "criteria",
      label: "1 · Episode criteria",
      description:
        "Depressive episode: at least 5 of 9 symptoms for 2 weeks, including depressed mood or anhedonia, with sleep, appetite, energy, concentration, psychomotor, worthlessness, guilt and suicidal ideation. Manic episode: at least 1 week of elevated or irritable mood with grandiosity, decreased need for sleep, pressured speech, flight of ideas, distractibility, increased activity and risky behaviour.",
      highlight: ["depression", "mania"],
    },
    {
      id: "bipolar",
      label: "2 · Bipolar I versus II",
      description:
        "Bipolar I requires a full manic episode, often with psychosis and hospitalisation; bipolar II has hypomania (4 days, no psychosis or marked impairment) with major depression. Mixed features carry both polarities. Rapid cycling is at least 4 episodes a year, commoner in women and with hypothyroidism.",
      highlight: ["bipolar"],
    },
    {
      id: "treatment",
      label: "3 · Treatment and risk",
      description:
        "Depression: CBT or interpersonal therapy with an SSRI; ECT for severe or psychotic depression and for refusal of food. Bipolar: lithium, valproate or an atypical antipsychotic, with antidepressant monotherapy avoided because of switch to mania. Postpartum psychosis is a psychiatric emergency needing admission and ECT. Ask directly about suicidal ideation, plan, intent and means at every assessment.",
      highlight: ["treatment", "risk", "postpartum"],
    },
  ],
  parts: [
    {
      id: "depression",
      name: "Major depressive episode",
      role: "Monoamine and HPA-axis dysfunction produces pervasive low mood, anhedonia and biological symptoms.",
      clinical: "Two weeks of low mood or anhedonia with weight, sleep, psychomotor, energy, concentration, worthlessness and suicidal symptoms; a diurnal variation worse in the morning and early waking suggest melancholia.",
      highYield: "At least 5 symptoms for 2 weeks, and either low mood or anhedonia must be present; psychotic depression needs an antipsychotic with the antidepressant or ECT.",
      exam: "How many symptoms and for how long are needed for a major depressive episode?",
    },
    {
      id: "mania",
      name: "Manic episode",
      role: "Sustained elevation of mood and activity with reduced need for sleep and disinhibited behaviour.",
      clinical: "At least 1 week of elevated or irritable mood with grandiosity, decreased need for sleep, pressured speech, flight of ideas, distractibility, increased goal-directed activity and risky behaviour; psychosis may be present. Needs urgent control with a mood stabiliser or antipsychotic.",
      highYield: "Decreased need for sleep is a core feature of mania and distinguishes it from insomnia, where the patient wants to sleep but cannot.",
      exam: "Which symptom best distinguishes mania from hypomania?",
    },
    {
      id: "bipolar",
      name: "Bipolar disorder",
      role: "Dysregulation of mood and circadian rhythm produces recurrent shifts between elevated and depressed states.",
      clinical: "Bipolar I has full mania; bipolar II has hypomania with depression. Screen every depressed patient for a past manic or hypomanic episode before starting an antidepressant.",
      highYield: "Antidepressant monotherapy in bipolar disorder risks a switch to mania or rapid cycling — a mood stabiliser is needed.",
      exam: "A patient started on an SSRI becomes euphoric, sleepless and grandiose. What happened and what should have been given?",
    },
    {
      id: "treatment",
      name: "Mood stabilisers and ECT",
      role: "Lithium and valproate dampen mood cycling; ECT produces a controlled seizure for severe or treatment-resistant illness.",
      clinical: "Lithium has a narrow therapeutic index (0.6-1.0 mmol/L) and causes tremor, nephrogenic diabetes insipidus, hypothyroidism and toxicity with dehydration or NSAIDs. ECT is indicated for severe depression with psychosis, catatonia, refusal of food and high suicide risk.",
      highYield: "Lithium toxicity presents with coarse tremor, ataxia, vomiting, confusion and seizures; it is precipitated by dehydration, diuretics and NSAIDs.",
      exam: "Which investigation must be done before starting lithium, and which drugs interact with it?",
    },
  ],
  quiz: [
    { question: "What duration defines a manic episode?", answer: "At least 1 week, or any duration if hospitalisation is needed.", nodeId: "mania" },
    { question: "What distinguishes bipolar II from bipolar I?", answer: "Hypomania without full mania or psychosis.", nodeId: "bipolar" },
    { question: "When is ECT indicated in mood disorders?", answer: "Severe or psychotic depression, catatonia, refusal of food and high suicide risk.", nodeId: "treatment" },
  ],
};

const PSYCH_DRUGS: DiagramSpec = {
  id: "psychotropic-drugs",
  title: "Psychotropic Drugs — Classes and Toxicity",
  subtitle: "Receptor to adverse effect",
  kind: "mechanism",
  visualizationType: "pharmacology-simulation",
  summary:
    "Diagram of psychotropic drugs grouped by mechanism: antipsychotics through D2 blockade, antidepressants through monoamine reuptake and MAO inhibition, mood stabilisers, and benzodiazepines through GABA-A, with the characteristic adverse effects from extrapyramidal effects and serotonin syndrome to neuroleptic malignant syndrome and lithium toxicity.",
  caption: "Schematic of psychotropic drug classes and their characteristic toxicities.",
  objectives: [
    "Match each drug class to its molecular target.",
    "Recognise the toxidrome of each class.",
    "Choose the right drug for the clinical scenario.",
  ],
  nodes: [
    { id: "antipsychotic", label: "Antipsychotics", sub: "D2 · 5-HT2A blockade", x: 160, y: 145, w: 230, h: 84, color: "#A78BFA" },
    { id: "antidepressant", label: "Antidepressants", sub: "SERT · NET · MAO", x: 440, y: 145, w: 230, h: 84, color: "#38BDF8" },
    { id: "stabiliser", label: "Mood stabilisers", sub: "lithium · valproate", x: 715, y: 145, w: 220, h: 82, color: "#FBBF24" },
    { id: "benzodiazepine", label: "Benzodiazepines", sub: "GABA-A positive modulation", x: 160, y: 330, w: 250, h: 84, color: "#34D399" },
    { id: "eps", label: "Extrapyramidal effects", sub: "dystonia · akathisia · tardive", x: 445, y: 330, w: 250, h: 84, color: "#F87171" },
    { id: "toxidromes", label: "Toxidromes", sub: "serotonin · NMS · lithium", x: 720, y: 330, w: 230, h: 84, color: "#FB923C" },
  ],
  edges: [
    { from: "antipsychotic", to: "eps" },
    { from: "antipsychotic", to: "toxidromes" },
    { from: "antidepressant", to: "toxidromes" },
    { from: "stabiliser", to: "toxidromes" },
    { from: "benzodiazepine", to: "toxidromes", dashed: true },
  ],
  stages: [
    {
      id: "classes",
      label: "1 · Classes and targets",
      description:
        "Antipsychotics block D2 (and 5-HT2A if atypical). Antidepressants block serotonin and noradrenaline reuptake (SSRI, SNRI, TCA) or inhibit monoamine oxidase (MAOI). Mood stabilisers act on inositol signalling (lithium) or GABA and sodium channels (valproate). Benzodiazepines are positive allosteric modulators at GABA-A and increase chloride channel opening frequency.",
      highlight: ["antipsychotic", "antidepressant", "stabiliser", "benzodiazepine"],
    },
    {
      id: "adverse",
      label: "2 · Characteristic adverse effects",
      description:
        "Antipsychotics: acute dystonia, akathisia, parkinsonism, tardive dyskinesia, hyperprolactinaemia, weight gain, QT prolongation and agranulocytosis with clozapine. SSRIs: gastrointestinal upset, hyponatraemia, sexual dysfunction and bleeding risk. TCAs are lethal in overdose with arrhythmia. Lithium: tremor, hypothyroidism, nephrogenic diabetes insipidus and toxicity.",
      highlight: ["eps"],
    },
    {
      id: "toxidromes",
      label: "3 · Toxidromes",
      description:
        "Serotonin syndrome: clonus, hyperreflexia, agitation, hyperthermia and diarrhoea after serotonergic combination (SSRI with MAOI, tramadol or triptan) — stop the drug and give cyproheptadine or benzodiazepines. Neuroleptic malignant syndrome: rigidity, fever, autonomic instability and raised creatine kinase after dopamine blockade — stop the drug, cool, and use dantrolene or bromocriptine. Lithium toxicity: coarse tremor, ataxia, vomiting and seizures, precipitated by dehydration, diuretics and NSAIDs.",
      highlight: ["toxidromes"],
    },
  ],
  parts: [
    {
      id: "antipsychotic",
      name: "Antipsychotics",
      role: "D2 blockade in the mesolimbic pathway controls psychosis; 5-HT2A blockade in atypicals reduces extrapyramidal effects.",
      clinical: "Typicals cause more extrapyramidal effects and hyperprolactinaemia; atypicals cause more metabolic syndrome. Clozapine needs white cell monitoring.",
      highYield: "Tardive dyskinesia appears after months of treatment and may be irreversible; acute dystonia appears within hours and responds to anticholinergics.",
      exam: "A patient on haloperidol develops a stiff neck and upward gaze within hours. What is it and how is it treated?",
    },
    {
      id: "benzodiazepine",
      name: "Benzodiazepines",
      role: "Positive allosteric modulation at GABA-A increases the frequency of chloride channel opening, producing anxiolysis, sedation, hypnosis, muscle relaxation and anterograde amnesia.",
      clinical: "Short-term use for anxiety, alcohol withdrawal and procedural sedation. Cause dependence, tolerance and withdrawal seizures; avoid in respiratory disease, myasthenia and the elderly. Flumazenil reverses effect but may precipitate seizures.",
      highYield: "Benzodiazepines increase the frequency of GABA-A channel opening, whereas barbiturates increase the duration.",
      exam: "How does a benzodiazepine differ from a barbiturate at the GABA-A receptor?",
    },
    {
      id: "antidepressant",
      name: "Antidepressants",
      role: "Increasing synaptic serotonin and noradrenaline restores mood and sleep regulation over weeks.",
      clinical: "SSRIs are first-line because of safety in overdose; TCAs are dangerous in overdose (wide QRS, arrhythmia) and anticholinergic. MAOIs cause a hypertensive crisis with tyramine-rich food and serotonin syndrome with serotonergic drugs. Full effect takes 4-6 weeks.",
      highYield: "In tricyclic overdose, sodium bicarbonate is given for a widened QRS — the arrhythmia, not the mood, is what kills.",
      exam: "Which antidepressant overdose causes a wide QRS, and how is it treated?",
    },
    {
      id: "toxidromes",
      name: "Serotonin syndrome and NMS",
      role: "Excess serotonergic transmission or abrupt dopamine blockade produces hyperthermic emergencies.",
      clinical: "Serotonin syndrome: clonus and hyperreflexia with diarrhoea, onset within hours of a new serotonergic drug. NMS: lead-pipe rigidity, bradyreflexia, high creatine kinase and leucocytosis, over days after starting or increasing an antipsychotic.",
      highYield: "Clonus and hyperreflexia favour serotonin syndrome; rigidity with a very high creatine kinase favours neuroleptic malignant syndrome.",
      exam: "A patient on an SSRI and tramadol develops fever, clonus and agitation. What is the diagnosis and treatment?",
    },
  ],
  quiz: [
    { question: "Which receptor do antipsychotics block?", answer: "Dopamine D2 receptors, with 5-HT2A blockade in atypicals.", nodeId: "antipsychotic" },
    { question: "Which sign distinguishes serotonin syndrome from NMS?", answer: "Clonus and hyperreflexia favour serotonin syndrome.", nodeId: "toxidromes" },
    { question: "What is the antidote for benzodiazepine overdose?", answer: "Flumazenil, used cautiously because it can precipitate seizures.", nodeId: "benzodiazepine" },
  ],
};

// ── Anaesthesia: basics, vasoactive drugs, regional, monitoring ──

const ANAES_INTRO: DiagramSpec = {
  id: "anaesthesia-basics",
  title: "General Anaesthesia — From Pre-op to Recovery",
  subtitle: "ASA grade · triad · airway · Guedel",
  kind: "procedure",
  visualizationType: "procedure-simulation",
  summary:
    "Diagram of general anaesthesia: pre-operative assessment and ASA grading, the triad of hypnosis, analgesia and muscle relaxation, airway management from bag-mask to intubation, the stages of anaesthesia of Guedel, and the intra-operative emergencies of aspiration and malignant hyperthermia.",
  caption: "Schematic of the general anaesthetic pathway from assessment to recovery.",
  objectives: [
    "Grade a patient with the ASA classification and assess the airway.",
    "Explain the anaesthetic triad and the stages of Guedel.",
    "Recognise and manage aspiration and malignant hyperthermia.",
  ],
  nodes: [
    { id: "preop", label: "Pre-op assessment", sub: "ASA I-V · airway · fasting", x: 160, y: 145, w: 240, h: 84, color: "#38BDF8" },
    { id: "triad", label: "Triad", sub: "hypnosis · analgesia · relaxation", x: 450, y: 145, w: 250, h: 84, color: "#A78BFA" },
    { id: "airway", label: "Airway", sub: "bag-mask → LMA → tube", x: 720, y: 145, w: 220, h: 82, color: "#34D399" },
    { id: "stages", label: "Stages of anaesthesia", sub: "analgesia → excitation → surgical", x: 160, y: 330, w: 260, h: 84, color: "#FBBF24" },
    { id: "emergencies", label: "Emergencies", sub: "aspiration · malignant hyperthermia", x: 450, y: 330, w: 250, h: 84, color: "#F87171" },
    { id: "recovery", label: "Recovery", sub: "airway · breathing · conscious level", x: 720, y: 330, w: 220, h: 82, color: "#FB923C" },
  ],
  edges: [
    { from: "preop", to: "triad" },
    { from: "triad", to: "airway" },
    { from: "airway", to: "stages" },
    { from: "stages", to: "emergencies", dashed: true },
    { from: "stages", to: "recovery" },
  ],
  stages: [
    {
      id: "assessment",
      label: "1 · Pre-operative assessment",
      description:
        "ASA I: healthy. II: mild systemic disease without limitation. III: severe systemic disease with limitation. IV: severe disease that is a constant threat to life. V: moribund, not expected to survive without the operation. E is appended for emergency surgery. Assess the airway with mouth opening, Mallampati grade, thyromental distance and neck movement, and optimise comorbidity and fasting (2 hours for clear fluids, 6 for solids).",
      highlight: ["preop"],
    },
    {
      id: "conduct",
      label: "2 · Conduct of anaesthesia",
      description:
        "The triad: hypnosis (propofol, volatile agent), analgesia (opioid, local anaesthetic) and muscle relaxation (rocuronium, atracurium). Airway: bag-mask, supraglottic device, then tracheal intubation with a cuffed tube and confirmation by capnography. Guedel's stages: analgesia, excitation, surgical anaesthesia and medullary paralysis.",
      highlight: ["triad", "airway", "stages"],
    },
    {
      id: "complications",
      label: "3 · Emergencies and recovery",
      description:
        "Aspiration of gastric contents (Mendelson's syndrome) causes a chemical pneumonitis with wheeze, hypoxaemia and a right lower lobe infiltrate — suction, secure the airway with a cuffed tube and ventilate. Malignant hyperthermia follows volatile agents or suxamethonium in a susceptible patient (RYR1): rising temperature, masseter spasm, hypercarbia, rigidity and rhabdomyolysis, treated by stopping the trigger, cooling, hyperventilating with 100% oxygen and giving dantrolene. Recovery requires an awake patient maintaining airway and breathing before transfer.",
      highlight: ["emergencies", "recovery"],
    },
  ],
  parts: [
    {
      id: "airway",
      name: "Airway management",
      role: "Maintains oxygenation and ventilation and protects the lungs from aspiration during anaesthesia and in the unconscious patient.",
      clinical: "Mallampati III-IV, limited mouth opening, a short thyromental distance, obesity and a fixed neck predict a difficult airway. Confirm tracheal placement by sustained capnography, not by auscultation alone.",
      highYield: "With a supraglottic device the airway is unprotected, so it is unsuitable for a full stomach or for positive pressure ventilation over long procedures.",
      exam: "How do you confirm tracheal intubation?",
    },
    {
      id: "triad",
      name: "The anaesthetic triad",
      role: "Hypnosis, analgesia and muscle relaxation are each provided by separate drugs so that each can be titrated independently.",
      clinical: "Propofol or a volatile agent for hypnosis, an opioid or regional block for analgesia, and a non-depolarising muscle relaxant for relaxation. Balanced anaesthesia reduces the dose and side-effects of each component.",
      highYield: "Awareness under anaesthesia usually reflects inadequate hypnosis, not inadequate analgesia — depth monitoring is the safeguard.",
      exam: "Why are the three components of anaesthesia given as separate drugs?",
    },
    {
      id: "emergencies",
      name: "Malignant hyperthermia",
      role: "An autosomal dominant RYR1 defect releases calcium from the sarcoplasmic reticulum on exposure to volatile agents or suxamethonium.",
      clinical: "Masseter spasm, generalised rigidity, hypercarbia, tachycardia, rising temperature and rhabdomyolysis with hyperkalaemia. Stop the trigger, give 100% oxygen, cool and give dantrolene 2.5 mg/kg.",
      highYield: "Dantrolene is the specific treatment for malignant hyperthermia; it blocks calcium release from the sarcoplasmic reticulum.",
      exam: "A patient develops rigidity and rising end-tidal CO2 after suxamethonium. What is the diagnosis and specific drug?",
    },
    {
      id: "preop",
      name: "ASA grading",
      role: "Summarises systemic risk and predicts peri-operative morbidity and mortality.",
      clinical: "ASA III carries a markedly increased risk and needs optimisation and senior input; ASA IV is a constant threat to life. Emergency surgery adds E and substantially increases risk.",
      highYield: "ASA classification describes systemic health, not the difficulty of the operation or of the airway.",
      exam: "How is a patient with poorly controlled diabetes and end-organ damage graded?",
    },
  ],
  quiz: [
    { question: "What are the three components of the anaesthetic triad?", answer: "Hypnosis, analgesia and muscle relaxation.", nodeId: "triad" },
    { question: "Which drug is the specific treatment for malignant hyperthermia?", answer: "Dantrolene.", nodeId: "emergencies" },
    { question: "Which ASA class describes a moribund patient?", answer: "ASA V.", nodeId: "preop" },
  ],
};

const VASOACTIVE: DiagramSpec = {
  id: "vasopressors-inotropes",
  title: "Vasopressors & Inotropes — Receptor to Scenario",
  subtitle: "α · β · dopaminergic · vasopressin",
  kind: "mechanism",
  visualizationType: "pharmacology-simulation",
  summary:
    "Diagram of vasoactive drugs by receptor action: alpha-1 vasoconstriction, beta-1 inotropy and chronotropy, beta-2 vasodilation, dopaminergic renal vasodilation and vasopressin V1 action, with the choice in septic, cardiogenic and anaphylactic shock.",
  caption: "Schematic of vasoactive drug receptors and clinical use.",
  objectives: [
    "Match each drug to its receptor profile.",
    "Predict the haemodynamic effect of each receptor.",
    "Choose the right agent for septic, cardiogenic and anaphylactic shock.",
  ],
  nodes: [
    { id: "alpha", label: "Alpha-1", sub: "vasoconstriction · reflex bradycardia", x: 160, y: 145, w: 240, h: 84, color: "#F87171" },
    { id: "beta1", label: "Beta-1", sub: "inotropy + chronotropy", x: 450, y: 145, w: 230, h: 84, color: "#FBBF24" },
    { id: "beta2", label: "Beta-2", sub: "vasodilation · bronchodilation", x: 720, y: 145, w: 230, h: 84, color: "#34D399" },
    { id: "drugs", label: "The drugs", sub: "noradrenaline · dobutamine · adrenaline", x: 160, y: 330, w: 260, h: 84, color: "#38BDF8" },
    { id: "shock", label: "Shock states", sub: "septic · cardiogenic · anaphylactic", x: 450, y: 330, w: 260, h: 84, color: "#A78BFA" },
    { id: "monitoring", label: "Monitoring", sub: "arterial line · lactate · perfusion", x: 740, y: 330, w: 220, h: 82, color: "#FB923C" },
  ],
  edges: [
    { from: "alpha", to: "drugs" },
    { from: "beta1", to: "drugs" },
    { from: "beta2", to: "drugs" },
    { from: "drugs", to: "shock" },
    { from: "shock", to: "monitoring" },
  ],
  stages: [
    {
      id: "receptors",
      label: "1 · Receptors",
      description:
        "Alpha-1: vasoconstriction, mydriasis, and a reflex bradycardia from baroreceptor firing. Beta-1: increased inotropy and chronotropy with increased myocardial oxygen demand. Beta-2: vasodilation, bronchodilation and uterine relaxation. Dopaminergic: renal and mesenteric vasodilation at low dose. Vasopressin V1: vasoconstriction independent of adrenergic receptors.",
      highlight: ["alpha", "beta1", "beta2"],
    },
    {
      id: "agents",
      label: "2 · The agents",
      description:
        "Noradrenaline: alpha-1 with some beta-1, first-line in septic shock. Phenylephrine: pure alpha-1 for anaesthesia-induced hypotension and for tachyarrhythmias. Adrenaline: alpha and beta, first-line in anaphylaxis and in refractory shock. Dobutamine: beta-1 with beta-2, for low-output cardiogenic shock. Dopamine: dose-dependent, mostly historical. Vasopressin for refractory vasoplegia.",
      highlight: ["drugs", "shock"],
    },
    {
      id: "choice",
      label: "3 · Choice and monitoring",
      description:
        "Septic shock: noradrenaline with fluids, adding vasopressin for refractory cases. Cardiogenic shock: noradrenaline for pressure with dobutamine for low output, and mechanical support if refractory. Anaphylaxis: adrenaline intramuscularly first, then an infusion. Monitor with an arterial line, lactate and central venous oxygen saturation, and titrate to mean arterial pressure and perfusion rather than to a single number.",
      highlight: ["monitoring"],
    },
  ],
  parts: [
    {
      id: "drugs",
      name: "Noradrenaline and adrenaline",
      role: "Noradrenaline raises systemic vascular resistance through alpha-1; adrenaline adds beta-1 inotropy and beta-2 bronchodilation.",
      clinical: "Noradrenaline is first-line in septic shock after fluids; extravasation causes intense local vasoconstriction and necrosis, treated with phentolamine. Adrenaline intramuscularly 0.5 mg into the anterolateral thigh is first-line in anaphylaxis.",
      highYield: "Adrenaline is the drug of choice in anaphylaxis; noradrenaline is the vasopressor of choice in septic shock.",
      exam: "A patient in anaphylaxis has hypotension and stridor. What is the first drug, route and dose?",
    },
    {
      id: "shock",
      name: "Cardiogenic shock",
      role: "Pump failure reduces cardiac output despite adequate filling, so inotropes are needed as well as vasopressors.",
      clinical: "Cold, clammy peripheries with raised filling pressures; dobutamine increases contractility, with noradrenaline for pressure. Mechanical support (intra-aortic balloon pump, ECMO) for refractory cases.",
      highYield: "Dobutamine is an inotrope with vasodilating beta-2 action, so it may lower blood pressure — combine it with a vasopressor.",
      exam: "Why is dobutamine alone sometimes unsafe in cardiogenic shock?",
    },
    {
      id: "monitoring",
      name: "Monitoring the response",
      role: "Perfusion indices show whether vasoactive support is restoring tissue oxygen delivery.",
      clinical: "Arterial line for continuous pressure, lactate clearance, urine output, capillary refill and central venous oxygen saturation; echocardiography for contractility and filling. Aim for a mean arterial pressure of at least 65 mmHg in septic shock.",
      highYield: "A rising lactate despite a normal blood pressure indicates inadequate perfusion and a need to escalate support.",
      exam: "Which bedside measures show that vasopressor therapy is working?",
    },
  ],
  quiz: [
    { question: "Which receptor mediates vasoconstriction?", answer: "Alpha-1." },
    { question: "Which vasopressor is first-line in septic shock?", answer: "Noradrenaline.", nodeId: "drugs" },
    { question: "Which inotrope is used in cardiogenic shock?", answer: "Dobutamine, usually with noradrenaline.", nodeId: "shock" },
  ],
};

const REGIONAL: DiagramSpec = {
  id: "regional-anaesthesia",
  title: "Regional Anaesthesia — Spinal to Nerve Block",
  subtitle: "Level · local anaesthetic · LAST",
  kind: "procedure",
  visualizationType: "procedure-simulation",
  summary:
    "Diagram of regional anaesthesia: spinal, epidural, combined spinal-epidural and peripheral nerve blocks with their sites and levels, the local anaesthetics and adjuvants, the complications of post-dural puncture headache, haematoma and infection, and the recognition and treatment of local anaesthetic systemic toxicity.",
  caption: "Schematic of regional anaesthetic techniques and their complications.",
  objectives: [
    "Distinguish spinal from epidural block by site, dose and onset.",
    "Describe the presentation and treatment of local anaesthetic systemic toxicity.",
    "List the contraindications and complications of neuraxial block.",
  ],
  nodes: [
    { id: "spinal", label: "Spinal", sub: "L3-4 · intrathecal · rapid", x: 160, y: 145, w: 220, h: 82, color: "#38BDF8" },
    { id: "epidural", label: "Epidural", sub: "catheter · segmental · slower", x: 425, y: 145, w: 230, h: 84, color: "#34D399" },
    { id: "peripheral", label: "Peripheral block", sub: "plexus · nerve · ultrasound", x: 700, y: 145, w: 240, h: 84, color: "#FBBF24" },
    { id: "levels", label: "Levels & dermatomes", sub: "T4 nipple · T10 umbilicus", x: 160, y: 330, w: 250, h: 84, color: "#A78BFA" },
    { id: "complications", label: "Complications", sub: "PDPH · haematoma · infection", x: 450, y: 330, w: 250, h: 84, color: "#F87171" },
    { id: "last", label: "LAST", sub: "seizures · cardiac arrest · lipid", x: 730, y: 330, w: 220, h: 82, color: "#FB923C" },
  ],
  edges: [
    { from: "spinal", to: "levels" },
    { from: "epidural", to: "levels" },
    { from: "peripheral", to: "last" },
    { from: "spinal", to: "complications" },
    { from: "complications", to: "last", dashed: true },
  ],
  stages: [
    {
      id: "techniques",
      label: "1 · Techniques",
      description:
        "Spinal: a small volume of local anaesthetic into the cerebrospinal fluid at L3-4, producing rapid, dense block with a low total dose. Epidural: a larger volume through a catheter into the epidural space, giving segmental, slower and titratable block suitable for labour and post-operative analgesia. Combined spinal-epidural gives rapid onset then a catheter. Peripheral blocks target a plexus or nerve under ultrasound.",
      highlight: ["spinal", "epidural", "peripheral"],
    },
    {
      id: "levels",
      label: "2 · Level and local anaesthetic",
      description:
        "Dermatomes: T4 nipple, T6 xiphisternum, T10 umbilicus, L1 inguinal ligament, S2 perineum. Bupivacaine is the workhorse (0.5% heavy for spinal), lidocaine is shorter acting, and adrenaline prolongs duration and reduces systemic absorption. Adjuvants: fentanyl for analgesia, clonidine for duration, and epinephrine as a marker of intravascular injection.",
      highlight: ["levels"],
    },
    {
      id: "complications",
      label: "3 · Complications and LAST",
      description:
        "Post-dural puncture headache 24-48 hours after dural puncture, worse upright and relieved supine: conservative measures, a blood patch for severe cases. Epidural haematoma and abscess present with back pain, a new block and sphincter disturbance and need urgent MRI and decompression; avoid neuraxial block in coagulopathy and with raised intracranial pressure. LAST: perioral tingling, tinnitus, confusion, seizures then cardiac arrest — stop the injection, secure the airway, control seizures with benzodiazepines and give 20% lipid emulsion 1.5 mL/kg with repeated boluses.",
      highlight: ["complications", "last"],
    },
  ],
  parts: [
    {
      id: "last",
      name: "Local anaesthetic systemic toxicity",
      role: "Systemic absorption or accidental intravascular injection blocks sodium channels in the central nervous system and heart.",
      clinical: "Tinnitus, perioral tingling, metallic taste, agitation, seizures and then ventricular arrhythmias and arrest. Treat with airway control, benzodiazepines for seizures and intravenous 20% lipid emulsion 1.5 mL/kg.",
      highYield: "Lipid emulsion is the specific rescue for local anaesthetic systemic toxicity — it partitions the drug away from cardiac sodium channels.",
      exam: "A patient develops seizures after a bupivacaine injection. What is the specific treatment?",
    },
    {
      id: "levels",
      name: "Dermatomal levels",
      role: "Each spinal segment supplies a band of skin, so the height of a block can be checked against surface landmarks.",
      clinical: "T4 nipple, T6 xiphisternum, T10 umbilicus, L1 inguinal ligament, S2 perineum. A block that reaches T4 risks hypotension and bradycardia from cardiac accelerator fibre blockade.",
      highYield: "T10 is the umbilicus and T4 the nipple — the quickest way to check the height of a neuraxial block.",
      exam: "A spinal block is adequate for caesarean section at which dermatome?",
    },
    {
      id: "complications",
      name: "Post-dural puncture headache",
      role: "Leakage of cerebrospinal fluid through the dural puncture reduces intracranial pressure when upright.",
      clinical: "Frontal or occipital headache within 24-48 hours, worse on sitting and relieved by lying flat, with photophobia, nausea and neck stiffness. Conservative treatment first; an epidural blood patch for severe or persistent headache.",
      highYield: "The diagnosis is clinical: an upright headache that resolves when supine after a dural puncture. An epidural blood patch is the definitive treatment.",
      exam: "A woman has a severe headache the day after a spinal anaesthetic, relieved by lying flat. Diagnosis and treatment?",
    },
    {
      id: "spinal",
      name: "Spinal anaesthesia",
      role: "Local anaesthetic in the cerebrospinal fluid blocks nerve roots at the level of the cord and roots, giving rapid dense blockade.",
      clinical: "Fix the level by dose and baricity; a high block causes hypotension, bradycardia and respiratory compromise. Contraindications: coagulopathy, raised intracranial pressure, hypovolaemia, infection at the site and patient refusal.",
      highYield: "Hypotension is the commonest complication of spinal anaesthesia; a high block can also cause bradycardia through cardiac accelerator fibre blockade.",
      exam: "Why is a spinal anaesthetic dangerous in a hypovolaemic trauma patient?",
    },
  ],
  quiz: [
    { question: "Which space does local anaesthetic enter in a spinal?", answer: "The cerebrospinal fluid in the intrathecal space.", nodeId: "spinal" },
    { question: "What is the specific treatment for LAST?", answer: "Intravenous 20% lipid emulsion.", nodeId: "last" },
    { question: "Which dermatome lies at the umbilicus?", answer: "T10.", nodeId: "levels" },
  ],
};

const MONITORING: DiagramSpec = {
  id: "anaesthetic-monitoring",
  title: "Anaesthetic Monitoring — Standards and Waveforms",
  subtitle: "Pulse oximetry · capnography · TOF",
  kind: "chart",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of intra-operative monitoring: the mandatory standards of pulse oximetry, capnography, ECG, non-invasive blood pressure and temperature, the depth-of-anaesthesia and neuromuscular monitors, and the waveforms each produces with the faults they reveal.",
  caption: "Structured map of anaesthetic monitoring standards and waveforms.",
  objectives: [
    "Name the mandatory monitors and what each detects.",
    "Interpret the capnography waveform and its abnormalities.",
    "Use depth and neuromuscular monitoring to titrate anaesthesia.",
  ],
  nodes: [
    { id: "mandatory", label: "Mandatory monitors", sub: "SpO2 · EtCO2 · ECG · NIBP · temp", x: 160, y: 145, w: 260, h: 84, color: "#38BDF8" },
    { id: "capno", label: "Capnography", sub: "waveform · EtCO2 35-45", x: 450, y: 145, w: 230, h: 84, color: "#34D399" },
    { id: "depth", label: "Depth of anaesthesia", sub: "BIS 40-60 · MAC", x: 715, y: 145, w: 240, h: 84, color: "#A78BFA" },
    { id: "nmj", label: "Neuromuscular", sub: "TOF · post-tetanic count", x: 160, y: 330, w: 230, h: 84, color: "#FBBF24" },
    { id: "faults", label: "Waveform faults", sub: "obstruction · oesophageal · leak", x: 430, y: 330, w: 250, h: 84, color: "#F87171" },
    { id: "alarms", label: "Machine check & alarms", sub: "leak test · alarms on", x: 720, y: 330, w: 230, h: 84, color: "#FB923C" },
  ],
  edges: [
    { from: "mandatory", to: "capno" },
    { from: "mandatory", to: "depth" },
    { from: "mandatory", to: "nmj" },
    { from: "capno", to: "faults" },
    { from: "faults", to: "alarms" },
  ],
  stages: [
    {
      id: "standards",
      label: "1 · Standards",
      description:
        "Pulse oximetry for oxygenation, capnography for ventilation and tube position, ECG for rate and rhythm, non-invasive blood pressure every 5 minutes, and temperature. A stethoscope and the ability to measure inspired oxygen and volatile agent concentration complete the minimum standard for every general anaesthetic.",
      highlight: ["mandatory"],
    },
    {
      id: "waveforms",
      label: "2 · Waveforms",
      description:
        "A normal capnograph has a rectangular upstroke, an alveolar plateau and a steep downstroke with end-tidal CO2 of 35-45 mmHg. A sloping plateau suggests obstruction; a sudden fall to zero suggests disconnection, oesophageal intubation or cardiac arrest; a rising baseline suggests rebreathing from exhausted soda lime. A cuff leak gives a lost waveform; pulmonary embolism gives a low value with a sloping upstroke.",
      highlight: ["capno", "faults"],
    },
    {
      id: "titration",
      label: "3 · Titration and safety",
      description:
        "Minimum alveolar concentration (MAC) guides volatile dosing; about 1 MAC prevents awareness in most patients, and 0.7 MAC is often used with an adjuvant. Bispectral index of 40-60 reduces awareness in total intravenous anaesthesia. Train-of-four ratio above 0.9 excludes residual paralysis before extubation; a post-tetanic count shows deep block. Check the machine, including the leak test and the vaporiser, before every list, and never silence alarms.",
      highlight: ["depth", "nmj", "alarms"],
    },
  ],
  parts: [
    {
      id: "capno",
      name: "Capnography",
      role: "Measures the partial pressure of carbon dioxide in each exhaled breath and displays it against time, giving continuous information about ventilation and perfusion.",
      clinical: "The single most reliable confirmation of tracheal intubation; a waveform lost immediately after intubation means the tube is not in the trachea. End-tidal CO2 falls with low cardiac output and rises with hypoventilation.",
      highYield: "A sustained capnography waveform confirms tracheal intubation; auscultation and chest movement alone can be misleading, especially in obesity.",
      exam: "Which monitor confirms the tracheal position of a tube after intubation?",
    },
    {
      id: "nmj",
      name: "Neuromuscular monitoring",
      role: "Stimulates a peripheral nerve and measures the evoked response to quantify the degree of neuromuscular block.",
      clinical: "Train-of-four: 4 equal twitches is no block; a count of 1-3 is moderate block; fading with a ratio below 0.9 indicates residual block and risk of aspiration and airway obstruction after extubation. Sugammadex reverses rocuronium rapidly.",
      highYield: "Extubate only when the train-of-four ratio is at least 0.9 — clinical signs of recovery are unreliable.",
      exam: "A patient opens their eyes and squeezes your hand after rocuronium. Is it safe to extubate?",
    },
    {
      id: "faults",
      name: "Capnograph faults",
      role: "The shape of the capnogram changes characteristically with each circuit or airway problem, allowing a diagnosis within seconds.",
      clinical: "A sloping plateau suggests obstruction (asthma, kinked tube); a sudden zero suggests disconnection, oesophageal intubation or arrest; a rising baseline suggests rebreathing; a notch suggests a spontaneous breath or cuff leak.",
      highYield: "A capnogram that falls abruptly to zero is the fastest sign of disconnection or oesophageal intubation.",
      exam: "What does a sloping expiratory plateau on capnography indicate?",
    },
    {
      id: "depth",
      name: "Depth of anaesthesia",
      role: "Estimates the hypnotic component of anaesthesia so that awareness is prevented and hypotension from excessive depth is avoided.",
      clinical: "Bispectral index 40-60 is the usual target; 0.7-1.3 MAC of a volatile agent prevents awareness in most patients. Depth monitoring is most useful in total intravenous anaesthesia and in patients at high risk of awareness.",
      highYield: "Awareness risk is highest with muscle relaxation, obstetric and cardiac surgery, and total intravenous anaesthesia without depth monitoring.",
      exam: "Which patients are at highest risk of intra-operative awareness?",
    },
  ],
  quiz: [
    { question: "Which monitor confirms tracheal intubation?", answer: "Capnography with a sustained waveform.", nodeId: "capno" },
    { question: "What TOF ratio is needed before extubation?", answer: "At least 0.9.", nodeId: "nmj" },
    { question: "What does a sudden fall of end-tidal CO2 to zero suggest?", answer: "Disconnection, oesophageal intubation or cardiac arrest.", nodeId: "faults" },
  ],
};

// ── Radiology: mediastinum, breast, chest, abdomen ─────────

const MEDIASTINUM: DiagramSpec = {
  id: "mediastinum",
  title: "Mediastinal Compartments — Masses by Site",
  subtitle: "Anterior · middle · posterior",
  kind: "imaging",
  visualizationType: "radiology-viewer",
  summary:
    "Diagram of the mediastinum divided into anterior, middle and posterior compartments on the lateral chest radiograph and CT, with the characteristic masses of each (thymoma, teratoma, thyroid and lymphoma anteriorly; lymphadenopathy, aortic aneurysm and oesophageal lesions in the middle; neurogenic tumours in the posterior) and the imaging approach.",
  caption: "Schematic of mediastinal compartments and their masses.",
  objectives: [
    "Localise a mediastinal mass to its compartment.",
    "Recall the commonest masses of each compartment.",
    "Choose the next imaging test for a mediastinal mass.",
  ],
  nodes: [
    { id: "anterior", label: "Anterior", sub: "thymoma · teratoma · thyroid", x: 160, y: 145, w: 240, h: 84, color: "#38BDF8" },
    { id: "middle", label: "Middle", sub: "nodes · aortic aneurysm", x: 450, y: 145, w: 230, h: 84, color: "#FBBF24" },
    { id: "posterior", label: "Posterior", sub: "neurogenic tumour", x: 720, y: 145, w: 220, h: 82, color: "#A78BFA" },
    { id: "lateral", label: "Lateral radiograph", sub: "retrosternal · retrocardiac", x: 160, y: 330, w: 240, h: 84, color: "#34D399" },
    { id: "ct", label: "CT and MRI", sub: "fat plane · invasion · staging", x: 440, y: 330, w: 240, h: 84, color: "#FB923C" },
    { id: "biopsy", label: "Tissue diagnosis", sub: "biopsy before resection", x: 720, y: 330, w: 230, h: 84, color: "#F87171" },
  ],
  edges: [
    { from: "lateral", to: "anterior" },
    { from: "lateral", to: "middle" },
    { from: "lateral", to: "posterior" },
    { from: "anterior", to: "ct" },
    { from: "middle", to: "ct" },
    { from: "posterior", to: "ct" },
    { from: "ct", to: "biopsy" },
  ],
  stages: [
    {
      id: "compartments",
      label: "1 · Compartments",
      description:
        "The mediastinum is divided by the pericardium and the great vessels. Anterior (prevascular) compartment: thymus, fat, lymph nodes and thyroid. Middle (visceral) compartment: heart, ascending aorta, pulmonary vessels, trachea, hila and oesophagus. Posterior (paravertebral) compartment: descending aorta, oesophagus, azygos vein, thoracic duct, vagus and sympathetic chain, and nerve roots.",
      highlight: ["anterior", "middle", "posterior"],
    },
    {
      id: "lateral-film",
      label: "2 · Lateral radiograph",
      description:
        "The anterior compartment lies behind the sternum (retrosternal clear space); the middle compartment overlies the heart and hila; the posterior compartment lies behind the heart (retrocardiac). An anterior mass obliterates the retrosternal space; a posterior mass is seen through the heart as increased density.",
      highlight: ["lateral"],
    },
    {
      id: "workup",
      label: "3 · Characterise and biopsy",
      description:
        "CT with contrast defines fat planes, invasion and calcification; MRI is better for the spine, neural foramina and vascular invasion, and for posterior masses. The anterior compartment masses are the '4 Ts': thymoma, teratoma, thyroid and terrible lymphoma. Tissue diagnosis before resection avoids an unnecessary operation in lymphoma and in germ cell tumour.",
      highlight: ["ct", "biopsy"],
    },
  ],
  parts: [
    {
      id: "anterior",
      name: "Anterior mediastinal mass",
      role: "Thymus, thyroid, germ cells and lymph nodes occupy the prevascular space, giving four characteristic tumours.",
      clinical: "Thymoma (with myasthenia gravis and pure red cell aplasia), teratoma (often with fat and calcification), retrosternal thyroid and lymphoma. In a young adult with a bulky anterior mass, lymphoma or germ cell tumour is likely.",
      highYield: "The four Ts of the anterior mediastinum are thymoma, teratoma, thyroid and terrible lymphoma; alpha-fetoprotein and beta-hCG identify a germ cell tumour.",
      exam: "A young man has a large anterior mediastinal mass and a raised alpha-fetoprotein. What is the diagnosis?",
    },
    {
      id: "posterior",
      name: "Posterior mediastinal mass",
      role: "Nerve roots and the sympathetic chain lie in the paravertebral gutters, so masses here are usually neurogenic.",
      clinical: "Schwannoma, neurofibroma and ganglioneuroma, often in the paravertebral gutter with rib erosion and widening of the neural foramen. 'Dumb-bell' tumours extend through the foramen into the spinal canal.",
      highYield: "A posterior mediastinal mass in a child is usually neuroblastoma or ganglioneuroma; in an adult it is usually a neurogenic tumour.",
      exam: "Which compartment contains a mass that widens the neural foramen?",
    },
    {
      id: "ct",
      name: "CT and MRI",
      role: "Cross-sectional imaging localises the mass, characterises its fat, fluid, calcium and enhancement, and shows invasion.",
      clinical: "CT shows the relation to the great vessels and airway; MRI is superior for the spine, neural foramina and chest wall. Loss of fat planes suggests invasion, and calcification suggests teratoma, thymoma or treated lymphoma.",
      highYield: "Do not resect a mediastinal mass before tissue diagnosis, because lymphoma and germ cell tumours are treated medically.",
      exam: "Which imaging defines a posterior mediastinal mass and its neural foraminal extension?",
    },
  ],
  quiz: [
    { question: "Which four tumours occur in the anterior mediastinum?", answer: "Thymoma, teratoma, thyroid and lymphoma.", nodeId: "anterior" },
    { question: "Which compartment contains neurogenic tumours?", answer: "The posterior compartment.", nodeId: "posterior" },
    { question: "Which imaging best shows a dumb-bell tumour?", answer: "MRI of the spine.", nodeId: "ct" },
  ],
};

const BREAST_IMAGING: DiagramSpec = {
  id: "breast-imaging",
  title: "Breast Imaging — Mammography to MRI",
  subtitle: "BI-RADS · microcalcification · triple assessment",
  kind: "imaging",
  visualizationType: "radiology-viewer",
  summary:
    "Diagram of breast imaging: the screening mammogram (mediolateral oblique and craniocaudal views), the findings of a spiculated mass, clustered pleomorphic microcalcification and architectural distortion, the BI-RADS categories, and the role of ultrasound, MRI and triple assessment with core biopsy.",
  caption: "Schematic of breast imaging modalities, findings and BI-RADS.",
  objectives: [
    "Describe the standard mammographic views and the findings of malignancy.",
    "Assign a BI-RADS category and state its management.",
    "Explain triple assessment and the role of MRI.",
  ],
  nodes: [
    { id: "mammogram", label: "Mammogram", sub: "MLO · CC · compression", x: 160, y: 145, w: 230, h: 84, color: "#38BDF8" },
    { id: "findings", label: "Malignant findings", sub: "spiculated · clustered Ca++", x: 440, y: 145, w: 250, h: 84, color: "#F87171" },
    { id: "bIRads", label: "BI-RADS", sub: "0 · 1-2 · 3 · 4-5", x: 720, y: 145, w: 220, h: 82, color: "#FBBF24" },
    { id: "ultrasound", label: "Ultrasound", sub: "cyst · solid · dense breast", x: 160, y: 330, w: 230, h: 84, color: "#34D399" },
    { id: "mri", label: "MRI", sub: "lobular · dense · implants", x: 430, y: 330, w: 230, h: 84, color: "#A78BFA" },
    { id: "triple", label: "Triple assessment", sub: "clinical · imaging · core biopsy", x: 700, y: 330, w: 250, h: 84, color: "#FB923C" },
  ],
  edges: [
    { from: "mammogram", to: "findings" },
    { from: "findings", to: "bIRads" },
    { from: "mammogram", to: "ultrasound" },
    { from: "ultrasound", to: "triple" },
    { from: "mri", to: "triple" },
    { from: "bIRads", to: "triple", dashed: true },
  ],
  stages: [
    {
      id: "mammography",
      label: "1 · Mammography",
      description:
        "The mediolateral oblique view includes the pectoralis major and the axillary tail; the craniocaudal view is taken with the breast compressed and the nipple in profile. Screening every 1-2 years from about 40-50 reduces mortality; dense breast tissue lowers sensitivity and is an indication for tomosynthesis or ultrasound.",
      highlight: ["mammogram", "findings"],
    },
    {
      id: "birads",
      label: "2 · BI-RADS",
      description:
        "0: incomplete, needs further imaging. 1: normal. 2: benign. 3: probably benign with short-interval follow-up. 4: suspicious, needs biopsy (4A low, 4B moderate, 4C high suspicion). 5: highly suggestive of malignancy. 6: known biopsy-proven malignancy. Clustered pleomorphic microcalcification, a spiculated mass and architectural distortion are the classic malignant findings.",
      highlight: ["bIRads", "findings"],
    },
    {
      id: "workup",
      label: "3 · Ultrasound, MRI and triple assessment",
      description:
        "Ultrasound distinguishes a simple cyst from a solid lesion and guides core biopsy. MRI is used for lobular cancer, very dense breasts, implants and screening of high-risk women (BRCA). Triple assessment combines clinical examination, imaging and core biopsy, with concordance required before a benign diagnosis is accepted; a discordant result needs excision.",
      highlight: ["ultrasound", "mri", "triple"],
    },
  ],
  parts: [
    {
      id: "findings",
      name: "Microcalcification and spiculated mass",
      role: "Malignant cells provoke desmoplastic reaction and ductal calcification, producing the characteristic radiographic signs.",
      clinical: "Clustered pleomorphic or linear branching microcalcification (comedo necrosis), a spiculated high-density mass, architectural distortion and skin or nipple retraction. Coarse benign calcification is usually popcorn-like (fibroadenoma) or vascular.",
      highYield: "Clustered pleomorphic microcalcification suggests ductal carcinoma in situ, which may be mammographically visible before a mass is palpable.",
      exam: "What do clustered pleomorphic microcalcifications on mammography suggest?",
    },
    {
      id: "mammogram",
      name: "Mammographic views",
      role: "Compression spreads the breast tissue so that small cancers and microcalcification are not hidden by overlapping tissue.",
      clinical: "The mediolateral oblique view includes the pectoralis muscle and axillary tail; the craniocaudal view shows the breast in the axial plane. Both are needed because a lesion may be visible on only one.",
      highYield: "A mammogram needs both MLO and CC views; a lesion seen on one view alone may be an artefact and needs further imaging.",
      exam: "Which two views make up a standard mammogram and why?",
    },
    {
      id: "bIRads",
      name: "BI-RADS categories",
      role: "Standardises the reporting language so that the imaging finding maps directly onto a management decision.",
      clinical: "0 needs more imaging; 1-2 are normal or benign; 3 is probably benign with 6-month follow-up; 4 needs biopsy (A low to C high suspicion); 5 is highly suggestive of malignancy; 6 is biopsy-proven cancer.",
      highYield: "BI-RADS 3 means follow-up, not biopsy; BI-RADS 4 and 5 mean tissue diagnosis.",
      exam: "What does a BI-RADS 4A lesion require?",
    },
    {
      id: "triple",
      name: "Triple assessment",
      role: "Combines examination, imaging and histology so that each test compensates for the limitations of the others.",
      clinical: "A benign concordant triple assessment can be followed up; any discordance needs surgical excision to exclude cancer. Core biopsy is preferred to fine needle aspiration for histology and receptor status.",
      highYield: "If the triple assessment is discordant, the lesion must be excised — no test is infallible and concordance is what makes a benign diagnosis safe.",
      exam: "A mammographic abnormality is benign on core biopsy but abnormal on ultrasound. What next?",
    },
    {
      id: "mri",
      name: "MRI of the breast",
      role: "Contrast enhancement reflects tumour angiogenesis and shows multifocal or occult disease not seen on mammography.",
      clinical: "Indicated for lobular carcinoma (to size and exclude contralateral disease), very dense breasts, implants, and screening of BRCA carriers. False positives lead to unnecessary biopsy, so it is not a screening test for the general population.",
      highYield: "Lobular carcinoma is frequently multifocal and bilateral and is often occult on mammography, so MRI is used for staging.",
      exam: "Which breast cancer histology most often needs MRI for staging?",
    },
  ],
  quiz: [
    { question: "Which views make up a standard mammogram?", answer: "The mediolateral oblique and craniocaudal views.", nodeId: "mammogram" },
    { question: "What does BI-RADS 3 mean?", answer: "Probably benign, with short-interval follow-up.", nodeId: "bIRads" },
    { question: "When is breast MRI indicated for staging?", answer: "Lobular carcinoma, dense breasts, implants and high-risk screening.", nodeId: "mri" },
  ],
};

const CHEST_XRAY: DiagramSpec = {
  id: "chest-xray",
  title: "Chest X-Ray — A Systematic Reading",
  subtitle: "Quality · zones · silhouettes · lines",
  kind: "imaging",
  visualizationType: "radiology-viewer",
  summary:
    "Diagram of a systematic chest radiograph reading: film quality (rotation, inspiration, penetration), the zones and hila, the signs of consolidation with air bronchograms, silhouette sign, collapse, pleural effusion, pneumothorax and honeycombing, and the position of lines and tubes.",
  caption: "Schematic checklist for interpreting a chest radiograph.",
  objectives: [
    "Assess film quality before interpreting it.",
    "Recognise consolidation, collapse, effusion and pneumothorax.",
    "Use the silhouette sign to localise an opacity and check lines and tubes.",
  ],
  nodes: [
    { id: "quality", label: "Quality", sub: "rotation · inspiration · penetration", x: 160, y: 145, w: 250, h: 84, color: "#38BDF8" },
    { id: "consolidation", label: "Consolidation", sub: "air bronchogram · silhouette", x: 450, y: 145, w: 240, h: 84, color: "#F87171" },
    { id: "collapse", label: "Collapse", sub: "volume loss · mediastinal shift", x: 720, y: 145, w: 240, h: 84, color: "#FBBF24" },
    { id: "effusion", label: "Pleural effusion", sub: "meniscus · blunting", x: 160, y: 330, w: 230, h: 84, color: "#A78BFA" },
    { id: "pneumothorax", label: "Pneumothorax", sub: "visible pleural line · no markings", x: 430, y: 330, w: 250, h: 84, color: "#34D399" },
    { id: "lines", label: "Lines and tubes", sub: "ETT · CVP · drain", x: 720, y: 330, w: 220, h: 84, color: "#FB923C" },
    { id: "localise", label: "Silhouette sign", sub: "which border is lost", x: 430, y: 460, w: 250, h: 80, color: "#38BDF8" },
  ],
  edges: [
    { from: "quality", to: "consolidation" },
    { from: "consolidation", to: "collapse" },
    { from: "consolidation", to: "effusion", dashed: true },
    { from: "effusion", to: "pneumothorax", dashed: true },
    { from: "consolidation", to: "localise" },
    { from: "quality", to: "lines" },
  ],
  stages: [
    {
      id: "quality",
      label: "1 · Quality first",
      description:
        "Rotation: the spinous process should be equidistant between the medial ends of the clavicles. Inspiration: 9-10 posterior ribs above the diaphragm. Penetration: the lower thoracic vertebrae should be visible through the heart. Also check the projection (PA or AP), the date and any previous film for comparison.",
      highlight: ["quality"],
    },
    {
      id: "opacities",
      label: "2 · Opacities and air",
      description:
        "Consolidation: ill-defined opacity with air bronchograms, no volume loss. Collapse: opacity with volume loss and mediastinal shift towards it; a collapsed upper lobe gives the 'veil' sign, a lower lobe a sail-like opacity behind the heart. Effusion: blunting of the costophrenic angle with a meniscus; a large one shifts the mediastinum away. Pneumothorax: a visible pleural line with no lung markings beyond it, and tension shifts the mediastinum away.",
      highlight: ["consolidation", "collapse", "effusion", "pneumothorax"],
    },
    {
      id: "localise",
      label: "3 · Localise and check lines",
      description:
        "The silhouette sign: loss of a border means the opacity is in contact with that structure — loss of the right heart border means right middle lobe, loss of the left heart border means lingula, loss of the hemidiaphragm means lower lobe. Check every line and tube: endotracheal tube tip 3-5 cm above the carina, central venous catheter tip at the cavoatrial junction, nasogastric tube below the diaphragm, and chest drain position.",
      highlight: ["lines"],
    },
  ],
  parts: [
    {
      id: "consolidation",
      name: "Consolidation",
      role: "Alveolar air is replaced by exudate, so the lung becomes radiopaque while the airways remain air-filled.",
      clinical: "Ill-defined opacity with air bronchograms and no volume loss, at the lung base in pneumonia or throughout in pulmonary oedema (bat-wing). The silhouette sign localises it to the adjacent lobe.",
      highYield: "Air bronchograms within an opacity indicate consolidation rather than collapse, because the bronchi are still air-filled.",
      exam: "Which sign distinguishes consolidation from collapse?",
    },
    {
      id: "effusion",
      name: "Pleural effusion",
      role: "Fluid collects in the dependent pleural space and obliterates the costophrenic angle.",
      clinical: "Blunting of the costophrenic angle with a meniscus; about 200-300 mL is needed on a PA film, less on a lateral decubitus view. Ultrasound detects and locates small effusions and guides drainage.",
      highYield: "A large effusion shifts the mediastinum away from the opacity, while collapse shifts it towards it.",
      exam: "A patient has a dense lower zone opacity with a meniscus and mediastinal shift away. Diagnosis?",
    },
    {
      id: "localise",
      name: "Silhouette sign",
      role: "An intrathoracic opacity in contact with a border of the heart, aorta or diaphragm obliterates that border, localising the lesion to the adjacent lobe.",
      clinical: "Loss of the right heart border: right middle lobe. Loss of the left heart border: lingula. Loss of a hemidiaphragm: lower lobe. Preserved borders with a visible opacity suggest a lesion separated from them by aerated lung.",
      highYield: "The silhouette sign localises an opacity by which border it obliterates — it is the fastest way to place a consolidation anatomically.",
      exam: "An opacity obliterates the left heart border. Which lobe is involved?",
    },
    {
      id: "lines",
      name: "Lines and tubes",
      role: "Every tube has an expected position, and a malposition is a common cause of a new deterioration.",
      clinical: "Endotracheal tube tip 3-5 cm above the carina (about T4); central line tip at the cavoatrial junction; nasogastric tube below the diaphragm in the stomach; chest drain directed apically for air and basally for fluid.",
      highYield: "A right-sided central line that passes vertically down the right atrium may enter the inferior vena cava or be intra-arterial — check the tip on the film.",
      exam: "Where should the tip of an endotracheal tube lie on a chest radiograph?",
    },
  ],
  quiz: [
    { question: "What does an air bronchogram indicate?", answer: "Consolidation — the alveoli are filled while the bronchi remain air-filled.", nodeId: "consolidation" },
    { question: "Which sign localises an opacity to the right middle lobe?", answer: "Loss of the right heart border (silhouette sign).", nodeId: "localise" },
    { question: "Where should an endotracheal tube tip lie?", answer: "3-5 cm above the carina.", nodeId: "lines" },
  ],
};

const ABDOMINAL_IMAGING: DiagramSpec = {
  id: "abdominal-imaging",
  title: "Abdominal Imaging — Which Test and Which Sign",
  subtitle: "Plain film · ultrasound · CT",
  kind: "imaging",
  visualizationType: "radiology-viewer",
  summary:
    "Diagram of abdominal imaging: choosing between plain film, ultrasound, CT and MRI by clinical question, the signs of obstruction, free gas, calcification and ischaemia, and the contrast phases used for liver, pancreas and bowel assessment.",
  caption: "Schematic of abdominal imaging modalities and their signs.",
  objectives: [
    "Choose the first-line investigation for common abdominal presentations.",
    "Recognise obstruction, perforation and free gas on a radiograph.",
    "Use contrast phases appropriately for liver and pancreatic disease.",
  ],
  nodes: [
    { id: "plain", label: "Plain film", sub: "erect · supine · decubitus", x: 160, y: 145, w: 230, h: 84, color: "#38BDF8" },
    { id: "ultrasound", label: "Ultrasound", sub: "gallstones · biliary · appendicitis", x: 440, y: 145, w: 240, h: 84, color: "#34D399" },
    { id: "ct", label: "CT", sub: "first-line in acute abdomen", x: 720, y: 145, w: 220, h: 82, color: "#FBBF24" },
    { id: "obstruction", label: "Obstruction", sub: "air-fluid levels · dilated loops", x: 160, y: 330, w: 240, h: 84, color: "#F87171" },
    { id: "freegas", label: "Free gas" , sub: "Rigler sign · air under diaphragm", x: 440, y: 330, w: 250, h: 84, color: "#A78BFA" },
    { id: "phases", label: "Contrast phases", sub: "non-contrast · arterial · portal", x: 720, y: 330, w: 240, h: 84, color: "#FB923C" },
  ],
  edges: [
    { from: "plain", to: "obstruction" },
    { from: "plain", to: "freegas" },
    { from: "ultrasound", to: "ct" },
    { from: "ct", to: "phases" },
    { from: "obstruction", to: "ct", dashed: true },
  ],
  stages: [
    {
      id: "choice",
      label: "1 · Which test first",
      description:
        "Painless jaundice and suspected gallstones: ultrasound first. Acute right lower quadrant pain: ultrasound, or CT when equivocal (and CT is preferred in adults). Renal colic: non-contrast CT of the kidneys, ureters and bladder. Acute abdomen with peritonism: CT with contrast. Suspected perforation: erect chest radiograph first. MRI for bile ducts (MRCP) and for rectal or pelvic staging.",
      highlight: ["plain", "ultrasound", "ct"],
    },
    {
      id: "signs",
      label: "2 · Signs on the film",
      description:
        "Obstruction: centrally placed, dilated small bowel loops with valvulae coniventes and air-fluid levels; large bowel has peripheral haustral folds. Free gas: air under the diaphragm on an erect chest film, and Rigler's sign on a supine film (gas on both sides of the bowel wall). Chilaiditi syndrome mimics perforation with interposed colon, and pneumatosis or portal venous gas suggests ischaemia.",
      highlight: ["obstruction", "freegas"],
    },
    {
      id: "contrast",
      label: "3 · Contrast and further imaging",
      description:
        "Triple-phase liver CT: non-contrast, late arterial and portal venous phases catch a hypervascular hepatocellular carcinoma as it washes out. Pancreas protocol uses a thin-slice pancreatic phase for a hypovascular adenocarcinoma. CT urography and enterography use specific timing. MRI with diffusion and hepatobiliary contrast is used for undetermined liver lesions and biliary disease.",
      highlight: ["phases"],
    },
  ],
  parts: [
    {
      id: "obstruction",
      name: "Bowel obstruction",
      role: "Proximal bowel dilates with fluid and swallowed air while distal bowel collapses, producing differential air-fluid levels.",
      clinical: "Small bowel: central loops with valvulae coniventes and a 'string of pearls' sign; large bowel: peripheral loops with haustra. CT defines the transition point and shows strangulation (reduced enhancement, pneumatosis).",
      highYield: "Air in the biliary tree (pneumobilia) or portal vein in a patient with obstruction suggests ischaemia or a gallstone ileus, and both are surgical emergencies.",
      exam: "Which signs on CT indicate a strangulated obstruction?",
    },
    {
      id: "freegas",
      name: "Perforation and free gas",
      role: "Perforation of a hollow viscus releases gas and contents into the peritoneal cavity, best seen above the liver on an erect film.",
      clinical: "Air under the right hemidiaphragm on an erect chest radiograph; on a supine film, gas outlining both sides of the bowel wall (Rigler's sign) or the falciform ligament. CT is more sensitive and shows the site of perforation and collections.",
      highYield: "A supine abdominal film can miss free gas — Rigler's sign and the falciform ligament sign are the supine clues, and CT is the sensitive test.",
      exam: "What is Rigler's sign?",
    },
    {
      id: "ultrasound",
      name: "Abdominal ultrasound",
      role: "Uses sound waves to show fluid-filled and solid organs without radiation, and guides intervention.",
      clinical: "First-line for gallstones, biliary dilatation, renal obstruction, appendicitis in children and pregnant women, and for ascites. Limited by obesity and bowel gas, and operator dependent.",
      highYield: "Ultrasound is the first-line test for suspected gallstones and for obstructive jaundice; it is also the safest in pregnancy.",
      exam: "Which is the first-line imaging test for suspected cholelithiasis?",
    },
    {
      id: "phases",
      name: "Multiphase CT",
      role: "Timing acquisition to the vessel and tissue enhancement pattern characterises each organ and lesion.",
      clinical: "Hypervascular tumours enhance on the arterial phase and wash out on the portal phase; hypovascular tumours are best seen on the portal venous or delayed phase. Pancreatic adenocarcinoma is hypovascular and best seen on a thin-slice pancreatic phase.",
      highYield: "Washout on a multiphase liver CT is characteristic of hepatocellular carcinoma, while a haemangioma fills in from the periphery on delayed phases.",
      exam: "Which CT phase best shows a pancreatic adenocarcinoma?",
    },
  ],
  quiz: [
    { question: "Which is the first-line investigation for suspected gallstones?", answer: "Ultrasound.", nodeId: "ultrasound" },
    { question: "What does Rigler's sign indicate on a supine film?", answer: "Free intraperitoneal gas, seen as gas on both sides of the bowel wall.", nodeId: "freegas" },
    { question: "Which CT phase shows a hypervascular liver tumour?", answer: "The late arterial phase, with washout on the portal venous phase.", nodeId: "phases" },
  ],
};

// ── Community medicine: nutrition, programmes, environment, screening ──

const NUTRITION: DiagramSpec = {
  id: "nutrition-deficiency",
  title: "Nutrition & Deficiency Diseases",
  subtitle: "Which nutrient · which sign · which food",
  kind: "chart",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of nutritional deficiency diseases linking each nutrient to its clinical sign and to the food or supplement that corrects it: protein-energy malnutrition, vitamin A, vitamin D, iron, iodine and the B-complex vitamins.",
  caption: "Chart of nutritional deficiencies, their signs and their correction.",
  objectives: [
    "Match each deficiency to its characteristic clinical sign.",
    "Recall the population at risk and the public health measure.",
    "Choose the correct replacement therapy.",
  ],
  nodes: [
    { id: "pem", label: "Protein-energy", sub: "marasmus · kwashiorkor", x: 160, y: 140, w: 240, h: 84, color: "#38BDF8" },
    { id: "vita", label: "Vitamin A", sub: "night blindness · Bitot spots", x: 445, y: 140, w: 240, h: 84, color: "#FBBF24" },
    { id: "vitd", label: "Vitamin D", sub: "rickets · osteomalacia", x: 725, y: 140, w: 220, h: 82, color: "#A78BFA" },
    { id: "iron", label: "Iron", sub: "microcytic anaemia · pica", x: 160, y: 330, w: 220, h: 82, color: "#F87171" },
    { id: "iodine", label: "Iodine", sub: "goitre · cretinism", x: 425, y: 330, w: 220, h: 82, color: "#34D399" },
    { id: "bcomplex", label: "B-complex", sub: "beriberi · pellagra", x: 690, y: 330, w: 240, h: 84, color: "#FB923C" },
  ],
  edges: [
    { from: "pem", to: "iron", dashed: true },
    { from: "vita", to: "iodine", dashed: true },
    { from: "vitd", to: "bcomplex", dashed: true },
  ],
  stages: [
    {
      id: "macronutrient",
      label: "1 · Protein and energy",
      description:
        "Marasmus is severe wasting without oedema from global energy deficiency, with an 'old man' facies and a good appetite; kwashiorkor is oedema with relatively preserved weight from protein deficiency, with flaky-paint dermatosis, depigmented hair and a fatty liver. Management is stabilisation with F-75 then rehabilitation with F-100 (see the paediatrics malnutrition topic).",
      highlight: ["pem"],
    },
    {
      id: "micronutrient",
      label: "2 · Vitamins and minerals",
      description:
        "Vitamin A: night blindness, conjunctival xerosis, Bitot's spots, keratomalacia and increased infection; give retinol and food fortification. Vitamin D: rickets with bowing, rachitic rosary and craniotabes; give vitamin D and sunlight. Iron: microcytic anaemia, pica, koilonychia and glossitis; give oral iron with vitamin C. Iodine: goitre, hypothyroidism and cretinism; universal salt iodisation. B1: beriberi (dry and wet) and Wernicke encephalopathy; B3: pellagra with dermatitis, diarrhoea and dementia.",
      highlight: ["vita", "vitd", "iron", "iodine", "bcomplex"],
    },
    {
      id: "programmes",
      label: "3 · Public health response",
      description:
        "Vitamin A supplementation in children under 5, iron and folic acid supplementation in pregnancy and adolescence, iodine fortification of salt, food fortification and the mid-day meal, and growth monitoring with promotion of exclusive breastfeeding for 6 months. Deworming and oral rehydration are linked programmes.",
      highlight: ["pem", "iron"],
    },
  ],
  parts: [
    {
      id: "bcomplex",
      name: "B-complex deficiencies",
      role: "Thiamine, niacin, riboflavin, pyridoxine and cobalamin are cofactors in energy metabolism, neurotransmitter synthesis and haem synthesis.",
      clinical: "Thiamine deficiency gives dry beriberi (peripheral neuropathy), wet beriberi (high-output cardiac failure) and Wernicke encephalopathy with ophthalmoplegia, ataxia and confusion. Niacin deficiency gives pellagra with dermatitis, diarrhoea and dementia. Riboflavin gives angular stomatitis.",
      highYield: "Pellagra is the three Ds — dermatitis, diarrhoea and dementia — from niacin deficiency, classically in maize-eating populations.",
      exam: "A patient with alcoholism has confusion, ataxia and ophthalmoplegia. What deficiency and treatment?",
    },
    {
      id: "iron",
      name: "Iron deficiency anaemia",
      role: "Depleted iron stores reduce haem synthesis, so red cells become microcytic and hypochromic.",
      clinical: "Pallor, fatigue, pica, koilonychia, angular stomatitis, glossitis and reduced cognitive performance in children; the commonest nutritional deficiency in India. Treat with oral ferrous sulphate and vitamin C for 3 months after haemoglobin normalises; investigate the source of blood loss in adults.",
      highYield: "A low ferritin is the best indicator of iron deficiency; a normal ferritin does not exclude it in inflammation, when transferrin saturation is used.",
      exam: "A child eats mud and has pallor, koilonychia and a haemoglobin of 8 g/dL. Diagnosis and first-line treatment?",
    },
    {
      id: "vita",
      name: "Vitamin A deficiency",
      role: "Retinal and epithelial integrity depend on retinol, so deficiency causes xerophthalmia and epithelial metaplasia.",
      clinical: "Night blindness first, then conjunctival xerosis, Bitot's spots, corneal xerosis and keratomalacia; increased respiratory and diarrhoeal mortality. Give vitamin A 200,000 IU (100,000 IU for 6-11 months, 50,000 for under 6 months) on three consecutive days.",
      highYield: "Bitot's spots are silvery conjunctival patches of keratinised epithelium and are a sign of vitamin A deficiency; the earliest symptom is night blindness.",
      exam: "A child has dry eyes and night blindness. What deficiency and treatment?",
    },
    {
      id: "iodine",
      name: "Iodine deficiency disorders",
      role: "Iodine is required for thyroid hormone synthesis, so deficiency causes goitre and, in pregnancy, impaired fetal brain development.",
      clinical: "Diffuse or nodular goitre, hypothyroidism, and cretinism with intellectual disability and deafness when the fetus is deficient; the commonest preventable cause of intellectual disability worldwide. Universal salt iodisation and iodine supplementation in pregnancy prevent it.",
      highYield: "Iodine deficiency in pregnancy causes cretinism with irreversible intellectual disability, so supplementation must be given before conception.",
      exam: "What is the most important consequence of iodine deficiency in pregnancy?",
    },
  ],
  quiz: [
    { question: "Which deficiency causes Bitot's spots?", answer: "Vitamin A deficiency.", nodeId: "vita" },
    { question: "Which deficiency causes beriberi?", answer: "Thiamine (vitamin B1) deficiency.", nodeId: "bcomplex" },
    { question: "Which food fortification prevents goitre?", answer: "Iodised salt.", nodeId: "iodine" },
  ],
};

const NATIONAL_PROGRAMMES: DiagramSpec = {
  id: "national-programmes",
  title: "National Health Programmes — Timeline and Targets",
  subtitle: "RMNCH+A · disease control · financing",
  kind: "chart",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of the major Indian national health programmes grouped by purpose: reproductive and child health (RMNCH+A, Janani Suraksha Yojana, Janani Shishu Suraksha Karyakram), disease control (NTEP, NPCDCS, NVBDCP and immunisation), and financing (Ayushman Bharat PM-JAY and Health and Wellness Centres).",
  caption: "Structured chart of national health programmes and what each provides.",
  objectives: [
    "Group programmes by the population and service they target.",
    "Recall the cash and service benefits of the maternal programmes.",
    "List the disease control programmes and their key features.",
  ],
  nodes: [
    { id: "rmncha", label: "RMNCH+A", sub: "continuum of care", x: 160, y: 140, w: 230, h: 82, color: "#38BDF8" },
    { id: "jsy", label: "JSY & JSSK", sub: "cash incentive · free delivery", x: 430, y: 140, w: 240, h: 84, color: "#34D399" },
    { id: "uhc", label: "Health & Wellness Centres", sub: "comprehensive primary care", x: 710, y: 140, w: 250, h: 84, color: "#FBBF24" },
    { id: "pmjay", label: "PM-JAY", sub: "₹5 lakh · secondary and tertiary", x: 160, y: 330, w: 240, h: 84, color: "#A78BFA" },
    { id: "ntep", label: "NTEP", sub: "free diagnosis · DOTS", x: 440, y: 330, w: 230, h: 82, color: "#F87171" },
    { id: "npcdcs", label: "NPCDCS & NVBDCP", sub: "NCDs · vectors", x: 710, y: 330, w: 250, h: 84, color: "#FB923C" },
  ],
  edges: [
    { from: "rmncha", to: "jsy" },
    { from: "jsy", to: "uhc" },
    { from: "uhc", to: "pmjay" },
    { from: "uhc", to: "ntep" },
    { from: "uhc", to: "npcdcs" },
  ],
  stages: [
    {
      id: "maternal",
      label: "1 · Maternal and child health",
      description:
        "RMNCH+A links reproductive, maternal, newborn, child and adolescent health across the continuum of care. Janani Suraksha Yojana gives a cash incentive to promote institutional delivery in low-income women; Janani Shishu Suraksha Karyakram provides free delivery, caesarean, drugs, diagnostics, diet and transport. Health and Wellness Centres deliver comprehensive primary care, screening and essential medicines.",
      highlight: ["rmncha", "jsy", "uhc"],
    },
    {
      id: "financing",
      label: "2 · Financing and access",
      description:
        "Ayushman Bharat PM-JAY provides ₹5 lakh per family per year for secondary and tertiary hospitalisation to around 40% of the population (SECC deprivation criteria), with portability across states and defined packages. Health and Wellness Centres are its primary care arm, upgrading sub-centres and primary health centres.",
      highlight: ["pmjay", "uhc"],
    },
    {
      id: "disease",
      label: "3 · Disease control programmes",
      description:
        "NTEP: free diagnosis with sputum microscopy and molecular testing, DOTS with fixed-dose combinations, and nutritional support through Ni-kshay Poshan Yojana; TB notification is mandatory. NPCDCS screens for diabetes, hypertension and common cancers, with population-based screening for oral, breast and cervical cancer. NVBDCP covers malaria, dengue, kala-azar, Japanese encephalitis and lymphatic filariasis; the Universal Immunisation Programme covers vaccine-preventable disease.",
      highlight: ["ntep", "npcdcs"],
    },
  ],
  parts: [
    {
      id: "pmjay",
      name: "Ayushman Bharat PM-JAY",
      role: "A publicly funded health insurance scheme that removes catastrophic out-of-pocket expenditure for secondary and tertiary care.",
      clinical: "Cover of ₹5 lakh per family per year, cashless and paperless access at empanelled hospitals, based on deprivation criteria affecting about 40% of the population. The primary care arm is the Health and Wellness Centre.",
      highYield: "PM-JAY covers hospitalisation, not outpatient care — outpatient care is delivered through Health and Wellness Centres.",
      exam: "What is the annual cover, eligibility and beneficiary population of PM-JAY?",
    },
    {
      id: "jsy",
      name: "Janani Suraksha Yojana",
      role: "A conditional cash transfer that pays women to deliver in an institution, reducing maternal and neonatal mortality.",
      clinical: "Cash incentive for institutional delivery, higher in low-performing states (LPS) and for community health workers who escort the woman; JSSK adds free drugs, diagnostics and transport. BPL and SC/ST women are eligible in low-performing states.",
      highYield: "JSY pays for institutional delivery and is linked to ASHA escorting — a conditional cash transfer, not insurance.",
      exam: "Which programme gives cash for institutional delivery in India?",
    },
    {
      id: "ntep",
      name: "National TB Elimination Programme",
      role: "Provides free diagnosis and directly observed treatment to interrupt transmission and prevent drug resistance.",
      clinical: "Sputum microscopy, CBNAAT/molecular tests and drug-susceptibility testing; free drugs in fixed-dose combinations, Ni-kshay Poshan Yojana nutritional support, and mandatory TB notification. Drug-resistant TB is treated with longer or shorter regimens at designated centres.",
      highYield: "Every diagnosed TB case must be notified — notification is mandatory by law and is how the programme tracks and supports patients.",
      exam: "Which tests and support does NTEP provide free of charge?",
    },
  ],
  quiz: [
    { question: "What is the PM-JAY annual cover?", answer: "₹5 lakh per family per year for secondary and tertiary hospitalisation.", nodeId: "pmjay" },
    { question: "Which programme gives cash for institutional delivery?", answer: "Janani Suraksha Yojana.", nodeId: "jsy" },
    { question: "Is TB notification mandatory?", answer: "Yes — every diagnosed case must be notified.", nodeId: "ntep" },
  ],
};

const ENVIRONMENT: DiagramSpec = {
  id: "environmental-health",
  title: "Environmental Health — Water, Air, Work and Vectors",
  subtitle: "What is measured and what it causes",
  kind: "chart",
  visualizationType: "clinical-diagram",
  summary:
    "Diagram of environmental health grouped by exposure: water quality and purification, air pollution and its indices, sanitation and waste, occupational exposures (lead, silica, asbestos), radiation and vector control, with the disease each causes and the measure that prevents it.",
  caption: "Chart of environmental exposures, their diseases and control measures.",
  objectives: [
    "Match each exposure to its disease and control measure.",
    "Recall water purification and the significance of hardness.",
    "Recognise the occupational lung diseases and their exposure.",
  ],
  nodes: [
    { id: "water", label: "Water", sub: "hardness · chlorination · filtration", x: 160, y: 140, w: 240, h: 84, color: "#38BDF8" },
    { id: "air", label: "Air pollution", sub: "PM2.5 · AQI · indoor smoke", x: 445, y: 140, w: 230, h: 84, color: "#F87171" },
    { id: "sanitation", label: "Sanitation", sub: "latrines · sewage · solid waste", x: 720, y: 140, w: 240, h: 84, color: "#34D399" },
    { id: "occupational", label: "Occupational", sub: "lead · silica · asbestos", x: 160, y: 330, w: 230, h: 84, color: "#FBBF24" },
    { id: "radiation", label: "Radiation", sub: "ionising · non-ionising", x: 430, y: 330, w: 220, h: 82, color: "#A78BFA" },
    { id: "vectors", label: "Vector control", sub: "mosquito · sandfly · tick", x: 690, y: 330, w: 240, h: 84, color: "#FB923C" },
  ],
  edges: [
    { from: "water", to: "sanitation" },
    { from: "sanitation", to: "vectors" },
    { from: "air", to: "occupational", dashed: true },
    { from: "occupational", to: "radiation", dashed: true },
  ],
  stages: [
    {
      id: "water",
      label: "1 · Water and sanitation",
      description:
        "Hardness is due to calcium and magnesium; hard water is not a health hazard and may protect against cardiovascular disease, while it reduces the lathering of soap and the toxicity of lead. Purification: boiling, chlorination (bleaching powder, chlorine tablets, 0.5 ppm residual), rapid sand filtration then slow sand filtration, and ultraviolet or ozone. Sanitation: sanitary latrines, sewerage with biological treatment, and safe solid waste disposal.",
      highlight: ["water", "sanitation"],
    },
    {
      id: "air-work",
      label: "2 · Air and occupational exposure",
      description:
        "Air pollution: particulate matter (PM2.5 and PM10), sulphur and nitrogen oxides, ozone and carbon monoxide; indoor smoke from biomass fuel causes chronic obstructive pulmonary disease and lung cancer in women. Occupational: lead (anaemia, basophilic stippling, wrist drop, Burton's line), silica (silicosis with eggshell calcification), asbestos (asbestosis, mesothelioma, bronchogenic carcinoma), cotton dust (byssinosis) and bagasse (bagassosis).",
      highlight: ["air", "occupational"],
    },
    {
      id: "vectors",
      label: "3 · Radiation and vectors",
      description:
        "Ionising radiation causes deterministic effects above a threshold (skin burns, cataract) and stochastic effects without a threshold (leukaemia, thyroid cancer); protect with time, distance and shielding, and monitor with dosimeters. Non-ionising sources are heat, noise and electromagnetic fields. Vector control: vector control measures, indoor residual spraying, insecticide-treated nets, larvivorous fish and environmental management; the vector of malaria is Anopheles, of dengue Aedes, of kala-azar Phlebotomus argentipes.",
      highlight: ["radiation", "vectors"],
    },
  ],
  parts: [
    {
      id: "occupational",
      name: "Occupational lung disease",
      role: "Inhaled dust is phagocytosed by macrophages, which release cytokines and lay down collagen, producing irreversible fibrosis.",
      clinical: "Silicosis: upper-zone nodules with eggshell hilar calcification and increased TB risk. Asbestosis: lower-zone reticular opacity with pleural plaques and mesothelioma risk. Byssinosis: Monday fever with chest tightness in textile workers. Bagassosis: extrinsic allergic alveolitis from mouldy sugarcane.",
      highYield: "Asbestos causes asbestosis, mesothelioma and bronchogenic carcinoma; silica causes silicosis with eggshell calcification and predisposes to TB.",
      exam: "A stone worker has upper-zone nodular opacity and eggshell hilar calcification. What is the exposure and the complication?",
    },
    {
      id: "vectors",
      name: "Vector-borne disease",
      role: "Arthropods transmit pathogens mechanically or biologically, and their breeding sites determine transmission.",
      clinical: "Anopheles transmits malaria (breeding in clean stagnant water), Aedes aegypti dengue, chikungunya and Zika (domestic clean water, day biting), Culex Japanese encephalitis and filariasis, and Phlebotomus sandfly fever and kala-azar.",
      highYield: "Dengue is transmitted by Aedes aegypti, which bites during the day, so bed nets do not prevent it — larval source reduction does.",
      exam: "Which mosquito transmits dengue and when does it bite?",
    },
    {
      id: "water",
      name: "Water purification",
      role: "Removes or inactivates pathogens so water is safe for drinking, and residual chlorine maintains protection in the distribution system.",
      clinical: "Boiling for 10-20 minutes kills all pathogens; chlorination with bleaching powder or tablets leaves a residual of 0.5 mg/L; rapid sand filtration removes turbidity and most bacteria, and slow sand filtration removes 99% and is used for municipal supply. Storage and boiling are the main household methods in India.",
      highYield: "Boiling is the most reliable household purification; a residual chlorine of 0.5 mg/L indicates safe chlorination.",
      exam: "Which household method is the most reliable for purifying water?",
    },
  ],
  quiz: [
    { question: "Which exposure causes eggshell hilar calcification?", answer: "Silicosis from silica dust.", nodeId: "occupational" },
    { question: "Which mosquito transmits dengue?", answer: "Aedes aegypti, which bites during the day.", nodeId: "vectors" },
    { question: "What residual chlorine indicates safe water?", answer: "About 0.5 mg/L (0.5 ppm).", nodeId: "water" },
  ],
};

// ── Registry ────────────────────────────────────────────────

export const DIAGRAMS: Record<string, DiagramSpec> = {
  nephron: NEPHRON,
  ear: EAR,
  "brachial-plexus": BRACHIAL_PLEXUS,
  "hip-fracture": HIP,
  "shoulder-dislocation": SHOULDER,
  "action-potential": ACTION_POTENTIAL,
  "respiratory-physiology": RESPIRATORY,
  "gi-physiology": GI_PHYSIOLOGY,
  "endocrine-axes": ENDOCRINE,
  "synaptic-transmission": NEURO,
  haemopoiesis: BLOOD,
  "sarcomere-contraction": MUSCLE,
  "cell-injury": CELL_INJURY,
  "necrosis-types": NECROSIS,
  gangrene: GANGRENE,
  inflammation: INFLAMMATION,
  "wound-healing": HEALING,
  neoplasia: NEOPLASIA,
  "anaemia-classification": ANAEMIA,
  "atherosclerosis-infarction": CARDIO_PATH,
  "glycolysis-tca": GLYCOLYSIS,
  gluconeogenesis: GLUCONEOGENESIS,
  "fatty-acid-metabolism": FATTY_ACIDS,
  "amino-acid-metabolism": AMINO_ACIDS,
  "vitamins-cofactors": VITAMINS,
  "enzyme-kinetics": ENZYMES,
  "dna-replication": DNA_REPLICATION,
  "protein-synthesis": PROTEIN_SYNTHESIS,
  pharmacokinetics: PHARMACOKINETICS,
  "antibiotics-mechanisms": ANTIBIOTICS,
  "nsaid-mechanism": NSAIDS,
  "beta-blockers": BETA_BLOCKERS,
  antihypertensives: ANTIHYPERTENSIVES,
  "autonomic-pharmacology": AUTONOMIC,
  "anaesthetic-agents": ANAESTHETICS,
  "cvs-drugs": CVS_DRUGS,
  "bacterial-structure": BACTERIOLOGY,
  "virology-hiv-hepatitis": VIROLOGY,
  mycology: MYCOLOGY,
  "malaria-lifecycle": PARASITOLOGY,
  hypersensitivity: IMMUNOLOGY,
  sterilisation: STERILISATION,
  "postmortem-changes": THANATOLOGY,
  "asphyxial-deaths": ASPHYXIA,
  "wound-types": WOUNDS,
  "common-poisons": POISONS,
  "study-designs": EPIDEMIOLOGY,
  "screening-test-2x2": BIOSTATISTICS,
  diabetes: DIABETES,
  "coronary-artery-disease": CAD,
  "cirrhosis-portal-hypertension": LIVER_DISEASE,
  "stroke-neuro-emergencies": NEURO_EMERGENCIES,
  "sepsis-tb-dengue": INFECTIOUS,
  "hernia-types": HERNIA,
  preeclampsia: PREECLAMPSIA,
  "postpartum-haemorrhage": PPH,
  psc: PSC,
  stoma: STOMA,
  thyroid: THYROID,
  trauma: TRAUMA,
  nrp: NRP,
  malnutrition: MALNUTRITION,
  immunisation: IMMUNISATION,
  "febrile-seizure": FEBRILE,
  psychopathology: PSYCHOPATHOLOGY,
  "perception-disorders": PERCEPTION,
  schizophrenia: SCHIZOPHRENIA,
  "mood-disorders": MOOD,
  "psychotropic-drugs": PSYCH_DRUGS,
  "anaesthesia-basics": ANAES_INTRO,
  "vasopressors-inotropes": VASOACTIVE,
  "regional-anaesthesia": REGIONAL,
  "anaesthetic-monitoring": MONITORING,
  mediastinum: MEDIASTINUM,
  "breast-imaging": BREAST_IMAGING,
  "chest-xray": CHEST_XRAY,
  "abdominal-imaging": ABDOMINAL_IMAGING,
  "nutrition-deficiency": NUTRITION,
  "national-programmes": NATIONAL_PROGRAMMES,
  "environmental-health": ENVIRONMENT,
  "maternal-physiology": MATERNAL_PHYS,
  "abnormal-labour": ABNORMAL_LABOUR,
  "ca-cervix": CA_CERVIX,
  infertility: INFERTILITY,
  "spine-injuries": SPINE_INJURIES,
  "bone-tumours": BONE_TUMOURS,
  glaucoma: GLAUCOMA,
  cataract: CATARACT,
  "retinal-detachment": RETINAL_DETACH,
  "ent-instruments": ENT_INSTRUMENTS,
  "hearing-loss": HEARING_LOSS,
  sinusitis: SINUSITIS,
  "laryngeal-carcinoma": LARYNX,
  leprosy: LEPROSY,
  scabies: SCABIES,
  "lupus-erythematosus": SLE,
  psoriasis: PSORIASIS,
};


/** A config with the arrays the viewer needs, always present. */
export type ResolvedThreeDConfig = ThreeDConfig & {
  stages: ThreeDStage[];
  partNotes: ThreeDPartNote[];
};

/** Look up a diagram spec; throws on an unknown id so a typo fails the audit. */
export function getDiagram(id: string): DiagramSpec {
  const spec = DIAGRAMS[id];
  if (!spec) throw new Error(`Unknown diagram id: ${id}`);
  return spec;
}

/**
 * Fill a topic's config from its diagram spec. The knowledge base therefore
 * stores only `diagramId` (+ anatomy keys and optional extra stages), and the
 * viewer and the audit both read the same hydrated shape. Called from the
 * viewer through useMemo, so it never returns a fresh identity per render.
 */
export function hydrateConfig(
  config?: ThreeDConfig | null
): ResolvedThreeDConfig | undefined {
  if (!config) return undefined;
  const spec = config.diagramId ? DIAGRAMS[config.diagramId] : undefined;
  if (!spec) {
    return { ...config, stages: config.stages ?? [], partNotes: config.partNotes ?? [] };
  }
  return {
    ...config,
    stages: [
      ...spec.stages.map((stage) => ({
        id: stage.id,
        label: stage.label,
        description: stage.description,
      })),
      ...(config.extraStages ?? []),
    ],
    partNotes: spec.parts.map((part) => ({
      partId: part.id,
      name: part.name,
      note: part.role,
      clinical: part.clinical,
      exam: part.exam,
      highYieldTip: part.highYield,
    })),
  };
}
