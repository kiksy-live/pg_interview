// ============================================================
// MBBS / NEET-PG / INI-CET curriculum inventory
//
// PROVENANCE — read before quoting counts:
// NEET-PG and INI-CET publish no single official topic list. This
// inventory was authored from the standard Indian MBBS (NMC CBME)
// subject structure and the conventional NEET-PG subject split. It
// is a curated scaffold for visual-resource planning, not an
// official syllabus, and topic depth varies between universities.
//
// Every topic carries the visualisation category that fits its
// learning objective. A topic is NOT complete merely because an
// asset was found: completion is tracked separately by the coverage
// engine in lib/assets/coverage.ts.
// ============================================================

export type Phase = "pre-clinical" | "para-clinical" | "clinical";

export type VizType =
  | "anatomical-3d" // A — organs, bones, muscles, vessels
  | "molecular-3d" // B — proteins, DNA, receptors
  | "physiology-sim" // C — dynamic process simulation
  | "pathology-3d" // D — structural disease models
  | "histopathology" // E — tissue / cellular morphology
  | "pharmacology-sim" // F — drug action, dose-response
  | "microbiology" // G — organisms, replication, life cycles
  | "medical-imaging" // H — X-ray, CT, MRI, US
  | "procedure-sim" // I — instruments, techniques
  | "interactive-diagram" // J — algorithms, classifications
  | "data-graph"; // K — epidemiology, ECG, curves

export const VIZ_LABELS: Record<VizType, string> = {
  "anatomical-3d": "Interactive anatomical 3D",
  "molecular-3d": "Molecular 3D",
  "physiology-sim": "Physiological simulation",
  "pathology-3d": "Pathological 3D",
  histopathology: "Histopathology",
  "pharmacology-sim": "Pharmacology simulation",
  microbiology: "Microbiology",
  "medical-imaging": "Medical imaging",
  "procedure-sim": "Procedure simulation",
  "interactive-diagram": "Interactive diagram",
  "data-graph": "Data & graph",
};

export type TopicRow = readonly [title: string, viz: VizType, highYield?: boolean];

export interface Chapter {
  title: string;
  topics: readonly TopicRow[];
}

export interface InventorySubject {
  id: string;
  name: string;
  phase: Phase;
  chapters: readonly Chapter[];
}

const AD: VizType = "anatomical-3d";
const MO: VizType = "molecular-3d";
const PS: VizType = "physiology-sim";
const PA: VizType = "pathology-3d";
const HI: VizType = "histopathology";
const PH: VizType = "pharmacology-sim";
const MB: VizType = "microbiology";
const IM: VizType = "medical-imaging";
const PR: VizType = "procedure-sim";
const ID: VizType = "interactive-diagram";
const DG: VizType = "data-graph";

const c = (title: string, topics: readonly TopicRow[]): Chapter => ({ title, topics });

