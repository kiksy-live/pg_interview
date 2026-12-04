// ============================================================
// Vertebral column — structure registry
//
// The BodyParts3D atlas in this project ships the spine as three single
// meshes (spine_cervical, spine_thoracic, spine_lumbar), so individual
// vertebrae are NOT separately selectable in that asset. This registry backs
// the purpose-built SpineLab model, which builds each vertebra, the sacrum,
// the coccyx, the discs, the cord and the sacral landmarks as their own
// meshes — so a click maps to a structure that genuinely exists as geometry.
//
// Every entry states what it is and where it is. Nothing here claims a scanned
// or segmented patient mesh: the SpineLab is an anatomical reconstruction.
// ============================================================

export type SpineRegionId = "cervical" | "thoracic" | "lumbar" | "sacral";

export interface SpineRegion {
  id: SpineRegionId;
  label: string;
  short: string;
  count: string;
  vertebrae: number;
  curve: string;
  summary: string;
  colour: string;
}

export const SPINE_REGIONS: SpineRegion[] = [
  {
    id: "cervical",
    label: "Cervical vertebrae",
    short: "Cervical",
    count: "C1-C7",
    vertebrae: 7,
    curve: "Cervical lordosis (convex anteriorly)",
    summary:
      "Seven small vertebrae with transverse foramina for the vertebral artery; C1 and C2 are specialised for rotation of the head.",
    colour: "#38BDF8",
  },
  {
    id: "thoracic",
    label: "Thoracic vertebrae",
    short: "Thoracic",
    count: "T1-T12",
    vertebrae: 12,
    curve: "Thoracic kyphosis (convex posteriorly)",
    summary:
      "Twelve heart-shaped vertebrae with costal facets for the ribs and long, overlapping spinous processes that limit extension.",
    colour: "#FBBF24",
  },
  {
    id: "lumbar",
    label: "Lumbar vertebrae",
    short: "Lumbar",
    count: "L1-L5",
    vertebrae: 5,
    curve: "Lumbar lordosis (convex anteriorly)",
    summary:
      "Five large, kidney-shaped vertebrae carrying the axial load; their sagittal spinous processes allow lumbar puncture and epidural access.",
    colour: "#34D399",
  },
  {
    id: "sacral",
    label: "Sacrum & coccyx",
    short: "Sacral",
    count: "S1-S5 fused, Co1-Co4",
    vertebrae: 1,
    curve: "Sacral kyphosis",
    summary:
      "Five fused sacral vertebrae transmitting the weight of the trunk to the pelvis, with four pairs of sacral foramina and the coccyx below.",
    colour: "#A78BFA",
  },
];

export type SpineStructureKind = "vertebra" | "landmark" | "disc" | "cord" | "region";

export interface SpineStructure {
  id: string;
  label: string;
  short?: string;
  region: SpineRegionId | "general";
  kind: SpineStructureKind;
  /** Search terms beyond the label: abbreviations, levels, synonyms. */
  aliases?: string[];
  level?: string;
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
}

const cervicalNote =
  "Cervical vertebrae are small and mobile; the transverse foramina transmit the vertebral artery (C6 to C1) and the foramina are absent below C7.";

function vertebra(
  id: string,
  label: string,
  region: SpineRegionId,
  fields: Partial<SpineStructure> & Pick<SpineStructure, "location" | "morphology" | "function" | "clinical" | "exam" | "highYield">
): SpineStructure {
  return {
    id,
    label,
    short: label.split(" ")[0],
    region,
    kind: "vertebra",
    ...fields,
  };
}

