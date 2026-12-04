import type { HeartStructure } from "./heart-types";

export const HEART_CORONARY: HeartStructure[] = [
  {
    id: "lad",
    label: "Left anterior descending artery",
    shortLabel: "LAD",
    layer: "coronary",
    color: "#c94a3c",
    roughness: 0.45,
    focus: [1.3, -0.7, 1.45],
    distance: 12,
    animates: "vessel",
    facts: {
      latin: "Ramus interventricularis anterior",
      location:
        "Runs in the anterior interventricular groove from the left main coronary artery toward the apex, giving septal and diagonal branches.",
      shape:
        "Long, straight muscular artery following the groove between the right and left ventricles; it may reach the apex and wrap around it.",
      internalFeatures: [
        "Septal perforators (usually 4–6) diving into the anterior interventricular septum.",
        "Diagonal branches to the anterolateral LV wall.",
        "A distal apical branch.",
      ],
      wallsAndRelations: [
        "Lies on the epicardial surface, crossed by the great cardiac vein proximally.",
        "Supplies the anterior two-thirds of the interventricular septum, anterior LV wall and apex.",
      ],
      bloodSupply: "Branch of the left main coronary artery.",
      venousDrainage: "Anterior interventricular vein (great cardiac vein) accompanies it.",
      nerveSupply: "Sympathetic vasoconstrictor fibres; vagal influence is minimal.",
      function: "Supplies the anterior left ventricle, the anterior septum and the apex — the largest territory of any coronary artery.",
      clinical: [
        "Occlusion causes anterior STEMI (V1–V4); proximal occlusion is the 'widow-maker' with a large territory and high mortality.",
        "LAD disease causes apical akinesia, LV aneurysm and anterior septal rupture.",
        "LAD is the commonest vessel involved in coronary artery disease.",
      ],
      highYield: [
        "LAD supplies the anterior 2/3 of septum, anterior LV and apex; occlusion = V1–V4 changes.",
        "Proximal LAD occlusion is called the widow-maker lesion.",
        "Septal branches from LAD are at risk during septal myectomy.",
      ],
      examQuestions: [
        {
          q: "Which coronary artery is called the widow-maker and why?",
          a: "The proximal LAD, because it supplies a large territory (anterior LV and septum) and occlusion causes massive anterior MI with high mortality.",
        },
        {
          q: "Which ECG leads show changes in an LAD occlusion?",
          a: "V1–V4 (anteroseptal) and V2–V6 with a large anterior infarction.",
        },
      ],
      memoryAid: "LAD = anterior 2/3 septum + anterior LV + apex; V1–V4.",
    },
  },
  {
    id: "lcx",
    label: "Left circumflex artery",
    shortLabel: "LCx",
    layer: "coronary",
    color: "#c25040",
    roughness: 0.45,
    focus: [2.55, 1.15, 0.4],
    distance: 12,
    animates: "vessel",
    facts: {
      latin: "Ramus circumflexus",
      location:
        "Runs in the left atrioventricular groove around the left border to the posterior surface of the heart.",
      shape:
        "Curved artery giving obtuse marginal branches and atrial branches; its size varies with dominance.",
      internalFeatures: [
        "Obtuse marginal branches (usually 1–3) to the lateral LV.",
        "Atrial branches including the sinoatrial nodal branch in ~40% of people (left dominance).",
        "In left dominance, gives the posterior descending artery.",
      ],
      wallsAndRelations: [
        "Lies deep in the atrioventricular groove, related to the coronary sinus and great cardiac vein.",
        "Supplies the lateral and posterior LV wall and part of the left atrium.",
      ],
      bloodSupply: "Branch of the left main coronary artery.",
      venousDrainage: "Great cardiac vein and coronary sinus.",
      nerveSupply: "Sympathetic vasoconstrictor fibres.",
      function: "Supplies the lateral and posterolateral left ventricle and often the SA node.",
      clinical: [
        "Occlusion causes lateral or inferolateral MI with changes in I, aVL, V5–V6.",
        "LCx is a common culprit in 'posterior' MI, which may be missed without posterior leads.",
        "In left dominance, LCx disease can cause AV block and inferior changes.",
      ],
      highYield: [
        "LCx territory: lateral LV (I, aVL, V5–V6) and posterolateral wall.",
        "SA node supply: RCA in ~60%, LCx in ~40%.",
        "The LCx runs in the left AV groove with the coronary sinus.",
      ],
      examQuestions: [
        {
          q: "Which leads show ST elevation in an LCx occlusion?",
          a: "I, aVL, V5 and V6 for lateral involvement; posterior extension is detected with posterior leads V7–V9.",
        },
      ],
      memoryAid: "LCx = lateral; I, aVL, V5–V6.",
    },
  },
  {
    id: "rca",
    label: "Right coronary artery",
    shortLabel: "RCA",
    layer: "coronary",
    color: "#c1473b",
    roughness: 0.45,
    focus: [-2.25, 1.2, 0.5],
    distance: 13,
    animates: "vessel",
    facts: {
      latin: "Arteria coronaria dextra",
      location:
        "Arises from the right aortic sinus, runs in the right atrioventricular groove to the inferior border, then continues posteriorly.",
      shape:
        "C-shaped artery giving conus, SA nodal, acute marginal, AV nodal and posterior descending branches; dominant in ~85% of people.",
      internalFeatures: [
        "Sinoatrial nodal branch in ~60% — arises within 2 cm of the ostium.",
        "Acute marginal branches to the right ventricle.",
        "AV nodal branch at the crux; posterior descending artery in right dominance.",
      ],
      wallsAndRelations: [
        "Runs between the right atrium and right ventricle, then posteriorly to the crux cordis.",
        "Supplies the right atrium, right ventricle, inferior LV and posterior septum.",
      ],
      bloodSupply: "Branch of the aorta from the right coronary sinus.",
      venousDrainage: "Small cardiac vein and coronary sinus tributaries.",
      nerveSupply: "Sympathetic vasoconstrictor fibres; vagal fibres to the SA/AV nodal branches.",
      function: "Supplies the right heart, inferior left ventricle and usually the SA and AV nodes.",
      clinical: [
        "Occlusion causes inferior MI (II, III, aVF) with bradyarrhythmias, AV block and right ventricular infarction.",
        "RV infarction: hypotension with raised JVP and clear lungs; avoid nitrates and diuretics, give fluids.",
        "RCA is the commonest artery involved in inferior MI and in SA/AV nodal ischaemia.",
      ],
      highYield: [
        "RCA supplies the SA node in ~60%, AV node in ~90% (right dominance in 85%).",
        "Inferior MI = II, III, aVF; look for RV involvement with V4R and hypotension.",
        "Right dominance means the RCA gives the posterior descending artery.",
      ],
      examQuestions: [
        {
          q: "A patient with inferior MI becomes hypotensive with a raised JVP and clear lungs. What is the diagnosis and initial management?",
          a: "Right ventricular infarction; give intravenous fluids to maintain preload and avoid nitrates/diuretics, which worsen hypotension.",
        },
        {
          q: "Which coronary artery most commonly supplies the AV node?",
          a: "The right coronary artery via the AV nodal branch, in about 90% of people.",
        },
      ],
      memoryAid: "RCA = right + inferior + nodes; inferior leads II, III, aVF.",
    },
  },
  {
    id: "coronary-sinus",
    label: "Coronary sinus",
    shortLabel: "CS",
    layer: "coronary",
    color: "#506d99",
    roughness: 0.5,
    focus: [-1.35, 1.0, -1.9],
    distance: 12,
    animates: "vessel",
    facts: {
      latin: "Sinus coronarius",
      location:
        "Lies in the posterior part of the coronary groove, between the left atrium and left ventricle, opening into the right atrium near the IVC.",
      shape:
        "Wide venous channel (~3 cm long) formed by the great cardiac vein and draining the cardiac veins.",
      internalFeatures: [
        "Ostium in the right atrium with the valve of the coronary sinus (Thebesian valve).",
        "Tributaries: great cardiac vein, middle cardiac vein, small cardiac vein, posterior vein of the LV, oblique vein of Marshall.",
        "Drains ~60% of the cardiac venous blood.",
      ],
      wallsAndRelations: [
        "Related to the mitral annulus and the circumflex artery in the left AV groove.",
        "The vein of Marshall (oblique vein of the left atrium) is a remnant of the left SVC.",
      ],
      bloodSupply: "Vasa vasorum from atrial branches.",
      venousDrainage: "Drains into the right atrium.",
      nerveSupply: "Sympathetic and parasympathetic fibres.",
      function: "Principal venous drainage of the heart.",
      clinical: [
        "The coronary sinus is used for retrograde cardioplegia in cardiac surgery and for EP mapping.",
        "A persistent left superior vena cava drains into the coronary sinus, dilating it and complicating central line placement.",
        "Coronary sinus thrombosis is rare but can occur after ablation or with hypercoagulability.",
      ],
      highYield: [
        "Coronary sinus drains ~60% of cardiac venous blood into the right atrium.",
        "Persistent left SVC → dilated coronary sinus on echo; may cause a left-to-right shunt.",
        "The valve of the coronary sinus (Thebesian) guards its ostium.",
      ],
      examQuestions: [
        {
          q: "A dilated coronary sinus is seen on echocardiography. What congenital anomaly should be suspected?",
          a: "A persistent left superior vena cava draining into the coronary sinus; it is often asymptomatic but complicates pacemaker/central line placement.",
        },
      ],
      memoryAid: "Coronary sinus: 60% venous return, opens into RA, persistent left SVC dilates it.",
    },
  },
];
