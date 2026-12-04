// ============================================================
// Verified Video Seed Data — DO NOT fabricate URLs
// All URLs are verified as provided in the project brief
// ============================================================

export interface VideoLink {
  id: string;
  topicId: string;
  subjectId: string;
  title: string;
  channel: string;
  url: string;
  type: "video" | "playlist";
  thumbnailUrl?: string;
  durationApprox?: string; // e.g. "18 min"
  tags?: string[];
  // Provenance for entries added by the verification workflow. Optional so
  // existing entries and components keep working unchanged.
  platform?: "youtube" | "other";
  language?: string;
  isFree?: boolean;
  resourceType?: "lecture" | "playlist" | "case" | "reference";
  verificationStatus?: "verified" | "unverified";
  lastVerifiedAt?: string; // ISO date, checked against YouTube oEmbed
}

export const VERIFIED_VIDEOS: VideoLink[] = [
  // ANATOMY
  {
    id: "anat-skull-01",
    topicId: "anatomy-skull",
    subjectId: "anatomy",
    title: "Labelled Skull Bones",
    channel: "Sam Webster",
    url: "https://www.youtube.com/watch?v=uxmD2XMaBM8",
    type: "video",
    tags: ["skull", "bones", "foramina", "anatomy"],
  },
  // PHYSIOLOGY
  {
    id: "phys-cardiac-01",
    topicId: "physiology-cardiac-cycle",
    subjectId: "physiology",
    title: "Cardiac Cycle",
    channel: "Ninja Nerd",
    url: "https://www.youtube.com/watch?v=xamYVlNF5Zo",
    type: "video",
    tags: ["cardiac cycle", "systole", "diastole", "physiology"],
  },
  {
    id: "phys-cardiac-02",
    topicId: "physiology-cardiac-cycle",
    subjectId: "physiology",
    title: "Cardiac Cycle — Animated",
    channel: "Ninja Nerd",
    url: "https://www.youtube.com/watch?v=5pFbA1Qid0c",
    type: "video",
    tags: ["cardiac cycle", "animation", "heart", "physiology"],
  },
  // BIOCHEMISTRY
  {
    id: "biochem-glyco-01",
    topicId: "biochem-glycolysis",
    subjectId: "biochemistry",
    title: "Glycolysis",
    channel: "Dirty Medicine",
    url: "https://www.youtube.com/watch?v=-5CLWb1z8LY",
    type: "video",
    tags: ["glycolysis", "ATP", "pyruvate", "biochemistry"],
  },
  // PATHOLOGY
  {
    id: "path-apop-01",
    topicId: "path-apoptosis",
    subjectId: "pathology",
    title: "Apoptosis",
    channel: "ilovepathology",
    url: "https://www.youtube.com/watch?v=XY3rJbohS4E",
    type: "video",
    tags: ["apoptosis", "cell death", "caspase", "pathology"],
  },
  {
    id: "path-necro-01",
    topicId: "path-necrosis",
    subjectId: "pathology",
    title: "Necrosis & Types of Necrosis",
    channel: "Dr Priyanka Sachdev",
    url: "https://www.youtube.com/watch?v=RifK7QzqsHk",
    type: "video",
    tags: ["necrosis", "types of necrosis", "cell death", "coagulative", "caseous", "pathology"],
  },
  {
    id: "path-apop-intrinsic-01",
    topicId: "path-apoptosis",
    subjectId: "pathology",
    title: "Intrinsic Pathway of Apoptosis",
    channel: "Dr Priyanka Sachdev",
    url: "https://www.youtube.com/watch?v=tM81E1aGiiE",
    type: "video",
    tags: ["apoptosis", "intrinsic pathway", "mitochondria", "cytochrome c"],
  },
  {
    id: "path-apop-extrinsic-01",
    topicId: "path-apoptosis",
    subjectId: "pathology",
    title: "Extrinsic Pathway of Apoptosis",
    channel: "Dr Priyanka Sachdev",
    url: "https://www.youtube.com/watch?v=YsPna0u6dwg",
    type: "video",
    tags: ["apoptosis", "extrinsic pathway", "death receptor", "FasL"],
  },
  {
    id: "path-gangr-01",
    topicId: "path-gangrene",
    subjectId: "pathology",
    title: "Gangrene",
    channel: "Dr Priyanka Sachdev",
    url: "https://www.youtube.com/watch?v=stpW5q_czEE",
    type: "video",
    tags: ["gangrene", "dry gangrene", "wet gangrene", "gas gangrene"],
  },
  {
    id: "path-cell-injury-01",
    topicId: "path-cell-injury",
    subjectId: "pathology",
    title: "Reversible vs Irreversible Cell Injury",
    channel: "Dr Priyanka Sachdev",
    url: "https://www.youtube.com/watch?v=TB_gTwisL_o",
    type: "video",
    tags: ["cell injury", "reversible", "irreversible", "ischaemia"],
  },
  {
    id: "path-cell-playlist-01",
    topicId: "path-cell-injury",
    subjectId: "pathology",
    title: "Cell Injury & Cell Death — Full Playlist",
    channel: "ilovepathology",
    url: "https://www.youtube.com/playlist?list=PL6fcSX6gqoFDPC2jExpJWH3aWIHWpnAhm",
    type: "playlist",
    tags: ["cell injury", "necrosis", "apoptosis", "pathology"],
  },
  // MICROBIOLOGY
  {
    id: "micro-bact-01",
    topicId: "micro-bacteriology",
    subjectId: "microbiology",
    title: "High-Yield Bacteriology Revision",
    channel: "Dr Preeti Sharma",
    url: "https://www.youtube.com/watch?v=Mn0_X3HRhFs",
    type: "video",
    tags: ["bacteriology", "gram positive", "gram negative", "microbiology"],
  },
  // PHARMACOLOGY
  {
    id: "pharma-beta-01",
    topicId: "pharma-beta-blockers",
    subjectId: "pharmacology",
    title: "Beta-Adrenergic Blockers",
    channel: "Dr Gobind Rai Garg",
    url: "https://www.youtube.com/watch?v=0I4OwzXZY0A",
    type: "video",
    tags: ["beta blockers", "propranolol", "metoprolol", "pharmacology"],
  },
  {
    id: "pharma-kinetics-01",
    topicId: "pharma-kinetics",
    subjectId: "pharmacology",
    title: "First- and Zero-Order Kinetics",
    channel: "Dr Gobind Rai Garg",
    url: "https://www.youtube.com/watch?v=3PACQ1wqUws",
    type: "video",
    tags: ["pharmacokinetics", "zero order", "first order", "half life"],
  },
  // FMT
  {
    id: "fmt-asphyxia-01",
    topicId: "fmt-asphyxia",
    subjectId: "fmt",
    title: "Asphyxial Deaths — Revision MCQs",
    channel: "Dr J. Magendran",
    url: "https://www.youtube.com/watch?v=9PeCnRbCfuQ",
    type: "video",
    tags: ["asphyxia", "hanging", "strangulation", "drowning", "FMT"],
  },
  // PSM
  {
    id: "psm-topics-01",
    topicId: "psm-epidemiology",
    subjectId: "psm",
    title: "Important PSM Topics",
    channel: "Dr Vivek Jain",
    url: "https://www.youtube.com/watch?v=tFxGm2K9Law",
    type: "video",
    tags: ["PSM", "epidemiology", "community medicine", "NEET PG"],
  },
  {
    id: "psm-playlist-01",
    topicId: "psm-epidemiology",
    subjectId: "psm",
    title: "Dr Vivek Jain PSM Playlist",
    channel: "Dr Vivek Jain",
    url: "https://www.youtube.com/playlist?list=PLF4ij48YtHqJ0Dya4hePwF9kgM84cgVi0",
    type: "playlist",
    tags: ["PSM", "community medicine", "playlist"],
  },
  // MEDICINE
  {
    id: "med-aki-01",
    topicId: "med-aki",
    subjectId: "medicine",
    title: "Acute Kidney Injury — Definitions & Causes",
    channel: "Strong Medicine",
    url: "https://www.youtube.com/watch?v=rGnRUQzSCwI",
    type: "video",
    tags: ["AKI", "acute kidney injury", "prerenal", "intrinsic", "postrenal"],
  },
  {
    id: "med-aki-02",
    topicId: "med-aki",
    subjectId: "medicine",
    title: "Acute Kidney Injury — Diagnostic Evaluation",
    channel: "Strong Medicine",
    url: "https://www.youtube.com/watch?v=1YPMLgcv3zw",
    type: "video",
    tags: ["AKI", "diagnosis", "FEna", "urine microscopy", "medicine"],
  },
  // SURGERY
  {
    id: "surg-psc-01",
    topicId: "surg-psc",
    subjectId: "surgery",
    title: "Primary Sclerosing Cholangitis",
    channel: "Dr Pritesh Singh",
    url: "https://www.youtube.com/watch?v=5aPDA_wWb4Y",
    type: "video",
    tags: ["PSC", "cholangitis", "bile duct", "IBD", "surgery"],
  },
  {
    id: "surg-stoma-01",
    topicId: "surg-stoma",
    subjectId: "surgery",
    title: "Ileostomy & Colostomy",
    channel: "Dr Pritesh Singh",
    url: "https://www.youtube.com/watch?v=YzTmh2UIr2M",
    type: "video",
    tags: ["ileostomy", "colostomy", "stoma", "surgery"],
  },
  {
    id: "surg-marathon-01",
    topicId: "surg-marathon",
    subjectId: "surgery",
    title: "NEET PG Surgery Marathon — Part 1",
    channel: "Dr Pritesh Singh",
    url: "https://www.youtube.com/watch?v=wFvai8pAxJQ",
    type: "video",
    tags: ["NEET PG", "surgery", "marathon", "revision"],
  },
  // OBG
  {
    id: "obgyn-phys-01",
    topicId: "obgyn-physiology",
    subjectId: "obgyn",
    title: "Maternal-Fetal Physiology",
    channel: "APGO",
    url: "https://www.youtube.com/watch?v=0jzWHZvUk6g",
    type: "video",
    tags: ["maternal physiology", "fetal physiology", "obstetrics", "OBG"],
  },
  {
    id: "obgyn-preeclamp-01",
    topicId: "obgyn-preeclampsia",
    subjectId: "obgyn",
    title: "Preeclampsia & Eclampsia",
    channel: "APGO",
    url: "https://www.youtube.com/watch?v=JM7oqjqtA8o",
    type: "video",
    tags: ["preeclampsia", "eclampsia", "hypertension", "pregnancy"],
  },
  {
    id: "obgyn-labour-01",
    topicId: "obgyn-labour",
    subjectId: "obgyn",
    title: "Abnormal Labour",
    channel: "APGO",
    url: "https://www.youtube.com/watch?v=tlD-wDEozfM",
    type: "video",
    tags: ["abnormal labour", "dystocia", "protracted labour", "OBG"],
  },
  // PEDIATRICS
  {
    id: "peds-tof-01",
    topicId: "peds-tof",
    subjectId: "pediatrics",
    title: "Tetralogy of Fallot",
    channel: "Dr Meenakshi Bothra",
    url: "https://www.youtube.com/watch?v=GqJEglGco3c",
    type: "video",
    tags: ["TOF", "tetralogy of fallot", "cyanotic CHD", "pediatrics"],
  },
  {
    id: "peds-neonatal-01",
    topicId: "peds-neonatal-resus",
    subjectId: "pediatrics",
    title: "Neonatal Resuscitation",
    channel: "Dr Meenakshi Bothra",
    url: "https://www.youtube.com/watch?v=AuW3uaFxMx8",
    type: "video",
    tags: ["neonatal resuscitation", "NRP", "APGAR", "pediatrics"],
  },
  // ORTHO
  {
    id: "ortho-thoraco-01",
    topicId: "ortho-thoracolumbar",
    subjectId: "ortho",
    title: "Thoracolumbar Fracture Classification & Management",
    channel: "OrthoTV",
    url: "https://www.youtube.com/watch?v=Ea7dYPUmhgk",
    type: "video",
    tags: ["thoracolumbar", "fracture", "AO classification", "spine"],
  },
  // OPHTHALMOLOGY
  {
    id: "ophthal-retina-01",
    topicId: "ophthal-retina",
    subjectId: "ophthalmology",
    title: "Retina, Optic Nerve, Eye Muscles & Orbit",
    channel: "Dr Tim Root",
    url: "https://www.youtube.com/watch?v=X6KaUzZwarE",
    type: "video",
    tags: ["retina", "optic nerve", "eye muscles", "orbit", "ophthalmology"],
  },
  // ENT
  {
    id: "ent-instruments-01",
    topicId: "ent-instruments",
    subjectId: "ent",
    title: "ENT Instruments",
    channel: "Dr Vyshnavi Bommakanti",
    url: "https://www.youtube.com/watch?v=aBQDx_MK88A",
    type: "video",
    tags: ["ENT instruments", "otoscope", "laryngoscope", "ENT"],
  },
  // DERMATOLOGY
  {
    id: "derm-leprosy-01",
    topicId: "derm-leprosy",
    subjectId: "dermatology",
    title: "Leprosy — Sample Lecture",
    channel: "Dr Saurabh Jindal",
    url: "https://www.youtube.com/watch?v=igfAK0uUw4I",
    type: "video",
    tags: ["leprosy", "Hansen disease", "paucibacillary", "multibacillary"],
  },
  // PSYCHIATRY
  {
    id: "psych-psychopath-01",
    topicId: "psych-psychopathology",
    subjectId: "psychiatry",
    title: "Psychopathology — Part 1",
    channel: "Dr Praveen Tripathi",
    url: "https://www.youtube.com/watch?v=eAFPYcyQQqM",
    type: "video",
    tags: ["psychopathology", "psychiatry", "symptoms", "signs"],
  },
  {
    id: "psych-perception-01",
    topicId: "psych-perception",
    subjectId: "psychiatry",
    title: "Disorders of Perception",
    channel: "Dr Praveen Tripathi",
    url: "https://www.youtube.com/watch?v=hEQFdFHUm9s",
    type: "video",
    tags: ["perception", "hallucinations", "illusions", "psychiatry"],
  },
  // ANAESTHESIA
  {
    id: "anaes-intro-01",
    topicId: "anaes-intro",
    subjectId: "anaesthesia",
    title: "ABCs of Anaesthesia — Boot Camp Introduction",
    channel: "ABCs of Anaesthesia",
    url: "https://www.youtube.com/watch?v=sOMgTT3OB7U",
    type: "video",
    tags: ["anaesthesia", "introduction", "bootcamp", "basic anaesthesia"],
  },
  {
    id: "anaes-drugs-01",
    topicId: "anaes-drugs",
    subjectId: "anaesthesia",
    title: "Basic Anaesthesia Drugs — Vasopressors & Inotropes",
    channel: "ABCs of Anaesthesia",
    url: "https://www.youtube.com/watch?v=G_VV2IVLSX4",
    type: "video",
    tags: ["vasopressors", "inotropes", "noradrenaline", "dobutamine", "anaesthesia"],
  },
  // RADIOLOGY
  {
    id: "radio-mediastinum-01",
    topicId: "radio-mediastinum",
    subjectId: "radiology",
    title: "Imaging of Mediastinum",
    channel: "RadioGyan",
    url: "https://www.youtube.com/watch?v=PfiIKPW1czo",
    type: "video",
    tags: ["mediastinum", "CT chest", "CXR", "radiology"],
  },
  {
    id: "radio-breast-01",
    topicId: "radio-breast",
    subjectId: "radiology",
    title: "Breast Imaging — Case-Based Approach",
    channel: "RadioGyan",
    url: "https://www.youtube.com/watch?v=Q-gCqxTCAA8",
    type: "video",
    tags: ["breast imaging", "mammography", "USG breast", "BIRADS", "radiology"],
  },
  // ANATOMY — brachial plexus
  {
    id: "anat-brachial-01",
    topicId: "anatomy-brachial-plexus",
    subjectId: "anatomy",
    title: "Neurology | Brachial Plexus",
    channel: "Ninja Nerd",
    url: "https://www.youtube.com/watch?v=UlDFSlRBeCE",
    type: "video",
    tags: ["brachial plexus", "roots", "trunks", "cords", "branches", "anatomy"],
  },
  // PHYSIOLOGY — action potential
  {
    id: "phys-ap-01",
    topicId: "physiology-action-potential",
    subjectId: "physiology",
    title: "Neurology | Resting Membrane, Graded, Action Potentials",
    channel: "Ninja Nerd",
    url: "https://www.youtube.com/watch?v=Jk_9IhHVOTk",
    type: "video",
    tags: ["action potential", "resting membrane potential", "depolarisation", "physiology"],
  },
  // PHYSIOLOGY — renal
  {
    id: "phys-renal-01",
    topicId: "physiology-renal",
    subjectId: "physiology",
    title: "Renal | Glomerular Filtration",
    channel: "Ninja Nerd",
    url: "https://www.youtube.com/watch?v=SVqSqPOcahY",
    type: "video",
    tags: ["GFR", "glomerular filtration", "net filtration pressure", "renal physiology"],
  },
  // PHYSIOLOGY — respiratory
  {
    id: "phys-resp-01",
    topicId: "physiology-respiratory",
    subjectId: "physiology",
    title: "Respiratory | Mechanics of Breathing: Pressure Changes (Part 1)",
    channel: "Ninja Nerd",
    url: "https://www.youtube.com/watch?v=uYm4l_alVV0",
    type: "video",
    tags: ["mechanics of breathing", "intrapleural pressure", "compliance", "respiratory physiology"],
  },
  // BIOCHEMISTRY — gluconeogenesis
  {
    id: "biochem-gng-01",
    topicId: "biochem-gluconeogenesis",
    subjectId: "biochemistry",
    title: "Metabolism | Gluconeogenesis",
    channel: "Ninja Nerd",
    url: "https://www.youtube.com/watch?v=YpV96faQOZc",
    type: "video",
    tags: ["gluconeogenesis", "pyruvate carboxylase", "PEPCK", "biochemistry"],
  },
  {
    id: "biochem-gng-02",
    topicId: "biochem-gluconeogenesis",
    subjectId: "biochemistry",
    title: "Gluconeogenesis",
    channel: "Dirty Medicine",
    url: "https://www.youtube.com/watch?v=aWjnmKh9VLM",
    type: "video",
    tags: ["gluconeogenesis", "rate-limiting enzymes", "regulation", "biochemistry"],
  },
  // PATHOLOGY — neoplasia
  {
    id: "path-neoplasia-01",
    topicId: "path-neoplasia",
    subjectId: "pathology",
    title: "Medical School Pathology: Neoplasia I",
    channel: "WashingtonDeceit",
    url: "https://www.youtube.com/watch?v=3mIrMlm9RdM",
    type: "video",
    tags: ["neoplasia", "carcinogenesis", "tumour nomenclature", "pathology"],
  },
  // PHARMACOLOGY — antibiotics
  {
    id: "pharma-antibiotics-01",
    topicId: "pharma-antibiotics",
    subjectId: "pharmacology",
    title: "Antibiotics",
    channel: "Ninja Nerd",
    url: "https://www.youtube.com/watch?v=GGtwJ-SGXTA",
    type: "video",
    tags: ["antibiotics", "mechanism of action", "coverage", "resistance", "pharmacology"],
  },
  {
    id: "pharma-antibiotics-02",
    topicId: "pharma-antibiotics",
    subjectId: "pharmacology",
    title: "Antibiotics: Cell Wall Synthesis Inhibitors (Part 1)",
    channel: "Ninja Nerd",
    url: "https://www.youtube.com/watch?v=omovOv3DFz8",
    type: "video",
    tags: ["penicillins", "cephalosporins", "vancomycin", "beta-lactam", "pharmacology"],
  },
  // MEDICINE — diabetes mellitus
  {
    id: "med-diabetes-01",
    topicId: "med-diabetes",
    subjectId: "medicine",
    title: "Diabetes Mellitus | Clinical Medicine",
    channel: "Ninja Nerd",
    url: "https://www.youtube.com/watch?v=rh8ycjPCj18",
    type: "video",
    tags: ["diabetes mellitus", "diagnosis", "complications", "treatment", "medicine"],
  },
  // SURGERY — inguinal hernia
  {
    id: "surg-hernia-01",
    topicId: "surg-hernia",
    subjectId: "surgery",
    title: "Inguinal hernia anatomy",
    channel: "Sam Webster",
    url: "https://www.youtube.com/watch?v=hzf2rvjnUtQ",
    type: "video",
    tags: ["inguinal hernia", "direct", "indirect", "inguinal canal", "surgery"],
  },
  // ── Batch 10 (2026-12-02): individually verified free lectures ──
  // Every entry below was checked against YouTube's oEmbed endpoint: HTTP 200,
  // title and channel read back from the response. No search/hub URLs.
  {
    id: "anat-heart-01",
    topicId: "anatomy-heart",
    subjectId: "anatomy",
    title: "Anatomy of the Heart and Coronary Circulation",
    channel: "Ninja Nerd",
    url: "https://www.youtube.com/watch?v=7ERVxf5eD7k",
    type: "video",
    tags: ["heart anatomy", "coronary circulation", "chambers", "valves", "anatomy"],
    platform: "youtube",
    language: "en",
    isFree: true,
    resourceType: "lecture",
    verificationStatus: "verified",
    lastVerifiedAt: "2026-12-02",
  },
  {
    id: "anat-liver-01",
    topicId: "anatomy-liver",
    subjectId: "anatomy",
    title: "Liver (anatomy) - love your liver",
    channel: "Sam Webster",
    url: "https://www.youtube.com/watch?v=SxLHJQoKec0",
    type: "video",
    tags: ["liver", "lobes", "ligaments", "portal vein", "anatomy"],
    platform: "youtube",
    language: "en",
    isFree: true,
    resourceType: "lecture",
    verificationStatus: "verified",
    lastVerifiedAt: "2026-12-02",
  },
  {
    id: "anat-kidney-01",
    topicId: "anatomy-kidney",
    subjectId: "anatomy",
    title: "Renal | Kidney Anatomy Model",
    channel: "Ninja Nerd",
    url: "https://www.youtube.com/watch?v=7Z7aeBCQwTQ",
    type: "video",
    tags: ["kidney", "renal cortex", "medulla", "nephron", "anatomy"],
    platform: "youtube",
    language: "en",
    isFree: true,
    resourceType: "lecture",
    verificationStatus: "verified",
    lastVerifiedAt: "2026-12-02",
  },
  {
    id: "anat-vertebral-01",
    topicId: "anatomy-vertebral-column",
    subjectId: "anatomy",
    title: "VERTEBRAL COLUMN ANATOMY (1/2)",
    channel: "Neural Academy",
    url: "https://www.youtube.com/watch?v=i1Uw0jRNgy4",
    type: "video",
    tags: ["vertebral column", "cervical", "thoracic", "lumbar", "sacrum", "anatomy"],
    platform: "youtube",
    language: "en",
    isFree: true,
    resourceType: "lecture",
    verificationStatus: "verified",
    lastVerifiedAt: "2026-12-02",
  },
  {
    id: "anat-eye-01",
    topicId: "anatomy-eye",
    subjectId: "anatomy",
    title: "Orbit | Eye Anatomy",
    channel: "AnatomyZone",
    url: "https://www.youtube.com/watch?v=HKEA4p5k66U",
    type: "video",
    tags: ["orbit", "eye", "orbital walls", "optic canal", "anatomy"],
    platform: "youtube",
    language: "en",
    isFree: true,
    resourceType: "lecture",
    verificationStatus: "verified",
    lastVerifiedAt: "2026-12-02",
  },
  {
    id: "anat-ear-01",
    topicId: "anatomy-ear",
    subjectId: "anatomy",
    title: "Lecture On Anatomy of the Ear: External Ear, Tympanic Membrane & Auditory Ossicles",
    channel: "Santiniketan Medical College",
    url: "https://www.youtube.com/watch?v=Gr6FGlaIy0k",
    type: "video",
    tags: ["ear", "tympanic membrane", "ossicles", "anatomy"],
    platform: "youtube",
    language: "en",
    isFree: true,
    resourceType: "lecture",
    verificationStatus: "verified",
    lastVerifiedAt: "2026-12-02",
  },
  {
    id: "anat-lung-01",
    topicId: "anatomy-lung",
    subjectId: "anatomy",
    title: "Anatomy of the Lungs and Pleura",
    channel: "Ninja Nerd",
    url: "https://www.youtube.com/watch?v=hog2PeS3K5k",
    type: "video",
    tags: ["lungs", "pleura", "bronchopulmonary segments", "hilum", "anatomy"],
    platform: "youtube",
    language: "en",
    isFree: true,
    resourceType: "lecture",
    verificationStatus: "verified",
    lastVerifiedAt: "2026-12-02",
  },
  {
    id: "anat-perineum-01",
    topicId: "anatomy-perineum",
    subjectId: "anatomy",
    title: "ANATOMIA DA PELVE E PERÍNEO (MUSCULOESQUELÉTICA)",
    channel: "MorfoFuncionando",
    url: "https://www.youtube.com/watch?v=MHxwETToPNk",
    type: "video",
    tags: ["pelvis", "perineum", "pelvic floor", "perineal muscles", "anatomy"],
    platform: "youtube",
    language: "pt (auto-dubbed en)",
    isFree: true,
    resourceType: "lecture",
    verificationStatus: "verified",
    lastVerifiedAt: "2026-12-02",
  },
  {
    id: "phys-gi-01",
    topicId: "physiology-gi",
    subjectId: "physiology",
    title: "Gastrointestinal | GI Motility of the Esophagus & Stomach",
    channel: "Ninja Nerd",
    url: "https://www.youtube.com/watch?v=DXPwCphPsmU",
    type: "video",
    tags: ["GI motility", "peristalsis", "swallowing", "gastric emptying", "physiology"],
    platform: "youtube",
    language: "en",
    isFree: true,
    resourceType: "lecture",
    verificationStatus: "verified",
    lastVerifiedAt: "2026-12-02",
  },
  {
    id: "phys-muscle-01",
    topicId: "physiology-muscle",
    subjectId: "physiology",
    title: "Musculoskeletal System | Neuromuscular Junction | Sliding Filament Theory: Part 3",
    channel: "Ninja Nerd",
    url: "https://www.youtube.com/watch?v=UW47uSLcM2g",
    type: "video",
    tags: ["muscle contraction", "sliding filament", "cross-bridge cycle", "physiology"],
    platform: "youtube",
    language: "en",
    isFree: true,
    resourceType: "lecture",
    verificationStatus: "verified",
    lastVerifiedAt: "2026-12-02",
  },
];