const CERVICAL: SpineStructure[] = [
  vertebra("c1", "C1 — Atlas", "cervical", {
    level: "C1",
    aliases: ["atlas", "C1", "first cervical vertebra"],
    location:
      "First cervical vertebra, immediately below the occipital condyles of the skull and above the axis (C2).",
    morphology:
      "Ring-shaped with no vertebral body and no spinous process: an anterior arch, a posterior arch, two lateral masses bearing the superior articular facets for the occipital condyles, and a groove for the vertebral artery on the upper surface of the posterior arch.",
    relations:
      "The dens of C2 lies against the anterior arch, held by the transverse ligament. The vertebral arteries pass through the foramen magnum after leaving the C1 transverse foramina.",
    attachments:
      "Anterior and posterior atlanto-occipital membranes, the apical and alar ligaments of the dens, and the rectus capitis posterior minor on the posterior tubercle.",
    bloodSupply: "Vertebral artery branches and ascending pharyngeal contributors.",
    nerveSupply: "C1 ventral ramus; the C2 dorsal ramus supplies the back of the head (greater occipital nerve).",
    function:
      "Supports the skull and allows about 50% of the nodding (flexion-extension) of the head at the atlanto-occipital joint.",
    clinical:
      "Jefferson's (burst) fracture of the atlas follows axial loading. Atlantoaxial instability in rheumatoid arthritis or Down syndrome can compress the cord.",
    exam: "Name the ligaments that hold the dens against the anterior arch of the atlas.",
    highYield:
      "C1 has no body and no spinous process — a ring of anterior arch, lateral masses and posterior arch.",
  }),
  vertebra("c2", "C2 — Axis", "cervical", {
    level: "C2",
    aliases: ["axis", "C2", "dens", "odontoid process"],
    location: "Second cervical vertebra, between the atlas above and C3 below.",
    morphology:
      "A strong vertebral body bearing the dens (odontoid process) on its upper surface, with large superior articular facets on the body and a stout, often bifid spinous process.",
    relations:
      "The dens articulates with the anterior arch of the atlas; the transverse ligament of the atlas crosses behind the dens and is the main restraint to anterior displacement.",
    attachments:
      "Apical ligament and paired alar ligaments from the dens to the occipital bone; cruciate and transverse ligaments of the atlas.",
    bloodSupply: "Branches of the vertebral artery.",
    nerveSupply: "C2 ventral ramus; the greater occipital nerve arises from its dorsal ramus.",
    function:
      "Provides the pivot for about 50% of the rotation of the head at the atlantoaxial joint.",
    clinical:
      "A dens fracture is the commonest cervical fracture in the elderly after a fall. Hangman's fracture is a bilateral fracture of the C2 pedicles from hyperextension.",
    exam: "Which ligament prevents anterior displacement of the atlas on the axis?",
    highYield:
      "The transverse ligament of the atlas is the key stabiliser of the atlantoaxial joint; rupture causes cord compression.",
  }),
  vertebra("c3", "C3", "cervical", {
    level: "C3",
    aliases: ["C3", "third cervical vertebra"],
    location: "Third cervical vertebra, at the level of the hyoid bone.",
    morphology: "Typical cervical vertebra: small body, bifid spinous process, transverse foramina.",
    function: "Contributes to cervical lordosis and head mobility.",
    clinical: "C3 is a landmark level: the hyoid bone and the bifurcation of the common carotid lie at C3.",
    exam: "Which vertebral level corresponds to the hyoid bone?",
    highYield: "C3 is the first typical cervical vertebra and the level of the hyoid bone.",
  }),
  vertebra("c4", "C4", "cervical", {
    level: "C4",
    aliases: ["C4", "fourth cervical vertebra"],
    location: "Fourth cervical vertebra, at the level of the upper border of the thyroid cartilage.",
    morphology: "Typical cervical: small body, bifid spinous process, transverse foramina.",
    function: "Weight-bearing and movement of the neck.",
    clinical:
      "C4 is the level of the thyroid cartilage and of the carotid bifurcation; diaphragmatic innervation (C3-C5) makes C4 injuries ventilator-dependent.",
    exam: "Why does a complete C4 cord injury cause respiratory failure?",
    highYield: "The diaphragm is supplied by C3, C4 and C5 — 'C3-4-5 keeps the diaphragm alive'.",
  }),
  vertebra("c5", "C5", "cervical", {
    level: "C5",
    aliases: ["C5", "fifth cervical vertebra"],
    location: "Fifth cervical vertebra, at the level of the cricoid cartilage.",
    morphology: "Typical cervical vertebra with a small body and bifid spinous process.",
    function: "Neck movement and support of the cervical lordosis.",
    clinical:
      "C5 is the commonest level of cervical spondylotic radiculopathy; C5 root compression weakens deltoid and biceps and reduces the biceps reflex.",
    exam: "Which root is compressed in C5 radiculopathy and what is the motor deficit?",
    highYield: "C5 root: deltoid and biceps; C6: brachioradialis and wrist extensors; C7: triceps.",
  }),
  vertebra("c6", "C6", "cervical", {
    level: "C6",
    aliases: ["C6", "sixth cervical vertebra", "Chassaignac tubercle"],
    location: "Sixth cervical vertebra, at the level of the cricothyroid membrane and the first tracheal ring.",
    morphology:
      "Typical cervical vertebra whose transverse process bears the prominent anterior tubercle (carotid tubercle of Chassaignac).",
    function: "Supports the neck; its transverse process is a surface landmark for the vertebral artery.",
    clinical:
      "The C6 transverse process is the pressure point for compressing the common carotid, and the level for cricothyroidotomy. The vertebral artery enters the transverse foramen at C6.",
    exam: "Which structure is compressed against the C6 transverse process in an emergency?",
    highYield: "The vertebral artery enters the C6 transverse foramen; C6 is the level of the cricothyroid membrane.",
  }),
  vertebra("c7", "C7 — Vertebra prominens", "cervical", {
    level: "C7",
    aliases: ["C7", "vertebra prominens", "seventh cervical vertebra"],
    location: "Seventh cervical vertebra, the lowest cervical vertebra, at the base of the neck.",
    morphology:
      "Long, non-bifid spinous process that is the most prominent spine felt at the back of the neck; small transverse foramina that do not transmit the vertebral artery.",
    relations: "First thoracic rib articulates with T1 below; the first rib and the apex of the lung lie lateral to it.",
    function: "Transition between the mobile cervical spine and the rigid thoracic spine.",
    clinical:
      "The most reliable level for counting vertebrae clinically. Cervical ribs from C7 can compress the brachial plexus and subclavian artery.",
    exam: "How do you count vertebral levels clinically from the surface?",
    highYield: "C7 is the vertebra prominens — the first spine felt at the base of the neck; its transverse foramen does not carry the vertebral artery.",
  }),
];

const thoracicLabels = [
  "T1",
  "T2",
  "T3",
  "T4",
  "T5",
  "T6",
  "T7",
  "T8",
  "T9",
  "T10",
  "T11",
  "T12",
];

