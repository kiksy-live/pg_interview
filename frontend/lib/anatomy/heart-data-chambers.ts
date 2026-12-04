import type { HeartStructure } from "./heart-types";

// Cardiac chambers. Surface colours follow the convention used in
// anatomical atlases: myocardium in muted muscle red, with the right
// side slightly bluer/darker than the left.

export const HEART_CHAMBERS: HeartStructure[] = [
  {
    id: "right-atrium",
    label: "Right atrium",
    shortLabel: "RA",
    layer: "chambers",
    color: "#8f4a44",
    roughness: 0.62,
    focus: [-2.65, 1.95, 0.35],
    distance: 13,
    animates: "atrium",
    facts: {
      latin: "Atrium dextrum",
      location:
        "Right superior part of the heart, forming the right border; lies to the right of the ascending aorta and anterior to the right pulmonary veins.",
      shape:
        "Roughly quadrilateral chamber with a smooth posterior sinus venarum and a ridged anterior auricle that laps over the aortic root.",
      internalFeatures: [
        "Sinus venarum cavarum — smooth-walled, derived from the embryonic sinus venosus.",
        "Musculi pectinati in the auricle, separated from the sinus by the crista terminalis.",
        "Sulcus terminalis on the epicardial surface marks the crista internally.",
        "Fossa ovalis with an annulus on the interatrial septum.",
        "Valve of the inferior vena cava (Eustachian valve) and valve of the coronary sinus (Thebesian valve).",
        "Openings of the venae cordis minimae (Thebesian veins).",
      ],
      wallsAndRelations: [
        "Wall 2–3 mm thick; anteriorly related to the sternum, laterally to the right lung and pleura.",
        "Posteriorly related to the oesophagus and right principal bronchus.",
        "The right coronary groove separates it from the right ventricle.",
      ],
      bloodSupply:
        "Right coronary artery; the sinoatrial nodal branch arises from the RCA in ~60% of people (circumflex in ~40%).",
      venousDrainage:
        "Anterior cardiac veins drain directly into the atrium; the rest of the atrium drains to the coronary sinus.",
      nerveSupply:
        "Parasympathetic vagal fibres (cardiac branches) and sympathetic fibres from the cervical/upper thoracic ganglia; the SA node lies at the SVC–RA junction.",
      function:
        "Reservoir for systemic venous return; its contraction (atrial kick) contributes up to 20–25% of ventricular filling, more in stiff ventricles.",
      clinical: [
        "Central venous pressure and the jugular venous pulse are read from right atrial pressure: a, c and v waves with x and y descents.",
        "Cannon a-waves occur when the atrium contracts against a closed tricuspid valve (complete heart block, junctional rhythm, VT).",
        "Giant v-waves indicate tricuspid regurgitation.",
        "The RA is the usual site for central line and pacemaker lead placement; perforation causes tamponade.",
      ],
      highYield: [
        "SA node lies at the junction of the SVC and the sulcus terminalis, not inside the atrial appendage.",
        "The Eustachian valve directs fetal IVC blood toward the fossa ovalis — it regresses after birth.",
        "Right atrial enlargement produces a tall, peaked P wave (P pulmonale, >2.5 mm).",
      ],
      examQuestions: [
        {
          q: "A patient with complete heart block has intermittent giant a-waves in the JVP. Explain the mechanism.",
          a: "The right atrium contracts while the tricuspid valve is closed because atrioventricular conduction is dissociated; the pressure wave is transmitted backwards into the jugular vein (cannon a-wave).",
        },
        {
          q: "Which structure separates the smooth and trabeculated parts of the right atrium?",
          a: "The crista terminalis, corresponding externally to the sulcus terminalis; the SA node lies at its upper end.",
        },
      ],
      memoryAid: "Right atrium = receiving hall: SVC above, IVC below, coronary sinus behind.",
    },
  },
  {
    id: "right-ventricle",
    label: "Right ventricle",
    shortLabel: "RV",
    layer: "chambers",
    color: "#93413b",
    roughness: 0.66,
    focus: [-0.35, -0.9, 1.35],
    distance: 13,
    animates: "ventricle",
    facts: {
      latin: "Ventriculus dexter",
      location:
        "Anterior and rightward chamber; most of the sternocostal (anterior) surface of the heart, extending from the coronary groove to the inferior border.",
      shape:
        "Crescent-shaped in cross-section, wrapping around the right side of the left ventricle; the cavity is triangular with an inflow and an outflow portion.",
      internalFeatures: [
        "Trabeculae carneae — irregular muscular ridges.",
        "Three papillary muscles: anterior (largest), posterior and septal.",
        "Moderator band (septomarginal trabecula) crossing the cavity and conducting the right bundle branch.",
        "Supraventricular crest separating the inflow from the smooth infundibulum (conus arteriosus).",
        "Tricuspid orifice and pulmonary orifice.",
      ],
      wallsAndRelations: [
        "Wall 3–5 mm thick; the thin wall is adequate because pulmonary vascular resistance is low.",
        "Anteriorly related to the body of the sternum; the right ventricle is the chamber most likely to be injured in sternal trauma.",
        "Posteriorly it shares the interventricular septum with the left ventricle.",
      ],
      bloodSupply:
        "Right coronary artery via acute marginal branches, with contributions from septal branches of the LAD to the anterior septum.",
      venousDrainage: "Anterior cardiac veins and Thebesian veins drain directly into the cavity.",
      nerveSupply:
        "Sympathetic fibres increase contractility (positive inotropy); parasympathetic influence is minimal on ventricular muscle.",
      function:
        "Pumps the systemic venous return into the pulmonary trunk at low pressure; stroke volume equals that of the left ventricle.",
      clinical: [
        "Right ventricular infarction complicates inferior MI: hypotension, raised JVP and clear lungs; nitrate therapy can be dangerous.",
        "Right ventricular hypertrophy gives a left parasternal heave and a dominant R wave in V1 with right axis deviation.",
        "Arrhythmogenic right ventricular cardiomyopathy causes fibrofatty replacement and ventricular arrhythmias in young athletes.",
        "The moderator band is a surgical landmark during VSD closure and is the source of premature ventricular complexes in some normal hearts.",
      ],
      highYield: [
        "Normal RV wall ≤5 mm vs LV 8–12 mm — the ratio is reversed in pulmonary hypertension.",
        "The infundibulum is smooth because it derives from the embryonic bulbus cordis; tetralogy of Fallot obstructs this region.",
        "RV stroke volume equals LV stroke volume in the steady state (both eject the same cardiac output).",
      ],
      examQuestions: [
        {
          q: "Why does the right ventricle have a thinner wall than the left?",
          a: "It ejects into the low-resistance pulmonary circuit (≈25/8 mmHg), so it needs far less pressure work than the left ventricle (≈120/8 mmHg).",
        },
        {
          q: "Which structure carries the right bundle branch across the right ventricular cavity?",
          a: "The moderator band (septomarginal trabecula), running from the interventricular septum to the anterior papillary muscle.",
        },
      ],
      memoryAid: "RV: thin wall, three papillary muscles, moderator band, crescent shape.",
    },
  },
  {
    id: "left-atrium",
    label: "Left atrium",
    shortLabel: "LA",
    layer: "chambers",
    color: "#a15048",
    roughness: 0.6,
    focus: [-0.45, 2.15, -2.6],
    distance: 14,
    animates: "atrium",
    facts: {
      latin: "Atrium sinistrum",
      location:
        "Posterior part of the heart forming the base; lies anterior to the oesophagus and descending thoracic aorta, posterior to the aortic root.",
      shape:
        "Thin-walled, box-like chamber with a tubular appendage (left atrial appendage) projecting anteriorly and to the left.",
      internalFeatures: [
        "Four pulmonary venous ostia (two left, two right) with no valves.",
        "Musculi pectinati confined to the appendage.",
        "Interatrial septum with the valve of the foramen ovale on its left side.",
        "Mitral orifice anteriorly and inferiorly.",
      ],
      wallsAndRelations: [
        "Wall 2–3 mm thick.",
        "Posterior relations: oesophagus (hence dysphagia in massive enlargement), descending aorta, vagus nerves.",
        "The left atrial appendage lies adjacent to the left pulmonary artery and the left phrenic nerve.",
      ],
      bloodSupply: "Circumflex branch of the left coronary artery and branches of the pulmonary arteries.",
      venousDrainage: "Thebesian veins directly into the cavity.",
      nerveSupply: "Vagal and sympathetic cardiac plexus fibres; ganglionated plexuses around the pulmonary veins are targets in AF ablation.",
      function:
        "Receives oxygenated blood from the lungs and acts as a reservoir and conduit; its contraction adds the final 20% of LV filling.",
      clinical: [
        "Mitral stenosis causes left atrial dilatation, stasis and thrombus, usually in the appendage.",
        "Atrial fibrillation is triggered by foci in the pulmonary vein ostia — the basis of pulmonary vein isolation.",
        "Massive LA enlargement can compress the oesophagus (dysphagia) or the left recurrent laryngeal nerve (Ortner syndrome).",
        "On lateral CXR, LA enlargement fills the retrocardiac space and displaces the oesophagus posteriorly on barium swallow.",
      ],
      highYield: [
        "The left atrium is the most posterior cardiac chamber.",
        "Left atrial appendage thrombus is the commonest source of cardioembolic stroke in AF.",
        "LA enlargement splays the carina (angle >90°) and produces a double density on the right heart border.",
      ],
      examQuestions: [
        {
          q: "Why is the left atrial appendage ligated or occluded in patients with atrial fibrillation?",
          a: "It is the commonest site of stasis and thrombus formation; excluding it reduces cardioembolic stroke risk when anticoagulation is unsuitable.",
        },
        {
          q: "Which chamber lies immediately anterior to the oesophagus?",
          a: "The left atrium — this relationship explains dysphagia with severe left atrial enlargement and the use of transoesophageal echocardiography.",
        },
      ],
      memoryAid: "LA = most posterior chamber; four pulmonary veins in, mitral valve out.",
    },
  },
  {
    id: "left-ventricle",
    label: "Left ventricle",
    shortLabel: "LV",
    layer: "chambers",
    color: "#a13f36",
    roughness: 0.64,
    focus: [1.05, -1.0, 0.6],
    distance: 13,
    animates: "ventricle",
    facts: {
      latin: "Ventriculus sinister",
      location:
        "Left posterior and inferior part of the heart; forms the apex, the left border and most of the diaphragmatic surface.",
      shape:
        "Thick-walled cone with the apex directed anteroinferiorly and to the left; its cavity is circular in cross-section.",
      internalFeatures: [
        "Trabeculae carneae, finer than in the right ventricle.",
        "Two papillary muscles: anterolateral and posteromedial.",
        "Aortic vestibule — the smooth outflow tract below the aortic valve.",
        "Mitral and aortic orifices separated by the anterior leaflet of the mitral valve (aortomitral continuity).",
      ],
      wallsAndRelations: [
        "Wall 8–12 mm thick (about three times the RV).",
        "Anteriorly related to the RV and, through the pericardium, to the left lung and pleura.",
        "Posteriorly related to the descending aorta and oesophagus; inferiorly rests on the diaphragm.",
      ],
      bloodSupply:
        "Left anterior descending artery (anterior wall and anterior two-thirds of septum) and circumflex artery (lateral and posterior wall).",
      venousDrainage: "Great cardiac vein, anterior interventricular vein and posterior veins of the left ventricle into the coronary sinus.",
      nerveSupply: "Sympathetic fibres (β1) increase rate and contractility; vagal fibres have little direct inotropic effect.",
      function:
        "Generates systemic arterial pressure; ejects a stroke volume of ~70 mL at an ejection fraction of 55–70%.",
      clinical: [
        "Left ventricular hypertrophy from hypertension or aortic stenosis produces a sustained heaving apex beat and strain patterns on ECG.",
        "Anterior MI (LAD) causes anteroapical akinesia and predisposes to apical thrombus and aneurysm.",
        "Aortic stenosis produces concentric LVH with a small cavity; aortic regurgitation produces eccentric hypertrophy and dilatation.",
        "The apex is the site for apical 4-chamber echocardiography and for apical thrombus detection.",
      ],
      highYield: [
        "LV wall is 8–12 mm — the thickest chamber; the apex is formed entirely by the left ventricle.",
        "The apex beat is normally in the 5th intercostal space at the midclavicular line, 1 cm medial to it in some texts.",
        "LV end-diastolic pressure is the key determinant of pulmonary congestion in heart failure.",
      ],
      examQuestions: [
        {
          q: "Which chamber forms the cardiac apex?",
          a: "The left ventricle — an important surface anatomy and auscultation landmark.",
        },
        {
          q: "A patient with long-standing hypertension has a heaving apex beat. Which chamber is hypertrophied and why?",
          a: "The left ventricle, because it must generate a higher pressure against increased systemic afterload; the hypertrophy is concentric.",
        },
      ],
      memoryAid: "LV: thickest wall, two papillary muscles, forms the apex.",
    },
  },
];