export const getVideosForTopic = (topicId: string) =>
  VERIFIED_VIDEOS.filter((v) => v.topicId === topicId);

export const getVideosForSubject = (subjectId: string) =>
  VERIFIED_VIDEOS.filter((v) => v.subjectId === subjectId);

/** Extract YouTube video ID from watch URL or playlist URL */
export const extractYouTubeId = (url: string): string | null => {
  const watchMatch = url.match(/[?&]v=([^&#]+)/);
  if (watchMatch) return watchMatch[1];
  const listMatch = url.match(/[?&]list=([^&#]+)/);
  if (listMatch) return listMatch[1];
  return null;
};

export const getYouTubeSearchUrl = (query: string): string =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;

export const getThumbnail = (url: string): string => {
  const id = extractYouTubeId(url);
  if (!id || url.includes("playlist")) return "/placeholder-video.svg";
  return `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
};

export interface ReferenceDirectory {
  id: string;
  title: string;
  description: string;
  url: string;
  subjects?: string[];
}

export const REFERENCE_DIRECTORIES: ReferenceDirectory[] = [
  {
    id: "ref-drwasim",
    title: "Curated Free Lecture Library (171 Videos)",
    description: "20 best YouTube channels for MBBS subjects across pre-, para-, and clinical years.",
    url: "https://www.drwasimsme.com/blog/2026/11/11/20-best-youtube-channels-for-mbbs-students/",
  },
  {
    id: "ref-medlive",
    title: "MedLive by Dr Priyanka Sachdev",
    description: "Supplementary notes & lectures for Pathology, Pharmacology, and Microbiology.",
    url: "https://t.me/s/medlivebydrpriyanka",
    subjects: ["pathology", "pharmacology", "microbiology"],
  },
  {
    id: "ref-marrow",
    title: "Marrow Official Public Videos",
    description: "Free high-yield revision & clinical concept sessions on YouTube.",
    url: "https://www.youtube.com/@marrowmed",
  },
];