const THORACIC_SPECIFIC: Record<string, Partial<SpineStructure>> = {
  t1: {
    aliases: ["T1", "first thoracic vertebra"],
    location: "First thoracic vertebra, at the level of the first rib and the lung apices.",
    morphology:
      "Heart-shaped body with a full costal facet on the body for the first rib and a facet on the transverse process.",
    clinical:
      "T1 root lesions affect the ulnar intrinsic hand muscles; T1 is the upper border of the sympathetic outflow to the head and neck.",
    exam: "Which vertebral level marks the start of the thoracic sympathetic outflow?",
    highYield: "T1 is the first thoracic vertebra, articulating with the first rib; the sympathetic chain runs in front of the vertebral bodies.",
  },
  t4: {
    aliases: ["T4", "fourth thoracic vertebra", "angle of Louis"],
    location: "Fourth thoracic vertebra, at the level of the sternal angle (angle of Louis) and the carina.",
    morphology: "Heart-shaped thoracic body with costal and transverse facets.",
    clinical:
      "T4 is the dermatome of the nipple and the level of the carina and the azygos vein arch; a T4 sensory level localises a cord lesion.",
    exam: "At which dermatome is the nipple?",
    highYield: "T4 = nipple, sternal angle and carina; T10 = umbilicus; L1 = inguinal ligament.",
  },
  t7: {
    aliases: ["T7", "seventh thoracic vertebra"],
    location: "Seventh thoracic vertebra, at the level of the inferior angle of the scapula.",
    morphology: "Typical thoracic vertebra with long, downward-sloping spinous process.",
    clinical:
      "The inferior angle of the scapula marks T7, useful for counting; T7-T8 is a common level for thoracic disc disease.",
    exam: "Which vertebral level lies at the inferior angle of the scapula?",
    highYield: "The inferior angle of the scapula sits at T7 in the neutral position.",
  },
  t10: {
    aliases: ["T10", "tenth thoracic vertebra"],
    location: "Tenth thoracic vertebra, at the level of the umbilicus.",
    morphology: "Thoracic vertebra with a single costal facet on each side of the body.",
    clinical: "T10 dermatome is the umbilicus; T10-T11 injuries can produce a Beevor's sign.",
    exam: "A patient's sensory level is at the umbilicus. Which cord level is affected?",
    highYield: "T10 dermatome = umbilicus; the cord terminates as the conus medullaris at L1-L2.",
  },
  t11: {
    aliases: ["T11", "eleventh thoracic vertebra"],
    location: "Eleventh thoracic vertebra, the beginning of the thoracolumbar junction.",
    morphology: "Transitional vertebra with costal facets on the pedicle rather than the body.",
    clinical:
      "The thoracolumbar junction (T11-L1) is the commonest site of fracture after a fall from height.",
    exam: "Why is the thoracolumbar junction the commonest fracture site?",
    highYield: "T11-L1 is the thoracolumbar junction — the transition from rigid thoracic to mobile lumbar spine.",
  },
  t12: {
    aliases: ["T12", "twelfth thoracic vertebra"],
    location: "Twelfth thoracic vertebra, at the level of the last rib and the coeliac trunk origin.",
    morphology:
      "Transitional vertebra with a single inferior costal facet; transverse processes are short and bear mammillary bodies.",
    clinical:
      "T12 fractures can damage the conus medullaris; the coeliac trunk arises at T12, and the aorta passes through the diaphragm at T12.",
    exam: "Which structures pass through the diaphragm at T12?",
    highYield: "T12 = aortic hiatus (aorta, thoracic duct, azygos), last rib, conus medullaris level.",
  },
};

const THORACIC: SpineStructure[] = thoracicLabels.map((label, index) => {
  const id = `t${index + 1}`;
  const specific = THORACIC_SPECIFIC[id] ?? {};
  return vertebra(id, label, "thoracic", {
    level: label,
    aliases: [label, `${label} thoracic vertebra`],
    location: `${label}, the ${ordinal(index + 1)} thoracic vertebra.`,
    morphology:
      "Heart-shaped body with superior and inferior costal demifacets, a facet on the transverse process for the rib tubercle, and a long spinous process that slopes downwards and overlaps the vertebra below.",
    relations:
      "Articulates with the head of a rib on its body and with the tubercle of a rib on its transverse process; the cord lies in the vertebral foramen with little spare space.",
    attachments:
      "Costotransverse and costovertebral ligaments; the posterior longitudinal ligament lines the canal behind the body.",
    bloodSupply: "Posterior intercostal arteries and radicular branches.",
    nerveSupply: `T${index + 1} spinal nerve and its dorsal ramus.`,
    function:
      "Supports the rib cage, protects the thoracic viscera and permits limited rotation and lateral flexion; the overlapping spinous processes resist extension.",
    clinical:
      "Thoracic disc herniation is less common than cervical or lumbar because the rib cage and overlapping spinous processes stabilise the segment; thoracic fractures can follow osteoporotic collapse.",
    exam: `${label} — identify it by counting from the first rib or from T12 and the last rib.`,
    highYield:
      "Thoracic vertebrae have costal facets and downward-sloping spinous processes; the spinal canal is narrowest here.",
    ...specific,
  });
});

