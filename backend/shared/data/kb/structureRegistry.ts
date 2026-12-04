// ============================================================
// Structure registry — the shared identification architecture
//
// Every anatomical asset in the platform that is used for teaching gets one
// registry here. A registry entry is only `selectable: "mesh-node"` when the
// shipped .glb really contains that structure as its own node, so a click can
// only ever select geometry that exists. Structures that a model does not
// separate (for example the two leaflets of the mitral valve in the Z-Anatomy
// export) are listed under `annotationOnly` instead of being given a fake mesh
// id.
//
// The viewers (SpineLab, HeartDatasetViewer, the generic atlas viewer) read
// their teaching panels from here rather than keeping hard-coded label maps, so
// search, taxonomy, details and clinical content stay consistent across organs.
// ============================================================

export type StructureKind =
  | "bone"
  | "joint"
  | "muscle"
  | "ligament"
  | "organ"
  | "gland"
  | "vessel"
  | "nerve"
  | "cavity"
  | "membrane"
  | "landmark";

/** `mesh-node`: its own node in the asset. `annotation-only`: not separable. */
export type StructureSelectability = "mesh-node" | "annotation-only";

export type StructureAssetId =
  | "bodyparts3d-male"
  | "zanatomy-heart"
  | "spinelab-reconstruction";

export interface StructureEntry {
  /** Mesh node id (selectable) or a documentation-only id. */
  id: string;
  label: string;
  short?: string;
  /** Abbreviations, Latin names, eponyms and level names used by search. */
  aliases?: string[];
  /** Parent structure id inside the same registry. */
  parent?: string;
  /** Anatomical region, e.g. "Thorax", "Head & neck". */
  region: string;
  kind: StructureKind;
  selectable: StructureSelectability;
  location: string;
  morphology: string;
  relations?: string;
  attachments?: string;
  bloodSupply?: string;
  nerveSupply?: string;
  function: string;
  clinical: string;
  exam: string;
  highYield: string;
  relatedTopics?: string[];
}

export interface StructureRegistry {
  asset: StructureAssetId;
  label: string;
  /** Shown under the viewport verbatim. */
  attribution: string;
  licence: string;
  structures: StructureEntry[];
  /**
   * Structures a learner may reasonably look for that this asset does NOT
   * separate. Documented so the viewer can say so instead of inventing a mesh.
   */
  annotationOnly?: Array<{ id: string; label: string; note: string }>;
}

// ── BodyParts3D full-body atlas ──────────────────────────────
// One shipped file (/models/anatomy-male.glb). Each entry below is a real node
// in that file and is used by at least one topic, or is the parent of one.