export const CURRICULUM: readonly InventorySubject[] = [
  // ── PRE-CLINICAL ────────────────────────────────────────
  {
    id: "anatomy",
    name: "Anatomy",
    phase: "pre-clinical",
    chapters: [
      c("General Anatomy", [
        ["Anatomical terminology, planes & body cavities", AD],
        ["Bone: classification, growth & ossification", AD],
        ["Cartilage, joints & synovial fluid", AD],
        ["Muscle types and nomenclature", AD],
        ["Vessels, nerves & lymphatic principles", AD],
        ["Fascia and compartment concept", ID],
      ]),
      c("Upper Limb", [
        ["Pectoral region & axilla", AD, true],
        ["Brachial plexus — roots to branches", AD, true],
        ["Arm, cubital fossa & elbow joint", AD],
        ["Forearm flexors & extensors", AD],
        ["Hand: intrinsic muscles & spaces", AD, true],
        ["Median, ulnar & radial nerve lesions", ID, true],
        ["Axillary, brachial & radial artery", AD],
      ]),
      c("Lower Limb", [
        ["Gluteal region & sciatic nerve", AD],
        ["Femoral triangle & adductor canal", AD, true],
        ["Popliteal fossa & knee joint", AD, true],
        ["Leg compartments & arches of foot", AD],
        ["Femoral, obturator & sciatic nerve lesions", ID],
        ["Venous drainage & varicose veins", AD],
        ["Hip joint and its relations", AD],
      ]),
      c("Thorax", [
        ["Thoracic wall, intercostal spaces & ribs", AD],
        ["Mediastinum — divisions and contents", AD, true],
        ["Heart — chambers, valves & septa", AD, true],
        ["Coronary circulation & cardiac veins", AD, true],
        ["Great vessels & aortic arch branches", AD, true],
        ["Lungs, bronchi & bronchopulmonary segments", AD, true],
        ["Pleura and pleural recesses", AD],
        ["Diaphragm & its openings", AD, true],
        ["Thoracic duct and lymphatic drainage", AD],
      ]),
      c("Abdomen", [
        ["Anterior abdominal wall & inguinal canal", AD, true],
        ["Peritoneum, sacs & peritoneal reflections", AD],
        ["Stomach, duodenum & spleen", AD],
        ["Small and large intestine", AD],
        ["Liver, biliary tree & pancreas", AD, true],
        ["Kidneys, ureters & suprarenal glands", AD, true],
        ["Posterior abdominal wall & lumbar plexus", AD],
        ["Portal venous system & portosystemic anastomoses", AD, true],
        ["Abdominal aorta & inferior vena cava", AD],
      ]),
      c("Pelvis & Perineum", [
        ["Bony pelvis & pelvic diameters", AD, true],
        ["Pelvic floor and perineal pouches", AD],
        ["Male reproductive organs & urethra", AD],
        ["Female reproductive organs & supports", AD, true],
        ["Anal canal & ischioanal fossa", AD],
        ["Bladder, prostate & pelvic vessels", AD],
      ]),
      c("Head & Neck", [
        ["Skull bones, sutures & foramina", AD, true],
        ["Cranial fossae & dural sinuses", AD, true],
        ["Temporomandibular joint & muscles of mastication", AD],
        ["Orbit, extraocular muscles & optic nerve", AD, true],
        ["Nose, paranasal sinuses & pharynx", AD],
        ["Larynx & vocal folds", AD, true],
        ["Thyroid, parathyroid & carotid sheath", AD],
        ["Triangles of the neck", AD, true],
        ["Cranial nerves — course and distribution", AD, true],
        ["Scalp, face & facial nerve", AD],
      ]),
      c("Neuroanatomy", [
        ["Cerebral hemispheres, lobes & sulci", AD, true],
        ["Cerebellum & its connections", AD, true],
        ["Brainstem: midbrain, pons & medulla", AD, true],
        ["Diencephalon, basal ganglia & internal capsule", AD, true],
        ["Ventricular system & CSF circulation", AD, true],
        ["Meninges, dural venous sinuses & circle of Willis", AD, true],
        ["Spinal cord tracts & lesions", AD, true],
        ["Ascending and descending pathways", ID],
        ["Blood supply of the brain & stroke syndromes", AD, true],
      ]),
      c("Embryology", [
        ["Gametogenesis & fertilisation", PS],
        ["Weeks 1–3: cleavage, implantation, gastrulation", PS, true],
        ["Cardiovascular development & fetal circulation", PS, true],
        ["Neural tube development & defects", PS, true],
        ["Branchial arches & facial development", AD],
        ["GI and urogenital embryology", PS],
      ]),
      c("Histology", [
        ["Epithelium, connective tissue & glands", HI],
        ["Muscle and nerve histology", HI],
        ["Cardiovascular and respiratory histology", HI, true],
        ["GI tract and liver histology", HI],
        ["Renal and endocrine histology", HI],
        ["Male and female reproductive histology", HI],
      ]),
      c("Osteology & Surface Anatomy", [
        ["Osteology of upper and lower limb bones", AD],
        ["Vertebral column and typical vertebrae", AD, true],
        ["Surface landmarks and palpation points", AD],
        ["Radiological anatomy correlations", IM, true],
      ]),
    ],
  },
  {
    id: "physiology",
    name: "Physiology",
    phase: "pre-clinical",
    chapters: [
      c("Cell & Membrane Physiology", [
        ["Cell membrane & transport mechanisms", PS, true],
        ["Resting membrane potential", PS, true],
        ["Action potential & propagation", PS, true],
        ["Neuromuscular junction & synaptic transmission", PS, true],
        ["Cell signalling and second messengers", ID],
      ]),
      c("Blood", [
        ["Erythropoiesis & RBC indices", DG, true],
        ["Haemoglobin and oxygen transport", DG, true],
        ["Leucocytes & immune function", ID],
        ["Haemostasis & coagulation cascade", ID, true],
        ["Blood groups & transfusion reactions", ID, true],
      ]),
      c("Cardiovascular Physiology", [
        ["Cardiac muscle & conduction system", PS, true],
        ["Cardiac cycle & pressure-volume loop", PS, true],
        ["Cardiac output, preload & afterload", DG, true],
        ["Frank-Starling law and contractility", DG],
        ["Blood pressure regulation & baroreceptors", PS, true],
        ["ECG — waves, intervals & interpretation", DG, true],
        ["Regional circulations & microcirculation", ID],
      ]),
      c("Respiratory Physiology", [
        ["Mechanics of breathing & compliance", PS, true],
        ["Lung volumes and spirometry", DG, true],
        ["Gas exchange & diffusion capacity", PS, true],
        ["Oxygen-haemoglobin dissociation curve", DG, true],
        ["CO2 transport and acid-base balance", DG, true],
        ["Neural control of respiration", ID],
      ]),
      c("Renal Physiology", [
        ["Nephron structure & glomerular filtration", PS, true],
        ["Tubular reabsorption and secretion", PS, true],
        ["Countercurrent mechanism & urine concentration", PS, true],
        ["RAAS, ADH and body fluid regulation", ID, true],
        ["Acid-base handling & compensation", DG],
        ["Micturition reflex", PS],
      ]),
      c("Gastrointestinal Physiology", [
        ["GI motility & peristalsis", PS, true],
        ["Gastric secretion and acid regulation", PS, true],
        ["Pancreatic and biliary secretion", PS],
        ["Digestion and absorption", ID, true],
        ["GI hormones", ID],
      ]),
      c("Endocrine & Reproductive Physiology", [
        ["Hypothalamo-pituitary axis", ID, true],
        ["Thyroid hormone synthesis & action", PS, true],
        ["Adrenal cortex & medulla", ID, true],
        ["Insulin, glucagon & glucose homeostasis", DG, true],
        ["Menstrual cycle & ovulation", PS, true],
        ["Spermatogenesis and male hormones", PS],
        ["Pregnancy, placental hormones & lactation", PS, true],
      ]),
      c("Neurophysiology & Special Senses", [
        ["Sensory receptors and ascending pathways", AD, true],
        ["Motor cortex, basal ganglia & cerebellum", AD, true],
        ["Reflexes and muscle tone", PS, true],
        ["Pain pathways and referred pain", ID, true],
        ["Vision: optics, retina & visual pathway", PS, true],
        ["Hearing and vestibular function", PS],
        ["Sleep, EEG and consciousness", DG],
      ]),
    ],
  },
  {
    id: "biochemistry",
    name: "Biochemistry",
    phase: "pre-clinical",
    chapters: [
      c("Molecular Foundations", [
        ["Amino acids, peptides & protein structure", MO, true],
        ["Enzymes: kinetics, inhibition & regulation", DG, true],
        ["Vitamins and coenzyme functions", ID, true],
        ["Water, pH, buffers & acid-base chemistry", DG],
      ]),
      c("Carbohydrate Metabolism", [
        ["Glycolysis and its regulation", MO, true],
        ["TCA cycle and oxidative phosphorylation", MO, true],
        ["Gluconeogenesis and glycogen metabolism", MO, true],
        ["HMP shunt & glucose-6-phosphate dehydrogenase", MO, true],
        ["Glycogen storage diseases", ID, true],
      ]),
      c("Lipid Metabolism", [
        ["Fatty acid oxidation and ketogenesis", MO, true],
        ["Fatty acid synthesis & lipoproteins", MO, true],
        ["Cholesterol synthesis and bile acids", MO],
        ["Lipid storage disorders", ID],
      ]),
      c("Protein & Nitrogen Metabolism", [
        ["Urea cycle & ammonia detoxification", MO, true],
        ["Transamination and amino acid catabolism", MO],
        ["Heme synthesis and porphyrias", MO, true],
        ["Purine and pyrimidine metabolism", MO, true],
      ]),
      c("Molecular Biology & Genetics", [
        ["DNA structure, replication and repair", MO, true],
        ["Transcription and RNA processing", MO, true],
        ["Translation and post-translational modification", MO, true],
        ["PCR, blotting and recombinant DNA", PR],
        ["Mutations, inheritance & genetic disorders", ID, true],
        ["Cancer genetics and oncogenes", ID, true],
      ]),
      c("Clinical Biochemistry", [
        ["Liver function tests", DG, true],
        ["Renal function tests", DG, true],
        ["Cardiac markers", DG, true],
        ["Diabetes mellitus biochemistry", DG, true],
        ["Tumour markers", DG],
      ]),
    ],
  },

  // ── PARA-CLINICAL ───────────────────────────────────────
  {
    id: "pathology",
    name: "Pathology",
    phase: "para-clinical",
    chapters: [
      c("General Pathology", [
        ["Cell injury and adaptation", PA, true],
        ["Necrosis and apoptosis", PA, true],
        ["Acute and chronic inflammation", HI, true],
        ["Wound healing and repair", HI, true],
        ["Haemodynamic disorders: oedema, thrombosis, embolism", PA, true],
        ["Shock and infarction", PA, true],
        ["Neoplasia: benign vs malignant", HI, true],
        ["Carcinogenesis and tumour spread", ID, true],
        ["Immunopathology and hypersensitivity", ID, true],
        ["Amyloidosis and calcification", HI],
      ]),
      c("Haematology", [
        ["Anaemias — morphological classification", HI, true],
        ["Iron deficiency and megaloblastic anaemia", HI, true],
        ["Haemolytic anaemias & thalassaemia", HI, true],
        ["Leukaemias and myeloproliferative disorders", HI, true],
        ["Lymphomas and plasma cell dyscrasias", HI, true],
        ["Coagulation disorders", DG, true],
        ["Bone marrow examination", PR],
      ]),
      c("Systemic Pathology — Cardiovascular & Respiratory", [
        ["Atherosclerosis and ischaemic heart disease", PA, true],
        ["Rheumatic heart disease and valvular pathology", PA, true],
        ["Hypertension and cardiomyopathy", PA],
        ["Pneumonia and lung abscess", HI, true],
        ["Tuberculosis pathology", HI, true],
        ["Obstructive and restrictive lung disease", IM, true],
        ["Lung carcinoma", IM, true],
      ]),
      c("Systemic Pathology — GI, Hepatobiliary & Renal", [
        ["Peptic ulcer and gastritis", HI, true],
        ["Inflammatory bowel disease", HI, true],
        ["Intestinal obstruction and tumours", IM, true],
        ["Hepatitis, cirrhosis and portal hypertension", HI, true],
        ["Gallstones and pancreatitis", IM, true],
        ["Glomerulonephritis and nephrotic syndrome", HI, true],
        ["Renal tumours and obstructive uropathy", IM, true],
      ]),
      c("Systemic Pathology — Endocrine, Neuro & Reproductive", [
        ["Thyroid pathology", HI, true],
        ["Diabetes and pancreatic pathology", HI, true],
        ["Adrenal pathology", HI],
        ["Meningitis and brain tumours", IM, true],
        ["Breast pathology", HI, true],
        ["Cervical and uterine pathology", HI, true],
        ["Prostate and testicular pathology", HI],
      ]),
    ],
  },
  {
    id: "pharmacology",
    name: "Pharmacology",
    phase: "para-clinical",
    chapters: [
      c("General Pharmacology", [
        ["Pharmacokinetics: absorption and distribution", DG, true],
        ["Metabolism and excretion", DG, true],
        ["Zero vs first-order kinetics", DG, true],
        ["Pharmacodynamics: receptors and signal transduction", MO, true],
        ["Dose-response curves and potency", DG, true],
        ["Drug interactions and adverse reactions", ID, true],
        ["Prescription writing & essential medicines", PR],
      ]),
      c("Autonomic Pharmacology", [
        ["Cholinergic agonists and antagonists", PH, true],
        ["Adrenergic agonists", PH, true],
        ["Beta blockers and alpha blockers", PH, true],
        ["Neuromuscular blockers", PH, true],
      ]),
      c("Cardiovascular & Renal Drugs", [
        ["Antihypertensives", PH, true],
        ["Anti-anginal drugs", PH, true],
        ["Heart failure drugs and digoxin", PH, true],
        ["Antiarrhythmics", DG, true],
        ["Diuretics", PH, true],
        ["Anticoagulants and antiplatelets", ID, true],
      ]),
      c("CNS Pharmacology", [
        ["Sedatives, hypnotics and anaesthetics", PH, true],
        ["Antiepileptics", PH, true],
        ["Antipsychotics and antidepressants", PH, true],
        ["Opioids and analgesics", PH, true],
        ["Drugs of abuse and de-addiction", ID],
      ]),
      c("Chemotherapy & Antimicrobials", [
        ["Beta-lactams and cell wall inhibitors", PH, true],
        ["Protein synthesis inhibitors", PH, true],
        ["Antitubercular drugs", PH, true],
        ["Antimalarials and antifungals", PH, true],
        ["Antiviral drugs", PH],
        ["Anticancer chemotherapy", MO, true],
      ]),
      c("Endocrine, GI & Toxicology", [
        ["Antidiabetic drugs", PH, true],
        ["Thyroid and steroid drugs", PH, true],
        ["GI drugs", PH],
        ["Common poisonings and antidotes", ID, true],
      ]),
    ],
  },
  {
    id: "microbiology",
    name: "Microbiology",
    phase: "para-clinical",
    chapters: [
      c("Bacteriology", [
        ["Bacterial structure and growth", MO, true],
        ["Staphylococci and streptococci", MB, true],
        ["Gram-negative bacilli", MB, true],
        ["Mycobacteria", MB, true],
        ["Anaerobes and spirochaetes", MB, true],
        ["Hospital-acquired infections", ID, true],
      ]),
      c("Virology", [
        ["Virus structure and replication", MB, true],
        ["Hepatitis viruses", MB, true],
        ["HIV and retroviruses", MB, true],
        ["Respiratory and enteric viruses", MB],
        ["Herpesviruses and arboviruses", MB],
      ]),
      c("Mycology & Parasitology", [
        ["Fungal morphology and infections", MB, true],
        ["Protozoa: malaria, amoebiasis, leishmaniasis", MB, true],
        ["Helminths and their life cycles", MB, true],
      ]),
      c("Immunology", [
        ["Innate and adaptive immunity", ID, true],
        ["Antigen-antibody reactions", ID, true],
        ["Hypersensitivity reactions", ID, true],
        ["Vaccines and immunoprophylaxis", ID, true],
        ["Autoimmunity and immunodeficiency", ID],
      ]),
      c("Diagnostic Microbiology", [
        ["Staining techniques", PR, true],
        ["Culture media and identification", PR, true],
        ["Sterilisation and disinfection", PR, true],
        ["Molecular diagnostics", PR],
      ]),
    ],
  },
  {
    id: "fmt",
    name: "Forensic Medicine (FMT)",
    phase: "para-clinical",
    chapters: [
      c("Thanatology", [
        ["Death and its types", ID, true],
        ["Postmortem changes and time since death", IM, true],
        ["Preservation and exhumation", PR],
      ]),
      c("Injuries & Asphyxia", [
        ["Mechanical injuries and wound types", IM, true],
        ["Firearm injuries", IM, true],
        ["Asphyxial deaths: hanging, strangulation, drowning", IM, true],
        ["Sexual offences and medicolegal examination", PR],
      ]),
      c("Toxicology", [
        ["General toxicology and antidotes", ID, true],
        ["Common poisons: organophosphates, metals, corrosives", ID, true],
        ["Alcohol and drug intoxication", DG, true],
      ]),
      c("Medicolegal Systems", [
        ["Identification of the living and dead", ID, true],
        ["Medicolegal autopsy and reports", PR],
        ["Consent, negligence and medical ethics", ID, true],
        ["Age estimation", IM],
      ]),
    ],
  },
  {
    id: "psm",
    name: "Community Medicine (PSM)",
    phase: "para-clinical",
    chapters: [
      c("Epidemiology", [
        ["Concepts of health and disease", ID, true],
        ["Measures of morbidity and mortality", DG, true],
        ["Study designs: descriptive to experimental", ID, true],
        ["Bias, confounding and causation", DG, true],
        ["Outbreak investigation", DG, true],
      ]),
      c("Biostatistics", [
        ["Sampling and data presentation", DG, true],
        ["Measures of central tendency and dispersion", DG, true],
        ["Probability distributions and sampling error", DG],
        ["Tests of significance", DG, true],
        ["Correlation and regression", DG],
      ]),
      c("Screening & Health Programmes", [
        ["Screening tests: sensitivity, specificity, predictive values", DG, true],
        ["National health programmes", ID, true],
        ["Universal immunisation programme", ID, true],
        ["Health planning and management", ID],
      ]),
      c("Environment, Nutrition & Occupational Health", [
        ["Water, sanitation and vector control", ID, true],
        ["Air pollution and environmental health", DG],
        ["Nutritional assessment and deficiency diseases", DG, true],
        ["Occupational health hazards", ID],
        ["Demography and family planning", DG, true],
      ]),
    ],
  },

  // ── CLINICAL ────────────────────────────────────────────
  {
    id: "medicine",
    name: "General Medicine",
    phase: "clinical",
    chapters: [
      c("Cardiovascular Medicine", [
        ["Ischaemic heart disease and ACS", IM, true],
        ["Heart failure", DG, true],
        ["Valvular heart disease", IM, true],
        ["Arrhythmias and ECG interpretation", DG, true],
        ["Hypertension", DG, true],
        ["Congenital heart disease", IM, true],
      ]),
      c("Respiratory Medicine", [
        ["Asthma and COPD", DG, true],
        ["Pneumonia and tuberculosis", IM, true],
        ["Pleural effusion and pneumothorax", IM, true],
        ["Interstitial lung disease", IM],
        ["Respiratory failure and ABG interpretation", DG, true],
      ]),
      c("Neurology", [
        ["Stroke and cerebrovascular disease", IM, true],
        ["Seizures and epilepsy", DG, true],
        ["Meningitis and encephalitis", IM, true],
        ["Peripheral neuropathy and myopathy", ID],
        ["Movement disorders", ID],
      ]),
      c("Nephrology & Electrolytes", [
        ["Acute kidney injury", DG, true],
        ["Chronic kidney disease", DG, true],
        ["Nephrotic and nephritic syndrome", IM, true],
        ["Electrolyte and acid-base disorders", DG, true],
      ]),
      c("Endocrinology & Metabolism", [
        ["Diabetes mellitus", DG, true],
        ["Thyroid disorders", DG, true],
        ["Adrenal and pituitary disorders", ID, true],
        ["Obesity and metabolic syndrome", DG],
      ]),
      c("Gastroenterology & Hepatology", [
        ["Peptic ulcer and GERD", IM, true],
        ["Chronic liver disease and ascites", IM, true],
        ["Acute and chronic pancreatitis", IM],
        ["Malabsorption", ID],
      ]),
      c("Haematology, Rheumatology & Infections", [
        ["Anaemia approach", DG, true],
        ["Leukaemia and lymphoma approach", IM, true],
        ["Rheumatoid arthritis and SLE", IM, true],
        ["Fever of unknown origin and tropical infections", ID, true],
        ["HIV and opportunistic infections", ID],
      ]),
    ],
  },
  {
    id: "surgery",
    name: "General Surgery",
    phase: "clinical",
    chapters: [
      c("Principles of Surgery", [
        ["Wound healing and suture materials", PR, true],
        ["Shock, fluids and blood transfusion", DG, true],
        ["Burns and burn management", IM, true],
        ["Surgical infection and antibiotic prophylaxis", ID, true],
        ["Trauma and ATLS approach", PR, true],
      ]),
      c("Abdominal Surgery", [
        ["Inguinal and abdominal wall hernias", AD, true],
        ["Acute abdomen and peritonitis", IM, true],
        ["Intestinal obstruction", IM, true],
        ["Appendicitis and appendicular mass", IM, true],
        ["Gallstone disease and biliary surgery", IM, true],
        ["Peptic ulcer surgery and complications", IM],
        ["Colorectal surgery and stomas", PR, true],
      ]),
      c("Breast & Endocrine Surgery", [
        ["Breast lumps and carcinoma breast", IM, true],
        ["Thyroid swelling and thyroidectomy", PR, true],
        ["Parathyroid and adrenal surgery", ID],
      ]),
      c("Vascular & Urological Surgery", [
        ["Varicose veins and venous ulcers", IM, true],
        ["Peripheral arterial disease and gangrene", IM, true],
        ["Renal and ureteric stones", IM, true],
        ["Prostate and bladder outlet obstruction", IM, true],
      ]),
      c("Instruments & Procedures", [
        ["Common surgical instruments", PR, true],
        ["Suturing and knot-tying", PR, true],
        ["Laparoscopy and minimally invasive surgery", PR],
        ["Sterilisation and theatre protocol", PR],
      ]),
    ],
  },
  {
    id: "obgyn",
    name: "Obstetrics & Gynaecology",
    phase: "clinical",
    chapters: [
      c("Reproductive Anatomy & Physiology", [
        ["Female reproductive anatomy", AD, true],
        ["Menstrual cycle and ovulation", PS, true],
        ["Fertilisation and implantation", PS, true],
        ["Placenta and fetal circulation", PS, true],
      ]),
      c("Antenatal Care", [
        ["Diagnosis of pregnancy and dating", DG, true],
        ["Antenatal visits and investigations", ID, true],
        ["High-risk pregnancy", ID],
        ["Recurrent pregnancy loss", ID],
      ]),
      c("Labour & Delivery", [
        ["Mechanism of normal labour", PS, true],
        ["Partograph and monitoring", DG, true],
        ["Abnormal labour and dystocia", ID, true],
        ["Operative obstetrics", PR, true],
        ["Postpartum haemorrhage", ID, true],
      ]),
      c("Obstetric Complications", [
        ["Preeclampsia and eclampsia", DG, true],
        ["Gestational diabetes and thyroid disorders", DG, true],
        ["Antepartum haemorrhage", IM, true],
        ["Sepsis and obstetric emergencies", ID, true],
      ]),
      c("Gynaecology", [
        ["Abnormal uterine bleeding", ID, true],
        ["Fibroids and endometriosis", IM, true],
        ["Carcinoma cervix and screening", IM, true],
        ["Ovarian tumours", IM, true],
        ["Infertility and assisted reproduction", PR, true],
        ["Contraception", ID, true],
      ]),
    ],
  },
  {
    id: "pediatrics",
    name: "Pediatrics",
    phase: "clinical",
    chapters: [
      c("Growth & Development", [
        ["Growth charts and milestones", DG, true],
        ["Developmental assessment", ID, true],
        ["Nutrition and malnutrition", DG, true],
      ]),
      c("Neonatology", [
        ["Neonatal resuscitation", PR, true],
        ["Neonatal jaundice", DG, true],
        ["Respiratory distress syndrome", IM, true],
        ["Neonatal sepsis", ID, true],
        ["Low birth weight and prematurity", DG],
      ]),
      c("Paediatric Cardiology & Respiratory", [
        ["Congenital heart disease", IM, true],
        ["Tetralogy of Fallot", IM, true],
        ["Bronchiolitis and pneumonia", IM, true],
        ["Asthma in children", DG, true],
      ]),
      c("Paediatric Systems", [
        ["Acute gastroenteritis and dehydration", DG, true],
        ["Nephrotic syndrome in children", IM, true],
        ["Anaemia and thalassaemia in children", DG, true],
        ["Seizures and febrile convulsions", DG, true],
        ["Immunisation schedule", ID, true],
      ]),
    ],
  },
  {
    id: "ortho",
    name: "Orthopaedics",
    phase: "clinical",
    chapters: [
      c("Fractures & Dislocations", [
        ["Fracture healing and principles of fixation", PR, true],
        ["Upper limb fractures", IM, true],
        ["Lower limb fractures", IM, true],
        ["Hip fractures and neck of femur", IM, true],
        ["Dislocations and joint injuries", IM, true],
        ["Open fractures and compartment syndrome", ID, true],
      ]),
      c("Spine", [
        ["Thoracolumbar trauma classification", IM, true],
        ["Cervical spine injuries", IM, true],
        ["Scoliosis and kyphosis", IM],
        ["Disc prolapse and sciatica", IM, true],
      ]),
      c("Bone & Joint Disease", [
        ["Osteoarthritis and rheumatoid arthritis", IM, true],
        ["Osteomyelitis and septic arthritis", IM, true],
        ["Bone tumours", IM, true],
        ["Osteoporosis and metabolic bone disease", DG],
      ]),
      c("Orthopaedic Techniques", [
        ["Implants and prostheses", PR, true],
        ["Arthroscopy and joint replacement", PR],
        ["Splints, casts and traction", PR, true],
        ["Gait and orthotics", ID],
      ]),
    ],
  },
  {
    id: "ophthalmology",
    name: "Ophthalmology",
    phase: "clinical",
    chapters: [
      c("Ocular Anatomy & Optics", [
        ["Eye and adnexal anatomy", AD, true],
        ["Cornea, sclera and uvea", AD, true],
        ["Lens and accommodation", PS, true],
        ["Retina and visual pathway", AD, true],
        ["Refractive errors and correction", DG, true],
      ]),
      c("Ocular Disease", [
        ["Cataract and its surgery", IM, true],
        ["Glaucoma", IM, true],
        ["Retinal detachment and diabetic retinopathy", IM, true],
        ["Uveitis and conjunctivitis", IM],
        ["Corneal ulcers and keratoplasty", IM],
      ]),
      c("Neuro-ophthalmology & Strabismus", [
        ["Extraocular muscles and squint", AD, true],
        ["Cranial nerve palsies and diplopia", ID, true],
        ["Optic neuritis and papilloedema", IM, true],
        ["Pupillary abnormalities", ID],
      ]),
      c("Clinical Examination", [
        ["Visual acuity and refraction testing", PR, true],
        ["Slit lamp and fundus examination", PR, true],
        ["Tonometry and perimetry", PR, true],
      ]),
    ],
  },
  {
    id: "ent",
    name: "ENT",
    phase: "clinical",
    chapters: [
      c("Ear", [
        ["External and middle ear anatomy", AD, true],
        ["Tympanic membrane and ossicles", AD, true],
        ["Hearing physiology and audiometry", DG, true],
        ["Otitis media and mastoiditis", IM, true],
        ["Vertigo and vestibular disorders", PS, true],
      ]),
      c("Nose & Paranasal Sinuses", [
        ["Nasal cavity and paranasal sinus anatomy", AD, true],
        ["Sinusitis and polyposis", IM, true],
        ["Epistaxis and nasal trauma", PR, true],
        ["Allergic rhinitis", ID],
      ]),
      c("Throat & Larynx", [
        ["Pharynx and tonsils", AD, true],
        ["Larynx and vocal cord lesions", AD, true],
        ["Laryngeal carcinoma", IM, true],
        ["Tracheostomy", PR, true],
      ]),
      c("ENT Examination & Instruments", [
        ["ENT instruments", PR, true],
        ["Endoscopy of nose and larynx", PR],
        ["Hearing aids and implants", ID],
      ]),
    ],
  },
  {
    id: "dermatology",
    name: "Dermatology",
    phase: "clinical",
    chapters: [
      c("Skin Structure & Function", [
        ["Epidermis, dermis and appendages", HI, true],
        ["Skin barrier and immune function", ID],
        ["Hair and nail anatomy", AD, true],
      ]),
      c("Infections & Infestations", [
        ["Leprosy", HI, true],
        ["Tuberculosis and fungal infections of skin", HI, true],
        ["Scabies and pediculosis", HI, true],
        ["Viral skin infections", IM],
      ]),
      c("Inflammatory & Autoimmune Disease", [
        ["Psoriasis", HI, true],
        ["Eczema and contact dermatitis", HI, true],
        ["Lupus and connective tissue disease", ID, true],
        ["Pemphigus and bullous disorders", HI, true],
      ]),
      c("Skin Tumours & Therapeutics", [
        ["Benign and malignant skin tumours", IM, true],
        ["Melanoma", IM, true],
        ["Topical steroids and dermatological procedures", PR],
      ]),
    ],
  },
  {
    id: "psychiatry",
    name: "Psychiatry",
    phase: "clinical",
    chapters: [
      c("Psychopathology", [
        ["Disorders of perception and thought", ID, true],
        ["Disorders of mood and affect", ID, true],
        ["Memory and cognitive assessment", ID, true],
      ]),
      c("Major Psychiatric Disorders", [
        ["Schizophrenia", ID, true],
        ["Bipolar disorder and depression", DG, true],
        ["Anxiety and obsessive-compulsive disorders", ID, true],
        ["Substance use disorders", ID, true],
        ["Personality disorders", ID],
      ]),
      c("Neurobiology & Psychopharmacology", [
        ["Neurotransmitters and brain pathways", MO, true],
        ["Antipsychotics and antidepressants", PH, true],
        ["Mood stabilisers and anxiolytics", PH, true],
        ["ECT and other biological treatments", PR],
      ]),
      c("Special Topics", [
        ["Child and adolescent psychiatry", ID],
        ["Sleep disorders", DG, true],
        ["Psychotherapy and counselling", ID],
        ["Mental health law", ID],
      ]),
    ],
  },
  {
    id: "anaesthesia",
    name: "Anaesthesia",
    phase: "clinical",
    chapters: [
      c("Airway & Anatomy", [
        ["Airway anatomy", AD, true],
        ["Airway assessment and predictors of difficulty", ID, true],
        ["Intubation and supraglottic devices", PR, true],
        ["Difficult airway algorithm", ID, true],
      ]),
      c("Anaesthetic Pharmacology", [
        ["Inhalational anaesthetics", PH, true],
        ["Intravenous anaesthetics", PH, true],
        ["Muscle relaxants and reversal", PH, true],
        ["Local anaesthetics", PH, true],
      ]),
      c("Regional & General Anaesthesia", [
        ["Spinal anaesthesia", PR, true],
        ["Epidural anaesthesia", PR, true],
        ["Peripheral nerve blocks", PR, true],
        ["Balanced general anaesthesia", PS],
      ]),
      c("Monitoring & Resuscitation", [
        ["Anaesthetic monitoring", PR, true],
        ["Ventilation modes", DG, true],
        ["Cardiopulmonary resuscitation", PR, true],
        ["Fluid and transfusion management", DG],
      ]),
    ],
  },
  {
    id: "radiology",
    name: "Radiology",
    phase: "clinical",
    chapters: [
      c("Imaging Physics & Modalities", [
        ["X-ray production and radiographic density", ID, true],
        ["CT principles and windowing", IM, true],
        ["MRI sequences and contrast", IM, true],
        ["Ultrasound physics and artefacts", IM, true],
      ]),
      c("Chest & Cardiovascular Imaging", [
        ["Chest X-ray interpretation", IM, true],
        ["Mediastinal masses", IM, true],
        ["Pulmonary embolism imaging", IM, true],
        ["Cardiac imaging", IM],
      ]),
      c("Abdominal & Pelvic Imaging", [
        ["Acute abdomen radiographs", IM, true],
        ["Hepatobiliary imaging", IM, true],
        ["Renal imaging and stones", IM, true],
        ["Obstetric ultrasound", IM, true],
      ]),
      c("Neuro & Musculoskeletal Imaging", [
        ["CT and MRI of stroke", IM, true],
        ["Brain tumours and infections", IM, true],
        ["Spine imaging", IM, true],
        ["Bone tumours and arthritis imaging", IM, true],
      ]),
      c("Interventional & Nuclear Radiology", [
        ["Contrast media and reactions", ID, true],
        ["Interventional procedures", PR],
        ["PET-CT and nuclear medicine", IM],
        ["Radiological signs and artefacts", IM, true],
      ]),
    ],
  },
];