const LUMBAR_SPECIFIC: Record<string, Partial<SpineStructure>> = {
  l1: {
    aliases: ["L1", "first lumbar vertebra", "conus medullaris"],
    location: "First lumbar vertebra, at the level of the conus medullaris and the renal hila.",
    morphology: "Large kidney-shaped body with short transverse processes bearing mammillary bodies.",
    clinical:
      "The cord ends as the conus medullaris at L1-L2, so cord lesions above this level and cauda equina lesions below differ in their pattern.",
    exam: "At which vertebral level does the spinal cord terminate in the adult?",
    highYield: "The conus medullaris lies at L1-L2; lumbar puncture is performed below L2.",
  },
  l3: {
    aliases: ["L3", "third lumbar vertebra"],
    location: "Third lumbar vertebra, at the level of the umbilicus in the supine position and the aortic bifurcation.",
    morphology: "Large lumbar body with sagittal spinous process and strong pedicles.",
    function: "Transmits load to the sacrum and permits flexion and extension of the trunk.",
    clinical:
      "L3-L4 is a preferred level for lumbar puncture in adults because the cord has ended and the subarachnoid space is wide.",
    exam: "Why is L3-L4 preferred for lumbar puncture?",
    highYield: "The aortic bifurcation is at L4; the iliac crests mark the L4 spinous process (Tuffier's line).",
  },
  l4: {
    aliases: ["L4", "fourth lumbar vertebra", "Tuffier's line"],
    location: "Fourth lumbar vertebra, at the level of the iliac crests and the aortic bifurcation.",
    morphology: "Large lumbar vertebra with a square body seen on anteroposterior radiograph.",
    clinical:
      "Tuffier's line joining the iliac crests crosses the L4 body and is used to choose the lumbar puncture level. L4-L5 is a common level of degenerative disease.",
    exam: "What is Tuffier's line?",
    highYield: "A line between the iliac crests marks the L4 body — the landmark for spinal anaesthesia.",
  },
  l5: {
    aliases: ["L5", "fifth lumbar vertebra", "L5-S1"],
    location: "Fifth lumbar vertebra, the last movable vertebra, sitting on the sacrum.",
    morphology:
      "Wedge-shaped vertebral body, taller anteriorly, with large transverse processes and short spinous process.",
    relations: "Forms the lumbosacral angle with the sacrum; the L5 roots exit here and the cauda equina lies behind.",
    function: "Transfers axial load to the sacrum at the lumbosacral junction.",
    clinical:
      "L5-S1 is the commonest disc prolapse level; a large central prolapse causes cauda equina syndrome, an emergency.",
    exam: "Which level is the commonest site of lumbar disc prolapse?",
    highYield: "L5-S1 prolapse (often L4-L5 too) compresses the L5 or S1 root; saddle anaesthesia and retention indicate cauda equina syndrome.",
  },
};

const LUMBAR: SpineStructure[] = ["L1", "L2", "L3", "L4", "L5"].map((label, index) => {
  const id = `l${index + 1}`;
  const specific = LUMBAR_SPECIFIC[id] ?? {};
  return vertebra(id, label, "lumbar", {
    level: label,
    aliases: [label, `${label} lumbar vertebra`],
    location: `${label}, the ${ordinal(index + 1)} lumbar vertebra, between the thoracic spine and the sacrum.`,
    morphology:
      "Large kidney-shaped body with a short sagittal spinous process, thick pedicles and broad transverse processes; the superior articular process bears a mammillary body.",
    relations:
      "The cauda equina lies in the canal behind the body; the lumbar arteries run on the sides of the body and the psoas major lies anterolateral.",
    attachments:
      "Anterior and posterior longitudinal ligaments, ligamentum flavum between laminae, and the thoracolumbar fascia to the transverse and spinous processes.",
    bloodSupply: "Lumbar arteries and radicular branches.",
    nerveSupply: `L${index + 1} spinal nerve roots and dorsal rami to the paraspinal muscles.`,
    function:
      "Carries most of the axial load of the trunk and permits flexion, extension and lateral flexion; the lumbar lordosis places the body weight posteriorly.",
    clinical:
      "Lumbar disc herniation and degenerative spondylosis are common here because of the lordosis and load; central canal stenosis produces neurogenic claudication.",
    exam: `${label} — count up from the sacrum or down from the last rib; identify its spinous process.`,
    highYield:
      "Lumbar bodies are the largest because they carry the weight of the trunk; L4-L5 and L5-S1 are the commonest motion segments to degenerate.",
    ...specific,
  });
});