const ATLAS_STRUCTURES: StructureEntry[] = [
  {
    id: "skull",
    label: "Skull (cranium)",
    short: "Skull",
    aliases: ["cranium", "calvaria", "neurocranium", "viscerocranium"],
    region: "Head & neck",
    kind: "bone",
    selectable: "mesh-node",
    location:
      "Superior and anterior to the cervical spine, forming the bony framework of the head.",
    morphology:
      "Neurocranium of paired and unpaired flat bones (frontal, parietal, temporal, occipital, sphenoid, ethmoid) plus the facial skeleton.",
    relations:
      "Encloses the brain, orbits, nasal cavity and middle ears; articulates with the mandible at the temporomandibular joint.",
    attachments:
      "Temporalis, masseter, occipitofrontalis, sternocleidomastoid and the muscles of facial expression.",
    function:
      "Protects the brain and special sense organs and provides muscle attachment for mastication and facial movement.",
    clinical:
      "Linear and depressed vault fractures, basal skull fracture (raccoon eyes, Battle sign, CSF rhinorrhoea/otorrhoea) and growing skull fracture in children.",
    exam:
      "Skull base foramina and their contents are a standing MCQ: cribriform plate (CN I), optic canal (CN II), rotundum (V2), ovale (V3), spinosum (middle meningeal artery), jugular foramen (IX, X, XI).",
    highYield:
      "The pterion is the thinnest part of the lateral vault and overlies the anterior division of the middle meningeal artery — extradural haematoma.",
    relatedTopics: ["anatomy-skull", "ortho-tumours"],
  },
  {
    id: "mandible",
    label: "Mandible",
    short: "Mandible",
    aliases: ["jaw", "lower jaw", "mandibular bone"],
    region: "Head & neck",
    kind: "bone",
    selectable: "mesh-node",
    location: "Lower face, suspended from the temporal bone at the temporomandibular joint.",
    morphology:
      "U-shaped body with two rami; each ramus carries a coronoid and a condylar process separated by the mandibular notch.",
    relations:
      "The mandibular canal runs within the bone and transmits the inferior alveolar nerve and vessels.",
    attachments:
      "Masseter, temporalis, medial and lateral pterygoids, mylohyoid, geniohyoid and the anterior belly of digastric.",
    function: "Bears the lower teeth and drives mastication and speech.",
    clinical:
      "Mandibular fracture is the second commonest facial fracture; the angle is the weakest point and the inferior alveolar nerve is at risk.",
    exam:
      "The inferior alveolar nerve enters the mandibular foramen and is blocked just above the lingula; the mental nerve emerges at the mental foramen.",
    highYield:
      "A fractured mandible can present with malocclusion and lower-lip paraesthesia — test sensation before and after reduction.",
    relatedTopics: ["anatomy-skull"],
  },
  {
    id: "liver",
    label: "Liver",
    short: "Liver",
    aliases: ["hepar", "hepatic", "right hypochondrium"],
    region: "Abdomen",
    kind: "organ",
    selectable: "mesh-node",
    location:
      "Right upper quadrant, occupying the right hypochondrium and extending across the epigastrium.",
    morphology:
      "Wedge-shaped organ with a larger right and smaller left lobe, divided functionally into eight Couinaud segments by the hepatic veins and portal pedicles.",
    relations:
      "Lies under the diaphragm; related to the gallbladder, stomach, duodenum, right kidney and inferior vena cava.",
    attachments:
      "Falciform ligament with ligamentum teres, ligamentum venosum and the bare area; the lesser omentum runs to the stomach.",
    bloodSupply:
      "Dual supply: portal vein (~75% of flow, ~50% of oxygen) and hepatic artery proper (~25% of flow).",
    nerveSupply:
      "Hepatic plexus — sympathetic T7–T10 via the coeliac plexus plus parasympathetic vagal fibres.",
    function:
      "Metabolic hub: gluconeogenesis, glycogen storage, plasma protein and bile synthesis, detoxification and urea formation.",
    clinical:
      "Cirrhosis with portal hypertension (ascites, varices, splenomegaly), hepatocellular carcinoma, hepatic abscess and trauma.",
    exam:
      "Surface anatomy: the liver dullness starts in the 5th right intercostal space in the midclavicular line and moves down with inspiration; Courvoisier's law applies to a palpable gallbladder.",
    highYield:
      "Couinaud segments are numbered clockwise from the caudate lobe; segment I is the caudate and the main portal fissure divides right from left.",
    relatedTopics: ["anatomy-liver", "med-liver", "surg-psc"],
  },
  {
    id: "gallbladder",
    label: "Gallbladder & bile ducts",
    short: "Gallbladder",
    aliases: ["gall bladder", "biliary tree", "cystic duct", "CBD"],
    parent: "liver",
    region: "Abdomen",
    kind: "organ",
    selectable: "mesh-node",
    location:
      "On the visceral surface of the liver in the gallbladder fossa, between the right and quadrate lobes.",
    morphology:
      "Piriform sac with fundus, body and neck; the neck continues as the cystic duct, which joins the common hepatic duct to form the common bile duct.",
    relations:
      "Hartmann's pouch sits at the neck and can obstruct the cystic duct; the infundibulum may press on the CBD (Mirizzi syndrome).",
    bloodSupply:
      "Cystic artery, usually from the right hepatic artery; venous drainage into the hepatic portal system.",
    nerveSupply: "Coeliac plexus (sympathetic T7–T10) and vagal parasympathetic fibres.",
    function: "Stores and concentrates bile and ejects it in response to cholecystokinin.",
    clinical:
      "Acute and chronic cholecystitis, biliary colic, choledocholithiasis, ascending cholangitis (Charcot's triad, Reynolds' pentad) and mucocele.",
    exam:
      "Calot's triangle is bounded by the cystic duct, common hepatic duct and the inferior surface of the liver, and contains the cystic artery.",
    highYield:
      "A stone impacted in the cystic duct causes a mucocele; in Hartmann's pouch it can compress the CBD and produce Mirizzi syndrome.",
    relatedTopics: ["anatomy-liver", "surg-psc"],
  },
  {
    id: "kidney_l",
    label: "Kidney (left)",
    short: "Left kidney",
    aliases: ["left kidney", "ren", "renal", "L kidney"],
    region: "Abdomen",
    kind: "organ",
    selectable: "mesh-node",
    location:
      "Retroperitoneal in the left lumbar region, roughly T12–L3, with its upper pole at the 11th rib.",
    morphology:
      "Bean-shaped organ with an outer cortex and inner medulla of pyramids draining into minor and major calyces, then the renal pelvis.",
    relations:
      "Related to the suprarenal gland, spleen, pancreas, descending colon, jejunum and the psoas major.",
    bloodSupply:
      "Left renal artery from the aorta at L1–L2; venous drainage by the left renal vein, which crosses anterior to the aorta.",
    nerveSupply: "Renal plexus — sympathetic T10–L1 and vagal parasympathetic fibres.",
    function:
      "Filters plasma into urine (~125 mL/min GFR), regulates fluid, electrolyte and acid–base balance, and secretes renin and erythropoietin.",
    clinical:
      "Hydronephrosis, renal colic, pyelonephritis, renal cell carcinoma and renovascular hypertension.",
    exam:
      "At the hilum the renal vein lies anterior to the renal artery, which lies anterior to the renal pelvis (VAP); the left kidney sits slightly higher than the right.",
    highYield:
      "The left renal vein receives the left gonadal, left suprarenal and left inferior phrenic veins before crossing the aorta — the reason the left gonadal vein drains to the renal vein, not the IVC.",
    relatedTopics: ["anatomy-kidney", "physiology-renal", "path-kidney", "med-aki"],
  },
  {
    id: "kidney_r",
    label: "Kidney (right)",
    short: "Right kidney",
    aliases: ["right kidney", "ren", "renal", "R kidney"],
    region: "Abdomen",
    kind: "organ",
    selectable: "mesh-node",
    location:
      "Retroperitoneal in the right lumbar region, roughly T12–L3, sitting about 1–2 cm lower than the left because of the liver.",
    morphology:
      "Bean-shaped with cortex, medullary pyramids, calyces and renal pelvis, as on the left.",
    relations:
      "Related to the suprarenal gland, liver, duodenum, ascending colon and psoas major; the hilum faces the IVC.",
    bloodSupply:
      "Right renal artery from the aorta; the short right renal vein drains directly into the inferior vena cava.",
    nerveSupply: "Renal plexus — sympathetic T10–L1 and vagal parasympathetic fibres.",
    function: "As for the left kidney: filtration, homeostasis and endocrine secretion.",
    clinical:
      "Right renal colic can mimic appendicitis or cholecystitis; a right-sided mass may be mistaken for a hepatic swelling.",
    exam:
      "The right kidney's hilum is related anteriorly to the second part of the duodenum, and the right suprarenal gland lies directly between the kidney and the IVC.",
    highYield:
      "Because the right renal vein is short, it is the easier side for a living-donor nephrectomy; the right kidney is also the one that descends into the pelvis in a pelvic kidney.",
    relatedTopics: ["anatomy-kidney", "physiology-renal", "path-kidney", "med-ckd"],
  },
  {
    id: "ureter_l",
    label: "Ureter (left)",
    short: "Left ureter",
    aliases: ["left ureter", "ureteric", "UVJ"],
    parent: "kidney_l",
    region: "Abdomen / pelvis",
    kind: "organ",
    selectable: "mesh-node",
    location:
      "Retroperitoneal, running from the left renal pelvis at L2 to the left ureteric orifice of the bladder.",
    morphology:
      "Muscular tube 25–30 cm long with a narrow lumen and three normal constrictions: pelvi-ureteric junction, where it crosses the pelvic brim, and the vesico-ureteric junction.",
    relations:
      "Crossed anteriorly by the left gonadal vessels and, in the pelvis, by the left uterine artery (female) or ductus deferens (male) — 'water under the bridge'.",
    bloodSupply:
      "Segmental supply from the renal, gonadal, common iliac, internal iliac and vesical arteries.",
    nerveSupply: "Sympathetic T11–L2 and parasympathetic S2–S4; pain is referred to the loin and groin.",
    function: "Propels urine to the bladder by peristalsis; the UVJ has a valve-like oblique course.",
    clinical:
      "Renal colic from stone impaction at a constriction, hydroureter, ureteric injury during pelvic surgery and vesico-ureteric reflux.",
    exam:
      "The three constrictions are the sites where stones lodge; the ureter is the structure at risk in a hysterectomy at the level of the uterine artery.",
    highYield:
      "Loin-to-groin pain that radiates to the labium/scrotum is ureteric; the ureter crosses the pelvic brim at the bifurcation of the common iliac artery.",
    relatedTopics: ["anatomy-kidney", "physiology-renal", "med-aki"],
  },
  {
    id: "ureter_r",
    label: "Ureter (right)",
    short: "Right ureter",
    aliases: ["right ureter", "ureteric", "UVJ"],
    parent: "kidney_r",
    region: "Abdomen / pelvis",
    kind: "organ",
    selectable: "mesh-node",
    location:
      "Retroperitoneal, from the right renal pelvis at L2 down to the right ureteric orifice.",
    morphology:
      "25–30 cm muscular tube with the same three constrictions as the left ureter.",
    relations:
      "Crosses the pelvic brim at the bifurcation of the right common iliac artery and passes anterior to the internal iliac artery.",
    bloodSupply: "Renal, gonadal, common iliac, internal iliac and vesical branches.",
    nerveSupply: "Sympathetic T11–L2 and parasympathetic S2–S4.",
    function: "Transports urine by peristalsis; the oblique UVJ prevents reflux.",
    clinical:
      "Stone disease, obstruction with hydronephrosis, and iatrogenic injury during colorectal or gynaecological surgery.",
    exam:
      "Ureteric colic is the classic 'loin to groin' pain; the ureter is retroperitoneal throughout and lies on the psoas major.",
    highYield:
      "The right ureter is related to the ascending colon and caecum and can be involved in Crohn's disease or appendicitis.",
    relatedTopics: ["anatomy-kidney", "physiology-renal", "med-aki"],
  },
  {
    id: "adrenal_l",
    label: "Adrenal gland (left)",
    short: "Left adrenal",
    aliases: ["suprarenal", "left adrenal", "adrenal cortex", "adrenal medulla"],
    region: "Abdomen",
    kind: "gland",
    selectable: "mesh-node",
    location:
      "Retroperitoneal, sitting on the upper pole of the left kidney at about T11–T12.",
    morphology:
      "Crescent-shaped gland with a cortex (zona glomerulosa, fasciculata, reticularis) and a medulla of chromaffin cells.",
    relations:
      "Related to the left kidney, pancreas, stomach and spleen; the left adrenal vein drains into the left renal vein.",
    bloodSupply:
      "Superior suprarenal (inferior phrenic), middle suprarenal (aorta) and inferior suprarenal (renal) arteries.",
    nerveSupply:
      "Cortical secretion is controlled by ACTH; the medulla is supplied by preganglionic sympathetic fibres (splanchnic nerve) — it is a modified ganglion.",
    function:
      "Cortex secretes cortisol, aldosterone and androgens; medulla secretes adrenaline and noradrenaline.",
    clinical:
      "Cushing's syndrome, Conn's syndrome, congenital adrenal hyperplasia, Addison's disease and phaeochromocytoma.",
    exam:
      "The left adrenal vein drains to the left renal vein while the right drains directly to the IVC — a classic asymmetry MCQ.",
    highYield:
      "The adrenal medulla is a post-ganglionic sympathetic neurone without an axon; phaeochromocytoma classically causes episodic headache, sweating and palpitations with labile hypertension.",
    relatedTopics: ["anatomy-kidney", "physiology-endocrine", "med-ckd"],
  },
  {
    id: "adrenal_r",
    label: "Adrenal gland (right)",
    short: "Right adrenal",
    aliases: ["suprarenal", "right adrenal", "adrenal cortex", "adrenal medulla"],
    region: "Abdomen",
    kind: "gland",
    selectable: "mesh-node",
    location:
      "Retroperitoneal, on the upper pole of the right kidney, tucked between the kidney, liver and inferior vena cava.",
    morphology:
      "Pyramidal gland with the same cortical zones and medulla as the left.",
    relations:
      "Lies immediately posterior to the inferior vena cava and bare area of the liver — surgically difficult to reach.",
    bloodSupply:
      "Superior, middle and inferior suprarenal arteries; the right suprarenal vein is very short and drains straight into the IVC.",
    nerveSupply: "ACTH-driven cortex; preganglionic sympathetic supply to the medulla.",
    function: "Cortisol, aldosterone, androgen, adrenaline and noradrenaline secretion.",
    clinical:
      "Right-sided adrenal masses may invade or compress the IVC; adrenal incidentalomas are common on CT.",
    exam:
      "The right suprarenal gland is the structure most likely to be injured during a right adrenalectomy because of the short adrenal vein.",
    highYield:
      "Bilateral adrenal haemorrhage is a recognised cause of acute adrenal insufficiency in meningococcal sepsis (Waterhouse–Friderichsen syndrome).",
    relatedTopics: ["anatomy-kidney", "physiology-endocrine", "med-ckd"],
  },
  {
    id: "eye_l",
    label: "Eye (left)",
    short: "Left eye",
    aliases: ["left eye", "globe", "ocular", "orbit"],
    region: "Head & neck",
    kind: "organ",
    selectable: "mesh-node",
    location: "Within the left bony orbit, protected by the orbital margins and eyelids.",
    morphology:
      "Three coats: fibrous (sclera and cornea), vascular (choroid, ciliary body, iris) and neural (retina); the lens sits behind the iris.",
    relations:
      "Surrounded by orbital fat, extraocular muscles, lacrimal gland and the optic nerve posteriorly.",
    bloodSupply:
      "Ophthalmic artery (branch of the internal carotid); venous drainage via superior and inferior ophthalmic veins to the cavernous sinus.",
    nerveSupply:
      "Optic nerve (special sensory), CN III, IV and VI (extraocular muscles), ophthalmic division of V (cornea) and sympathetic fibres to the dilator pupillae.",
    function: "Focuses light on the retina, where photoreceptors transduce it into the optic nerve signal.",
    clinical:
      "Cataract, glaucoma, retinal detachment, uveitis, proptosis and papilloedema.",
    exam:
      "Know the layers, the contents of the optic canal (CN II and ophthalmic artery) and the actions of the six extraocular muscles.",
    highYield:
      "The ciliary ganglion supplies the sphincter pupillae and ciliary muscle via short ciliary nerves; a lesion gives a fixed, dilated pupil.",
    relatedTopics: ["anatomy-eye", "ophthal-retina", "ophthal-glaucoma"],
  },
  {
    id: "eye_r",
    label: "Eye (right)",
    short: "Right eye",
    aliases: ["right eye", "globe", "ocular", "orbit"],
    region: "Head & neck",
    kind: "organ",
    selectable: "mesh-node",
    location: "Within the right bony orbit.",
    morphology:
      "Same three coats and refractive media as the left eye; the optic disc lies nasal to the macula.",
    relations:
      "Optic nerve exits through the optic canal; the ophthalmic artery runs inferolateral to it.",
    bloodSupply:
      "Ophthalmic artery; the central retinal artery is an end artery supplying the inner retina.",
    nerveSupply:
      "Optic nerve, CN III/IV/VI, ophthalmic division of V and sympathetic fibres.",
    function: "Phototransduction and the afferent limb of the pupillary light reflex.",
    clinical:
      "Central retinal artery occlusion causes sudden painless monocular blindness with a cherry-red spot.",
    exam:
      "The afferent limb of the light reflex is the optic nerve; the efferent limb runs in CN III via the ciliary ganglion.",
    highYield:
      "The macula is supplied by the choroidal circulation, which is why it survives in central retinal artery occlusion and appears cherry-red.",
    relatedTopics: ["anatomy-eye", "ophthal-retina"],
  },
  {
    id: "lung_l",
    label: "Lung (left)",
    short: "Left lung",
    aliases: ["left lung", "pulmonary", "lingula", "cardiac notch"],
    region: "Thorax",
    kind: "organ",
    selectable: "mesh-node",
    location: "Left thoracic cavity, surrounded by pleura and separated from the heart by the mediastinum.",
    morphology:
      "Two lobes (upper and lower) separated by an oblique fissure, with a cardiac notch and the lingula on the upper lobe.",
    relations:
      "Related medially to the aortic arch, descending aorta, left ventricle and oesophagus; the left hilum lies below the aortic arch.",
    bloodSupply:
      "Pulmonary artery for gas exchange; bronchial arteries from the descending aorta supply the conducting airways.",
    nerveSupply:
      "Pulmonary plexus — vagal parasympathetic (bronchoconstriction, secretion) and sympathetic (bronchodilatation).",
    function: "Ventilation and gas exchange across the alveolar–capillary membrane.",
    clinical:
      "Pneumonia, pleural effusion, pneumothorax, lung abscess and bronchogenic carcinoma.",
    exam:
      "In the left hilum the pulmonary artery is superior to the bronchus; the left lung has two lobes and the lingula is its analogue of the right middle lobe.",
    highYield:
      "Aspiration is more common into the right lung, but a left-sided thoracocentesis must stay below the 9th rib posteriorly to avoid the spleen and diaphragm.",
    relatedTopics: ["anatomy-lung", "physiology-respiratory"],
  },
  {
    id: "lung_r",
    label: "Lung (right)",
    short: "Right lung",
    aliases: ["right lung", "pulmonary", "middle lobe"],
    region: "Thorax",
    kind: "organ",
    selectable: "mesh-node",
    location: "Right thoracic cavity, behind the right hemidiaphragm and lateral to the mediastinum.",
    morphology:
      "Three lobes (upper, middle, lower) with oblique and horizontal fissures; the right lung is shorter but wider than the left.",
    relations:
      "Related medially to the azygos vein, oesophagus, right atrium and IVC; the right hilum lies behind the superior vena cava.",
    bloodSupply:
      "Pulmonary and bronchial circulations, as on the left.",
    nerveSupply: "Pulmonary plexus — vagal and sympathetic fibres.",
    function: "Ventilation and gas exchange.",
    clinical:
      "Right middle lobe syndrome, lobar pneumonia, empyema and metastatic disease.",
    exam:
      "In the right hilum the bronchus is superior to the pulmonary artery ('ePar' on the right); the horizontal fissure runs from the midaxillary line to the 4th costal cartilage.",
    highYield:
      "The right main bronchus is wider, shorter and more vertical, so inhaled foreign bodies and aspirated material lodge on the right.",
    relatedTopics: ["anatomy-lung", "physiology-respiratory"],
  },
  {
    id: "trachea",
    label: "Trachea",
    short: "Trachea",
    aliases: ["windpipe", "carina", "tracheal rings"],
    region: "Thorax / neck",
    kind: "organ",
    selectable: "mesh-node",
    location:
      "Midline from the lower border of the cricoid cartilage (C6) to the carina at the level of the sternal angle (T4–T5).",
    morphology:
      "16–20 incomplete hyaline cartilage rings, deficient posteriorly where the trachealis muscle completes the tube.",
    relations:
      "The thyroid isthmus crosses anteriorly over rings 2–4; the oesophagus lies posteriorly; the arch of the aorta and left brachiocephalic vein cross anteriorly.",
    bloodSupply:
      "Inferior thyroid arteries and bronchial arteries; venous drainage to the inferior thyroid and azygos systems.",
    nerveSupply:
      "Vagal parasympathetic supply to glands and smooth muscle; sympathetic fibres from the cervical chain.",
    function: "Conducts air to the bronchi, warms and humidifies it, and clears particulate matter.",
    clinical:
      "Tracheal stenosis, tracheomalacia, foreign-body aspiration and tracheo-oesophageal fistula; tracheostomy is placed below the 2nd–3rd rings.",
    exam:
      "The carina is at the level of the sternal angle; the trachea deviates towards a collapsed lung or away from a tension pneumothorax.",
    highYield:
      "The posterior membranous wall contains no cartilage — an endotracheal tube cuff can ulcerate it and cause a tracheo-oesophageal fistula.",
    relatedTopics: ["anatomy-lung", "anaes-intro", "anaes-regional"],
  },
  {
    id: "bronchi",
    label: "Bronchi",
    short: "Bronchi",
    aliases: ["bronchus", "main bronchus", "bronchial tree"],
    parent: "trachea",
    region: "Thorax",
    kind: "organ",
    selectable: "mesh-node",
    location: "Within the mediastinum and lung hila, dividing from the carina.",
    morphology:
      "Right main bronchus is wider, shorter and more vertical; left is longer and more horizontal; each divides into lobar and then segmental bronchi.",
    relations:
      "The right bronchus lies inferior to the azygos vein; the left passes under the aortic arch, anterior to the oesophagus.",
    bloodSupply: "Bronchial arteries from the descending aorta; pulmonary plexus innervation.",
    nerveSupply: "Vagal parasympathetic (bronchoconstriction) and sympathetic (bronchodilatation).",
    function: "Distributes air to the bronchopulmonary segments.",
    clinical:
      "Asthma, bronchiectasis, bronchial carcinoid and foreign-body aspiration.",
    exam:
      "The right main bronchus is the classic site of aspiration and of an inhaled peanut; the left main bronchus is crossed by the aortic arch.",
    highYield:
      "Each bronchopulmonary segment has its own segmental bronchus and artery — the basis of segmental resection.",
    relatedTopics: ["anatomy-lung", "physiology-respiratory"],
  },
  {
    id: "pelvis",
    label: "Pelvis & sacrum",
    short: "Pelvis",
    aliases: ["bony pelvis", "sacrum", "hip bone", "pelvic girdle"],
    region: "Pelvis",
    kind: "bone",
    selectable: "mesh-node",
    location: "Between the lumbar spine and the lower limbs, formed by the two hip bones, sacrum and coccyx.",
    morphology:
      "A bony ring with a greater and lesser pelvis, separated by the pelvic inlet; the sacroiliac joints and pubic symphysis complete it.",
    relations:
      "The pelvic cavity contains the bladder, rectum and reproductive organs, and is closed below by the pelvic floor.",
    attachments:
      "Gluteal muscles, iliacus, psoas major, piriformis, levator ani and the sacrotuberous/sacrospinous ligaments.",
    function: "Transmits body weight from the spine to the femora and protects the pelvic viscera.",
    clinical:
      "Pelvic ring fractures with major haemorrhage, sacroiliac disruption and obstetric cephalopelvic disproportion.",
    exam:
      "The obstetric conjugate (sacral promontory to upper border of symphysis) is the narrowest AP diameter, normally ~11 cm; the true conjugate is ~10.5 cm.",
    highYield:
      "A stable pelvic fracture may still bleed massively from the presacral venous plexus — examine for instability and shock.",
    relatedTopics: ["anatomy-perineum", "ortho-hip", "obgyn-labour"],
  },
  {
    id: "pelvic_floor",
    label: "Pelvic floor",
    short: "Pelvic floor",
    aliases: ["levator ani", "coccygeus", "perineal body", "pelvic diaphragm"],
    region: "Pelvis",
    kind: "muscle",
    selectable: "mesh-node",
    location: "Funnel-shaped muscular sheet closing the lesser pelvis below.",
    morphology:
      "Levator ani (pubococcygeus, puborectalis, iliococcygeus) with coccygeus; the perineal membrane and deep perineal muscles lie below.",
    relations:
      "The urethra, vagina and anorectum pass through it; the perineal body is its central tendinous knot.",
    attachments:
      "From the pubis and obturator fascia to the coccyx and anococcygeal raphe.",
    bloodSupply: "Inferior vesical, middle rectal and pudendal branches.",
    nerveSupply:
      "Nerve to levator ani (S3–S4) and the pudendal nerve (S2–S4) for the external sphincters.",
    function:
      "Supports the pelvic viscera, maintains continence and resists rises in intra-abdominal pressure.",
    clinical:
      "Pelvic organ prolapse, stress incontinence, obstetric perineal tears and pelvic floor dysfunction.",
    exam:
      "Puborectalis forms a U-sling around the anorectal junction and maintains the anorectal angle (~90°).",
    highYield:
      "The pudendal nerve is the main nerve of the perineum; it passes between the sacrospinous and sacrotuberous ligaments (Alcock's canal).",
    relatedTopics: ["anatomy-perineum", "obgyn-labour", "obgyn-pph"],
  },
  {
    id: "bladder",
    label: "Urinary bladder",
    short: "Bladder",
    aliases: ["vesica", "detrusor", "trigone"],
    region: "Pelvis",
    kind: "organ",
    selectable: "mesh-node",
    location:
      "In the lesser pelvis behind the pubic symphysis; rises into the abdomen when full.",
    morphology:
      "Muscular reservoir of detrusor smooth muscle with a smooth trigone bounded by the two ureteric orifices and the internal urethral orifice.",
    relations:
      "Anterior to the rectum in the male (with seminal vesicles and prostate below) and anterior to the vagina in the female; superiorly covered by peritoneum.",
    bloodSupply:
      "Superior and inferior vesical arteries (from the internal iliac); venous drainage to the vesical plexus.",
    nerveSupply:
      "Parasympathetic S2–S4 via pelvic splanchnic nerves (detrusor contraction); sympathetic T11–L2 (relaxation and internal sphincter); pudendal nerve to the external sphincter.",
    function: "Stores urine at low pressure and empties voluntarily.",
    clinical:
      "Acute retention, neurogenic bladder, cystitis and bladder carcinoma (usually transitional cell).",
    exam:
      "The trigone is the only part of the bladder firmly fixed to the underlying tissue; the internal urethral sphincter is under involuntary control.",
    highYield:
      "A full bladder is a suprapubic, not a pelvic, organ — which is why it is at risk during suprapubic catheterisation and Caesarean section.",
    relatedTopics: ["anatomy-perineum", "physiology-renal", "med-aki"],
  },
  {
    id: "reproductive",
    label: "Male reproductive organs",
    short: "Reproductive",
    aliases: ["testis", "epididymis", "vas deferens", "prostate", "seminal vesicle"],
    region: "Pelvis / perineum",
    kind: "organ",
    selectable: "mesh-node",
    location:
      "Testes in the scrotum, with ductus deferens and vessels running through the inguinal canal to the prostate and urethra.",
    morphology:
      "Paired testes and epididymides, ductus deferens, seminal vesicles, prostate and bulbo-urethral glands.",
    relations:
      "The prostate lies below the bladder and surrounds the prostatic urethra; the seminal vesicles lie behind the bladder.",
    bloodSupply:
      "Testicular artery from the abdominal aorta; prostatic and vesical branches from the internal iliac.",
    nerveSupply:
      "Sympathetic T10–L1 (emission) and parasympathetic S2–S4 (erection and secretion); pudendal nerve for perineal sensation.",
    function: "Spermatogenesis, sperm maturation and transport, and production of seminal fluid.",
    clinical:
      "Testicular torsion, epididymo-orchitis, varicocele, benign prostatic hyperplasia and prostate carcinoma.",
    exam:
      "The testis drains to para-aortic nodes while the scrotal skin drains to superficial inguinal nodes; the prostate's posterior lobe is the common site of carcinoma.",
    highYield:
      "Testicular lymphatic drainage follows the testicular artery to the para-aortic nodes at L2 — not the inguinal nodes.",
    relatedTopics: ["anatomy-perineum", "surg-hernia"],
  },
  {
    id: "heart",
    label: "Heart",
    short: "Heart",
    aliases: ["cor", "cardiac", "atrium", "ventricle"],
    region: "Thorax",
    kind: "organ",
    selectable: "mesh-node",
    location:
      "In the middle mediastinum, two-thirds left of the midline, behind the sternum and between the lungs.",
    morphology:
      "Four chambers: right atrium and ventricle (pulmonary circuit), left atrium and ventricle (systemic circuit), with four valves.",
    relations:
      "Anteriorly the right ventricle lies behind the sternum; posteriorly the left atrium lies in front of the oesophagus.",
    bloodSupply:
      "Right and left coronary arteries from the aortic sinuses; venous drainage to the coronary sinus.",
    nerveSupply:
      "Cardiac plexus — vagal parasympathetic (bradycardia, AV block) and sympathetic T1–T5 (tachycardia, contractility).",
    function: "Generates the pressure that drives the pulmonary and systemic circulations.",
    clinical:
      "Myocardial infarction, valvular stenosis/regurgitation, heart failure, pericarditis and arrhythmias.",
    exam:
      "Auscultation: mitral at the 5th intercostal space in the midclavicular line, tricuspid at the lower left sternal edge, pulmonary and aortic at the upper left/right sternal edges.",
    highYield:
      "The right coronary artery supplies the SA node in ~60% of people and the AV node in ~80%; occlusion therefore causes bradyarrhythmias.",
    relatedTopics: ["anatomy-heart", "physiology-cardiac-cycle", "med-cad"],
  },
  {
    id: "coronary_arteries",
    label: "Coronary arteries",
    short: "Coronaries",
    aliases: ["LCA", "RCA", "LAD", "circumflex", "coronary"],
    parent: "heart",
    region: "Thorax",
    kind: "vessel",
    selectable: "mesh-node",
    location:
      "On the epicardial surface, arising from the left and right aortic sinuses just above the aortic valve.",
    morphology:
      "Left main trunk divides into left anterior descending and circumflex; the right coronary artery runs in the right atrioventricular groove.",
    relations:
      "The LAD lies in the anterior interventricular groove; the circumflex in the left AV groove; the RCA gives the posterior descending artery in a right-dominant circulation (~85%).",
    bloodSupply: "They are the blood supply — no vasa vasorum equivalent for the myocardium beyond them.",
    nerveSupply: "Sympathetic and vagal fibres accompany the coronary plexuses and cause vasomotion.",
    function: "Supply oxygen and substrate to the myocardium, which extracts ~70% of delivered oxygen at rest.",
    clinical:
      "Atherosclerosis, stable angina, acute coronary syndrome, coronary spasm and coronary anomalies.",
    exam:
      "LAD occlusion affects the anterior wall and septum; RCA occlusion affects the inferior wall and right ventricle; circumflex affects the lateral wall.",
    highYield:
      "The LAD is the 'widow-maker'; a proximal occlusion causes a large anterior MI with a poor prognosis.",
    relatedTopics: ["anatomy-heart", "med-cad", "physiology-cardiac-cycle"],
  },
  {
    id: "spine_thoracic",
    label: "Thoracic spine",
    short: "Thoracic spine",
    aliases: ["T-spine", "thoracic vertebrae", "kyphosis"],
    parent: "skull",
    region: "Thorax",
    kind: "bone",
    selectable: "mesh-node",
    location: "From T1 to T12, between the cervical and lumbar spine.",
    morphology:
      "Twelve heart-shaped vertebrae with costal facets and long, overlapping spinous processes; shipped here as one unsegmented mesh.",
    relations:
      "Each vertebra articulates with a rib; the spinal canal contains the cord, which ends at L1–L2.",
    attachments:
      "Ribs at the costovertebral joints, erector spinae and the ligaments of the vertebral column.",
    function: "Supports the thorax, protects the cord and permits limited rotation and flexion.",
    clinical:
      "Osteoporotic compression fracture, burst fracture, tuberculosis (Pott's disease) and metastatic disease.",
    exam:
      "The thoracolumbar junction (T11–L2) is the commonest site of fracture because the stiff thoracic spine meets the mobile lumbar spine.",
    highYield:
      "In this atlas the thoracic vertebrae are a single mesh, so individual levels are not separately selectable here — use the dedicated vertebral-column lab for per-vertebra selection.",
    relatedTopics: ["anatomy-vertebral-column", "ortho-thoracolumbar", "ortho-spine"],
  },
  {
    id: "spine_lumbar",
    label: "Lumbar spine",
    short: "Lumbar spine",
    aliases: ["L-spine", "lumbar vertebrae", "lordosis"],
    parent: "spine_thoracic",
    region: "Abdomen",
    kind: "bone",
    selectable: "mesh-node",
    location: "From L1 to L5, between the thoracic spine and the sacrum.",
    morphology:
      "Five large kidney-shaped vertebral bodies with sagittal spinous processes; shipped here as one unsegmented mesh.",
    relations:
      "The lumbar cistern (below L1–L2) contains the cauda equina and is the target for lumbar puncture.",
    attachments:
      "Psoas major, quadratus lumborum, iliolumbar ligaments and the thoracolumbar fascia.",
    function: "Carries the axial load and allows flexion, extension and lateral flexion.",
    clinical:
      "Disc prolapse (commonest L4–L5 and L5–S1), spondylolisthesis, canal stenosis and lumbar fracture.",
    exam:
      "Lumbar puncture is performed at L3–L4 or L4–L5 to avoid the cord; the conus medullaris ends at L1–L2 in adults.",
    highYield:
      "A far-lateral disc herniation at L4–L5 compresses the exiting L4 root, whereas a paracentral herniation compresses the traversing L5 root.",
    relatedTopics: ["anatomy-vertebral-column", "ortho-spine", "anaes-regional"],
  },
  {
    id: "spinal_cord",
    label: "Spinal cord",
    short: "Cord",
    aliases: ["medulla spinalis", "cord", "conus medullaris", "cauda equina"],
    parent: "brainstem",
    region: "Vertebral canal",
    kind: "nerve",
    selectable: "mesh-node",
    location:
      "Within the vertebral canal from the foramen magnum to the conus medullaris at L1–L2.",
    morphology:
      "Cylindrical cord with cervical and lumbar enlargements, a central H-shaped grey matter and ascending/descending white matter tracts.",
    relations:
      "Invested by the meninges; the cauda equina continues below the conus within the lumbar cistern.",
    bloodSupply:
      "Anterior spinal artery (from the vertebral arteries) and paired posterior spinal arteries, reinforced by radicular arteries including the artery of Adamkiewicz.",
    nerveSupply: "It is the nerve — 31 pairs of spinal nerves emerge from it.",
    function:
      "Conducts motor, sensory and autonomic traffic and organises reflex arcs.",
    clinical:
      "Transection (spinal shock, then spasticity), central cord syndrome, anterior cord syndrome, Brown–Séquard and syringomyelia.",
    exam:
      "The cord ends at L1–L2; a lumbar puncture below that level avoids it. The anterior spinal artery supplies the anterior two-thirds.",
    highYield:
      "The artery of Adamkiewicz (usually T9–L2, left side) supplies the lower cord; its injury during aortic surgery causes anterior spinal artery syndrome.",
    relatedTopics: ["anatomy-vertebral-column", "ortho-spine", "med-neuro"],
  },
  {
    id: "aorta",
    label: "Aorta",
    short: "Aorta",
    aliases: ["thoracic aorta", "abdominal aorta", "aortic arch"],
    region: "Thorax / abdomen",
    kind: "vessel",
    selectable: "mesh-node",
    location:
      "From the left ventricle, arching over the left main bronchus, then descending through the thorax and abdomen to L4.",
    morphology:
      "Ascending aorta, arch with three great vessels, descending thoracic aorta and abdominal aorta, dividing at L4 into the common iliacs.",
    relations:
      "The arch is related to the trachea, oesophagus, left recurrent laryngeal nerve and left pulmonary artery.",
    bloodSupply: "It is the systemic arterial conduit; its wall is supplied by vasa vasorum.",
    nerveSupply: "Sympathetic and vagal fibres; baroreceptors in the arch (X) and chemoreceptors in the bodies.",
    function: "Delivers oxygenated blood to the systemic circulation and buffers pulsatile flow (Windkessel effect).",
    clinical:
      "Atherosclerosis, aneurysm (thoracic and abdominal), dissection, coarctation and traumatic transection.",
    exam:
      "The aortic arch gives the brachiocephalic trunk, left common carotid and left subclavian; the abdominal aorta bifurcates at L4.",
    highYield:
      "A traumatic aortic rupture classically occurs at the aortic isthmus, just distal to the left subclavian artery.",
    relatedTopics: ["anatomy-heart", "med-cad", "peds-tof"],
  },
  {
    id: "brain",
    label: "Brain",
    short: "Brain",
    aliases: ["cerebrum", "cerebral hemispheres", "encephalon"],
    region: "Head & neck",
    kind: "organ",
    selectable: "mesh-node",
    location: "Within the cranial cavity, covered by the meninges and CSF.",
    morphology:
      "Two cerebral hemispheres with four lobes each (frontal, parietal, temporal, occipital), connected by the corpus callosum, with a cortex of gyri and sulci.",
    relations:
      "Related to the skull, meninges, ventricular system and cranial nerves; the brainstem continues into the spinal cord.",
    bloodSupply:
      "Internal carotid and vertebral arteries via the circle of Willis; venous drainage to dural sinuses.",
    nerveSupply: "It is the central nervous system; 12 pairs of cranial nerves emerge from the brain and brainstem.",
    function: "Cognition, sensation, voluntary movement, language and homeostasis.",
    clinical:
      "Stroke, tumour, trauma, epilepsy, raised intracranial pressure and neurodegenerative disease.",
    exam:
      "Know the lobes, the homunculus, the circle of Willis and the territories of the ACA, MCA and PCA.",
    highYield:
      "The MCA is the commonest site of stroke and supplies the motor and sensory cortex for the face and arm, plus Broca's and Wernicke's areas in the dominant hemisphere.",
    relatedTopics: ["med-neuro", "psych-psychopathology"],
  },
  {
    id: "cerebellum",
    label: "Cerebellum",
    short: "Cerebellum",
    aliases: ["cerebellar hemisphere", "vermis"],
    region: "Head & neck",
    kind: "organ",
    selectable: "mesh-node",
    location: "Posterior cranial fossa, behind the brainstem and below the tentorium cerebelli.",
    morphology:
      "Two hemispheres and a vermis, with a folded cortex of folia and four pairs of deep nuclei.",
    relations:
      "Connected to the brainstem by the superior, middle and inferior cerebellar peduncles.",
    bloodSupply:
      "Superior cerebellar (SCA), anterior inferior cerebellar (AICA) and posterior inferior cerebellar (PICA) arteries.",
    nerveSupply: "Afferents from the cortex, vestibular system and spinocerebellar tracts; efferents via the deep nuclei.",
    function:
      "Coordinates movement, maintains balance and posture, and tunes motor learning.",
    clinical:
      "Ataxia, intention tremor, dysdiadochokinesia, nystagmus and dysarthria; cerebellar tumours cause raised ICP.",
    exam:
      "Midline lesions cause truncal ataxia; hemispheric lesions cause ipsilateral limb ataxia.",
    highYield:
      "Cerebellar signs are ipsilateral — a key localising rule that distinguishes them from cerebral lesions.",
    relatedTopics: ["med-neuro"],
  },
  {
    id: "brainstem",
    label: "Brainstem",
    short: "Brainstem",
    aliases: ["midbrain", "pons", "medulla", "mesencephalon"],
    region: "Head & neck",
    kind: "organ",
    selectable: "mesh-node",
    location: "From the diencephalon down through the foramen magnum, where it becomes the spinal cord.",
    morphology:
      "Midbrain, pons and medulla, containing cranial nerve nuclei and long ascending and descending tracts.",
    relations:
      "Anterior to the cerebellum, pierced by the cerebral aqueduct and surrounded by the cisterna magna.",
    bloodSupply:
      "Basilar artery and its branches, vertebral arteries and the posterior cerebral arteries.",
    nerveSupply: "Nuclei of cranial nerves III–XII; the reticular activating system.",
    function:
      "Conducts traffic between brain and cord and houses vital respiratory and cardiovascular centres.",
    clinical:
      "Brainstem stroke (locked-in syndrome, Wallenberg syndrome), glioma and central herniation.",
    exam:
      "Know the cross-sectional levels: midbrain (III), pons (VII), medulla (XII); a medial medullary infarct causes contralateral hemiparesis with ipsilateral tongue deviation.",
    highYield:
      "The medulla contains the respiratory and cardiac centres — small lesions there can be rapidly fatal.",
    relatedTopics: ["med-neuro", "anaes-intro"],
  },
];

