import type { HeartStructure } from "./heart-types";

// Great vessels. Arteries carrying oxygenated blood are warm red;
// pulmonary arteries and systemic veins are blue-violet.

export const HEART_VESSELS: HeartStructure[] = [
  {
    id: "aorta",
    label: "Aorta",
    shortLabel: "Ao",
    layer: "vessels",
    color: "#b23a32",
    roughness: 0.44,
    focus: [0.1, 4.4, 0.45],
    distance: 17,
    animates: "vessel",
    facts: {
      latin: "Aorta",
      location:
        "Begins at the aortic orifice of the left ventricle, ascends to the right of the pulmonary trunk, arches over the left pulmonary artery and descends in the posterior mediastinum.",
      shape:
        "Elastic artery with three parts: ascending (5 cm), arch and descending thoracic aorta; the root is dilated as the sinuses of Valsalva.",
      internalFeatures: [
        "Aortic valve and sinuses at the root.",
        "Arch gives three branches: brachiocephalic trunk, left common carotid and left subclavian arteries.",
        "Ligamentum arteriosum attaches at the concavity of the arch.",
        "Descending thoracic aorta gives posterior intercostal, bronchial and oesophageal branches.",
      ],
      wallsAndRelations: [
        "Ascending aorta is intrapericardial; the arch is related to the trachea, oesophagus, left recurrent laryngeal nerve and left phrenic nerve.",
        "The left vagus and left recurrent laryngeal nerve loop under the arch.",
        "Descending aorta lies to the left of the vertebral column from T5 to T12.",
      ],
      bloodSupply: "Vasa vasorum from intercostal and bronchial arteries.",
      venousDrainage: "Azygos and hemiazygos veins drain the wall.",
      nerveSupply: "Sympathetic fibres and aortic baroreceptor/chemoreceptor afferents via the vagus.",
      function:
        "Elastic reservoir that converts intermittent ventricular ejection into continuous peripheral flow; its recoil maintains diastolic pressure and coronary perfusion.",
      clinical: [
        "Aortic dissection (Stanford A: ascending; B: descending) presents with tearing interscapular pain and pulse deficit; hypertension is the commonest risk factor.",
        "Coarctation causes upper limb hypertension, radiofemoral delay, rib notching (inferior rib borders) and a '3' sign on CXR.",
        "Syphilitic aortitis affects the ascending aorta; Takayasu arteritis affects the arch branches in young women.",
        "Marfan syndrome causes cystic medial degeneration and root dilatation; monitor with echocardiography.",
        "Atherosclerotic thoracic aortic aneurysm may cause dysphagia or hoarseness by compression.",
      ],
      highYield: [
        "Arch branches from right to left: brachiocephalic, left common carotid, left subclavian.",
        "Descending thoracic aorta begins at T5 (aortic hiatus is at T12, passing with the thoracic duct and azygos vein).",
        "Coarctation: rib notching of the 3rd–8th ribs, radiofemoral delay, associated with bicuspid aortic valve.",
        "Aortic dissection: true lumen is compressed; CT shows an intimal flap.",
      ],
      examQuestions: [
        {
          q: "At which vertebral level does the descending thoracic aorta begin and where does it pass through the diaphragm?",
          a: "It begins at T5 (aortic arch) and passes through the aortic hiatus at T12, accompanied by the thoracic duct and azygos vein.",
        },
        {
          q: "A 28-year-old tall man presents with sudden tearing chest pain and a widened mediastinum. What is the diagnosis?",
          a: "Aortic dissection, likely Marfan syndrome with cystic medial degeneration of the ascending aorta (Stanford A).",
        },
      ],
      memoryAid: "Aorta: ascending, arch (3 branches), descending; hiatus at T12.",
    },
  },
  {
    id: "pulmonary-trunk",
    label: "Pulmonary trunk & arteries",
    shortLabel: "PT",
    layer: "vessels",
    color: "#7a6ba6",
    roughness: 0.46,
    focus: [-1.0, 3.5, 0.65],
    distance: 16,
    animates: "vessel",
    facts: {
      latin: "Truncus pulmonalis",
      location:
        "Arises from the right ventricular infundibulum, ascends anteriorly and to the left, then divides into right and left pulmonary arteries.",
      shape:
        "Wide, thin-walled artery (~3 cm) with a short trunk that bifurcates at the level of the aortic arch (T4–T5).",
      internalFeatures: [
        "Pulmonary valve at its origin.",
        "Bifurcation into left and right pulmonary arteries; the left is higher and shorter.",
        "Ligamentum arteriosum connects the left pulmonary artery to the aortic arch.",
      ],
      wallsAndRelations: [
        "Anterior to the ascending aorta and left atrium.",
        "The bifurcation lies below the aortic arch and anterior to the left principal bronchus.",
        "Related to the superficial cardiac plexus at its bifurcation.",
      ],
      bloodSupply: "Bronchial arteries contribute to its vasa vasorum.",
      venousDrainage: "Bronchial veins.",
      nerveSupply: "Sympathetic and vagal fibres from the cardiac plexus; stretch receptors in the wall.",
      function:
        "Carries deoxygenated blood from the right ventricle to the lungs at low pressure (~25/8 mmHg).",
      clinical: [
        "Pulmonary embolism, usually from a deep vein thrombosis, lodges at the bifurcation as a saddle embolus causing acute cor pulmonale.",
        "Pulmonary hypertension (mean PA pressure >20 mmHg) causes RVH and a loud P2.",
        "Tetralogy of Fallot has a stenotic pulmonary outflow tract and a right-to-left shunt.",
        "Persistent ductus arteriosus connects the pulmonary trunk to the descending aorta and causes a continuous machine-like murmur.",
      ],
      highYield: [
        "The pulmonary trunk carries deoxygenated blood — an exception to the artery = oxygenated rule.",
        "Bifurcation level T4/T5; the ligamentum arteriosum is a remnant of the ductus arteriosus.",
        "Saddle embolus at the bifurcation causes sudden dyspnoea, hypoxia and right heart strain.",
      ],
      examQuestions: [
        {
          q: "What is the anatomical basis of a continuous machinery murmur in patent ductus arteriosus?",
          a: "Blood shunts from the high-pressure aorta into the pulmonary artery throughout systole and diastole because aortic pressure exceeds pulmonary pressure in both phases.",
        },
        {
          q: "Which vessel arises from the concavity of the aortic arch?",
          a: "The ligamentum arteriosum, the fibrous remnant of the fetal ductus arteriosus.",
        },
      ],
      memoryAid: "Pulmonary trunk: anterior, deoxygenated, bifurcates at T4/T5, low pressure.",
    },
  },
  {
    id: "superior-vena-cava",
    label: "Superior vena cava",
    shortLabel: "SVC",
    layer: "vessels",
    color: "#4a6fa3",
    roughness: 0.5,
    focus: [-2.95, 4.3, -0.25],
    distance: 14,
    animates: "vessel",
    facts: {
      latin: "Vena cava superior",
      location:
        "Right side of the superior mediastinum, formed by union of the brachiocephalic veins at the level of the right 1st costal cartilage.",
      shape:
        "Valveless venous trunk ~7 cm long, 2 cm diameter, descending vertically to enter the right atrium at the 3rd right costal cartilage.",
      internalFeatures: [
        "No valves; the azygos vein joins it posteriorly at T4.",
        "Receives the right and left brachiocephalic veins, azygos and pericardial/pericardiophrenic veins.",
        "The lower part is intrapericardial.",
      ],
      wallsAndRelations: [
        "Related to the right lung and pleura laterally, the ascending aorta medially, the trachea and right main bronchus posteriorly.",
        "The phrenic nerve runs along its right side; the vagus lies medial to it.",
      ],
      bloodSupply: "Vasa vasorum from internal thoracic and intercostal arteries.",
      venousDrainage: "Drains the head, neck, upper limbs and thorax.",
      nerveSupply: "Sympathetic vasomotor fibres.",
      function: "Returns deoxygenated blood from the upper body to the right atrium.",
      clinical: [
        "SVC syndrome: facial/upper limb swelling, distended neck veins and visible chest wall collaterals; causes include lung cancer, lymphoma, mediastinal fibrosis and thrombosis.",
        "Central venous catheters and pacemaker leads pass through the SVC and can perforate or thrombose it.",
        "The SVC is the landmark for the SA node at the sulcus terminalis.",
      ],
      highYield: [
        "SVC is valveless and formed by the brachiocephalic veins at the right 1st costal cartilage.",
        "Azygos vein joins the SVC at T4 (arch of the azygos).",
        "SVC obstruction causes Pemberton's sign — facial plethora when both arms are raised.",
      ],
      examQuestions: [
        {
          q: "A patient with a Pancoast tumour has facial swelling and distended neck veins. Explain the mechanism.",
          a: "Tumour compression or thrombosis of the superior vena cava raises upper body venous pressure, causing facial and upper limb oedema with collateral venous drainage.",
        },
        {
          q: "Which vein joins the SVC at the level of T4?",
          a: "The azygos vein, arching over the root of the right lung.",
        },
      ],
      memoryAid: "SVC: no valves, 7 cm, enters RA at the 3rd right costal cartilage.",
    },
  },
  {
    id: "inferior-vena-cava",
    label: "Inferior vena cava",
    shortLabel: "IVC",
    layer: "vessels",
    color: "#41608f",
    roughness: 0.5,
    focus: [-2.6, -0.4, -0.6],
    distance: 15,
    animates: "vessel",
    facts: {
      latin: "Vena cava inferior",
      location:
        "Ascends on the right side of the vertebral column from L5 to the right atrium, passing through the caval opening of the diaphragm at T8.",
      shape:
        "Largest vein in the body; formed by the union of the common iliac veins at L5; valveless and 3–4 cm wide.",
      internalFeatures: [
        "Hepatic veins drain into it just below the diaphragm.",
        "Renal, suprarenal, gonadal and lumbar veins also drain into it.",
        "The Eustachian valve at its atrial opening is a fetal remnant.",
      ],
      wallsAndRelations: [
        "Lies retroperitoneal, to the right of the aorta, anterior to the right psoas and sympathetic trunk.",
        "Related anteriorly to the liver, duodenum, head of pancreas and right gonadal vessels.",
      ],
      bloodSupply: "Vasa vasorum from lumbar arteries.",
      venousDrainage: "Drains the lower limbs, pelvis, abdominal wall and abdominal viscera below the diaphragm.",
      nerveSupply: "Sympathetic vasomotor fibres.",
      function: "Returns deoxygenated blood from the lower body and abdominal viscera to the right atrium.",
      clinical: [
        "IVC thrombosis causes lower limb oedema; risk factors include malignancy, prolonged immobility and compression.",
        "The IVC is compressed in pregnancy and by abdominal masses, causing supine hypotension.",
        "IVC filters prevent pulmonary embolism when anticoagulation is contraindicated.",
        "The caval opening at T8 also transmits the right phrenic nerve.",
      ],
      highYield: [
        "Diaphragmatic openings: caval T8, oesophageal T10, aortic T12 — 'I ate 10 eggs at 12'.",
        "IVC has no valves; it is formed at L5 from the common iliac veins.",
        "Hepatic veins drain directly into the IVC.",
      ],
      examQuestions: [
        {
          q: "At which vertebral level does the IVC pass through the diaphragm and what else passes with it?",
          a: "T8; the right phrenic nerve accompanies it through the caval opening.",
        },
        {
          q: "Why does supine hypotension occur in late pregnancy?",
          a: "The gravid uterus compresses the IVC, reducing venous return and cardiac output when the mother lies supine; turning to the left lateral position relieves it.",
        },
      ],
      memoryAid: "IVC: L5 origin, T8 diaphragm, no valves, drains hepatic veins.",
    },
  },
  {
    id: "pulmonary-veins",
    label: "Pulmonary veins",
    shortLabel: "PVs",
    layer: "vessels",
    color: "#b8544a",
    roughness: 0.48,
    focus: [1.75, 2.2, -3.0],
    distance: 15,
    animates: "vessel",
    facts: {
      latin: "Venae pulmonales",
      location:
        "Four veins (two right, two left) enter the posterior wall of the left atrium.",
      shape:
        "Thin-walled valveless veins, ~1.5 cm diameter, formed by union of intrapulmonary veins at the hilum.",
      internalFeatures: [
        "Superior and inferior veins on each side.",
        "No valves at the ostia.",
        "Myocardial sleeves extend onto the veins and are arrhythmogenic.",
      ],
      wallsAndRelations: [
        "Right pulmonary veins pass behind the SVC and right atrium; left pulmonary veins pass anterior to the descending aorta.",
        "Posterior relations: oesophagus and bronchi.",
      ],
      bloodSupply: "Bronchial arteries contribute to the vasa vasorum.",
      venousDrainage: "Drain oxygenated blood to the left atrium.",
      nerveSupply: "Autonomic pulmonary plexus; ganglionated plexuses at the ostia.",
      function: "Carry oxygenated blood from the lungs to the left atrium.",
      clinical: [
        "Pulmonary vein stenosis is a complication of catheter ablation for atrial fibrillation.",
        "Ectopic foci in the pulmonary vein sleeves initiate atrial fibrillation — the target of pulmonary vein isolation.",
        "Pulmonary veno-occlusive disease causes pulmonary hypertension.",
      ],
      highYield: [
        "Pulmonary veins carry oxygenated blood — the second exception to the artery/vein naming rule.",
        "They enter the left atrium posteriorly; there are usually four.",
        "Pulmonary vein isolation is the cornerstone of AF ablation.",
      ],
      examQuestions: [
        {
          q: "How many pulmonary veins usually enter the left atrium and what is their clinical significance?",
          a: "Four — two from each lung; their myocardial sleeves are the commonest source of triggers for atrial fibrillation.",
        },
      ],
      memoryAid: "4 pulmonary veins → posterior LA; oxygenated despite the name 'vein'.",
    },
  },
];