export const SACRAL_STRUCTURES: SpineStructure[] = [
  {
    id: "sacrum",
    label: "Sacrum",
    short: "Sacrum",
    region: "sacral",
    kind: "vertebra",
    aliases: ["sacrum", "S1", "S2", "S3", "S4", "S5", "fused sacral vertebrae"],
    level: "S1-S5",
    location:
      "Five fused vertebrae between L5 above and the coccyx below, wedged into the pelvis between the iliac bones.",
    morphology:
      "Triangular wedge: a broad base, a narrow apex, a concave pelvic surface with four pairs of sacral foramina, a convex dorsal surface with the sacral crests, the median sacral canal opening as the sacral hiatus, and a lateral auricular surface.",
    relations:
      "Articulates above with the L5-S1 disc and the L5 inferior articular processes, laterally with the ilium at the sacroiliac joints, and below with the coccyx. The cauda equina lies in the sacral canal.",
    attachments:
      "Iliolumbar, sacrotuberous, sacrospinous and sacroiliac ligaments; the erector spinae from the sacral crest; the pelvic floor from the perineal body and levator ani.",
    bloodSupply: "Median and lateral sacral arteries.",
    nerveSupply: "Sacral spinal nerves S1-S5; the sacral plexus lies on the pelvic surface.",
    function:
      "Transmits the weight of the trunk to the pelvis and acts as the keystone of the pelvic ring, resisting shear at the sacroiliac joints.",
    clinical:
      "Sacral insufficiency fractures in osteoporosis, sacral nerve root compression from a large central disc, sacroiliac joint dysfunction, and the sacral hiatus for caudal epidural access.",
    exam: "Identify the sacral promontory, the auricular surface and the sacral hiatus on the model.",
    highYield:
      "The sacrum has four pairs of sacral foramina for the sacral nerves and the sacral canal ends inferiorly at the sacral hiatus.",
  },
  {
    id: "sacral-promontory",
    label: "Sacral promontory",
    short: "Promontory",
    region: "sacral",
    kind: "landmark",
    aliases: ["promontory", "sacral promontory"],
    location: "The anterior midline upper margin of S1, projecting into the pelvic brim.",
    morphology:
      "A rounded ridge at the anterior edge of the first sacral vertebra where the base of the sacrum meets the pelvic brim.",
    relations:
      "Continuous with the L5-S1 disc above and the pelvic inlet behind; the common iliac vessels and the ureter run near it.",
    function: "Forms the posterior part of the pelvic inlet and is the fixed landmark for the pelvic axis.",
    clinical:
      "The promontory is the landmark for measuring conjugate diameters, for attaching sacral colpopexy mesh and for identifying the S1 level on imaging.",
    exam: "Identify the sacral promontory and state which diameter it helps measure.",
    highYield: "The sacral promontory marks the posterior limit of the pelvic inlet and the diagonal conjugate.",
  },
  {
    id: "sacral-foramina",
    label: "Sacral foramina",
    short: "Foramina",
    region: "sacral",
    kind: "landmark",
    aliases: ["sacral foramina", "anterior sacral foramina", "posterior sacral foramina"],
    location: "Four pairs of openings on the pelvic and dorsal surfaces of the sacrum.",
    morphology:
      "Rounded foramina between the fused sacral segments, larger anteriorly than posteriorly, aligned with the sacral segments.",
    relations:
      "Anterior foramina transmit the ventral rami of S1-S4; posterior foramina transmit the dorsal rami.",
    function: "Passage for the sacral spinal nerves to the pelvis and limb.",
    clinical:
      "Sacral nerve root blocks and neuromodulation electrodes are placed through the posterior foramina; foraminal stenosis causes sacral radiculopathy.",
    exam: "Which nerve roots pass through the sacral foramina?",
    highYield: "Four pairs of sacral foramina carry the S1-S4 roots; the sacral hiatus is the opening of the canal below.",
  },
  {
    id: "coccyx",
    label: "Coccyx",
    short: "Coccyx",
    region: "sacral",
    kind: "vertebra",
    aliases: ["coccyx", "coccygeal vertebrae", "tailbone", "Co1"],
    location: "Below the apex of the sacrum, at the lower end of the vertebral column.",
    morphology:
      "Three to five small fused coccygeal vertebrae, usually with a single coccygeal cornua articulating with the sacral cornua.",
    relations:
      "Articulates with the sacral apex; the anococcygeal raphe and the levator ani attach to it; the lowest sacral nerves pass nearby.",
    attachments: "Anococcygeal ligament, levator ani, gluteus maximus and the sacrotuberous ligaments.",
    function: "Provides a small weight-bearing tripod for sitting and anchors the pelvic floor.",
    clinical:
      "Coccydynia after a fall onto the buttocks or childbirth; treated conservatively, with injection or excision for refractory cases.",
    exam: "Which ligaments attach to the coccyx, and what is coccydynia?",
    highYield: "The coccyx is the vestigial tail — 3-5 fused segments; pain after a fall is coccydynia.",
  },
];

// ── Generic vertebral landmarks ──────────────────────────────