// ── Z-Anatomy segmented heart ────────────────────────────────
// 18 real nodes in /models/heart-zanatomy.glb. Every id below was verified
// against the GLB's node table by scripts/audit/topic-coverage.mjs.

const HEART_STRUCTURES: StructureEntry[] = [
  {
    id: "right-atrium",
    label: "Right atrium",
    aliases: ["RA", "right auricle", "sinus venarum"],
    region: "Thorax",
    kind: "organ",
    selectable: "mesh-node",
    location: "Right upper chamber, forming the right border of the heart.",
    morphology:
      "Thin-walled chamber with a smooth sinus venarum (SVC/IVC), a rough auricle with pectinate muscles, and the fossa ovalis on the interatrial septum.",
    relations:
      "Receives the superior and inferior venae cavae and the coronary sinus; the SA node sits at the junction of the SVC and right atrium.",
    bloodSupply: "Right coronary artery (nodal branch in ~60%).",
    nerveSupply: "Vagal and sympathetic fibres via the cardiac plexus.",
    function: "Collects systemic venous return and delivers it to the right ventricle.",
    clinical:
      "Right atrial enlargement (P pulmonale), atrial fibrillation, tricuspid stenosis and atrial septal defect.",
    exam:
      "The SA node is the pacemaker (60–100/min) and lies at the SVC–RA junction; the fossa ovalis is the remnant of the foramen ovale.",
    highYield:
      "The coronary sinus opens into the right atrium between the IVC and the tricuspid orifice — the target for a coronary sinus catheter.",
    relatedTopics: ["anatomy-heart", "physiology-cardiac-cycle"],
  },
  {
    id: "left-atrium",
    label: "Left atrium",
    aliases: ["LA", "left auricle"],
    region: "Thorax",
    kind: "organ",
    selectable: "mesh-node",
    location: "Most posterior chamber, immediately in front of the oesophagus.",
    morphology:
      "Thin-walled chamber with four pulmonary vein openings and an auricle; its appendage is the commonest site of atrial thrombus.",
    relations:
      "Related posteriorly to the oesophagus, descending aorta and thoracic vertebrae; enlarges towards the left atrium in mitral stenosis.",
    bloodSupply: "Circumflex artery branches.",
    nerveSupply: "Cardiac plexus (vagal and sympathetic).",
    function: "Receives oxygenated pulmonary venous blood and loads the left ventricle.",
    clinical:
      "Mitral stenosis with left atrial enlargement, atrial fibrillation and systemic embolism.",
    exam:
      "A 'double shadow' on a lateral chest radiograph and splaying of the carina indicate left atrial enlargement.",
    highYield:
      "Left atrial appendage thrombus is the main source of embolic stroke in non-valvular atrial fibrillation — the reason for anticoagulation.",
    relatedTopics: ["anatomy-heart", "physiology-cardiac-cycle", "med-cad"],
  },
  {
    id: "right-ventricle",
    label: "Right ventricle",
    aliases: ["RV", "pulmonary ventricle"],
    region: "Thorax",
    kind: "organ",
    selectable: "mesh-node",
    location: "Anterior chamber, lying immediately behind the sternum.",
    morphology:
      "Crescent-shaped chamber with coarse trabeculae carneae, a moderator band and a thin free wall.",
    relations:
      "Receives the tricuspid valve and ejects through the pulmonary valve into the pulmonary trunk.",
    bloodSupply: "Right coronary artery (acute marginal branches).",
    nerveSupply: "Sympathetic T1–T5 (inotropy) and vagal fibres.",
    function: "Pumps deoxygenated blood into the low-pressure pulmonary circulation.",
    clinical:
      "Right ventricular infarction (inferior MI), pulmonary hypertension with RV hypertrophy, arrhythmogenic right ventricular cardiomyopathy and RV outflow obstruction in TOF.",
    exam:
      "The moderator band (septomarginal trabecula) carries the right bundle branch and is a right-ventricular landmark.",
    highYield:
      "The right ventricle is a volume pump with a thin wall; it tolerates volume overload better than acute pressure overload.",
    relatedTopics: ["anatomy-heart", "physiology-cardiac-cycle", "peds-tof"],
  },
  {
    id: "left-ventricle",
    label: "Left ventricle",
    aliases: ["LV", "systemic ventricle"],
    region: "Thorax",
    kind: "organ",
    selectable: "mesh-node",
    location: "Left posterior chamber, forming the apex of the heart.",
    morphology:
      "Cone-shaped chamber with a thick wall (~1.5 cm), fine trabeculae and two papillary muscle groups.",
    relations:
      "Receives the mitral valve and ejects through the aortic valve; its anterior wall is supplied by the LAD.",
    bloodSupply: "LAD, circumflex and right coronary artery branches.",
    nerveSupply: "Cardiac plexus, predominantly sympathetic.",
    function: "Generates systemic pressure and cardiac output.",
    clinical:
      "Left ventricular hypertrophy, heart failure, aneurysm after anterior MI and hypertrophic cardiomyopathy.",
    exam:
      "LV wall thickness is ~1.5 cm versus ~0.5 cm for the RV; the apex is formed by the LV and beats in the 5th intercostal space.",
    highYield:
      "Ejection fraction is the fraction of end-diastolic volume ejected per beat (normal ≥55%); it is the key prognostic marker in heart failure.",
    relatedTopics: ["anatomy-heart", "physiology-cardiac-cycle", "med-cad"],
  },
  {
    id: "tricuspid-valve",
    label: "Tricuspid valve",
    aliases: ["TV", "right AV valve", "anterior/posterior/septal leaflets"],
    region: "Thorax",
    kind: "membrane",
    selectable: "mesh-node",
    location: "Between the right atrium and right ventricle.",
    morphology:
      "Three leaflets (anterior, posterior, septal) attached by chordae tendineae to the anterior and septal papillary muscles.",
    relations: "Auscultated at the lower left sternal edge (4th–5th intercostal space).",
    bloodSupply: "Right coronary artery branches, including the AV nodal artery.",
    nerveSupply: "Autonomic modulation of papillary muscle tone.",
    function: "Prevents backflow from the right ventricle into the right atrium during systole.",
    clinical:
      "Tricuspid regurgitation (functional in pulmonary hypertension), tricuspid stenosis (rheumatic), and carcinoid valve disease.",
    exam:
      "Tricuspid stenosis causes a mid-diastolic rumble with a presystolic accentuation, loudest at the lower left sternal edge and increased with inspiration.",
    highYield:
      "Cannulation for a right atrial line passes through the tricuspid valve; a carcinoid tumour classically causes tricuspid stenosis with pulmonary stenosis.",
    relatedTopics: ["anatomy-heart", "physiology-cardiac-cycle"],
  },
  {
    id: "mitral-valve",
    label: "Mitral valve",
    aliases: ["MV", "bicuspid valve", "left AV valve"],
    region: "Thorax",
    kind: "membrane",
    selectable: "mesh-node",
    location: "Between the left atrium and left ventricle.",
    morphology:
      "Two leaflets (anterior and posterior) with chordae tendineae attached to anterolateral and posteromedial papillary muscles.",
    relations:
      "Auscultated at the apex (5th intercostal space, midclavicular line); the anterior leaflet separates the aortic and mitral orifices.",
    bloodSupply: "Circumflex artery (posteromedial papillary muscle) and LAD (anterolateral).",
    nerveSupply: "Autonomic fibres to the papillary muscles.",
    function: "Maintains unidirectional flow from left atrium to left ventricle.",
    clinical:
      "Mitral stenosis (rheumatic), mitral regurgitation (prolapse, ischaemic papillary muscle rupture) and mitral annular calcification.",
    exam:
      "Mitral stenosis gives a loud first heart sound and an opening snap; mitral regurgitation gives a pansystolic murmur radiating to the axilla.",
    highYield:
      "Posteromedial papillary muscle rupture is classically ischaemic because it has a single blood supply (circumflex/PDA) — acute severe MR and pulmonary oedema.",
    relatedTopics: ["anatomy-heart", "physiology-cardiac-cycle", "med-cad"],
  },
  {
    id: "pulmonary-valve",
    label: "Pulmonary valve",
    aliases: ["PV", "pulmonic valve", "right semilunar"],
    region: "Thorax",
    kind: "membrane",
    selectable: "mesh-node",
    location: "At the junction of the right ventricle and pulmonary trunk.",
    morphology: "Three semilunar cusps with no chordae, supported by the pulmonary annulus.",
    relations: "Auscultated at the upper left sternal edge (2nd intercostal space).",
    bloodSupply: "Right coronary artery branches.",
    nerveSupply: "Autonomic fibres via the cardiac plexus.",
    function: "Prevents backflow from the pulmonary trunk into the right ventricle in diastole.",
    clinical:
      "Pulmonary stenosis (congenital, carcinoid, rheumatic), pulmonary regurgitation and infective endocarditis (rare).",
    exam:
      "Pulmonary stenosis gives an ejection systolic murmur at the upper left sternal edge with a widely split second sound and an ejection click.",
    highYield:
      "Tetralogy of Fallot combines pulmonary stenosis, VSD, overriding aorta and RV hypertrophy — the degree of pulmonary stenosis determines the physiology.",
    relatedTopics: ["anatomy-heart", "peds-tof", "physiology-cardiac-cycle"],
  },
  {
    id: "aortic-valve",
    label: "Aortic valve",
    aliases: ["AV", "aortic cusps", "left semilunar"],
    region: "Thorax",
    kind: "membrane",
    selectable: "mesh-node",
    location: "Between the left ventricle and the ascending aorta.",
    morphology:
      "Three semilunar cusps (right, left, non-coronary) with the coronary sinuses above; the annulus is a fibrous ring.",
    relations:
      "Auscultated at the upper right sternal edge (2nd intercostal space), with the murmur radiating to the carotids.",
    bloodSupply: "Coronary arteries arise from the left and right sinuses just above the cusps.",
    nerveSupply: "Autonomic fibres via the cardiac plexus.",
    function: "Prevents diastolic backflow into the left ventricle and, with the mitral valve, defines the left ventricular outflow tract.",
    clinical:
      "Aortic stenosis (degenerative, bicuspid, rheumatic), aortic regurgitation (Marfan, endocarditis, dissection) and bicuspid valve.",
    exam:
      "Aortic stenosis: slow-rising pulse, narrow pulse pressure, ejection systolic murmur to the carotids, soft second sound. Regurgitation: collapsing pulse, wide pulse pressure, early diastolic murmur.",
    highYield:
      "A bicuspid aortic valve is the commonest congenital cardiac anomaly and predisposes to aortic stenosis, regurgitation and aortic dissection.",
    relatedTopics: ["anatomy-heart", "physiology-cardiac-cycle", "med-cad"],
  },
  {
    id: "papillary-muscles",
    label: "Papillary muscles",
    aliases: ["anterolateral", "posteromedial", "chordae tendineae"],
    region: "Thorax",
    kind: "muscle",
    selectable: "mesh-node",
    location: "Projecting from the ventricular walls into the cavity.",
    morphology:
      "Ventricular muscle bundles attached to valve leaflets by chordae tendineae; two groups on the left, anterior/septal groups on the right.",
    relations:
      "The posteromedial papillary muscle receives a single artery (circumflex or PDA) while the anterolateral receives a dual supply.",
    bloodSupply: "Circumflex and LAD (left), right coronary branches (right).",
    nerveSupply: "Autonomic modulation; they contract during systole.",
    function: "Tense the chordae during systole to prevent valve leaflet prolapse.",
    clinical:
      "Ischaemic papillary muscle dysfunction or rupture causes acute severe mitral regurgitation and pulmonary oedema.",
    exam:
      "A ruptured papillary muscle produces a new pansystolic murmur with acute pulmonary oedema and cardiogenic shock.",
    highYield:
      "The posteromedial papillary muscle is the one that ruptures after an inferior/posterior MI because of its single blood supply.",
    relatedTopics: ["anatomy-heart", "physiology-cardiac-cycle"],
  },
  {
    id: "aorta",
    label: "Aorta",
    aliases: ["ascending aorta", "aortic root"],
    region: "Thorax",
    kind: "vessel",
    selectable: "mesh-node",
    location: "Arising from the left ventricle and arching to the left of the trachea.",
    morphology: "Ascending aorta, arch and descending thoracic aorta with the coronary sinuses at the root.",
    relations:
      "The arch is related to the trachea, oesophagus and left recurrent laryngeal nerve; the descending aorta lies posteriorly.",
    bloodSupply: "Vasa vasorum; coronary arteries arise from the root.",
    nerveSupply: "Sympathetic and vagal fibres; baroreceptors in the arch.",
    function: "Conducts blood to the systemic circulation and dampens pulsatile flow.",
    clinical:
      "Aortic root dilatation (Marfan), aneurysm, dissection and coarctation.",
    exam:
      "The aortic knuckle on a chest radiograph is the arch; a widened mediastinum after trauma suggests aortic injury.",
    highYield:
      "Aortic dissection presents with tearing interscapular pain and a pulse deficit; type A (ascending) is a surgical emergency.",
    relatedTopics: ["anatomy-heart", "med-cad", "peds-tof"],
  },
  {
    id: "pulmonary-trunk",
    label: "Pulmonary trunk",
    aliases: ["PA", "main pulmonary artery"],
    region: "Thorax",
    kind: "vessel",
    selectable: "mesh-node",
    location: "Arising from the right ventricle, ascending and dividing below the aortic arch.",
    morphology: "Wide muscular artery that bifurcates into right and left pulmonary arteries.",
    relations:
      "Lies anterior to the ascending aorta and is crossed by the aortic arch; the left pulmonary artery is attached by the ligamentum arteriosum.",
    bloodSupply: "Vasa vasorum from the bronchial circulation.",
    nerveSupply: "Pulmonary plexus (vagal/sympathetic).",
    function: "Carries deoxygenated blood at low pressure to the lungs.",
    clinical:
      "Pulmonary hypertension, pulmonary embolism and TOF pulmonary stenosis; the ductus arteriosus connects it to the aorta in fetal life.",
    exam:
      "The ligamentum arteriosum runs from the left pulmonary artery to the aortic arch and is the remnant of the ductus arteriosus.",
    highYield:
      "In TOF the pulmonary stenosis is at the infundibulum or valve, and the pulmonary trunk is small — the opposite of a persistent ductus.",
    relatedTopics: ["anatomy-heart", "peds-tof", "physiology-respiratory"],
  },
  {
    id: "pulmonary-arteries",
    label: "Pulmonary arteries",
    aliases: ["right pulmonary artery", "left pulmonary artery", "RPA", "LPA"],
    parent: "pulmonary-trunk",
    region: "Thorax",
    kind: "vessel",
    selectable: "mesh-node",
    location: "Branching from the pulmonary trunk into each lung hilum.",
    morphology:
      "Right and left main pulmonary arteries dividing into lobar and segmental branches alongside the bronchi.",
    relations:
      "In the right hilum the artery is inferior to the bronchus; in the left hilum it is superior.",
    bloodSupply: "Vasa vasorum.",
    nerveSupply: "Pulmonary plexus.",
    function: "Delivers deoxygenated blood to the alveoli for gas exchange.",
    clinical:
      "Pulmonary embolism, pulmonary artery hypertension and pulmonary artery stenosis.",
    exam:
      "The 'ePar' mnemonic: on the right, the bronchus is eParterial (superior); on the left the artery is superior.",
    highYield:
      "A massive pulmonary embolism obstructs the pulmonary trunk and causes acute right heart failure with obstructive shock.",
    relatedTopics: ["anatomy-heart", "physiology-respiratory", "med-cad"],
  },
  {
    id: "pulmonary-veins",
    label: "Pulmonary veins",
    aliases: ["four pulmonary veins", "PV"],
    region: "Thorax",
    kind: "vessel",
    selectable: "mesh-node",
    location: "Draining each lung into the left atrium.",
    morphology: "Usually four veins (two right, two left) entering the posterior left atrium.",
    relations: "Posterior to the left atrium; the oblique sinus of the pericardium lies between them.",
    bloodSupply: "Vasa vasorum.",
    nerveSupply: "Pulmonary plexus.",
    function: "Return oxygenated blood from the lungs to the left atrium.",
    clinical:
      "Anomalous pulmonary venous drainage, pulmonary vein stenosis after ablation and pulmonary venous hypertension in mitral stenosis.",
    exam:
      "The pulmonary veins are the only veins carrying oxygenated blood, and the pulmonary arteries the only arteries carrying deoxygenated blood.",
    highYield:
      "Total anomalous pulmonary venous connection presents in the neonate with cyanosis and a snowman appearance on chest radiography.",
    relatedTopics: ["anatomy-heart", "physiology-respiratory"],
  },
  {
    id: "superior-vena-cava",
    label: "Superior vena cava",
    aliases: ["SVC"],
    region: "Thorax",
    kind: "vessel",
    selectable: "mesh-node",
    location: "Right superior mediastinum, formed by the union of the brachiocephalic veins.",
    morphology: "Large valveless vein draining into the right atrium.",
    relations:
      "Related to the right atrium below, the trachea and right bronchus medially and the pleura laterally.",
    bloodSupply: "Vasa vasorum.",
    nerveSupply: "Sympathetic and vagal fibres.",
    function: "Drains the head, neck, upper limbs and thorax.",
    clinical:
      "SVC obstruction (lung cancer, lymphoma, thrombosis) causing facial swelling, distended neck veins and a prominent chest wall collateral pattern.",
    exam:
      "The SVC is formed at the level of the 1st right costal cartilage and enters the right atrium at the 3rd.",
    highYield:
      "SVC syndrome is most often caused by a right-sided lung cancer or lymphoma; the trachea may also be compressed, causing stridor.",
    relatedTopics: ["anatomy-heart", "physiology-cardiac-cycle"],
  },
  {
    id: "inferior-vena-cava",
    label: "Inferior vena cava",
    aliases: ["IVC"],
    region: "Thorax / abdomen",
    kind: "vessel",
    selectable: "mesh-node",
    location: "Formed at L5 by the common iliac veins, passing through the diaphragm at T8 into the right atrium.",
    morphology: "Large valveless vein with hepatic, renal and lumbar tributaries.",
    relations:
      "Lies to the right of the aorta, anterior to the vertebral column, and is grooved by the liver.",
    bloodSupply: "Vasa vasorum.",
    nerveSupply: "Autonomic fibres.",
    function: "Drains the lower body and abdominal viscera.",
    clinical:
      "IVC thrombosis, compression by tumour or pregnancy, and IVC filters for recurrent embolism.",
    exam:
      "The IVC passes through the central tendon of the diaphragm at T8 with the right phrenic nerve; the oesophagus is at T10 and the aorta at T12.",
    highYield:
      "A raised JVP with a positive hepatojugular reflux suggests right heart failure; the IVC is also the route for a balloon-tipped pulmonary artery catheter.",
    relatedTopics: ["anatomy-heart", "physiology-cardiac-cycle"],
  },
  {
    id: "coronary-arteries",
    label: "Coronary arteries",
    aliases: ["LCA", "RCA", "LAD", "circumflex"],
    region: "Thorax",
    kind: "vessel",
    selectable: "mesh-node",
    location: "On the epicardial surface, from the aortic sinuses.",
    morphology:
      "Left main → LAD + circumflex; right coronary → acute marginal and PDA branches.",
    relations:
      "LAD in the anterior interventricular groove; circumflex in the left AV groove; RCA in the right AV groove.",
    bloodSupply: "They supply the myocardium; the subendocardium is most vulnerable to ischaemia.",
    nerveSupply: "Sympathetic and vagal fibres cause coronary vasomotion.",
    function: "Supply oxygen and substrate to the myocardium.",
    clinical:
      "Atherosclerosis, angina, acute coronary syndrome and coronary spasm.",
    exam:
      "Territories: LAD anterior/septum, circumflex lateral, RCA inferior/right ventricle; a right-dominant circulation gives the PDA from the RCA in ~85%.",
    highYield:
      "Coronary blood flow occurs mainly in diastole; tachycardia shortens diastole and worsens subendocardial ischaemia.",
    relatedTopics: ["anatomy-heart", "med-cad", "physiology-cardiac-cycle"],
  },
  {
    id: "coronary-veins",
    label: "Coronary veins",
    aliases: ["cardiac veins", "great cardiac vein", "middle cardiac vein"],
    region: "Thorax",
    kind: "vessel",
    selectable: "mesh-node",
    location: "On the epicardial surface, draining into the coronary sinus.",
    morphology: "Great, middle and small cardiac veins with anterior cardiac veins draining directly to the right atrium.",
    relations: "The great cardiac vein runs with the LAD and circumflex; the middle cardiac vein with the PDA.",
    bloodSupply: "They drain the myocardium.",
    nerveSupply: "Autonomic fibres.",
    function: "Return venous blood from the heart muscle to the right atrium.",
    clinical:
      "Coronary sinus thrombosis, and coronary sinus catheterisation for retrograde cardioplegia or ablation.",
    exam:
      "Most cardiac venous blood drains via the coronary sinus into the right atrium; the anterior cardiac veins drain directly.",
    highYield:
      "The coronary sinus is a reliable landmark for the posterior AV groove and the target in CRT lead placement.",
    relatedTopics: ["anatomy-heart", "physiology-cardiac-cycle"],
  },
  {
    id: "coronary-sinus",
    label: "Coronary sinus",
    aliases: ["CS"],
    parent: "coronary-veins",
    region: "Thorax",
    kind: "vessel",
    selectable: "mesh-node",
    location: "In the posterior atrioventricular groove, opening into the right atrium.",
    morphology: "Wide venous channel formed by the great cardiac vein, guarded by the Thebesian valve.",
    relations: "Lies between the left atrium and left ventricle, posteriorly.",
    bloodSupply: "Drains the myocardium.",
    nerveSupply: "Autonomic fibres and intrinsic cardiac ganglia.",
    function: "Collects most of the cardiac venous return.",
    clinical:
      "Used for retrograde cardioplegia, EP mapping and CRT; obstruction causes coronary venous hypertension.",
    exam:
      "The coronary sinus opens into the right atrium between the IVC and the tricuspid valve, below the fossa ovalis.",
    highYield:
      "A persistent left superior vena cava drains into the coronary sinus and is a common incidental finding during central line insertion.",
    relatedTopics: ["anatomy-heart", "physiology-cardiac-cycle"],
  },
];

