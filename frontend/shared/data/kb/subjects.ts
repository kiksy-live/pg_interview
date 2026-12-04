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
  /** Clinical relevance shown under the mechanism. */
  clinical?: string;
  /** Viva / OSCE / spot-diagnosis point. */
  exam?: string;
  highYieldTip?: string;
}

export interface ThreeDConfig {
  title: string;
  summary: string; // Brief text summary indexed in RAG (never raw mesh/scene JSON)
  /**
   * Declarative teaching diagram from shared/data/kb/diagrams.ts. Used as the
   * "Interactive Diagram" mode; it never claims to be a 3D anatomical model.
   */
  diagramId?: string;
  modelUrl?: string; // Optional .glb / .gltf asset URL
  embedUrl?: string; // Optional external 3D iframe embed URL
  /** Real anatomical structures (open-anatomy-3d catalog keys) shown in 3D. */
  anatomyKeys?: string[];
  /** Use the dedicated interactive heart anatomy laboratory. */
  heartLab?: boolean;
  /**
   * Use the real segmented Z-Anatomy heart mesh (/models/heart-zanatomy.glb)
   * with structure selection, isolate and anatomical view presets. Preferred
   * over `heartLab` for the heart topic: HeartLab is a schematic built from
   * primitives, the dataset is genuine anatomy.
   */
  heartDataset?: boolean;
  /** Attribution shown under the viewport for a sourced mesh. */
  assetAttribution?: string;
  assetLicence?: string;
  proceduralModel?:
    | "cardiac-cycle"
    | "skull-foramina"
    | "apoptosis-pathway"
    | "thoracolumbar-spine"
    | "spine-lab"
    | "eye-orbit"
    | "tetralogy-fallot";
  /** Required for mesh/heart topics; a diagram topic fills these from its spec. */
  stages?: ThreeDStage[];
  partNotes?: ThreeDPartNote[];
  /** Topic-specific stages appended after a diagram's own stages. */
  extraStages?: ThreeDStage[];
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
      {
        id: "anatomy-brachial-plexus",
        title: "Brachial Plexus",
        highYield: true,
        pyqCount: 8,
        threeDConfig: {
          title: "Brachial Plexus — Roots to Branches",
          diagramId: "brachial-plexus",
          summary:
            "Labelled plexus schematic from roots C5-T1 through trunks, divisions and cords to the terminal branches, with the anatomical basis of Erb's and Klumpke's palsies and of axillary, radial and ulnar nerve injuries.",
        },
      },
      {
        id: "anatomy-heart",
        title: "Heart — Chambers & Valves",
        highYield: true,
        pyqCount: 10,
        threeDConfig: {
          title: "Heart — Segmented Anatomical Model (Z-Anatomy)",
          summary:
            "Real segmented Z-Anatomy heart with 18 independently selectable structures: right and left atria, right and left ventricles, tricuspid, mitral, pulmonary and aortic valves, papillary muscles, aorta, pulmonary trunk, pulmonary arteries, pulmonary veins, superior and inferior vena cavae, coronary arteries, coronary veins and coronary sinus. Structure list with hide and isolate, anterior/posterior/lateral/superior/inferior view presets. Chordae tendineae, the septa as separate meshes, the valve leaflets and the conduction system are not present in this dataset.",
          heartDataset: true,
          assetAttribution:
            "Z-Anatomy — The libre 3D atlas of anatomy — Gauthier Kervyn (design, 3D, anatomy), Marcin Zielinski (script); derived from BodyParts3D.",
          assetLicence: "CC BY-SA 4.0",
          stages: [
            {
              id: "external-surface",
              label: "External Surface & Sulci",
              description:
                "Epicardial surface with the anterior and posterior interventricular sulci, the atrioventricular groove, and the coronary arteries and cardiac veins running in them.",
              presetKey: "coronary-arteries",
            },
            {
              id: "chambers-septa",
              label: "Chambers & Septa",
              description:
                "Four chambers with the interatrial septum (fossa ovalis) and the interventricular septum, whose membranous part is the site of VSDs.",
              presetKey: "left-ventricle",
            },
            {
              id: "valves-chordae",
              label: "Valves, Chordae & Papillary Muscles",
              description:
                "Mitral and tricuspid leaflets with chordae tendineae and papillary muscles, plus the aortic and pulmonary cusps and their sinuses.",
              presetKey: "mitral-valve",
            },
          ],
          partNotes: [
            {
              partId: "mitral-valve",
              name: "Mitral (Bicuspid) Valve",
              note: "Guards the left atrioventricular orifice; a larger anterior and a smaller posterior leaflet, tethered by chordae to the anterolateral and posteromedial papillary muscles.",
              highYieldTip:
                "Rheumatic mitral stenosis: commissural fusion with a 'hockey-stick' anterior leaflet and a loud S1.",
            },
            {
              partId: "aortic-valve",
              name: "Aortic Valve & Sinuses",
              note: "Three semilunar cusps; the right and left coronary sinuses give origin to the coronary arteries just above the cusps.",
              highYieldTip:
                "Bicuspid aortic valve is the commonest congenital cardiac anomaly — risk of stenosis, regurgitation and aortic dissection.",
            },
            {
              partId: "left-ventricle",
              name: "Left Ventricle",
              note: "Thickest chamber (8-12 mm); forms the apex and carries trabeculae carneae with two papillary muscles.",
              highYieldTip:
                "LVH on ECG: S in V1 + R in V5/V6 > 35 mm (Sokolow-Lyon).",
            },
            {
              partId: "tricuspid-valve",
              name: "Tricuspid Valve",
              note: "Guards the right atrioventricular orifice with anterior, posterior and septal leaflets; the septal leaflet is the one tethered to the interventricular septum.",
              highYieldTip:
                "Tricuspid regurgitation raises the v-wave of the JVP; auscultate at the lower left sternal edge.",
            },
          ],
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
          stages: [
            {
              id: "liver-in-situ",
              label: "Liver in Situ",
              description:
                "Right hypochondrium under the diaphragm, filling the right upper quadrant; bare area, subphrenic and hepatorenal recesses.",
              presetKey: "liver",
            },
            {
              id: "lobes-ligaments",
              label: "Lobes & Ligaments",
              description:
                "Right, left, caudate and quadrate lobes with the falciform ligament, ligamentum teres and the porta hepatis.",
              presetKey: "liver",
            },
            {
              id: "biliary-tree",
              label: "Gallbladder & Biliary Tree",
              description:
                "Fundus, body and neck of the gallbladder, cystic duct, common hepatic duct and common bile duct, with the hepatocystic (Calot) triangle.",
              presetKey: "gallbladder",
            },
          ],
          partNotes: [
            {
              partId: "liver",
              name: "Liver — Lobes & Segments",
              note: "Largest gland (~1.5 kg). Functional (Couinaud) segments I-VIII are defined by portal triad branches: caudate = I, left lobe II-IV, right lobe V-VIII.",
              highYieldTip:
                "Segmental anatomy follows the portal vein and bile ducts, not the hepatic veins.",
            },
            {
              partId: "gallbladder",
              name: "Gallbladder & Calot's Triangle",
              note: "Pear-shaped sac on the visceral surface (fundus, body, neck) storing 30-50 mL of bile; Hartmann's pouch lies at the neck.",
              highYieldTip:
                "Calot's triangle = cystic duct, common hepatic duct and the inferior liver border; the cystic artery runs inside it.",
            },
          ],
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
          stages: [
            {
              id: "position-relations",
              label: "Position & Relations",
              description:
                "Retroperitoneal kidneys at T12-L3, the right lying 1-2 cm lower under the liver; anterior and posterior relations and the renal angle.",
              presetKey: "kidney_r",
            },
            {
              id: "hilum-sinus",
              label: "Hilum, Sinus & Calyces",
              description:
                "Renal hilum with renal vein anterior, artery middle and pelvis posterior; major and minor calyces draining into the pelvis.",
              presetKey: "kidney_l",
            },
            {
              id: "adrenals-ureters",
              label: "Suprarenal Glands & Ureters",
              description:
                "Adrenal glands capping the upper poles and the ureters descending on psoas major with their three natural constrictions.",
              presetKey: "ureter_l",
            },
          ],
          partNotes: [
            {
              partId: "kidney_l",
              name: "Left Kidney",
              note: "Sits slightly higher than the right; related to spleen, stomach, pancreas, jejunum and descending colon.",
              highYieldTip:
                "A transplanted kidney is placed extraperitoneally in the iliac fossa, not in the renal bed.",
            },
            {
              partId: "kidney_r",
              name: "Right Kidney",
              note: "Related to the liver, second part of duodenum and ascending colon; its lower pole is palpable at the end of deep inspiration.",
              highYieldTip:
                "Renal angle (costovertebral) tenderness is elicited by Murphy's kidney punch.",
            },
            {
              partId: "ureter_l",
              name: "Ureter — Three Constrictions",
              note: "25 cm muscular tube from renal pelvis to bladder; narrowest at the pelvi-ureteric junction, pelvic brim (iliac vessel crossing) and vesico-ureteric junction.",
              highYieldTip:
                "These three sites are where stones impact — remember PAV (pelvis, brim, vesico-ureteric).",
            },
            {
              partId: "adrenal_r",
              name: "Suprarenal (Adrenal) Glands",
              note: "Right gland is pyramidal and caps the upper pole; left is crescentic. Cortex secretes steroids, medulla secretes catecholamines.",
              highYieldTip:
                "Pheochromocytoma arises from the medulla; Conn and Cushing syndromes from the cortex.",
            },
          ],
        },
      },
      {
        id: "anatomy-vertebral-column",
        title: "Vertebral Column & Spinal Cord",
        highYield: true,
        pyqCount: 9,
        threeDConfig: {
          title: "Vertebral Column & Spinal Cord (Interactive 3D Lab)",
          summary:
            "A per-vertebra 3D vertebral column: every cervical, thoracic and lumbar vertebra, the sacrum, coccyx, discs and cord as their own selectable structures, with a searchable explorer, teaching panel, guided tour and identify mode.",
          // SpineLab owns its structure registry (shared/data/kb/spineAnatomy.ts) and
          // builds each vertebra as separate geometry, because the shipped atlas
          // stores the whole spine as three meshes and cannot select a vertebra.
          proceduralModel: "spine-lab",
          stages: [
            {
              id: "cervical",
              label: "Cervical Spine",
              description:
                "C1 (atlas) has no body, C2 (axis) carries the dens, and C7 is the vertebra prominens. Transverse foramina transmit the vertebral artery, and the bifid spinous processes permit extension.",
            },
            {
              id: "thoracic",
              label: "Thoracic Spine",
              description:
                "Twelve heart-shaped vertebrae with costal facets and long, overlapping spinous processes; the circular canal leaves little room for the cord, which ends as the conus medullaris at L1-L2.",
            },
            {
              id: "lumbar",
              label: "Lumbar Spine & Sacrum",
              description:
                "Five large kidney-shaped vertebrae carry the trunk; their sagittal spinous processes and the end of the cord at L1-L2 make L3-L4 and L4-L5 the safe windows for lumbar puncture. The sacrum transmits load to the pelvis.",
            },
          ],
          partNotes: [
            {
              partId: "c1",
              name: "C1 — Atlas",
              note: "A ring with no body and no spinous process; its lateral masses articulate with the occipital condyles and its anterior arch with the dens.",
              clinical:
                "Jefferson's burst fracture and atlantoaxial instability in rheumatoid arthritis or Down syndrome compress the cord at this level.",
              exam: "Which ligaments hold the dens against the anterior arch of the atlas?",
              highYieldTip:
                "C1 has no body and no spinous process; the transverse ligament of the atlas is its key stabiliser.",
            },
            {
              partId: "t7",
              name: "T7",
              note: "A typical thoracic vertebra at the level of the inferior angle of the scapula, with costal facets and a long downward-sloping spinous process.",
              clinical:
                "Thoracic fracture-dislocations risk cord injury because the canal is narrow; the inferior angle of the scapula marks T7 for counting.",
              exam: "Which vertebral level lies at the inferior angle of the scapula?",
              highYieldTip: "Inferior angle of the scapula = T7; nipple = T4; umbilicus = T10; iliac crests = L4.",
            },
            {
              partId: "l4",
              name: "L4",
              note: "A large lumbar vertebra at the level of the iliac crests and the aortic bifurcation.",
              clinical:
                "Tuffier's line between the iliac crests crosses L4 and guides the level for spinal anaesthesia; L4-L5 is a common degenerate segment.",
              exam: "What is Tuffier's line and which vertebra does it mark?",
              highYieldTip: "Iliac crest line = L4 body; lumbar puncture is done at L3-L4 or L4-L5, below the cord.",
            },
            {
              partId: "sacrum",
              name: "Sacrum",
              note: "Five fused vertebrae with four pairs of sacral foramina, a sacral canal ending at the hiatus, the promontory at the base and the auricular surface for the sacroiliac joint.",
              clinical:
                "Sacral insufficiency fractures, sacroiliac dysfunction and sacral nerve root compression; the hiatus gives caudal epidural access.",
              exam: "Identify the sacral promontory, foramina and hiatus on the model.",
              highYieldTip:
                "The sacrum is the keystone of the pelvic ring; its four pairs of foramina transmit S1-S4.",
            },
          ],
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
          stages: [
            {
              id: "coats-of-globe",
              label: "Coats of the Globe",
              description:
                "Fibrous coat (sclera and cornea), vascular uvea (iris, ciliary body, choroid) and the neural retina, from outside in.",
              presetKey: "eye_r",
            },
            {
              id: "orbital-relations",
              label: "Orbit & Extraocular Muscles",
              description:
                "Seven orbital bones, the four recti and two obliques from the annulus of Zinn, and the superior orbital fissure contents.",
              presetKey: "eye_l",
            },
            {
              id: "optic-canal",
              label: "Optic Canal & Apex",
              description:
                "Optic nerve (CN II) and ophthalmic artery passing through the optic canal at the orbital apex.",
              presetKey: "eye_r",
            },
          ],
          partNotes: [
            {
              partId: "eye_r",
              name: "Globe & Cornea",
              note: "Globe ~24 mm in diameter; the cornea is avascular, richly innervated by V1 and derives nutrition from tears and aqueous.",
              highYieldTip:
                "Corneal reflex: afferent V1 (nasociliary), efferent VII (orbicularis oculi).",
            },
            {
              partId: "eye_l",
              name: "Orbit & Optic Nerve",
              note: "Optic nerve leaves the globe nasal to the macula and passes the optic canal with the ophthalmic artery; it is a CNS tract, not a peripheral nerve.",
              highYieldTip:
                "A fixed dilated pupil with a 'blown' globe after trauma suggests traumatic optic neuropathy — check acuity early.",
            },
          ],
        },
      },
      {
        id: "anatomy-ear",
        title: "Ear — Temporal Bone",
        highYield: false,
        pyqCount: 3,
        threeDConfig: {
          title: "Ear — Conduction & Perception",
          diagramId: "ear",
          summary:
            "Labelled temporal-bone cross-section from the auricle and external canal through the tympanic membrane and ossicles to the cochlea, with the Eustachian tube and facial nerve, for conductive versus sensorineural hearing loss.",
        },
      },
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
          stages: [
            {
              id: "lobes-fissures",
              label: "Lobes & Fissures",
              description:
                "Right lung with three lobes and two fissures; left lung with two lobes, the lingula and the cardiac notch.",
              presetKey: "lung_r",
            },
            {
              id: "hilum",
              label: "Hilar Relations",
              description:
                "Pulmonary artery, bronchus and pulmonary veins at each hilum — artery is superior on the left, eparterial bronchus is superior on the right.",
              presetKey: "lung_l",
            },
            {
              id: "airways-pleura",
              label: "Airways, Segments & Pleura",
              description:
                "Trachea bifurcating at the carina (T4), ten bronchopulmonary segments per lung, and the pleural recesses.",
              presetKey: "trachea",
            },
          ],
          partNotes: [
            {
              partId: "lung_r",
              name: "Right Lung",
              note: "Three lobes with horizontal and oblique fissures and ten bronchopulmonary segments.",
              highYieldTip:
                "Aspiration favours the right lower lobe because the right main bronchus is wider, shorter and more vertical.",
            },
            {
              partId: "lung_l",
              name: "Left Lung & Lingula",
              note: "Two lobes; the lingula is the homologue of the right middle lobe, and the cardiac notch indents the anterior border.",
              highYieldTip:
                "Left hilum: pulmonary artery is superior to the bronchus; right hilum: the eparterial bronchus is superior.",
            },
            {
              partId: "trachea",
              name: "Trachea & Carina",
              note: "10-12 cm long from C6 to T4-T5, with 16-20 C-shaped cartilages and a posterior membranous trachealis.",
              highYieldTip:
                "The carina is the most sensitive area for the cough reflex and is widened in subcarinal lymphadenopathy.",
            },
            {
              partId: "bronchi",
              name: "Main Bronchi",
              note: "The right main bronchus is wider, shorter and more vertical; the left passes under the aortic arch.",
              highYieldTip:
                "Inhaled foreign bodies and aspirated material lodge on the right side.",
            },
          ],
        },
      },
      {
        id: "anatomy-perineum",
        title: "Perineum & Pelvis",
        highYield: true,
        pyqCount: 8,
        threeDConfig: {
          title: "Pelvis, Pelvic Floor & Perineum (Real 3D)",
          summary:
            "Real anatomical pelvis with the levator ani pelvic floor and bladder, for the perineal pouches, perineal body and pelvic floor supports. The shipped BodyParts3D atlas is the male model, so uterus, vagina and ovaries are not present as separate structures; female visceral relations are covered in the notes and lecture instead.",
          anatomyKeys: ["pelvis", "pelvic_floor", "bladder", "reproductive"],
          stages: [
            {
              id: "pelvic-floor",
              label: "Pelvic Floor (Levator Ani)",
              description:
                "Pubococcygeus, iliococcygeus and puborectalis with coccygeus, forming the funnel that supports the pelvic viscera.",
              presetKey: "pelvic_floor",
            },
            {
              id: "viscera",
              label: "Pelvic Viscera",
              description:
                "Bladder and the pelvic reproductive structures present in this male atlas. Uterus, vagina and ovaries are absent from the shipped dataset and must not be inferred from it.",
              presetKey: "bladder",
            },
            {
              id: "perineum",
              label: "Perineum & Pouches",
              description:
                "Perineal membrane dividing the superficial and deep perineal pouches, the perineal body, and the ischioanal fossae.",
              presetKey: "pelvis",
            },
          ],
          partNotes: [
            {
              partId: "pelvic_floor",
              name: "Levator Ani",
              note: "Pubococcygeus, iliococcygeus and puborectalis (with coccygeus) form the pelvic floor, innervated by S3-S4 and branches of the pudendal nerve.",
              highYieldTip:
                "The puborectalis sling maintains the anorectal angle; obstetric avulsion causes faecal incontinence and prolapse.",
            },
            {
              partId: "reproductive",
              name: "Pelvic Reproductive Organs (male atlas)",
              note: "This atlas is male, so the prostate and seminal vesicles are shown, not the uterus or vagina. Female supports — levator ani, transverse cervical (cardinal), uterosacral and round ligaments — are examinable from the notes below.",
              highYieldTip:
                "Uterine prolapse follows failure of the levator ani and cardinal ligaments; the ureter crosses the uterine artery ~2 cm lateral to the cervix (water under the bridge).",
            },
            {
              partId: "bladder",
              name: "Urinary Bladder",
              note: "Lies behind the pubic symphysis; the trigone between the two ureteric orifices and the internal urethral orifice is smooth and firmly adherent to the base.",
              highYieldTip:
                "Suprapubic catheterisation is safe in a distended bladder; an empty bladder sits behind the symphysis and is at risk of injury.",
            },
            {
              partId: "pelvis",
              name: "Bony Pelvis & Perineal Body",
              note: "The perineal body is the fibromuscular node between the urogenital and anal triangles where the bulbospongiosus, superficial and deep transverse perinei and external anal sphincter converge.",
              highYieldTip:
                "Perineal body tear during delivery is the anatomical basis of a second-degree perineal laceration.",
            },
          ],
        },
      },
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
      {
        id: "physiology-action-potential",
        title: "Action Potential",
        highYield: true,
        pyqCount: 12,
        threeDConfig: {
          title: "Action Potential — Ionic Basis",
          summary:
            "Phase-by-phase action potential diagram with the Na+ and K+ channels responsible for each phase, the refractory periods, and the effects of hyperkalaemia, local anaesthetics and demyelination.",
          diagramId: "action-potential",
        },
      },
      {
        id: "physiology-renal",
        title: "Renal Physiology & GFR",
        highYield: true,
        pyqCount: 10,
        threeDConfig: {
          diagramId: "nephron",
          title: "Kidney Anatomy + Nephron Function",
          anatomyKeys: ["kidney_l", "kidney_r", "ureter_l", "ureter_r", "bladder"],
          summary:
            "Real anatomical kidneys, ureters and bladder from the BodyParts3D atlas for gross position and relations, paired with a labelled nephron diagram for filtration, segment-by-segment reabsorption, secretion and the control of GFR and renal blood flow.",
          extraStages: [
            {
              id: "clearance",
              label: "5 · Clearance and tubular handling",
              description:
                "Clearance Cx = (Ux × V) / Px. Inulin clearance equals GFR; PAH clearance approximates renal plasma flow; glucose clearance is zero until the transport maximum (~375 mg/min) and then equals GFR. Free-water clearance separates dilution (positive) from concentration (negative). FENa = (UNa × Pcr) / (PNa × Ucr) × 100.",
            },
          ],
        },
      },
      {
        id: "physiology-respiratory",
        title: "Respiratory Physiology",
        highYield: true,
        pyqCount: 11,
        threeDConfig: {
          title: "Respiratory Physiology — Gas Exchange & Control",
          summary:
            "Alveolar ventilation, surfactant and diffusion, the oxyhaemoglobin dissociation curve, CO2 transport and the central and peripheral control of breathing.",
          diagramId: "respiratory-physiology",
        },
      },
      {
        id: "physiology-gi",
        title: "GI Physiology",
        highYield: false,
        pyqCount: 7,
        threeDConfig: {
          title: "GI Physiology — Secretion & Absorption",
          summary:
            "Segment-by-segment gut diagram: gastric acid and intrinsic factor, pancreatic bicarbonate and enzymes under secretin and CCK, bile salt recycling, and jejunal, ileal and colonic absorption.",
          diagramId: "gi-physiology",
        },
      },
      {
        id: "physiology-endocrine",
        title: "Endocrine Physiology",
        highYield: true,
        pyqCount: 9,
        threeDConfig: {
          title: "Endocrine Axes — Hypothalamus to Target",
          summary:
            "The four anterior pituitary axes with their releasing and stimulating hormones, negative feedback, the laboratory pattern of primary versus secondary failure, and posterior pituitary ADH and oxytocin.",
          diagramId: "endocrine-axes",
        },
      },
      {
        id: "physiology-neuro",
        title: "Neurophysiology",
        highYield: false,
        pyqCount: 6,
        threeDConfig: {
          title: "Synaptic Transmission",
          summary:
            "Chemical synapse from Ca2+ entry and SNARE-mediated vesicle fusion to postsynaptic EPSPs and IPSPs, summation at the axon hillock and termination by acetylcholinesterase.",
          diagramId: "synaptic-transmission",
        },
      },
      {
        id: "physiology-blood",
        title: "Blood & Haemopoiesis",
        highYield: true,
        pyqCount: 8,
        threeDConfig: {
          title: "Haemopoiesis — Stem Cell to Formed Elements",
          summary:
            "Haematopoietic tree from stem cell to erythrocytes, platelets, granulocytes, monocytes and lymphocytes, with the growth factor that drives each lineage and the erythropoietin response to anaemia.",
          diagramId: "haemopoiesis",
        },
      },
      {
        id: "physiology-muscle",
        title: "Muscle Physiology",
        highYield: false,
        pyqCount: 5,
        threeDConfig: {
          title: "Muscle Contraction — Sarcomere & Cross-Bridge Cycle",
          summary:
            "Excitation-contraction coupling from the motor end plate through T-tubules and sarcoplasmic reticulum Ca2+ release to the cross-bridge cycle, relaxation by SERCA and the length-tension relationship.",
          diagramId: "sarcomere-contraction",
        },
      },
    ],
  },
  {
    id: "biochemistry",
    name: "Biochemistry",
    phase: "pre-clinical",
    color: "bg-emerald-100 text-emerald-800",
    topics: [
      {
        id: "biochem-glycolysis",
        title: "Glycolysis & TCA Cycle",
        highYield: true,
        pyqCount: 14,
        threeDConfig: {
          title: "Glycolysis & TCA Cycle — Energy Yield",
          summary:
            "Stepwise glycolysis with its three regulated enzymes, the pyruvate dehydrogenase link reaction and the TCA cycle, with cofactor requirements and the ATP yield per glucose.",
          diagramId: "glycolysis-tca",
        },
      },
      {
        id: "biochem-gluconeogenesis",
        title: "Gluconeogenesis",
        highYield: true,
        pyqCount: 8,
        threeDConfig: {
          title: "Gluconeogenesis — Bypasses and Substrates",
          summary:
            "The three gluconeogenic substrates and the four bypass enzymes, reciprocal control by fructose-2,6-bisphosphate, and the hepatic glucose output of fasting.",
          diagramId: "gluconeogenesis",
        },
      },
      {
        id: "biochem-fatty-acids",
        title: "Fatty Acid Synthesis & Oxidation",
        highYield: false,
        pyqCount: 7,
        threeDConfig: {
          title: "Fatty Acid Synthesis, Oxidation & Ketogenesis",
          summary:
            "Cytosolic synthesis via acetyl-CoA carboxylase and fatty acid synthase, mitochondrial beta-oxidation through the carnitine shuttle, and hepatic ketogenesis in fasting and diabetes.",
          diagramId: "fatty-acid-metabolism",
        },
      },
      {
        id: "biochem-amino-acids",
        title: "Amino Acid Metabolism",
        highYield: true,
        pyqCount: 9,
        threeDConfig: {
          title: "Amino Acid Metabolism — Transamination & Urea Cycle",
          summary:
            "Transamination, glutamate dehydrogenase and the five-step urea cycle, with the biochemical signature of PKU, MSUD, homocystinuria, alkaptonuria and the urea cycle defects.",
          diagramId: "amino-acid-metabolism",
        },
      },
      {
        id: "biochem-vitamins",
        title: "Vitamins & Cofactors",
        highYield: true,
        pyqCount: 13,
        threeDConfig: {
          title: "Vitamins — Function, Deficiency & Toxicity",
          summary:
            "Fat-soluble and water-soluble vitamins with their coenzyme roles, classic deficiency syndromes and the laboratory test that confirms each deficiency.",
          diagramId: "vitamins-cofactors",
        },
      },
      {
        id: "biochem-enzymes",
        title: "Enzymes & Enzyme Kinetics",
        highYield: true,
        pyqCount: 10,
        threeDConfig: {
          title: "Enzymes — Kinetics & Inhibition",
          summary:
            "Michaelis-Menten kinetics with Km and Vmax, the Lineweaver-Burk plot, competitive versus non-competitive inhibition and allosteric regulation.",
          diagramId: "enzyme-kinetics",
        },
      },
      {
        id: "biochem-dna",
        title: "DNA Replication & Repair",
        highYield: false,
        pyqCount: 6,
        threeDConfig: {
          title: "DNA Replication & Repair",
          summary:
            "Leading and lagging strand synthesis with each replication enzyme, the repair pathways, and the diseases caused by mismatch, excision and double-strand break repair defects.",
          diagramId: "dna-replication",
        },
      },
      {
        id: "biochem-protein",
        title: "Protein Synthesis & Folding",
        highYield: false,
        pyqCount: 5,
        threeDConfig: {
          title: "Protein Synthesis & Folding",
          summary:
            "Transcription and RNA processing, ribosomal translation, mutation types, chaperone-assisted folding and ubiquitin-proteasome degradation.",
          diagramId: "protein-synthesis",
        },
      },
    ],
  },

  // ── PARA-CLINICAL ─────────────────────────────────────────
  {
    id: "pathology",
    name: "Pathology",
    phase: "para-clinical",
    color: "bg-red-100 text-red-800",
    topics: [
      {
        id: "path-cell-injury",
        title: "Cell Injury & Death",
        highYield: true,
        pyqCount: 20,
        threeDConfig: {
          title: "Cell Injury — Reversible to Irreversible",
          summary:
            "Mechanistic diagram of ATP depletion, calcium influx, free-radical injury and membrane damage, and the point at which injury becomes irreversible.",
          diagramId: "cell-injury",
        },
      },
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
      {
        id: "path-necrosis",
        title: "Necrosis & Types",
        highYield: true,
        pyqCount: 14,
        threeDConfig: {
          title: "Necrosis — Patterns and Examples",
          summary:
            "Comparison of coagulative, liquefactive, caseous, fat and fibrinoid necrosis with their mechanisms, classic sites and complications.",
          diagramId: "necrosis-types",
        },
      },
      {
        id: "path-gangrene",
        title: "Gangrene",
        highYield: true,
        pyqCount: 10,
        threeDConfig: {
          title: "Gangrene — Dry, Wet and Gas",
          summary:
            "Dry versus wet versus clostridial gas gangrene: mechanism, clinical signs, systemic toxicity and emergency management.",
          diagramId: "gangrene",
        },
      },
      {
        id: "path-inflammation",
        title: "Acute & Chronic Inflammation",
        highYield: true,
        pyqCount: 18,
        threeDConfig: {
          title: "Acute & Chronic Inflammation",
          summary:
            "Vascular and cellular phases of inflammation with the adhesion molecules of leukocyte recruitment, the chemical mediators, phagocyte killing defects and chronic granulomatous inflammation.",
          diagramId: "inflammation",
        },
      },
      {
        id: "path-healing",
        title: "Wound Healing & Repair",
        highYield: true,
        pyqCount: 11,
        threeDConfig: {
          title: "Wound Healing — Primary vs Secondary Intention",
          summary:
            "The four phases of healing with granulation tissue, epithelialisation and collagen remodelling, plus primary versus secondary intention and the factors that delay repair.",
          diagramId: "wound-healing",
        },
      },
      {
        id: "path-neoplasia",
        title: "Neoplasia — Benign vs Malignant",
        highYield: true,
        pyqCount: 15,
        threeDConfig: {
          title: "Neoplasia — Benign to Metastatic",
          summary:
            "Progression from hyperplasia and dysplasia to carcinoma in situ, invasive carcinoma and metastasis, with benign versus malignant features and the routes of spread.",
          diagramId: "neoplasia",
        },
      },
      {
        id: "path-haematology",
        title: "Haematological Disorders",
        highYield: false,
        pyqCount: 8,
        threeDConfig: {
          title: "Anaemia — Morphological Classification",
          summary:
            "MCV-based anaemia algorithm with the reticulocyte response and the confirmatory tests for microcytic, normocytic and macrocytic anaemia.",
          diagramId: "anaemia-classification",
        },
      },
      {
        id: "path-cardiovascular",
        title: "Cardiovascular Pathology",
        highYield: false,
        pyqCount: 7,
        threeDConfig: {
          title: "Atherosclerosis → Thrombosis → Infarction",
          summary:
            "Atherogenesis from endothelial injury to fibrous plaque, the consequences of rupture, and the myocardial infarction timeline with its mechanical complications.",
          diagramId: "atherosclerosis-infarction",
        },
      },
      {
        id: "path-kidney",
        title: "Renal Pathology",
        highYield: true,
        pyqCount: 9,
        threeDConfig: {
          diagramId: "nephron",
          title: "Kidneys & Nephron — Renal Pathology",
          anatomyKeys: ["kidney_l", "kidney_r"],
          summary:
            "Real anatomical kidneys from the BodyParts3D atlas plus a labelled nephron diagram used to localise glomerular, tubular and vascular disease and to separate the nephritic from the nephrotic pattern.",
          extraStages: [
            {
              id: "glomerular-patterns",
              label: "5 · Nephritic vs nephrotic pattern",
              description:
                "Nephritic: haematuria with red cell casts, hypertension, oliguria and mild proteinuria (PSGN, IgA nephropathy, RPGN). Nephrotic: proteinuria >3.5 g/day, hypoalbuminaemia, oedema and hyperlipidaemia (minimal change, FSGS, membranous, diabetic nephropathy). Light microscopy, immunofluorescence and electron microscopy patterns — subepithelial humps, tram-track GBM, foot-process effacement — define the diagnosis.",
            },
          ],
        },
      },
    ],
  },
  {
    id: "pharmacology",
    name: "Pharmacology",
    phase: "para-clinical",
    color: "bg-orange-100 text-orange-800",
    topics: [
      {
        id: "pharma-kinetics",
        title: "Pharmacokinetics — Zero & First-Order",
        highYield: true,
        pyqCount: 18,
        threeDConfig: {
          title: "Pharmacokinetics — ADME, Vd & Clearance",
          summary:
            "Absorption, bioavailability, volume of distribution, clearance and half-life, with loading and maintenance dose equations and the drugs that follow zero-order kinetics.",
          diagramId: "pharmacokinetics",
        },
      },
      {
        id: "pharma-beta-blockers",
        title: "Beta-Adrenergic Blockers",
        highYield: true,
        pyqCount: 12,
        threeDConfig: {
          title: "Beta Blockers — Receptor Selectivity & Effects",
          summary:
            "β1 and β2 effects of beta blockade, cardioselective versus non-selective versus vasodilating agents, evidence-based indications, contraindications and overdose management.",
          diagramId: "beta-blockers",
        },
      },
      {
        id: "pharma-antibiotics",
        title: "Antibiotics & Mechanism",
        highYield: true,
        pyqCount: 20,
        threeDConfig: {
          title: "Antibiotics — Mechanisms of Action",
          summary:
            "Antibacterials grouped by target — cell wall, 30S and 50S ribosome, nucleic acid, folate and membrane — with characteristic toxicity and resistance mechanism.",
          diagramId: "antibiotics-mechanisms",
        },
      },
      {
        id: "pharma-nsaids",
        title: "NSAIDs & COX Inhibitors",
        highYield: true,
        pyqCount: 10,
        threeDConfig: {
          title: "NSAIDs — COX Inhibition & Consequences",
          summary:
            "COX-1 versus COX-2 function, the therapeutic and adverse consequences of inhibition, aspirin's irreversible antiplatelet action and the coxib cardiovascular trade-off.",
          diagramId: "nsaid-mechanism",
        },
      },
      {
        id: "pharma-antihypertensive",
        title: "Antihypertensives",
        highYield: true,
        pyqCount: 11,
        threeDConfig: {
          title: "Antihypertensives — Targets & Choices",
          summary:
            "Drug targets in the RAAS, calcium channels, nephron transporters, sympathetic tone and direct vasodilators, with first-line choice by comorbidity and hypertensive emergency management.",
          diagramId: "antihypertensives",
        },
      },
      {
        id: "pharma-anaesthetic",
        title: "Anaesthetic Agents",
        highYield: false,
        pyqCount: 7,
        threeDConfig: {
          title: "Anaesthetic Agents — Induction, Maintenance, Relaxation",
          summary:
            "Intravenous induction agents by haemodynamic profile, inhalational agents and MAC, muscle relaxants, local anaesthetic pharmacology and malignant hyperthermia.",
          diagramId: "anaesthetic-agents",
        },
      },
      {
        id: "pharma-autonomic",
        title: "Autonomic Pharmacology",
        highYield: true,
        pyqCount: 15,
        threeDConfig: {
          title: "Autonomic Pharmacology — Receptors & Drugs",
          summary:
            "Nicotinic, alpha, beta and muscarinic receptors with their organ responses, the agonists and antagonists at each site, and the cholinergic and anticholinergic toxidromes.",
          diagramId: "autonomic-pharmacology",
        },
      },
      {
        id: "pharma-cvs",
        title: "CVS Drugs — Antiarrhythmics & Digoxin",
        highYield: false,
        pyqCount: 8,
        threeDConfig: {
          title: "Cardiovascular Drugs — Rhythm, Failure & Ischaemia",
          summary:
            "Vaughan-Williams antiarrhythmic classes, digoxin mechanism and toxicity, nitrate action with tolerance and the PDE-5 interaction, and the monitoring each agent requires.",
          diagramId: "cvs-drugs",
        },
      },
    ],
  },
  {
    id: "microbiology",
    name: "Microbiology",
    phase: "para-clinical",
    color: "bg-teal-100 text-teal-800",
    topics: [
      {
        id: "micro-bacteriology",
        title: "Bacteriology High-Yield Revision",
        highYield: true,
        pyqCount: 22,
        threeDConfig: {
          title: "Bacterial Structure, Toxins & Classification",
          summary:
            "Bacterial cell envelope and Gram stain, capsule, pili, spores and plasmids, the exotoxin versus endotoxin distinction, and the culture media used to identify common pathogens.",
          diagramId: "bacterial-structure",
        },
      },
      {
        id: "micro-virology",
        title: "Virology — Hepatitis & HIV",
        highYield: true,
        pyqCount: 15,
        threeDConfig: {
          title: "Virology — HIV Life Cycle & Hepatitis Serology",
          summary:
            "HIV replication with the drug class acting at each step, and the interpretation of hepatitis B serology including the window period, plus hepatitis C diagnosis and cure.",
          diagramId: "virology-hiv-hepatitis",
        },
      },
      {
        id: "micro-mycology",
        title: "Mycology",
        highYield: false,
        pyqCount: 7,
        threeDConfig: {
          title: "Mycology — Morphology & Clinical Groups",
          summary:
            "Dermatophytes, Candida, Aspergillus, Cryptococcus, Mucorales and the dimorphic fungi with their morphology, classic syndromes and antifungal target.",
          diagramId: "mycology",
        },
      },
      {
        id: "micro-parasitology",
        title: "Parasitology",
        highYield: true,
        pyqCount: 12,
        threeDConfig: {
          title: "Malaria — Life Cycle & Pathogenesis",
          summary:
            "Plasmodium life cycle from mosquito sporozoites through hepatic and erythrocytic stages, falciparum severity, hypnozoites and the stage targeted by each antimalarial.",
          diagramId: "malaria-lifecycle",
        },
      },
      {
        id: "micro-immunology",
        title: "Immunology & Hypersensitivity",
        highYield: true,
        pyqCount: 14,
        threeDConfig: {
          title: "Hypersensitivity — Types I to IV",
          summary:
            "The four Gell-Coombs reactions with their antibody or cell, timing, classic examples, diagnostic test and treatment.",
          diagramId: "hypersensitivity",
        },
      },
      {
        id: "micro-sterilisation",
        title: "Sterilisation & Disinfection",
        highYield: true,
        pyqCount: 9,
        threeDConfig: {
          title: "Sterilisation & Disinfection",
          summary:
            "Autoclave and hot air oven parameters, low-temperature chemical and radiation methods, filtration, prion precautions and the monitoring of sterilisation.",
          diagramId: "sterilisation",
        },
      },
    ],
  },
  {
    id: "fmt",
    name: "Forensic Medicine (FMT)",
    phase: "para-clinical",
    color: "bg-gray-100 text-gray-800",
    topics: [
      {
        id: "fmt-asphyxia",
        title: "Asphyxial Deaths",
        highYield: true,
        pyqCount: 10,
        threeDConfig: {
          title: "Asphyxial Deaths — Types and Findings",
          summary:
            "Hanging versus strangulation ligature patterns, drowning findings including diatom testing, smothering and choking, and the shared non-specific signs of asphyxia.",
          diagramId: "asphyxial-deaths",
        },
      },
      {
        id: "fmt-thanatology",
        title: "Thanatology — Signs of Death",
        highYield: true,
        pyqCount: 8,
        threeDConfig: {
          title: "Thanatology — Postmortem Changes & Time of Death",
          summary:
            "Algor, livor and rigor mortis with their timings, the later putrefactive changes, and the factors that modify the rate used to estimate time since death.",
          diagramId: "postmortem-changes",
        },
      },
      {
        id: "fmt-wounds",
        title: "Wounds — Types & Medico-legal",
        highYield: true,
        pyqCount: 9,
        threeDConfig: {
          title: "Mechanical Injuries — Wound Types & Ageing",
          summary:
            "Abrasion, contusion, laceration, incised and stab wounds, entry versus exit firearm injuries, and the colour sequence used to age a bruise.",
          diagramId: "wound-types",
        },
      },
      {
        id: "fmt-poisons",
        title: "Toxicology & Common Poisons",
        highYield: false,
        pyqCount: 7,
        threeDConfig: {
          title: "Common Poisons — Mechanism & Antidote",
          summary:
            "Organophosphate, paracetamol, methanol and ethylene glycol, carbon monoxide, cyanide and heavy-metal poisoning with mechanism, toxidrome and specific antidote.",
          diagramId: "common-poisons",
        },
      },
      { id: "fmt-mcq", title: "FMT High-Yield MCQs", highYield: true, pyqCount: 15 },
    ],
  },
  {
    id: "psm",
    name: "Community Medicine (PSM)",
    phase: "para-clinical",
    color: "bg-lime-100 text-lime-800",
    topics: [
      {
        id: "psm-epidemiology",
        title: "Epidemiology — Study Designs",
        highYield: true,
        pyqCount: 20,
        threeDConfig: {
          title: "Epidemiological Study Designs",
          summary:
            "Descriptive, cross-sectional, case-control, cohort and randomised trials with the measure of association each yields, its characteristic bias and its place in causal inference.",
          diagramId: "study-designs",
        },
      },
      {
        id: "psm-biostatistics",
        title: "Biostatistics",
        highYield: true,
        pyqCount: 15,
        threeDConfig: {
          title: "Diagnostic Test Performance — the 2×2 Table",
          summary:
            "Sensitivity, specificity, predictive values and likelihood ratios from the 2×2 table, with the effect of prevalence and the choice of test for screening versus confirmation.",
          diagramId: "screening-test-2x2",
        },
      },
      {
        id: "psm-nutrition",
        title: "Nutrition & Deficiency Diseases",
        highYield: true,
        pyqCount: 11,
        threeDConfig: {
          title: "Nutrition & Deficiency Diseases",
          summary:
            "Protein-energy, vitamin A, vitamin D, iron, iodine and B-complex deficiencies with the sign each produces, the population at risk and the public health response.",
          diagramId: "nutrition-deficiency",
        },
      },
      {
        id: "psm-national-programmes",
        title: "National Health Programmes",
        highYield: true,
        pyqCount: 13,
        threeDConfig: {
          title: "National Health Programmes — Timeline and Targets",
          summary:
            "RMNCH+A with JSY and JSSK, Health and Wellness Centres and PM-JAY financing, and the disease control programmes NTEP, NPCDCS and NVBDCP.",
          diagramId: "national-programmes",
        },
      },
      {
        id: "psm-environment",
        title: "Environmental Health",
        highYield: false,
        pyqCount: 7,
        threeDConfig: {
          title: "Environmental Health — Water, Air, Work and Vectors",
          summary:
            "Water hardness and purification, air pollution, sanitation, occupational exposures to lead, silica and asbestos, radiation and vector control.",
          diagramId: "environmental-health",
        },
      },
      {
        id: "psm-screening",
        title: "Screening Tests — Sensitivity & Specificity",
        highYield: true,
        pyqCount: 10,
        threeDConfig: {
          title: "Study Designs & Screening Tests (2×2 table)",
          summary:
            "The 2×2 table and how sensitivity, specificity, predictive values and likelihood ratios change with prevalence — the same reasoning used for screening programmes.",
          diagramId: "screening-test-2x2",
        },
      },
    ],
  },

  // ── CLINICAL ─────────────────────────────────────────────
  {
    id: "medicine",
    name: "General Medicine",
    phase: "clinical",
    color: "bg-sky-100 text-sky-800",
    topics: [
      {
        id: "med-aki",
        title: "Acute Kidney Injury",
        highYield: true,
        pyqCount: 18,
        threeDConfig: {
          diagramId: "nephron",
          title: "Kidneys & Nephron — Acute Kidney Injury",
          anatomyKeys: ["kidney_l", "kidney_r", "ureter_l"],
          summary:
            "Real anatomical kidneys and ureters from the BodyParts3D atlas plus a labelled nephron diagram, used to place prerenal, intrinsic and postrenal injury at the correct segment and to explain the urine indices that separate them.",
          extraStages: [
            {
              id: "aki-patterns",
              label: "5 · Prerenal, intrinsic and postrenal AKI",
              description:
                "Prerenal (hypovolaemia, sepsis, NSAIDs, ACE inhibitors): tubules intact, urine Na+ <20 mmol/L, FENa <1%, brisk response to volume. Intrinsic (acute tubular necrosis, glomerulonephritis, interstitial nephritis): muddy-brown granular casts, FENa >2%. Postrenal (obstruction): exclude with a bladder scan and ultrasound. KDIGO stages 1-3 by creatinine rise and urine output.",
            },
          ],
        },
      },
      {
        id: "med-ckd",
        title: "Chronic Kidney Disease",
        highYield: true,
        pyqCount: 14,
        threeDConfig: {
          diagramId: "nephron",
          title: "Kidneys, Adrenals & Nephron — Chronic Kidney Disease",
          anatomyKeys: ["kidney_l", "kidney_r", "adrenal_l", "adrenal_r"],
          summary:
            "Real anatomical kidneys and suprarenal glands from the BodyParts3D atlas plus a labelled nephron diagram, used for the vascular and tubular mechanisms of CKD progression and for the KDIGO GFR and albuminuria stages.",
          extraStages: [
            {
              id: "ckd-progression",
              label: "5 · CKD progression (KDIGO G1-G5)",
              description:
                "CKD = kidney damage or GFR <60 mL/min/1.73 m² for more than 3 months. G1 ≥90, G2 60-89, G3a 45-59, G3b 30-44, G4 15-29, G5 <15; albuminuria A1 <30, A2 30-300, A3 >300 mg/g. Hyperfiltration in surviving nephrons raises intraglomerular pressure → glomerulosclerosis → further nephron loss → RAAS activation and hypertension, a self-perpetuating cycle slowed by ACE inhibitors/ARBs and SGLT2 inhibitors. Complications: anaemia (erythropoietin loss), CKD-mineral and bone disorder (phosphate retention, FGF23, low calcitriol), metabolic acidosis and hyperkalaemia.",
            },
          ],
        },
      },
      {
        id: "med-diabetes",
        title: "Diabetes Mellitus",
        highYield: true,
        pyqCount: 20,
        threeDConfig: {
          title: "Diabetes Mellitus — Mechanism to Complications",
          summary:
            "β-cell failure versus insulin resistance, DKA and hyperosmolar state, microvascular and macrovascular complications, and the monitoring that detects them.",
          diagramId: "diabetes",
        },
      },
      {
        id: "med-cad",
        title: "Coronary Artery Disease",
        highYield: true,
        pyqCount: 16,
        threeDConfig: {
          title: "Coronary Artery Disease & Acute Coronary Syndrome",
          summary:
            "Plaque formation and rupture, stable angina versus acute coronary syndrome by ECG and troponin, reperfusion windows and secondary prevention.",
          diagramId: "coronary-artery-disease",
        },
      },
      {
        id: "med-liver",
        title: "Liver Diseases — Hepatitis to Cirrhosis",
        highYield: true,
        pyqCount: 15,
        threeDConfig: {
          title: "Liver Disease — Fibrosis to Portal Hypertension",
          summary:
            "Stellate-cell fibrosis to cirrhosis, portal hypertension with varices, ascites and encephalopathy, and HCC surveillance.",
          diagramId: "cirrhosis-portal-hypertension",
        },
      },
      {
        id: "med-neuro",
        title: "Stroke & Neurological Emergencies",
        highYield: false,
        pyqCount: 9,
        threeDConfig: {
          title: "Stroke & Neurological Emergencies",
          summary:
            "Ischaemic versus haemorrhagic stroke with reperfusion windows, raised intracranial pressure, status epilepticus and neuromuscular crisis.",
          diagramId: "stroke-neuro-emergencies",
        },
      },
      {
        id: "med-infectious",
        title: "Infectious Diseases",
        highYield: false,
        pyqCount: 8,
        threeDConfig: {
          title: "Infectious Disease Emergencies — Sepsis, TB, Dengue",
          summary:
            "The hour-1 sepsis bundle, tuberculosis granuloma and latency with drug actions, and dengue's critical plasma-leak phase.",
          diagramId: "sepsis-tb-dengue",
        },
      },
    ],
  },
  {
    id: "surgery",
    name: "General Surgery",
    phase: "clinical",
    color: "bg-indigo-100 text-indigo-800",
    topics: [
      {
        id: "surg-psc",
        title: "Primary Sclerosing Cholangitis",
        highYield: true,
        pyqCount: 8,
        threeDConfig: {
          title: "Primary Sclerosing Cholangitis",
          summary:
            "Onion-skin periductal fibrosis with multifocal beaded strictures on MRCP, the ulcerative colitis association, cholangiocarcinoma risk and transplantation as the only cure.",
          diagramId: "psc",
        },
      },
      {
        id: "surg-stoma",
        title: "Ileostomy & Colostomy",
        highYield: true,
        pyqCount: 10,
        threeDConfig: {
          title: "Ileostomy & Colostomy — Types and Complications",
          summary:
            "End versus loop stomas, effluent and electrolyte loss by site, high-output ileostomy management and the early and late stoma complications.",
          diagramId: "stoma",
        },
      },
      { id: "surg-marathon", title: "NEET PG Surgery Marathon", highYield: true, pyqCount: 25 },
      {
        id: "surg-hernia",
        title: "Hernias — Types & Management",
        highYield: true,
        pyqCount: 12,
        threeDConfig: {
          title: "Abdominal Wall Hernias",
          summary:
            "Indirect versus direct inguinal hernia relative to the inferior epigastric vessels, femoral hernia and its strangulation risk, and the complication sequence with repair principles.",
          diagramId: "hernia-types",
        },
      },
      {
        id: "surg-thyroid",
        title: "Thyroid Surgery",
        highYield: false,
        pyqCount: 7,
        threeDConfig: {
          title: "Thyroid Surgery — Nerves and Complications",
          summary:
            "The recurrent and external laryngeal nerves, parathyroid preservation, post-operative haematoma as an airway emergency and the timing of hypocalcaemia.",
          diagramId: "thyroid",
        },
      },
      {
        id: "surg-trauma",
        title: "Trauma & Burns",
        highYield: true,
        pyqCount: 11,
        threeDConfig: {
          title: "Trauma & Burns — Primary Survey to Definitive Care",
          summary:
            "The ABCDE primary survey, haemorrhagic shock classes, FAST windows, Parkland resuscitation and damage-control surgery.",
          diagramId: "trauma",
        },
      },
    ],
  },
  {
    id: "obgyn",
    name: "Obstetrics & Gynaecology",
    phase: "clinical",
    color: "bg-pink-100 text-pink-800",
    topics: [
      {
        id: "obgyn-physiology",
        title: "Maternal-Fetal Physiology",
        highYield: true,
        pyqCount: 12,
        threeDConfig: {
          title: "Maternal-Fetal Physiology",
          summary:
            "Plasma volume and cardiac output changes, the 50% rise in GFR, respiratory adaptation with reduced FRC, and the hypercoagulable state with its clinical consequences.",
          diagramId: "maternal-physiology",
        },
      },
      {
        id: "obgyn-preeclampsia",
        title: "Preeclampsia & Eclampsia",
        highYield: true,
        pyqCount: 15,
        threeDConfig: {
          title: "Hypertensive Disorders of Pregnancy",
          summary:
            "Placental ischaemia and endothelial dysfunction, severe features and HELLP, magnesium sulphate for eclampsia and the timing of delivery.",
          diagramId: "preeclampsia",
        },
      },
      {
        id: "obgyn-labour",
        title: "Abnormal Labour & Dystocia",
        highYield: true,
        pyqCount: 11,
        threeDConfig: {
          title: "Abnormal Labour & Dystocia",
          summary:
            "Dystocia by the three Ps, the signs of obstructed labour with Bandl's ring and rupture, the HELPERR sequence for shoulder dystocia and operative delivery.",
          diagramId: "abnormal-labour",
        },
      },
      {
        id: "obgyn-pph",
        title: "PPH & Obstetric Emergencies",
        highYield: true,
        pyqCount: 13,
        threeDConfig: {
          title: "Postpartum Haemorrhage — Causes & Resuscitation",
          summary:
            "The four Ts, tranexamic acid and uterotonics, and the stepwise escalation from balloon tamponade to hysterectomy.",
          diagramId: "postpartum-haemorrhage",
        },
      },
      {
        id: "obgyn-ca-cervix",
        title: "Carcinoma Cervix",
        highYield: true,
        pyqCount: 9,
        threeDConfig: {
          title: "Carcinoma Cervix — HPV to Staging",
          summary:
            "HPV 16/18 E6 and E7 action at the transformation zone, CIN progression, screening by cytology and HPV testing, FIGO staging and surgery versus chemoradiation.",
          diagramId: "ca-cervix",
        },
      },
      {
        id: "obgyn-infertility",
        title: "Infertility",
        highYield: false,
        pyqCount: 6,
        threeDConfig: {
          title: "Infertility — Causes, Workup and Treatment",
          summary:
            "Ovulatory, tubal and male factor causes, the investigation sequence from semen analysis to AMH, and the treatment ladder from ovulation induction to IVF and ICSI.",
          diagramId: "infertility",
        },
      },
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
      {
        id: "peds-neonatal-resus",
        title: "Neonatal Resuscitation",
        highYield: true,
        pyqCount: 10,
        threeDConfig: {
          title: "Neonatal Resuscitation — The First Minutes",
          summary:
            "Assessment at birth, the initial steps, positive pressure ventilation as the priority, 3:1 compressions, adrenaline through the umbilical vein and post-resuscitation care.",
          diagramId: "nrp",
        },
      },
      {
        id: "peds-malnutrition",
        title: "Malnutrition — Kwashiorkor & Marasmus",
        highYield: true,
        pyqCount: 9,
        threeDConfig: {
          title: "Severe Acute Malnutrition — Kwashiorkor & Marasmus",
          summary:
            "Weight-for-height and oedema for classification, the two phenotypes, the lethal complications, and the F-75 stabilisation to F-100 rehabilitation sequence.",
          diagramId: "malnutrition",
        },
      },
      {
        id: "peds-vaccines",
        title: "Immunisation Schedule",
        highYield: true,
        pyqCount: 11,
        threeDConfig: {
          title: "Immunisation Schedule — India",
          summary:
            "Birth doses, the 6/10/14-week primary series, measles-rubella at 9-12 months, boosters at 16-24 months and school-age tetanus-diphtheria.",
          diagramId: "immunisation",
        },
      },
      {
        id: "peds-febrile",
        title: "Febrile Seizures",
        highYield: false,
        pyqCount: 7,
        threeDConfig: {
          title: "Febrile Seizures — Simple, Complex and Counselling",
          summary:
            "The age window and exclusion of meningitis, the immature-brain mechanism, simple versus complex features and the recurrence and epilepsy risks to quote to parents.",
          diagramId: "febrile-seizure",
        },
      },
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
      {
        id: "ortho-hip",
        title: "Hip — Neck of Femur Fractures",
        highYield: true,
        pyqCount: 10,
        threeDConfig: {
          title: "Hip — Neck of Femur Fractures",
          diagramId: "hip-fracture",
          summary:
            "Labelled proximal femur and acetabulum diagram with the joint capsule and the medial circumflex femoral supply, used to classify intracapsular and extracapsular fractures and to explain avascular necrosis and the choice of implant.",
        },
      },
      {
        id: "ortho-spine",
        title: "Spine Injuries",
        highYield: false,
        pyqCount: 7,
        threeDConfig: {
          title: "Spine Injuries — Clearance and Cord Syndromes",
          summary:
            "Cervical spine clearance with the NEXUS criteria, the cord syndromes, neurogenic versus spinal shock, imaging and the timing of decompression.",
          diagramId: "spine-injuries",
        },
      },
      {
        id: "ortho-shoulder",
        title: "Shoulder Dislocation",
        highYield: true,
        pyqCount: 9,
        threeDConfig: {
          title: "Shoulder — Anterior Dislocation & Its Lesions",
          diagramId: "shoulder-dislocation",
          summary:
            "Labelled glenohumeral diagram showing the shallow glenoid, labrum and capsule with the Bankart and Hill-Sachs lesions and the course of the axillary nerve, for anterior dislocation and its complications.",
        },
      },
      {
        id: "ortho-tumours",
        title: "Bone Tumours",
        highYield: true,
        pyqCount: 8,
        threeDConfig: {
          title: "Bone Tumours — Age, Site and Radiographic Pattern",
          summary:
            "Tumours by age and skeletal site — epiphyseal giant cell tumour, metaphyseal osteosarcoma, diaphyseal Ewing sarcoma, axial myeloma and metastases — with the periosteal patterns and biopsy principle.",
          diagramId: "bone-tumours",
        },
      },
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
      {
        id: "ophthal-glaucoma",
        title: "Glaucoma",
        highYield: true,
        pyqCount: 10,
        threeDConfig: {
          title: "Glaucoma — Outflow, Cupping and Treatment",
          summary:
            "Aqueous production and outflow through the trabecular meshwork, open-angle versus angle closure, disc cupping and field loss, and the treatment ladder including acute angle closure.",
          diagramId: "glaucoma",
        },
      },
      {
        id: "ophthal-cataract",
        title: "Cataract",
        highYield: false,
        pyqCount: 7,
        threeDConfig: {
          title: "Cataract — Types, Surgery and Complications",
          summary:
            "Nuclear, cortical and posterior subcapsular types with their causes, biometry, phacoemulsification and intraocular lens implantation, and the complications from PCO to endophthalmitis.",
          diagramId: "cataract",
        },
      },
      {
        id: "ophthal-retinal-detach",
        title: "Retinal Detachment",
        highYield: true,
        pyqCount: 8,
        threeDConfig: {
          title: "Retinal Detachment — Types and Repair",
          summary:
            "Rhegmatogenous, tractional and exudative mechanisms, the flashes and floaters of a retinal break, and pneumatic retinopexy, scleral buckling and vitrectomy.",
          diagramId: "retinal-detachment",
        },
      },
    ],
  },
  {
    id: "ent",
    name: "ENT",
    phase: "clinical",
    color: "bg-fuchsia-100 text-fuchsia-800",
    topics: [
      {
        id: "ent-instruments",
        title: "ENT Instruments",
        highYield: true,
        pyqCount: 11,
        threeDConfig: {
          title: "ENT Instruments — What Each One Is For",
          summary:
            "The tuning fork, nasal and aural specula, operating microscope and angled Hopkins endoscopes, with the structure each examines and its examination or operative use.",
          diagramId: "ent-instruments",
        },
      },
      {
        id: "ent-hearing-loss",
        title: "Hearing Loss — Conductive vs Sensorineural",
        highYield: true,
        pyqCount: 9,
        threeDConfig: {
          title: "Hearing Loss — Conductive vs Sensorineural",
          summary:
            "Localisation with Rinne and Weber, the audiogram and tympanogram pattern, the causes of each type, retrocochlear red flags and rehabilitation from hearing aid to cochlear implant.",
          diagramId: "hearing-loss",
        },
      },
      {
        id: "ent-sinusitis",
        title: "Sinusitis & Complications",
        highYield: false,
        pyqCount: 7,
        threeDConfig: {
          title: "Sinusitis — Drainage and Complications",
          summary:
            "The ostiomeatal complex and sinus drainage, acute versus chronic disease, orbital and intracranial complications including Pott's puffy tumour, and functional endoscopic sinus surgery.",
          diagramId: "sinusitis",
        },
      },
      {
        id: "ent-larynx",
        title: "Laryngeal Carcinoma",
        highYield: true,
        pyqCount: 8,
        threeDConfig: {
          title: "Laryngeal Carcinoma — Site, Staging and Surgery",
          summary:
            "Glottic, supraglottic and subglottic subsites with their lymphatic spread, the risk factors, TNM staging and treatment from laser excision to laryngectomy with neck dissection.",
          diagramId: "laryngeal-carcinoma",
        },
      },
    ],
  },
  {
    id: "dermatology",
    name: "Dermatology",
    phase: "clinical",
    color: "bg-amber-100 text-amber-800",
    topics: [
      {
        id: "derm-leprosy",
        title: "Leprosy — Types & Treatment",
        highYield: true,
        pyqCount: 15,
        threeDConfig: {
          title: "Leprosy — Spectrum and Treatment",
          summary:
            "The Ridley-Jopling spectrum from tuberculoid to lepromatous disease, nerve thickening and deformity, type 1 and type 2 reactions, and multidrug therapy.",
          diagramId: "leprosy",
        },
      },
      {
        id: "derm-scabies",
        title: "Scabies & Fungal Infections",
        highYield: true,
        pyqCount: 10,
        threeDConfig: {
          title: "Scabies — Mite, Burrows and Treatment",
          summary:
            "The mite in the stratum corneum, transmission by prolonged contact, the itchy web-space burrows, crusted scabies in immunosuppression, and treatment of the patient, contacts and fomites.",
          diagramId: "scabies",
        },
      },
      {
        id: "derm-sle",
        title: "SLE & Collagen Disorders",
        highYield: true,
        pyqCount: 9,
        threeDConfig: {
          title: "Lupus Erythematosus — Skin to System",
          summary:
            "Discoid, subacute and systemic lupus, the autoantibody profile with anti-dsDNA and anti-Sm, lupus nephritis and the treatment from photoprotection and hydroxychloroquine to immunosuppression.",
          diagramId: "lupus-erythematosus",
        },
      },
      {
        id: "derm-psoriasis",
        title: "Psoriasis",
        highYield: false,
        pyqCount: 7,
        threeDConfig: {
          title: "Psoriasis — Morphology and Treatment Ladder",
          summary:
            "Accelerated epidermal turnover, the plaque, guttate, pustular and erythrodermic variants, the Auspitz and Koebner signs with nail changes, psoriatic arthritis and the treatment ladder.",
          diagramId: "psoriasis",
        },
      },
    ],
  },
  {
    id: "psychiatry",
    name: "Psychiatry",
    phase: "clinical",
    color: "bg-purple-100 text-purple-800",
    topics: [
      {
        id: "psych-psychopathology",
        title: "Psychopathology — Part 1",
        highYield: true,
        pyqCount: 14,
        threeDConfig: {
          title: "Psychopathology — The Mental State Examination",
          summary:
            "The mental state examination domains in order — appearance, speech, mood and affect, thought form and content, perception, cognition and insight — and the organic versus functional distinction.",
          diagramId: "psychopathology",
        },
      },
      {
        id: "psych-perception",
        title: "Disorders of Perception",
        highYield: true,
        pyqCount: 10,
        threeDConfig: {
          title: "Disorders of Perception",
          summary:
            "Illusion, true hallucination and pseudo-hallucination, hallucinations by modality and the special phenomena of autoscopy, phantom limb and synaesthesia.",
          diagramId: "perception-disorders",
        },
      },
      {
        id: "psych-schizophrenia",
        title: "Schizophrenia",
        highYield: true,
        pyqCount: 12,
        threeDConfig: {
          title: "Schizophrenia — Symptoms, Diagnosis and Treatment",
          summary:
            "The dopamine hypothesis, positive, negative and cognitive symptom clusters, Schneider's first-rank symptoms, the duration criteria, antipsychotics including clozapine and the prognosis.",
          diagramId: "schizophrenia",
        },
      },
      {
        id: "psych-mood",
        title: "Mood Disorders",
        highYield: false,
        pyqCount: 8,
        threeDConfig: {
          title: "Mood Disorders — Depression to Bipolar",
          summary:
            "Depressive and manic episode criteria, bipolar I versus bipolar II, suicide risk and postpartum disorders, and treatment with SSRIs, lithium and ECT.",
          diagramId: "mood-disorders",
        },
      },
      {
        id: "psych-drugs",
        title: "Psychotropic Drugs",
        highYield: true,
        pyqCount: 11,
        threeDConfig: {
          title: "Psychotropic Drugs — Classes and Toxicity",
          summary:
            "Antipsychotics, antidepressants, mood stabilisers and benzodiazepines by mechanism, with the extrapyramidal effects and the serotonin, neuroleptic malignant and lithium toxidromes.",
          diagramId: "psychotropic-drugs",
        },
      },
    ],
  },
  {
    id: "anaesthesia",
    name: "Anaesthesia",
    phase: "clinical",
    color: "bg-rose-100 text-rose-800",
    topics: [
      {
        id: "anaes-intro",
        title: "ABCs of Anaesthesia — Introduction",
        highYield: true,
        pyqCount: 8,
        threeDConfig: {
          title: "General Anaesthesia — From Pre-op to Recovery",
          summary:
            "ASA grading and airway assessment, the anaesthetic triad, airway management, the stages of Guedel and the emergencies of aspiration and malignant hyperthermia.",
          diagramId: "anaesthesia-basics",
        },
      },
      {
        id: "anaes-drugs",
        title: "Vasopressors & Inotropes",
        highYield: true,
        pyqCount: 10,
        threeDConfig: {
          title: "Vasopressors & Inotropes — Receptor to Scenario",
          summary:
            "Alpha-1, beta-1, beta-2 and vasopressin receptors with the agents acting on them, and the choice in septic, cardiogenic and anaphylactic shock with the monitoring used to titrate them.",
          diagramId: "vasopressors-inotropes",
        },
      },
      {
        id: "anaes-regional",
        title: "Regional Anaesthesia",
        highYield: false,
        pyqCount: 7,
        threeDConfig: {
          title: "Regional Anaesthesia — Spinal to Nerve Block",
          summary:
            "Spinal, epidural, combined and peripheral blocks with their levels, the local anaesthetics and adjuvants, post-dural puncture headache, haematoma and local anaesthetic systemic toxicity.",
          diagramId: "regional-anaesthesia",
        },
      },
      {
        id: "anaes-monitoring",
        title: "Anaesthetic Monitoring",
        highYield: false,
        pyqCount: 5,
        threeDConfig: {
          title: "Anaesthetic Monitoring — Standards and Waveforms",
          summary:
            "The mandatory monitors, the capnography waveform and its faults, depth of anaesthesia and neuromuscular monitoring, and the machine check and alarms.",
          diagramId: "anaesthetic-monitoring",
        },
      },
    ],
  },
  {
    id: "radiology",
    name: "Radiology",
    phase: "clinical",
    color: "bg-zinc-100 text-zinc-800",
    topics: [
      {
        id: "radio-mediastinum",
        title: "Imaging of Mediastinum",
        highYield: true,
        pyqCount: 9,
        threeDConfig: {
          title: "Mediastinal Compartments — Masses by Site",
          summary:
            "The anterior, middle and posterior compartments on the lateral film and CT, the four Ts of the anterior mediastinum, neurogenic posterior masses and the imaging and biopsy approach.",
          diagramId: "mediastinum",
        },
      },
      {
        id: "radio-breast",
        title: "Breast Imaging — Case-Based",
        highYield: true,
        pyqCount: 8,
        threeDConfig: {
          title: "Breast Imaging — Mammography to MRI",
          summary:
            "The mammographic views and malignant findings, BI-RADS categories, ultrasound, MRI indications and the triple assessment principle.",
          diagramId: "breast-imaging",
        },
      },
      {
        id: "radio-chest",
        title: "Chest X-Ray Interpretation",
        highYield: true,
        pyqCount: 12,
        threeDConfig: {
          title: "Chest X-Ray — A Systematic Reading",
          summary:
            "Film quality, consolidation with air bronchograms, collapse, effusion, pneumothorax, the silhouette sign and the expected position of every line and tube.",
          diagramId: "chest-xray",
        },
      },
      {
        id: "radio-abdomen",
        title: "Abdominal Imaging",
        highYield: false,
        pyqCount: 7,
        threeDConfig: {
          title: "Abdominal Imaging — Which Test and Which Sign",
          summary:
            "Choosing between plain film, ultrasound, CT and MRI, the signs of obstruction and free gas, and the contrast phases used for liver, pancreas and bowel.",
          diagramId: "abdominal-imaging",
        },
      },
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