export const SPINE_LANDMARKS: SpineStructure[] = [
  {
    id: "landmark-body",
    label: "Vertebral body",
    short: "Body",
    region: "general",
    kind: "landmark",
    aliases: ["body", "vertebral body", "centrum"],
    location: "The anterior, cylindrical part of each vertebra, stacked to form the anterior column.",
    morphology:
      "A short cylinder of cancellous bone with a cortical shell and a concave waist; cervical bodies are small, thoracic heart-shaped, lumbar kidney-shaped and large.",
    relations:
      "Separated by intervertebral discs; the anterior longitudinal ligament covers its front and the posterior longitudinal ligament its back.",
    attachments: "Anterior and posterior longitudinal ligaments, the intervertebral disc and the basivertebral veins.",
    bloodSupply: "Segmental arteries with nutrient branches entering anteriorly.",
    function: "Carries the axial load of the trunk and transmits it through the discs.",
    clinical:
      "Osteoporotic compression and burst fractures involve the body; lytic metastases commonly appear here first.",
    exam: "Which column of the Denis classification contains the vertebral body?",
    highYield: "The vertebral body is the load-bearing part of the anterior column and the anterior two-thirds of the middle column.",
  },
  {
    id: "landmark-pedicle",
    label: "Pedicle",
    short: "Pedicle",
    region: "general",
    kind: "landmark",
    aliases: ["pedicle", "pedicles"],
    location: "Short bony struts joining the posterior vertebral body to the transverse process and articular mass.",
    morphology: "Two thick, rounded columns angled posterolaterally, with the intervertebral foramen above and below.",
    relations: "Forms the anterior part of the vertebral arch and the roof of the intervertebral foramen.",
    function: "Transfers load from the posterior elements to the body and defines the vertebral foramen.",
    clinical:
      "Pedicle screws are the workhorse of spinal fixation; pedicle fracture in the axis is the Hangman's fracture; pedicle lysis suggests metastasis.",
    exam: "What forms the roof and floor of the intervertebral foramen?",
    highYield: "Pedicle = the strut between body and transverse process; its fracture at C2 is the Hangman's fracture.",
  },
  {
    id: "landmark-lamina",
    label: "Lamina",
    short: "Lamina",
    region: "general",
    kind: "landmark",
    aliases: ["lamina", "laminae"],
    location: "Paired plates extending backwards and medially from the articular masses to the spinous process.",
    morphology: "Flat plates of bone with the ligamentum flavum attached to their anterior surfaces.",
    relations: "Completes the posterior arch and encloses the vertebral foramen.",
    attachments: "Ligamentum flavum anteriorly, interspinous ligament posteriorly.",
    function: "Protects the cord and serves as the target for laminectomy and interlaminar access.",
    clinical: "Laminectomy removes the laminae to decompress the cord or roots; laminotomy preserves them.",
    exam: "Which ligament attaches to the anterior surface of the lamina?",
    highYield: "The ligamentum flavum connects adjacent laminae and is the structure wilted/incised during lumbar puncture and epidural placement.",
  },
  {
    id: "landmark-spinous",
    label: "Spinous process",
    short: "Spinous",
    region: "general",
    kind: "landmark",
    aliases: ["spinous process", "spine of vertebra", "bifid spinous"],
    location: "Midline posterior projection of the vertebral arch.",
    morphology:
      "Cervical spines are short and bifid (except C7), thoracic are long and slope downwards, lumbar are short, thick and sagittal.",
    relations: "Lies between the paraspinal muscles, with the interspinous and supraspinous ligaments behind it.",
    attachments: "Ligamentum nuchae, interspinous and supraspinous ligaments, and the erector spinae.",
    function: "Lever arm for the muscles that extend the spine and a landmark for counting levels.",
    clinical:
      "Lumbar puncture passes through the interspinous space; a spinous process is the surface landmark for midline placement.",
    exam: "How do the spinous processes differ between cervical, thoracic and lumbar regions?",
    highYield: "C7 is the vertebra prominens; lumbar spinous processes are transverse (sagittal) and give the midline for lumbar puncture.",
  },
  {
    id: "landmark-transverse",
    label: "Transverse process",
    short: "Transverse",
    region: "general",
    kind: "landmark",
    aliases: ["transverse process", "costal process"],
    location: "Lateral projection of the vertebral arch on each side.",
    morphology:
      "Cervical processes bear the transverse foramina (and a bifid anterior tubercle), thoracic ones bear costal facets, lumbar ones are long and thin.",
    relations: "Lies deep to the erector spinae; the lumbar arteries and veins cross close to them.",
    attachments: "Costotransverse ligaments in the thorax, thoracolumbar fascia in the lumbar region.",
    function: "Leverage for muscles and rotation, and articulation with the ribs in the thorax.",
    clinical:
      "Cervical transverse processes transmit the vertebral artery; lumbar transverse process fracture suggests severe trauma.",
    exam: "Which foramen do the cervical transverse processes enclose?",
    highYield: "The cervical transverse foramina enclose the vertebral artery from C6 to C1.",
  },
  {
    id: "landmark-facets",
    label: "Superior & inferior articular processes",
    short: "Facets",
    region: "general",
    kind: "landmark",
    aliases: ["articular process", "facet joint", "zygapophyseal joint", "superior articular", "inferior articular"],
    location: "Paired processes with articular facets above and below each vertebra.",
    morphology:
      "Cervical facets are oblique, thoracic coronal, lumbar sagittal; the surfaces are hyaline cartilage-lined.",
    relations: "Form the zygapophyseal (facet) joints with the adjacent vertebra; the capsules are innervated by the dorsal rami.",
    function: "Determine the direction of movement in each region and carry part of the load.",
    clinical:
      "Facet arthropathy causes axial back pain; facet dislocation is a mechanism of locked facets in trauma; the joint is a target of facet blocks.",
    exam: "In which region are the facet joints oriented sagittally, allowing flexion and extension but limiting rotation?",
    highYield: "Facet orientation determines regional movement: cervical oblique (rotation), thoracic coronal (rotation), lumbar sagittal (flexion-extension).",
  },
  {
    id: "landmark-vertebral-foramen",
    label: "Vertebral foramen",
    short: "Foramen",
    region: "general",
    kind: "landmark",
    aliases: ["vertebral foramen", "spinal canal"],
    location: "The opening enclosed by the body, pedicles and laminae of each vertebra.",
    morphology:
      "Triangular in the cervical region, circular in the thoracic and triangular in the lumbar region.",
    relations: "Contains the spinal cord, its meninges and the segmental vessels; successive foramina form the spinal canal.",
    function: "Protects the cord and roots and contains the cerebrospinal fluid.",
    clinical:
      "Canal stenosis compresses the cauda equina and produces neurogenic claudication; the thoracic canal is narrowest, so any space-occupying lesion there is critical.",
    exam: "Why is the thoracic spinal canal the most vulnerable to compression?",
    highYield: "The thoracic vertebral foramen is circular and the cord fills it — thoracic cord compression is poorly tolerated.",
  },
  {
    id: "landmark-intervertebral-foramen",
    label: "Intervertebral foramen",
    short: "IVF",
    region: "general",
    kind: "landmark",
    aliases: ["intervertebral foramen", "neural foramen", "IVF"],
    location: "Between two adjacent pedicles, transmitting the corresponding spinal nerve.",
    morphology:
      "An oval window bounded above and below by pedicles, in front by the disc and body, and behind by the facet joint.",
    relations: "The dorsal root ganglion sits in it; the segmental artery and vein accompany the nerve.",
    function: "Passage for the spinal nerve and segmental vessels out of the canal.",
    clinical:
      "Disc herniation and facet degeneration narrow it and produce radiculopathy; the L5 root exits at L5-S1 below the disc, so a paracentral disc affects the traversing root.",
    exam: "Which structures form the boundaries of the intervertebral foramen?",
    highYield: "The exiting nerve is named for the vertebra above; a disc prolapse compresses the root below the level of the disc.",
  },
  {
    id: "landmark-disc",
    label: "Intervertebral disc",
    short: "Disc",
    region: "general",
    kind: "disc",
    aliases: ["disc", "intervertebral disc", "annulus fibrosus", "nucleus pulposus"],
    location: "Between adjacent vertebral bodies from C2-C3 to L5-S1.",
    morphology:
      "An outer annulus fibrosus of concentric collagen lamellae and an inner gel-like nucleus pulposus; the endplates of hyaline cartilage close it above and below.",
    relations: "Bound to the vertebral endplates and the anterior and posterior longitudinal ligaments; the cord and roots lie behind the posterior aspect.",
    bloodSupply: "Avascular beyond childhood; nutrition by diffusion from the endplate.",
    nerveSupply: "Sinuvertebral nerves from the recurrent meningeal branch reach the outer annulus.",
    function: "Absorbs axial load, permits motion between bodies and defines the intervertebral height.",
    clinical:
      "Degeneration and herniation cause radiculopathy and back pain; the disc is the commonest source of L5-S1 root compression.",
    exam: "Which layer of the disc herniates, and in which direction is it most significant?",
    highYield: "Posterolateral herniation compresses the root in the foramen; a central lumbar herniation can cause cauda equina syndrome.",
  },
  {
    id: "landmark-all",
    label: "Anterior longitudinal ligament",
    short: "ALL",
    region: "general",
    kind: "landmark",
    aliases: ["ALL", "anterior longitudinal ligament"],
    location: "Along the front of the vertebral bodies from the atlas to the sacrum.",
    morphology: "A broad band of longitudinal collagen fibres, thickest in the thoracic region.",
    relations: "Intimately attached to the discs and loosely to the bodies; it lies behind the prevertebral fascia.",
    function: "Limits extension and stabilises the anterior column.",
    clinical:
      "Ossification produces DISH; it is preserved in flexion-distraction injuries, which is why the ALL remains intact in a Chance fracture.",
    exam: "Which ligament is preserved in a Chance fracture, and why?",
    highYield: "A Chance (seatbelt) fracture is a horizontal split through bone and posterior ligaments with the ALL as the hinge.",
  },
  {
    id: "landmark-pll",
    label: "Posterior longitudinal ligament",
    short: "PLL",
    region: "general",
    kind: "landmark",
    aliases: ["PLL", "posterior longitudinal ligament", "tectorial membrane"],
    location: "Inside the vertebral canal, along the back of the vertebral bodies.",
    morphology: "A narrow, denser band that widens over the discs and narrows over the bodies.",
    relations: "Separates the bodies from the cord; the basivertebral veins emerge through it.",
    function: "Resists hyperflexion and limits posterior disc protrusion.",
    clinical:
      "PLL ossification causes cervical myelopathy; its strength is why disc herniation is usually posterolateral rather than central.",
    exam: "Why do discs usually herniate posterolaterally rather than directly posterior?",
    highYield: "The PLL is strongest in the midline, so herniation exits where it is thin — posterolaterally, towards the foramen.",
  },
  {
    id: "landmark-flavum",
    label: "Ligamentum flavum",
    short: "Flavum",
    region: "general",
    kind: "landmark",
    aliases: ["ligamentum flavum", "flaval ligament"],
    location: "Between the laminae of adjacent vertebrae, on the anterior surface of the upper lamina.",
    morphology: "A yellow elastic ligament, thickest in the lumbar region.",
    relations: "Forms the posterior wall of the canal; the epidural space lies in front of it.",
    function: "Limits flexion and helps restore the upright posture; it protects the cord from the lamina.",
    clinical:
      "Hypertrophy narrows the canal; the ligament is punctured during lumbar puncture and is the plane for interlaminar endoscopic access.",
    exam: "Which ligament must be crossed after the interspinous ligament during a lumbar puncture?",
    highYield: "Lumbar puncture order: skin, fascia, interspinous ligament, ligamentum flavum, epidural space, dura, arachnoid.",
  },
  {
    id: "landmark-cord",
    label: "Spinal cord & conus medullaris",
    short: "Cord",
    region: "general",
    kind: "cord",
    aliases: ["spinal cord", "conus medullaris", "cauda equina", "cord"],
    location: "Within the vertebral canal from the foramen magnum to L1-L2 in adults.",
    morphology:
      "A cylinder of nervous tissue with cervical and lumbar enlargements, tapering to the conus medullaris and continuing as the cauda equina.",
    relations: "Surrounded by the meninges and cerebrospinal fluid; the anterior spinal artery lies in the anterior median fissure.",
    bloodSupply: "Anterior spinal artery, paired posterior spinal arteries and radicular arteries including the artery of Adamkiewicz.",
    nerveSupply: "31 pairs of spinal nerves; the cord itself is central nervous system tissue.",
    function: "Conducts ascending sensory and descending motor pathways and integrates segmental reflexes.",
    clinical:
      "Cord injury above L1 gives an upper motor neurone pattern with a sensory level; below L1 the cauda equina gives a lower motor neurone pattern with saddle anaesthesia.",
    exam: "How does a conus medullaris lesion differ from a cauda equina lesion?",
    highYield: "The cord ends at L1-L2; lumbar puncture below L2 avoids it, and cauda equina syndrome is a surgical emergency.",
  },
];