export const ATLAS_STRUCTURE_REGISTRY: StructureRegistry = {
  asset: "bodyparts3d-male",
  label: "BodyParts3D whole-body atlas",
  attribution: "BodyParts3D © DBCLS — open-anatomy-3d (CC BY 4.0)",
  licence: "CC BY 4.0",
  structures: ATLAS_STRUCTURES,
  annotationOnly: [
    {
      id: "nephron",
      label: "Nephron (glomerulus, tubules)",
      note: "Microscopic — not represented in a whole-body mesh. Taught in the nephron diagram.",
    },
    {
      id: "coronary-branches",
      label: "Individual coronary branches",
      note: "The atlas carries the coronary tree as one structure; LAD/LCx/RCA cannot be selected separately here (the segmented heart dataset can).",
    },
    {
      id: "vertebra-levels",
      label: "Individual vertebrae C1–L5",
      note: "The atlas ships the spine as cervical, thoracic and lumbar meshes only. Per-vertebra selection lives in the vertebral-column lab.",
    },
  ],
};

export const HEART_STRUCTURE_REGISTRY: StructureRegistry = {
  asset: "zanatomy-heart",
  label: "Z-Anatomy segmented heart",
  attribution:
    "Z-Anatomy — The libre 3D atlas of anatomy — Gauthier Kervyn, Marcin Zielinski; derived from BodyParts3D.",
  licence: "CC BY-SA 4.0",
  structures: HEART_STRUCTURES,
  annotationOnly: [
    {
      id: "chordae-tendineae",
      label: "Chordae tendineae",
      note: "Merged into the valve/papillary meshes; not independently selectable in this export.",
    },
    {
      id: "septa",
      label: "Interatrial and interventricular septa",
      note: "Not separate meshes — the septum is part of the chamber walls in this dataset.",
    },
    {
      id: "leaflets",
      label: "Individual atrioventricular leaflets",
      note: "The tricuspid and mitral valves are one mesh each; individual leaflets are not separable.",
    },
    {
      id: "conduction-system",
      label: "SA node, AV node, bundle branches",
      note: "Not present in this dataset. Taught in the cardiac-cycle simulation and the ECG diagrams.",
    },
    {
      id: "pericardium",
      label: "Pericardium",
      note: "Not part of the heart export.",
    },
    {
      id: "endocardium-epicardium",
      label: "Endocardium and epicardium",
      note: "Not modelled as separate layers; the chambers are single-surface meshes.",
    },
  ],
};

