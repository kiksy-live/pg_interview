import type { HeartStructure } from "./heart-types";

export const HEART_INTERNAL: HeartStructure[] = [
  {
    id: "pericardium",
    label: "Pericardium",
    shortLabel: "PC",
    layer: "pericardium",
    color: "#c9b7a2",
    roughness: 0.55,
    focus: [0, 0.4, 0],
    distance: 22,
    animates: "none",
    facts: {
      latin: "Pericardium",
      location:
        "Middle mediastinum, enclosing the heart and the roots of the great vessels; it extends from T5 to T8.",
      shape:
        "Conical fibroserous sac with a fibrous outer layer and a serous inner layer reflected onto the heart as the epicardium.",
      internalFeatures: [
        "Fibrous pericardium fused to the central tendon of the diaphragm.",
        "Serous pericardium: parietal and visceral layers enclosing a 15–50 mL fluid-filled cavity.",
        "Transverse and oblique pericardial sinuses.",
      ],
      wallsAndRelations: [
        "Anterior: body of sternum and costal cartilages; posterior: oesophagus, descending aorta, bronchi.",
        "The phrenic nerves and pericardiophrenic vessels run on the fibrous pericardium.",
      ],
      bloodSupply:
        "Pericardiophrenic artery (internal thoracic), musculo-phrenic and bronchial/esophageal branches of the aorta.",
      venousDrainage: "Pericardiophrenic veins into the brachiocephalic veins.",
      nerveSupply:
        "Phrenic nerve (C3–C5) for somatic pain — hence positional, pleuritic pain; sympathetic fibres for vessels.",
      function:
        "Anchors the heart, prevents overfilling, reduces friction and provides a closed sterile space.",
      clinical: [
        "Acute pericarditis: sharp pleuritic chest pain relieved by sitting forward, pericardial friction rub, diffuse ST elevation and PR depression.",
        "Cardiac tamponade: Beck's triad (hypotension, raised JVP, muffled heart sounds), pulsus paradoxus and electrical alternans.",
        "Pericardiocentesis is performed via the subxiphoid route under ultrasound guidance.",
        "Constrictive pericarditis causes calcification and right heart failure with a pericardial knock.",
        "The phrenic nerves are at risk during pericardiectomy and cardiac surgery.",
      ],
      highYield: [
        "Phrenic nerve lies on the fibrous pericardium — irritation causes referred pain to the shoulder tip (C3–C5).",
        "Tamponade = Beck's triad + pulsus paradoxus + electrical alternans; treat with pericardiocentesis.",
        "Pericarditis ECG: diffuse concave ST elevation with PR depression.",
        "Pericardial fluid volume is only 15–50 mL; rapid accumulation of 150 mL can tamponade.",
      ],
      examQuestions: [
        {
          q: "Why is pericardial pain felt at the shoulder tip?",
          a: "The fibrous pericardium is supplied by the phrenic nerve (C3–C5), whose dermatomes include the supraclavicular area and shoulder.",
        },
        {
          q: "List Beck's triad and explain pulsus paradoxus.",
          a: "Hypotension, raised JVP and muffled heart sounds; pulsus paradoxus is an exaggerated (>10 mmHg) fall in systolic pressure on inspiration because the tamponade prevents right ventricular filling and septal shift reduces LV output.",
        },
      ],
      memoryAid: "Pericardium: phrenic on fibrous layer; tamponade = Beck's triad.",
    },
  },
  {
    id: "papillary-muscles",
    label: "Papillary muscles",
    shortLabel: "PM",
    layer: "internal",
    color: "#a8423a",
    roughness: 0.68,
    focus: [0.7, 0.15, 0.0],
    distance: 9,
    animates: "ventricle",
    facts: {
      latin: "Musculi papillares",
      location:
        "Project from the ventricular walls into the cavities, attached to the ventricular surface of the AV valve leaflets by chordae tendineae.",
      shape:
        "Cone-shaped muscular projections; three in the right ventricle (anterior, posterior, septal) and two in the left (anterolateral, posteromedial).",
      internalFeatures: [
        "Each papillary muscle gives several chordae tendineae.",
        "Anterior papillary muscle of the RV is the largest and most constant.",
        "The posteromedial LV papillary muscle usually has a single blood supply from the PDA.",
      ],
      wallsAndRelations: [
        "Connected to the free wall of the ventricle; contraction tightens the chordae.",
        "The RV septal papillary muscle is related to the conduction system and the moderator band.",
      ],
      bloodSupply:
        "LV: anterolateral from LAD/LCx, posteromedial from PDA (single supply). RV: branches of RCA and LAD.",
      venousDrainage: "Thebesian veins and coronary sinus tributaries.",
      nerveSupply: "Sympathetic fibres; contraction is coordinated with the ventricular myocardium.",
      function:
        "Contract during systole to tense the chordae and prevent leaflet prolapse into the atrium.",
      clinical: [
        "Posteromedial papillary muscle rupture after inferior MI causes acute severe mitral regurgitation and pulmonary oedema.",
        "Papillary muscle dysfunction causes ischaemic mitral regurgitation, often reversible.",
        "Hypertrophied papillary muscles can cause LV outflow obstruction in HCM.",
        "Papillary muscle rupture is a mechanical complication of MI requiring urgent surgery.",
      ],
      highYield: [
        "Posteromedial LV papillary muscle — single blood supply (PDA) — most prone to rupture.",
        "Papillary muscles prevent valve prolapse; chordae anchor the leaflets.",
        "Acute MR after MI = suspect papillary muscle rupture; flash pulmonary oedema.",
      ],
      examQuestions: [
        {
          q: "Which papillary muscle is most vulnerable to ischaemic rupture and why?",
          a: "The posteromedial papillary muscle of the left ventricle, because it usually receives a single blood supply from the posterior descending artery.",
        },
      ],
      memoryAid: "LV: 2 papillary muscles; posteromedial is the 'single-supply' weak link.",
    },
  },
  {
    id: "chordae-tendineae",
    label: "Chordae tendineae",
    shortLabel: "CT",
    layer: "internal",
    color: "#e8dfcf",
    roughness: 0.4,
    focus: [0.65, 1.1, -0.3],
    distance: 9,
    animates: "none",
    facts: {
      latin: "Chordae tendineae",
      location:
        "Run from the apices of the papillary muscles to the free edges and ventricular surfaces of the AV valve leaflets.",
      shape:
        "Fibrous, inelastic cords that branch before inserting; true chordae insert at the free edge, false chordae on the ventricular surface.",
      internalFeatures: [
        "Primary, secondary and tertiary chordae in the mitral apparatus.",
        "Commissural chordae at the leaflet commissures.",
        "Composed of collagen and elastin covered by endothelium.",
      ],
      wallsAndRelations: [
        "Cross the ventricular cavity; they are under tension during systole.",
        "The mitral 'parachute' apparatus includes the annulus, leaflets, chordae and papillary muscles.",
      ],
      bloodSupply: "Avascular — nourished by diffusion from the ventricular blood.",
      venousDrainage: "Not applicable.",
      nerveSupply: "No intrinsic nerves; mechanical tension is the key control.",
      function:
        "Anchor the AV valve leaflets and prevent prolapse during ventricular systole.",
      clinical: [
        "Chordal rupture (myxomatous degeneration, endocarditis, trauma) causes acute mitral regurgitation with a flail leaflet.",
        "Chordal sparing is important in mitral valve repair to preserve LV geometry.",
        "Elongated chords in mitral valve prolapse cause the mid-systolic click.",
      ],
      highYield: [
        "Chordae are avascular and inelastic; they prevent AV valve prolapse.",
        "Flail leaflet = ruptured chordae; acute severe MR.",
        "Mitral valve repair preserves chordae to maintain LV function.",
      ],
      examQuestions: [
        {
          q: "What is the consequence of chordal rupture?",
          a: "Loss of leaflet anchoring causing a flail leaflet and acute severe mitral regurgitation, often presenting with pulmonary oedema.",
        },
      ],
      memoryAid: "Chordae = anchor ropes; rupture = flail leaflet.",
    },
  },
  {
    id: "trabeculae-carneae",
    label: "Trabeculae carneae",
    shortLabel: "TC",
    layer: "internal",
    color: "#8f3730",
    roughness: 0.7,
    focus: [0.9, -1.8, 0.25],
    distance: 9,
    animates: "ventricle",
    facts: {
      latin: "Trabeculae carneae",
      location:
        "Irregular muscular ridges on the inner surface of both ventricles.",
      shape:
        "Network of interlacing muscular bundles projecting into the ventricular cavity; finer and more numerous in the left ventricle.",
      internalFeatures: [
        "Three types: ridges, bridges and pillars (papillary muscles).",
        "The septomarginal trabecula (moderator band) is a specialised bridge in the RV.",
        "The ventricular cavity between trabeculae is the intertrabecular recess.",
      ],
      wallsAndRelations: [
        "Continuous with the ventricular myocardium.",
        "Covered by endocardium.",
      ],
      bloodSupply: "Ventricular branches of the coronary arteries.",
      venousDrainage: "Thebesian veins.",
      nerveSupply: "Sympathetic and parasympathetic fibres.",
      function:
        "Increase the force of contraction and prevent the ventricular wall from sucking inward during systole (maintaining cavity shape).",
      clinical: [
        "Left ventricular non-compaction shows a spongy, hypertrabeculated myocardium with deep recesses and risk of arrhythmia and thromboembolism.",
        "Trabeculae can harbour thrombus in the setting of stasis.",
        "Hypertrabeculation may be seen in athletes and in cardiomyopathy.",
      ],
      highYield: [
        "Trabeculae carneae are more prominent in the right ventricle; they prevent cavity collapse.",
        "Non-compaction = hypertrabeculation + deep recesses; risk of stroke and arrhythmia.",
      ],
      examQuestions: [
        {
          q: "What is the functional importance of trabeculae carneae?",
          a: "They increase contractile efficiency and prevent the ventricular walls from collapsing onto each other during systole, maintaining the cavity.",
        },
      ],
      memoryAid: "Trabeculae = 'meaty beams' inside the ventricles; NC = spongy myocardium.",
    },
  },
  {
    id: "moderator-band",
    label: "Moderator band",
    shortLabel: "MB",
    layer: "internal",
    color: "#8a3a33",
    roughness: 0.68,
    focus: [-0.55, -1.5, 0.9],
    distance: 9,
    animates: "ventricle",
    facts: {
      latin: "Trabecula septomarginalis",
      location:
        "Crosses the right ventricular cavity from the interventricular septum to the anterior papillary muscle.",
      shape:
        "Muscular bridge containing conducting tissue, usually single and prominent.",
      internalFeatures: [
        "Carries the right bundle branch of the atrioventricular bundle.",
        "Often contains a coronary artery branch.",
        "Located near the apex, in the lower third of the RV.",
      ],
      wallsAndRelations: [
        "Related to the anterior papillary muscle and the RV apex.",
        "Can be mistaken for a VSD on imaging if not recognised.",
      ],
      bloodSupply: "Branches of the LAD and RCA.",
      venousDrainage: "Thebesian veins.",
      nerveSupply: "Right bundle branch — conduction tissue.",
      function:
        "Conducts the cardiac impulse rapidly to the right ventricular free wall, coordinating contraction; also prevents overdistension.",
      clinical: [
        "The moderator band is a landmark in VSD repair and a source of idiopathic ventricular premature beats.",
        "Its identification helps distinguish the right from the left ventricle in imaging.",
        "Right bundle branch block delays RV free wall activation because the bundle is carried in this band.",
      ],
      highYield: [
        "Moderator band = RV landmark; carries the right bundle branch.",
        "It is present in the right ventricle and absent in the left.",
        "Right ventricular hypertrophy makes the band more prominent.",
      ],
      examQuestions: [
        {
          q: "Which structure identifies the right ventricle internally and what does it conduct?",
          a: "The moderator band (septomarginal trabecula), which carries the right bundle branch to the anterior papillary muscle and RV free wall.",
        },
      ],
      memoryAid: "Moderator band = right bundle branch bridge; RV only.",
    },
  },
];