export const CURRICULUM_SOURCE = {
  basis:
    "Authored from the standard Indian MBBS (NMC CBME) subject structure and conventional NEET-PG/INI-CET subject split.",
  caveat:
    "Neither NEET-PG nor INI-CET publishes a single official topic list; university syllabi differ in depth. This is a planning scaffold, not an official syllabus.",
  authoredOn: "2026-12-01",
  version: "1.0.0",
} as const;

export const flatCurriculum = () =>
  CURRICULUM.flatMap((subject) =>
    subject.chapters.flatMap((chapter) =>
      chapter.topics.map(([title, viz, highYield]) => ({
        subjectId: subject.id,
        subjectName: subject.name,
        phase: subject.phase,
        chapter: chapter.title,
        title,
        viz,
        highYield: Boolean(highYield),
      }))
    )
  );

export const curriculumTotals = () => {
  const rows = flatCurriculum();
  const chapters = CURRICULUM.reduce((sum, s) => sum + s.chapters.length, 0);
  const byViz = rows.reduce<Record<string, number>>((acc, row) => {
    acc[row.viz] = (acc[row.viz] ?? 0) + 1;
    return acc;
  }, {});
  return {
    subjects: CURRICULUM.length,
    chapters,
    topics: rows.length,
    highYield: rows.filter((r) => r.highYield).length,
    byViz,
  };
};

export const getInventorySubject = (id: string) =>
  CURRICULUM.find((subject) => subject.id === id) ?? null;
