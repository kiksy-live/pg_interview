// ============================================================
// Past Year Question Bank (PYQ) — All 19 MBBS Subjects
// NEET PG & INI-CET Recall Questions with Answers & Distractors
// ============================================================

export type ExamType = "NEET PG" | "INI-CET";

/**
 * How a question got into the bank. These map 1:1 onto the categories the
 * student-facing UI is allowed to name, so a question can never be displayed as
 * an official paper question unless its category says so.
 */
export type PyqCategory =
  | "official" // released by the conducting body, checked against the paper
  | "verified-source" // reliable, traceable non-official source
  | "recalled" // student-recalled after the exam
  | "reconstructed" // known concept, original wording uncertain
  | "pyq-inspired" // practice question modelled on a real one
  | "ai-practice" // generated practice question
  | "unverified"; // no recorded source: may not be labelled a PYQ

export interface PyqProvenance {
  category: PyqCategory;
  /** Where the question came from. Null means nobody recorded it. */
  source: { label: string; url?: string } | null;
  /** Was the wording AND the exam/year checked against that source? */
  verified: boolean;
  /**
   * How much of the entry is trustworthy. "low" also covers entries whose
   * exam/year were supplied by a curator without evidence.
   */
  confidence: "high" | "medium" | "low";
}

export interface MCQOption {
  id: "A" | "B" | "C" | "D";
  text: string;
}

export interface PYQ {
  id: string;
  subjectId: string;
  topicId: string;
  year: number;
  exam: ExamType;
  question: string;
  options: MCQOption[];
  correctOptionId: "A" | "B" | "C" | "D";
  correctExplanation: string;
  distractorReasons: Partial<Record<"A" | "B" | "C" | "D", string>>;
  provenance: PyqProvenance;
  tags?: string[];
  difficulty?: "easy" | "medium" | "hard";
}