export const SPINE_STRUCTURES: SpineStructure[] = [
  ...CERVICAL,
  ...THORACIC,
  ...LUMBAR,
  ...SACRAL_STRUCTURES,
  ...SPINE_LANDMARKS,
];

export const SPINE_STRUCTURE_BY_ID: Record<string, SpineStructure> = Object.fromEntries(
  SPINE_STRUCTURES.map((structure) => [structure.id, structure])
);

export function getSpineStructure(id: string | null | undefined): SpineStructure | undefined {
  return id ? SPINE_STRUCTURE_BY_ID[id] : undefined;
}

/** Vertebrae in anatomical order (C1 → coccyx); landmarks excluded. */
export const SPINE_VERTEBRAE: SpineStructure[] = SPINE_STRUCTURES.filter(
  (structure) => structure.kind === "vertebra"
);

export function searchSpineStructures(query: string): SpineStructure[] {
  const normalised = query.trim().toLowerCase();
  if (!normalised) return SPINE_STRUCTURES;
  return SPINE_STRUCTURES.filter((structure) => {
    const haystack = [
      structure.label,
      structure.short ?? "",
      structure.id,
      structure.level ?? "",
      structure.region,
      ...(structure.aliases ?? []),
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(normalised);
  });
}

export interface SpineTourStep {
  id: string;
  label: string;
  /** Structure selected when this step starts. */
  focusId: string;
  view: SpineViewId;
  region: SpineRegionId | null;
  description: string;
}

export type SpineViewId =
  | "anterior"
  | "posterior"
  | "left"
  | "right"
  | "superior"
  | "inferior"
  | "reset";

export const SPINE_TOUR: SpineTourStep[] = [
  {
    id: "overview",
    label: "1 · The whole column",
    focusId: "c3",
    view: "left",
    region: null,
    description:
      "Thirty-three vertebrae in five regions: 7 cervical, 12 thoracic, 5 lumbar, 5 fused sacral and 3-4 coccygeal. Seen from the side, the column has four curves — cervical and lumbar lordosis, thoracic and sacral kyphosis — that spring-load the spine and absorb axial load.",
  },
  {
    id: "cervical",
    label: "2 · Cervical spine",
    focusId: "c1",
    view: "posterior",
    region: "cervical",
    description:
      "C1 is a ring with no body, C2 carries the dens, and C7 is the vertebra prominens. Cervical vertebrae are small and mobile, with transverse foramina transmitting the vertebral artery and bifid spinous processes that allow extension.",
  },
  {
    id: "thoracic",
    label: "3 · Thoracic spine",
    focusId: "t7",
    view: "left",
    region: "thoracic",
    description:
      "Twelve thoracic vertebrae articulate with the ribs through costal facets. Their long, downward-sloping spinous processes overlap like roof tiles and prevent hyperextension, and the circular canal leaves little room for the cord.",
  },
  {
    id: "lumbar",
    label: "4 · Lumbar spine",
    focusId: "l4",
    view: "left",
    region: "lumbar",
    description:
      "Five large kidney-shaped vertebrae carry the weight of the trunk. Their sagittal spinous processes and the end of the cord at L1-L2 make L3-L4 and L4-L5 the safe windows for lumbar puncture and epidural anaesthesia.",
  },
  {
    id: "sacrum",
    label: "5 · Sacrum and coccyx",
    focusId: "sacrum",
    view: "posterior",
    region: "sacral",
    description:
      "Five fused vertebrae form the sacrum, with the promontory at its base, four pairs of sacral foramina for the sacral nerves, the sacral canal ending at the hiatus, and the coccyx attached below.",
  },
  {
    id: "landmarks",
    label: "6 · One vertebra in detail",
    focusId: "landmark-pedicle",
    view: "superior",
    region: null,
    description:
      "From above, one vertebra shows the body in front, the pedicles and laminae forming the arch around the vertebral foramen, the transverse processes laterally, the articular facets above and below, and the spinous process behind.",
  },
];

function ordinal(n: number): string {
  const suffix = n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th";
  return `${n}${suffix}`;
}