const REGISTRIES: Record<string, StructureRegistry> = {
  [ATLAS_STRUCTURE_REGISTRY.asset]: ATLAS_STRUCTURE_REGISTRY,
  [HEART_STRUCTURE_REGISTRY.asset]: HEART_STRUCTURE_REGISTRY,
};

export function getStructureRegistry(assetId: string): StructureRegistry | undefined {
  return REGISTRIES[assetId];
}

const MAP_CACHE = new WeakMap<StructureRegistry, Map<string, StructureEntry>>();

export function structureMap(registry: StructureRegistry): Map<string, StructureEntry> {
  let map = MAP_CACHE.get(registry);
  if (!map) {
    map = new Map(registry.structures.map((entry) => [entry.id, entry]));
    MAP_CACHE.set(registry, map);
  }
  return map;
}

export function getStructure(
  registry: StructureRegistry,
  id: string | null | undefined
): StructureEntry | undefined {
  if (!id) return undefined;
  return structureMap(registry).get(id);
}

/** Entries for the ids a topic shows, in registry order. */
export function structuresFor(
  registry: StructureRegistry,
  ids: string[]
): StructureEntry[] {
  const map = structureMap(registry);
  return ids.map((id) => map.get(id)).filter((entry): entry is StructureEntry => Boolean(entry));
}