export const PYQ_BANK: PYQ[] = [
  // ── 1. ANATOMY ─────────────────────────────────────────────
  {
    id: "pyq-anat-001",
    subjectId: "anatomy",
    topicId: "anatomy-skull",
    year: 2024,
    exam: "NEET PG",
    question:
      "Which of the following cranial nerves does NOT pass through the jugular foramen?",
    options: [
      { id: "A", text: "Glossopharyngeal nerve (CN IX)" },
      { id: "B", text: "Vagus nerve (CN X)" },
      { id: "C", text: "Spinal accessory nerve (CN XI)" },
      { id: "D", text: "Hypoglossal nerve (CN XII)" },
    ],
    correctOptionId: "D",
    correctExplanation:
      "The Hypoglossal nerve (CN XII) exits the cranial cavity separately through the HYPOGLOSSAL CANAL in the occipital bone. The jugular foramen transmits CN IX, X, and XI along with the internal jugular vein (posterior compartment) and inferior petrosal sinus (anterior compartment).",
    distractorReasons: {
      A: "CN IX (Glossopharyngeal) passes through the middle compartment of the jugular foramen.",
      B: "CN X (Vagus) passes through the middle compartment of the jugular foramen.",
      C: "CN XI (Accessory) passes through the middle compartment of the jugular foramen; lesions here cause Vernet (jugular foramen) syndrome.",
    },
    tags: ["skull foramina", "jugular foramen", "cranial nerves"],
    difficulty: "easy",
    provenance: {
      category: "unverified",
      source: null,
      verified: false,
      confidence: "low",
    },
  },
  {
    id: "pyq-anat-002",
    subjectId: "anatomy",
    topicId: "anatomy-brachial-plexus",
    year: 2023,
    exam: "NEET PG",
    question:
      "A patient is unable to initiate abduction of the arm (first 15 degrees). Which muscle and nerve are primarily affected?",
    options: [
      { id: "A", text: "Deltoid — Axillary nerve" },
      { id: "B", text: "Supraspinatus — Suprascapular nerve" },
      { id: "C", text: "Infraspinatus — Suprascapular nerve" },
      { id: "D", text: "Serratus anterior — Long thoracic nerve" },
    ],
    correctOptionId: "B",
    correctExplanation:
      "Supraspinatus (supplied by the suprascapular nerve, C5-C6) initiates the first 0–15° of shoulder abduction. Deltoid (axillary nerve) takes over from 15° to 90°, and trapezius + serratus anterior abduct beyond 90°.",
    distractorReasons: {
      A: "Deltoid (axillary nerve) abducts from 15° to 90°, not initiation (0–15°).",
      C: "Infraspinatus is an external (lateral) rotator of the shoulder, not an abductor.",
      D: "Serratus anterior (long thoracic nerve) performs overhead abduction (>90°) and protraction; palsy causes winging of the scapula.",
    },
    tags: ["shoulder abduction", "supraspinatus", "brachial plexus"],
    difficulty: "easy",
    provenance: {
      category: "unverified",
      source: null,
      verified: false,
      confidence: "low",
    },
  },

  // ── 2. PHYSIOLOGY ──────────────────────────────────────────
  {
    id: "pyq-phys-001",
    subjectId: "physiology",
    topicId: "physiology-cardiac-cycle",
    year: 2023,
    exam: "NEET PG",
    question:
      "During which phase of the cardiac cycle does the first heart sound (S1) occur?",
    options: [
      { id: "A", text: "Isovolumetric relaxation" },
      { id: "B", text: "Rapid ventricular filling" },
      { id: "C", text: "Isovolumetric contraction" },
      { id: "D", text: "Rapid ejection" },
    ],
    correctOptionId: "C",
    correctExplanation:
      "S1 (lub) is produced by closure of the MITRAL (M1) and TRICUSPID (T1) valves at the onset of ventricular systole, coinciding with ISOVOLUMETRIC CONTRACTION.",
    distractorReasons: {
      A: "Isovolumetric relaxation begins with S2 (aortic and pulmonary valve closure).",
      B: "Rapid ventricular filling is mid-diastole when AV valves are open; S3 may be heard here.",
      D: "Rapid ejection occurs after semilunar valves open; ejection murmurs occur here, not S1.",
    },
    tags: ["cardiac cycle", "S1", "isovolumetric contraction"],
    difficulty: "easy",
    provenance: {
      category: "unverified",
      source: null,
      verified: false,
      confidence: "low",
    },
  },
  {
    id: "pyq-phys-002",
    subjectId: "physiology",
    topicId: "physiology-respiratory",
    year: 2024,
    exam: "NEET PG",
    question:
      "A mountaineer ascends rapidly to high altitude and develops hyperventilation due to hypoxemia. What is the primary acid-base abnormality?",
    options: [
      { id: "A", text: "Metabolic acidosis" },
      { id: "B", text: "Respiratory acidosis" },
      { id: "C", text: "Respiratory alkalosis" },
      { id: "D", text: "Metabolic alkalosis" },
    ],
    correctOptionId: "C",
    correctExplanation:
      "Hypoxemia at high altitude stimulates peripheral chemoreceptors (carotid bodies), causing hyperventilation and excessive CO2 washout (hypocapnia) -> Respiratory alkalosis. Acetazolamide helps acclimatization by inducing mild metabolic acidosis.",
    distractorReasons: {
      A: "Metabolic acidosis occurs later with severe lactic acid production or acetazolamide compensation.",
      B: "Respiratory acidosis is caused by hypoventilation and CO2 retention.",
      D: "Metabolic alkalosis is caused by HCO3- gain or H+ loss (e.g., vomiting), not hyperventilation.",
    },
    tags: ["high altitude", "respiratory alkalosis", "chemoreceptors"],
    difficulty: "easy",
    provenance: {
      category: "unverified",
      source: null,
      verified: false,
      confidence: "low",
    },
  },
  {
    id: "pyq-phys-003",
    subjectId: "physiology",
    topicId: "physiology-renal",
    year: 2022,
    exam: "INI-CET",
    question:
      "In the JVP waveform, which wave is produced by bulging of the tricuspid valve into the right atrium during isovolumetric ventricular contraction?",
    options: [
      { id: "A", text: "a wave" },
      { id: "B", text: "c wave" },
      { id: "C", text: "v wave" },
      { id: "D", text: "x descent" },
    ],
    correctOptionId: "B",
    correctExplanation:
      "The JVP 'c' wave is caused by right ventricular isovolumetric contraction pushing the closed tricuspid valve leaflets upward into the right atrium (and transmitted carotid pulse).",
    distractorReasons: {
      A: "The 'a' wave is due to right atrial contraction (absent in atrial fibrillation; cannon a-waves in complete heart block).",
      C: "The 'v' wave represents passive venous filling of the right atrium against a closed tricuspid valve during late systole.",
      D: "The 'x' descent reflects atrial relaxation and downward pulling of the tricuspid ring during ventricular ejection.",
    },
    tags: ["JVP", "cardiac cycle", "c wave"],
    difficulty: "medium",
    provenance: {
      category: "unverified",
      source: null,
      verified: false,
      confidence: "low",
    },
  },

  // ── 3. BIOCHEMISTRY ────────────────────────────────────────
  {
    id: "pyq-biochem-001",
    subjectId: "biochemistry",
    topicId: "biochem-glycolysis",
    year: 2024,
    exam: "INI-CET",
    question:
      "Which enzyme catalyses the RATE-LIMITING (committed) step of glycolysis?",
    options: [
      { id: "A", text: "Hexokinase" },
      { id: "B", text: "Phosphofructokinase-1 (PFK-1)" },
      { id: "C", text: "Pyruvate kinase" },
      { id: "D", text: "Glucose-6-phosphate isomerase" },
    ],
    correctOptionId: "B",
    correctExplanation:
      "PFK-1 converts Fructose-6-phosphate to Fructose-1,6-bisphosphate, representing the committed, rate-limiting step of glycolysis. Activated by AMP and F-2,6-BP; inhibited by ATP and citrate.",
    distractorReasons: {
      A: "Hexokinase catalyses the first step (Glucose -> G6P) and is regulated by product inhibition, but is not the committed step.",
      C: "Pyruvate kinase catalyses the final step (PEP -> Pyruvate) generating ATP.",
      D: "Glucose-6-phosphate isomerase catalyses a freely reversible step.",
    },
    tags: ["glycolysis", "PFK-1", "rate limiting"],
    difficulty: "easy",
    provenance: {
      category: "unverified",
      source: null,
      verified: false,
      confidence: "low",
    },
  },
  {
    id: "pyq-biochem-002",
    subjectId: "biochemistry",
    topicId: "biochem-vitamins",
    year: 2023,
    exam: "NEET PG",
    question:
      "A child presents with bleeding gums, perifollicular petechiae, and corkscrew hairs. Which biochemical reaction is impaired?",
    options: [
      { id: "A", text: "Gamma-carboxylation of glutamate" },
      { id: "B", text: "Hydroxylation of proline and lysine in collagen" },
      { id: "C", text: "Transamination of amino acids" },
      { id: "D", text: "Oxidative decarboxylation of alpha-keto acids" },
    ],
    correctOptionId: "B",
    correctExplanation:
      "Scurvy (Vitamin C / ascorbic acid deficiency) impairs prolyl and lysyl hydroxylases, preventing triple-helix stabilization of collagen and leading to fragile capillaries, bleeding gums, and perifollicular hemorrhage.",
    distractorReasons: {
      A: "Gamma-carboxylation of clotting factors II, VII, IX, X requires Vitamin K.",
      C: "Transamination requires Pyridoxal phosphate (Vitamin B6).",
      D: "Oxidative decarboxylation (e.g., PDH) requires Thiamine (Vitamin B1).",
    },
    tags: ["scurvy", "vitamin C", "collagen"],
    difficulty: "easy",
    provenance: {
      category: "unverified",
      source: null,
      verified: false,
      confidence: "low",
    },
  },

  // ── 4. PATHOLOGY ───────────────────────────────────────────
  {
    id: "pyq-path-001",
    subjectId: "pathology",
    topicId: "path-apoptosis",
    year: 2023,
    exam: "NEET PG",
    question:
      "Which of the following is the HALLMARK feature that distinguishes apoptosis from necrosis?",
    options: [
      { id: "A", text: "Cell swelling and membrane rupture" },
      { id: "B", text: "Inflammation and leukocyte infiltration" },
      { id: "C", text: "Chromatin condensation and cell shrinkage without inflammation" },
      { id: "D", text: "Release of lysosomal enzymes" },
    ],
    correctOptionId: "C",
    correctExplanation:
      "Apoptosis features chromatin condensation (pyknosis), nuclear fragmentation, cell shrinkage into membrane-bound apoptotic bodies, and ABSENCE of inflammation.",
    distractorReasons: {
      A: "Cell swelling and membrane rupture occur in necrosis.",
      B: "Inflammation is triggered by DAMPs released during necrosis, not apoptosis.",
      D: "Lysosomal enzyme leakage occurs in necrosis when membranes fail.",
    },
    tags: ["apoptosis", "necrosis", "cell death"],
    difficulty: "medium",
    provenance: {
      category: "unverified",
      source: null,
      verified: false,
      confidence: "low",
    },
  },
  {
    id: "pyq-path-002",
    subjectId: "pathology",
    topicId: "path-necrosis",
    year: 2022,
    exam: "INI-CET",
    question:
      "Liquefactive necrosis is characteristically seen in which of the following conditions?",
    options: [
      { id: "A", text: "Myocardial infarction" },
      { id: "B", text: "Pulmonary tuberculosis" },
      { id: "C", text: "Brain infarction" },
      { id: "D", text: "Fat necrosis of the breast" },
    ],
    correctOptionId: "C",
    correctExplanation:
      "Ischemic injury in the CNS/brain (and bacterial abscesses) undergoes liquefactive necrosis due to high lipid content, abundant hydrolytic enzymes, and minimal stromal scaffold.",
    distractorReasons: {
      A: "Myocardial infarction causes coagulative necrosis (preserved cellular outline / ghost cells).",
      B: "Pulmonary TB causes caseous necrosis.",
      D: "Breast trauma / pancreatitis causes enzymatic or traumatic fat necrosis (saponification).",
    },
    tags: ["necrosis", "liquefactive", "brain"],
    difficulty: "easy",
    provenance: {
      category: "unverified",
      source: null,
      verified: false,
      confidence: "low",
    },
  },
  {
    id: "pyq-path-003",
    subjectId: "pathology",
    topicId: "path-apoptosis",
    year: 2024,
    exam: "NEET PG",
    question:
      "In the intrinsic pathway of apoptosis, which molecule is released from the mitochondria to bind APAF-1 and activate procaspase-9?",
    options: [
      { id: "A", text: "Bcl-2" },
      { id: "B", text: "Cytochrome c" },
      { id: "C", text: "FasL (CD95L)" },
      { id: "D", text: "Granzyme B" },
    ],
    correctOptionId: "B",
    correctExplanation:
      "Bax/Bak pores in the outer mitochondrial membrane release Cytochrome c into the cytosol, where it binds APAF-1 + dATP + procaspase-9 to assemble the apoptosome.",
    distractorReasons: {
      A: "Bcl-2 is anti-apoptotic and prevents cytochrome c release (overexpressed in follicular lymphoma t(14;18)).",
      C: "FasL initiates the extrinsic (death-receptor) pathway via DISC and caspase-8.",
      D: "Granzyme B is delivered by cytotoxic T cells via perforin.",
    },
    tags: ["apoptosis", "intrinsic pathway", "cytochrome c"],
    difficulty: "hard",
    provenance: {
      category: "unverified",
      source: null,
      verified: false,
      confidence: "low",
    },
  },
  {
    id: "pyq-path-004",
    subjectId: "pathology",
    topicId: "path-neoplasia",
    year: 2023,
    exam: "INI-CET",
    question:
      "A young patient presents with marfanoid habitus, mucosal neuromas on the tongue, and medullary thyroid carcinoma. Mutation in which gene is responsible?",
    options: [
      { id: "A", text: "MEN1 (Menin)" },
      { id: "B", text: "RET proto-oncogene" },
      { id: "C", text: "VHL gene" },
      { id: "D", text: "TP53 gene" },
    ],
    correctOptionId: "B",
    correctExplanation:
      "MEN 2B (Medullary thyroid carcinoma, Pheochromocytoma, Mucosal neuromas, Marfanoid habitus) is caused by activating germline mutations in the RET proto-oncogene (chromosome 10q).",
    distractorReasons: {
      A: "MEN1 causes Pituitary, Parathyroid, and Pancreatic NETs (3 Ps).",
      C: "VHL causes retinal/cerebellar hemangioblastomas and clear cell RCC.",
      D: "TP53 germline mutation causes Li-Fraumeni syndrome.",
    },
    tags: ["MEN 2B", "RET", "neoplasia"],
    difficulty: "medium",
    provenance: {
      category: "unverified",
      source: null,
      verified: false,
      confidence: "low",
    },
  },

  // ── 5. PHARMACOLOGY ────────────────────────────────────────
  {
    id: "pyq-pharma-001",
    subjectId: "pharmacology",
    topicId: "pharma-kinetics",
    year: 2022,
    exam: "NEET PG",
    question:
      "A drug follows zero-order kinetics. Which statement about its elimination is CORRECT?",
    options: [
      { id: "A", text: "A constant fraction of the drug is eliminated per unit time" },
      { id: "B", text: "The half-life is constant regardless of plasma concentration" },
      { id: "C", text: "A constant amount of the drug is eliminated per unit time" },
      { id: "D", text: "Clearance remains constant at all plasma concentrations" },
    ],
    correctOptionId: "C",
    correctExplanation:
      "Zero-order kinetics occurs when metabolic enzymes are saturated: a CONSTANT AMOUNT is eliminated per unit time, half-life increases with dose, and clearance falls as concentration rises (e.g., Phenytoin, Ethanol, high-dose Aspirin).",
    distractorReasons: {
      A: "Constant fraction per unit time defines first-order kinetics.",
      B: "Constant t½ is a property of first-order kinetics.",
      D: "Clearance decreases as concentration increases in zero-order kinetics.",
    },
    tags: ["zero order kinetics", "pharmacokinetics"],
    difficulty: "medium",
    provenance: {
      category: "unverified",
      source: null,
      verified: false,
      confidence: "low",
    },
  },
  {
    id: "pyq-pharma-002",
    subjectId: "pharmacology",
    topicId: "pharma-beta-blockers",
    year: 2024,
    exam: "NEET PG",
    question:
      "Which antihypertensive drug class is preferred in a diabetic patient with microalbuminuria to slow nephropathy progression?",
    options: [
      { id: "A", text: "Loop diuretics" },
      { id: "B", text: "ACE inhibitors / ARBs" },
      { id: "C", text: "Non-selective beta-blockers" },
      { id: "D", text: "Alpha-1 blockers" },
    ],
    correctOptionId: "B",
    correctExplanation:
      "ACE inhibitors and ARBs dilate the efferent glomerular arteriole (by blocking Angiotensin II), lowering intraglomerular pressure and reducing proteinuria in diabetic nephropathy.",
    distractorReasons: {
      A: "Loop diuretics manage volume overload but do not provide renoprotective efferent arteriolar dilation.",
      C: "Non-selective beta-blockers can mask hypoglycemic symptoms (tachycardia).",
      D: "Alpha-1 blockers cause orthostatic hypotension without renoprotection.",
    },
    tags: ["ACE inhibitors", "diabetic nephropathy"],
    difficulty: "easy",
    provenance: {
      category: "unverified",
      source: null,
      verified: false,
      confidence: "low",
    },
  },

  // ── 6. MICROBIOLOGY ────────────────────────────────────────
  {
    id: "pyq-micro-001",
    subjectId: "microbiology",
    topicId: "micro-bacteriology",
    year: 2024,
    exam: "NEET PG",
    question:
      "A patient presents with painless 'rice-water stools'. Culture on TCBS agar yields yellow colonies. Identify the organism:",
    options: [
      { id: "A", text: "Salmonella typhi" },
      { id: "B", text: "Vibrio cholerae" },
      { id: "C", text: "Shigella dysenteriae" },
      { id: "D", text: "Clostridioides difficile" },
    ],
    correctOptionId: "B",
    correctExplanation:
      "Vibrio cholerae ferments sucrose on TCBS agar producing YELLOW colonies and causes profuse secretory diarrhea ('rice-water stools') via cholera toxin activating Gs -> cAMP.",
    distractorReasons: {
      A: "Salmonella typhi causes enteric fever with 'pea-soup' stools and does not grow yellow on TCBS.",
      C: "Shigella causes bloody mucoid dysentery with tenesmus.",
      D: "C. difficile causes antibiotic-associated pseudomembranous colitis.",
    },
    tags: ["Vibrio cholerae", "TCBS", "rice-water"],
    difficulty: "easy",
    provenance: {
      category: "unverified",
      source: null,
      verified: false,
      confidence: "low",
    },
  },

  // ── 7. FORENSIC MEDICINE (FMT) ─────────────────────────────
  {
    id: "pyq-fmt-001",
    subjectId: "fmt",
    topicId: "fmt-asphyxia",
    year: 2023,
    exam: "NEET PG",
    question:
      "Which autopsy finding strongly favors HANGING over ligature strangulation?",
    options: [
      { id: "A", text: "Horizontal ligature mark completely encircling the neck below the thyroid cartilage" },
      { id: "B", text: "Oblique, non-continuous ligature mark high up on the neck above the thyroid cartilage" },
      { id: "C", text: "Fracture of the thyroid cartilage with extensive neck muscle bruising" },
      { id: "D", text: "Prominent Tardieu spots with severe cyanosis and carotid artery intimal tears" },
    ],
    correctOptionId: "B",
    correctExplanation:
      "In hanging, the ligature mark is oblique, non-continuous (absent at the knot), and placed high up above the thyroid cartilage. Ligature strangulation classically leaves a horizontal, continuous mark below the thyroid cartilage.",
    distractorReasons: {
      A: "A horizontal, continuous mark below the thyroid cartilage is classic for ligature strangulation.",
      C: "Extensive bruising and thyroid cartilage fracture are much more common in manual/ligature strangulation.",
      D: "Amussat sign (carotid intimal tear) can occur in hanging, whereas prominent cyanosis and Tardieu spots are more marked in strangulation.",
    },
    tags: ["hanging", "strangulation", "ligature mark", "FMT"],
    difficulty: "medium",
    provenance: {
      category: "unverified",
      source: null,
      verified: false,
      confidence: "low",
    },
  },

  // ── 8. COMMUNITY MEDICINE (PSM) ────────────────────────────
  {
    id: "pyq-psm-001",
    subjectId: "psm",
    topicId: "psm-epidemiology",
    year: 2023,
    exam: "INI-CET",
    question:
      "Which measure of association can be directly calculated from a Case-Control study?",
    options: [
      { id: "A", text: "Relative Risk (Risk Ratio)" },
      { id: "B", text: "Attributable Risk" },
      { id: "C", text: "Odds Ratio" },
      { id: "D", text: "Incidence Rate" },
    ],
    correctOptionId: "C",
    correctExplanation:
      "Case-control studies start with outcome (cases vs controls) and look backward for exposure, so true incidence and Relative Risk cannot be computed directly; Odds Ratio (ad/bc) is used as an estimate of RR.",
    distractorReasons: {
      A: "Relative Risk requires incidence rates from a Cohort study.",
      B: "Attributable Risk is derived from Cohort studies.",
      D: "Incidence requires follow-up of disease-free cohorts over time.",
    },
    tags: ["odds ratio", "case control", "epidemiology"],
    difficulty: "easy",
    provenance: {
      category: "unverified",
      source: null,
      verified: false,
      confidence: "low",
    },
  },

  // ── 9. GENERAL MEDICINE ────────────────────────────────────
  {
    id: "pyq-med-001",
    subjectId: "medicine",
    topicId: "med-aki",
    year: 2023,
    exam: "NEET PG",
    question:
      "A patient with AKI has FEna < 1%, urine sodium < 20 mEq/L, and urine osmolality > 500 mOsm/kg. What is the MOST LIKELY cause?",
    options: [
      { id: "A", text: "Acute tubular necrosis (ATN)" },
      { id: "B", text: "Prerenal azotaemia" },
      { id: "C", text: "Acute glomerulonephritis" },
      { id: "D", text: "Obstructive uropathy" },
    ],
    correctOptionId: "B",
    correctExplanation:
      "Intact tubular sodium reabsorption (FEna < 1%, UNa < 20) and preserved concentrating ability (UOsm > 500) are diagnostic of Prerenal AKI.",
    distractorReasons: {
      A: "ATN exhibits tubular injury: FEna > 2%, UNa > 40, UOsm < 350, and muddy-brown casts.",
      C: "Acute GN presents with RBC casts, dysmorphic RBCs, and hypertension.",
      D: "Postrenal AKI typically shows hydronephrosis on USG and later tubular dysfunction.",
    },
    tags: ["AKI", "FEna", "prerenal"],
    difficulty: "medium",
    provenance: {
      category: "unverified",
      source: null,
      verified: false,
      confidence: "low",
    },
  },
  {
    id: "pyq-med-002",
    subjectId: "medicine",
    topicId: "med-neuro",
    year: 2024,
    exam: "NEET PG",
    question:
      "A patient with severe symptomatic hyponatremia (Na+ 112 mEq/L) develops generalized tonic-clonic seizures. What is the immediate treatment?",
    options: [
      { id: "A", text: "0.9% Normal saline" },
      { id: "B", text: "3% Hypertonic saline IV" },
      { id: "C", text: "Oral tolvaptan" },
      { id: "D", text: "Fluid restriction alone" },
    ],
    correctOptionId: "B",
    correctExplanation:
      "Acute severe symptomatic hyponatremia (seizures/coma) requires immediate 3% hypertonic saline (100 mL bolus) to raise serum Na+ rapidly by 4–6 mEq/L and prevent cerebral herniation, while keeping 24h correction <= 8 mEq/L to avoid ODS.",
    distractorReasons: {
      A: "0.9% saline can worsen hyponatremia in SIADH.",
      C: "Tolvaptan is for chronic/euvolemic hyponatremia, too slow for seizures.",
      D: "Fluid restriction alone is dangerous in acute hyponatremic encephalopathy.",
    },
    tags: ["hyponatremia", "3% saline", "emergency"],
    difficulty: "easy",
    provenance: {
      category: "unverified",
      source: null,
      verified: false,
      confidence: "low",
    },
  },

  // ── 10. GENERAL SURGERY ────────────────────────────────────
  {
    id: "pyq-surg-001",
    subjectId: "surgery",
    topicId: "surg-trauma",
    year: 2023,
    exam: "NEET PG",
    question:
      "Which of the following is NOT part of the 'Lethal Triad' in massive trauma?",
    options: [
      { id: "A", text: "Hypothermia" },
      { id: "B", text: "Metabolic acidosis" },
      { id: "C", text: "Coagulopathy" },
      { id: "D", text: "Hyponatremia" },
    ],
    correctOptionId: "D",
    correctExplanation:
      "The classic Lethal Triad of trauma consists of Hypothermia, Acidosis, and Coagulopathy — managed via Damage Control Resuscitation and Damage Control Surgery.",
    distractorReasons: {
      A: "Hypothermia impairs clotting enzymes and platelet function, forming part of the triad.",
      B: "Lactic acidosis impairs coagulation factor complexes.",
      C: "Coagulopathy (consumption + dilution) completes the lethal triad.",
    },
    tags: ["lethal triad", "trauma", "surgery"],
    difficulty: "easy",
    provenance: {
      category: "unverified",
      source: null,
      verified: false,
      confidence: "low",
    },
  },
  {
    id: "pyq-surg-002",
    subjectId: "surgery",
    topicId: "surg-thyroid",
    year: 2024,
    exam: "INI-CET",
    question:
      "FNAC of a solitary thyroid nodule reveals a follicular neoplasm. What is the next best step in management?",
    options: [
      { id: "A", text: "Repeat FNAC after 6 months" },
      { id: "B", text: "Diagnostic hemithyroidectomy (lobectomy)" },
      { id: "C", text: "Radioactive iodine ablation" },
      { id: "D", text: "External beam radiotherapy" },
    ],
    correctOptionId: "B",
    correctExplanation:
      "FNAC cannot distinguish follicular adenoma from follicular carcinoma because malignancy requires histopathologic demonstration of CAPSULAR or VASCULAR INVASION on a surgical specimen (hemithyroidectomy).",
    distractorReasons: {
      A: "Observation risks missing follicular carcinoma.",
      C: "RAI ablation is used after total thyroidectomy for differentiated thyroid cancer, not before tissue diagnosis.",
      D: "EBRT has no role in primary follicular thyroid neoplasms.",
    },
    tags: ["thyroid", "follicular neoplasm", "FNAC"],
    difficulty: "medium",
    provenance: {
      category: "unverified",
      source: null,
      verified: false,
      confidence: "low",
    },
  },

  // ── 11. OBSTETRICS & GYNAECOLOGY ───────────────────────────
  {
    id: "pyq-obgyn-001",
    subjectId: "obgyn",
    topicId: "obgyn-preeclampsia",
    year: 2024,
    exam: "NEET PG",
    question:
      "A G2P1 woman with a history of severe preeclampsia in her previous pregnancy presents at 12 weeks gestation. Which preventive therapy is recommended?",
    options: [
      { id: "A", text: "Low-dose aspirin (75–150 mg/day)" },
      { id: "B", text: "Prophylactic magnesium sulfate" },
      { id: "C", text: "Furosemide" },
      { id: "D", text: "Labetalol prophylaxis in normotensive pregnancy" },
    ],
    correctOptionId: "A",
    correctExplanation:
      "Low-dose aspirin started at 12–16 weeks reduces the risk of recurrent preeclampsia and fetal growth restriction in high-risk pregnancies.",
    distractorReasons: {
      B: "MgSO4 is for seizure prophylaxis/treatment in severe preeclampsia or eclampsia, not first-trimester prevention.",
      C: "Diuretics reduce plasma volume and worsen uteroplacental perfusion.",
      D: "Antihypertensives do not prevent preeclampsia development.",
    },
    tags: ["preeclampsia", "aspirin", "OBG"],
    difficulty: "easy",
    provenance: {
      category: "unverified",
      source: null,
      verified: false,
      confidence: "low",
    },
  },

  // ── 12. PEDIATRICS ─────────────────────────────────────────
  {
    id: "pyq-peds-001",
    subjectId: "pediatrics",
    topicId: "peds-tof",
    year: 2023,
    exam: "NEET PG",
    question:
      "A 1-year-old child with Tetralogy of Fallot develops sudden deep cyanosis and tachypnea after crying. What is the immediate positioning and first-line pharmacotherapy?",
    options: [
      { id: "A", text: "Supine position + Digoxin" },
      { id: "B", text: "Knee-chest position + Oxygen + Morphine / Propranolol" },
      { id: "C", text: "Trendelenburg position + Furosemide" },
      { id: "D", text: "Prone position + PGE1 infusion only" },
    ],
    correctOptionId: "B",
    correctExplanation:
      "During a hypercyanotic ('Tet') spell, knee-chest positioning increases systemic vascular resistance (SVR), decreasing R->L shunting across the VSD. Oxygen, IV morphine (calms hyperpnea and infundibular spasm), and propranolol/phenylephrine are used.",
    distractorReasons: {
      A: "Digoxin increases infundibular contractility and worsens RVOT spasm!",
      C: "Furosemide decreases preload and worsens infundibular narrowing.",
      D: "PGE1 keeps the ductus open in neonates, not the immediate maneuver in a 1-year-old spell.",
    },
    tags: ["TOF", "Tet spell", "pediatrics"],
    difficulty: "medium",
    provenance: {
      category: "unverified",
      source: null,
      verified: false,
      confidence: "low",
    },
  },

  // ── 13. ORTHOPAEDICS ───────────────────────────────────────
  {
    id: "pyq-ortho-001",
    subjectId: "ortho",
    topicId: "ortho-thoracolumbar",
    year: 2023,
    exam: "INI-CET",
    question:
      "According to Denis' 3-column concept of thoracolumbar spine fractures, disruption of which column is the hallmark of a burst fracture causing mechanical instability?",
    options: [
      { id: "A", text: "Anterior column alone" },
      { id: "B", text: "Anterior + Middle columns (with posterior wall retropulsion)" },
      { id: "C", text: "Spinous process alone" },
      { id: "D", text: "Anterior longitudinal ligament alone" },
    ],
    correctOptionId: "B",
    correctExplanation:
      "Axial loading causes burst fractures involving both the Anterior and Middle columns (posterior 1/3 of body + PLL), often retropulsing bone fragments into the spinal canal. Middle column involvement defines instability.",
    distractorReasons: {
      A: "Isolated anterior column failure is a wedge compression fracture (typically stable).",
      C: "Isolated spinous process fracture (Clay-shoveler) does not destabilize the spine.",
      D: "Isolated ALL injury does not constitute a burst fracture.",
    },
    tags: ["Denis 3-column", "burst fracture", "spine"],
    difficulty: "medium",
    provenance: {
      category: "unverified",
      source: null,
      verified: false,
      confidence: "low",
    },
  },

  // ── 14. OPHTHALMOLOGY ──────────────────────────────────────
  {
    id: "pyq-ophthal-001",
    subjectId: "ophthalmology",
    topicId: "ophthal-retina",
    year: 2023,
    exam: "NEET PG",
    question:
      "Which extraocular muscle is innervated by the Trochlear nerve (CN IV) and what is its primary action?",
    options: [
      { id: "A", text: "Lateral rectus — Abduction" },
      { id: "B", text: "Superior oblique — Intorsion" },
      { id: "C", text: "Inferior oblique — Extorsion" },
      { id: "D", text: "Superior rectus — Elevation" },
    ],
    correctOptionId: "B",
    correctExplanation:
      "Mnemonic LR6 SO4 (rest CN3): Superior Oblique is supplied by CN IV (Trochlear) and its primary action is INTORSION (secondary: depression in adducted gaze, tertiary: abduction).",
    distractorReasons: {
      A: "Lateral rectus is supplied by CN VI (Abducens).",
      C: "Inferior oblique is supplied by CN III (Oculomotor).",
      D: "Superior rectus is supplied by CN III.",
    },
    tags: ["extraocular muscles", "CN IV", "superior oblique"],
    difficulty: "easy",
    provenance: {
      category: "unverified",
      source: null,
      verified: false,
      confidence: "low",
    },
  },

  // ── 15. ENT ────────────────────────────────────────────────
  {
    id: "pyq-ent-001",
    subjectId: "ent",
    topicId: "ent-hearing-loss",
    year: 2022,
    exam: "NEET PG",
    question:
      "In Rinne's tuning fork test, bone conduction greater than air conduction (BC > AC, Rinne negative) indicates:",
    options: [
      { id: "A", text: "Normal hearing" },
      { id: "B", text: "Sensorineural hearing loss" },
      { id: "C", text: "Conductive hearing loss" },
      { id: "D", text: "Presbycusis" },
    ],
    correctOptionId: "C",
    correctExplanation:
      "A negative Rinne test (BC > AC) indicates Conductive Hearing Loss (>15–20 dB air-bone gap) in that ear, as sound bypasses the impaired external/middle ear via bone vibration.",
    distractorReasons: {
      A: "Normal hearing gives Rinne positive (AC > BC).",
      B: "Sensorineural hearing loss gives Rinne positive (AC > BC), though both are reduced.",
      D: "Presbycusis is age-related SNHL, so Rinne remains positive.",
    },
    tags: ["Rinne test", "conductive hearing loss", "ENT"],
    difficulty: "easy",
    provenance: {
      category: "unverified",
      source: null,
      verified: false,
      confidence: "low",
    },
  },

  // ── 16. DERMATOLOGY ────────────────────────────────────────
  {
    id: "pyq-derm-001",
    subjectId: "dermatology",
    topicId: "derm-psoriasis",
    year: 2023,
    exam: "NEET PG",
    question:
      "Auspitz sign (pinpoint bleeding spots upon removal of silvery scales) is classically seen in:",
    options: [
      { id: "A", text: "Lichen planus" },
      { id: "B", text: "Psoriasis vulgaris" },
      { id: "C", text: "Pityriasis rosea" },
      { id: "D", text: "Pemphigus vulgaris" },
    ],
    correctOptionId: "B",
    correctExplanation:
      "Auspitz sign is characteristic of Psoriasis due to suprapapillary thinning of the epidermis overlying elongated, dilated dermal papillae capillaries.",
    distractorReasons: {
      A: "Lichen planus shows Wickham striae and purple polygonal pruritic papules.",
      C: "Pityriasis rosea shows a Herald patch and Christmas tree pattern.",
      D: "Pemphigus vulgaris shows positive Nikolsky sign.",
    },
    tags: ["psoriasis", "Auspitz sign", "dermatology"],
    difficulty: "easy",
    provenance: {
      category: "unverified",
      source: null,
      verified: false,
      confidence: "low",
    },
  },

  // ── 17. PSYCHIATRY ─────────────────────────────────────────
  {
    id: "pyq-psych-001",
    subjectId: "psychiatry",
    topicId: "psych-drugs",
    year: 2024,
    exam: "NEET PG",
    question:
      "Concurrent administration of which medication class can precipitate life-threatening Lithium toxicity?",
    options: [
      { id: "A", text: "Thiazide diuretics" },
      { id: "B", text: "Osmotic diuretics (Mannitol)" },
      { id: "C", text: "Aminophylline" },
      { id: "D", text: "Acetazolamide" },
    ],
    correctOptionId: "A",
    correctExplanation:
      "Thiazide diuretics (along with NSAIDs and ACE inhibitors) increase proximal tubular reabsorption of sodium and lithium, raising serum lithium levels and precipitating toxicity.",
    distractorReasons: {
      B: "Mannitol increases lithium excretion.",
      C: "Theophylline/aminophylline increases renal clearance of lithium.",
      D: "Acetazolamide reduces proximal tubular reabsorption and lowers lithium levels.",
    },
    tags: ["lithium toxicity", "thiazides", "psychiatry"],
    difficulty: "medium",
    provenance: {
      category: "unverified",
      source: null,
      verified: false,
      confidence: "low",
    },
  },

  // ── 18. ANAESTHESIA ────────────────────────────────────────
  {
    id: "pyq-anaes-001",
    subjectId: "anaesthesia",
    topicId: "anaes-drugs",
    year: 2023,
    exam: "NEET PG",
    question:
      "What is the treatment of choice for IMMEDIATE reversal of life-threatening bleeding due to Warfarin overdose?",
    options: [
      { id: "A", text: "Vitamin K alone" },
      { id: "B", text: "4-factor Prothrombin Complex Concentrate (PCC) + IV Vitamin K" },
      { id: "C", text: "Protamine sulfate" },
      { id: "D", text: "Cryoprecipitate" },
    ],
    correctOptionId: "B",
    correctExplanation:
      "4-factor PCC immediately replenishes factors II, VII, IX, and X, while IV Vitamin K ensures sustained hepatic synthesis over the following 6–24 hours.",
    distractorReasons: {
      A: "Vitamin K alone takes 6–12+ hours to restore clotting factors.",
      C: "Protamine sulfate reverses unfractionated heparin (and partially LMWH).",
      D: "Cryoprecipitate replaces fibrinogen, Factor VIII, vWF, and XIII — not vitamin K-dependent factors.",
    },
    tags: ["warfarin reversal", "PCC", "anaesthesia"],
    difficulty: "medium",
    provenance: {
      category: "unverified",
      source: null,
      verified: false,
      confidence: "low",
    },
  },

  // ── 19. RADIOLOGY ──────────────────────────────────────────
  {
    id: "pyq-radio-001",
    subjectId: "radiology",
    topicId: "radio-chest",
    year: 2024,
    exam: "NEET PG",
    question:
      "What is the primary immediate investigation in a patient presenting within 2 hours of sudden-onset hemiplegia?",
    options: [
      { id: "A", text: "CECT Brain" },
      { id: "B", text: "Non-Contrast CT (NCCT) Head" },
      { id: "C", text: "MRI with contrast" },
      { id: "D", text: "Carotid Doppler" },
    ],
    correctOptionId: "B",
    correctExplanation:
      "NCCT Head is the fastest, gold-standard initial test in acute stroke to immediately exclude intracranial hemorrhage before administering IV thrombolysis (alteplase/tenecteplase).",
    distractorReasons: {
      A: "Contrast is unnecessary initially and can obscure acute hyperdense blood.",
      C: "MRI takes longer and is not required before ruling out bleed for thrombolysis.",
      D: "Carotid Doppler evaluates secondary etiology, not acute hemorrhage.",
    },
    tags: ["NCCT head", "stroke", "radiology"],
    difficulty: "easy",
    provenance: {
      category: "unverified",
      source: null,
      verified: false,
      confidence: "low",
    },
  },
];

export const getPYQsByTopic = (topicId: string) =>
  PYQ_BANK.filter((q) => q.topicId === topicId);

export const getPYQsBySubject = (subjectId: string) =>
  PYQ_BANK.filter((q) => q.subjectId === subjectId);

export const getPYQsByExamYear = (exam: ExamType, year: number) =>
  PYQ_BANK.filter((q) => q.exam === exam && q.year === year);