/**
 * Search by name, alias, abbreviation, region, kind or mesh id. A label prefix
 * match ranks first so typing "kid" puts the kidneys above the adrenal glands.
 */
export function searchStructures<T extends StructureEntry>(
  entries: T[],
  query: string
): T[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return entries;
  const scored: Array<{ entry: T; score: number }> = [];
  for (const entry of entries) {
    const haystack = [
      entry.label,
      entry.short ?? "",
      entry.id,
      entry.region,
      entry.kind,
      ...(entry.aliases ?? []),
    ]
      .join(" ")
      .toLowerCase();
    if (!haystack.includes(needle)) continue;
    const label = entry.label.toLowerCase();
    const score = label.startsWith(needle)
      ? 0
      : label.includes(needle)
        ? 1
        : (entry.aliases ?? []).some((alias) => alias.toLowerCase().startsWith(needle))
          ? 2
          : 3;
    scored.push({ entry, score });
  }
  return scored
    .sort((a, b) => a.score - b.score || a.entry.label.localeCompare(b.entry.label))
    .map((row) => row.entry);
}

/** Distinct regions present in a set of entries, for the filter chips. */
export function structureRegions(entries: StructureEntry[]): string[] {
  return [...new Set(entries.map((entry) => entry.region))].sort();
}

/** True when every field a teaching panel needs has real content. */
export function hasCompleteTeaching(entry: StructureEntry): boolean {
  return Boolean(
    entry.location &&
      entry.morphology &&
      entry.function &&
      entry.clinical &&
      entry.exam &&
      entry.highYield
  );
}

/** Coverage report used by the audit and the implementation tracker. */
export function registryCoverage(
  registry: StructureRegistry,
  ids: string[]
): {
  asset: string;
  required: number;
  registered: number;
  complete: number;
  missing: string[];
  incomplete: string[];
} {
  const map = structureMap(registry);
  const missing: string[] = [];
  const incomplete: string[] = [];
  let complete = 0;
  for (const id of ids) {
    const entry = map.get(id);
    if (!entry) {
      missing.push(id);
      continue;
    }
    if (hasCompleteTeaching(entry)) complete += 1;
    else incomplete.push(id);
  }
  return {
    asset: registry.asset,
    required: ids.length,
    registered: ids.length - missing.length,
    complete,
    missing,
    incomplete,
  };
}
