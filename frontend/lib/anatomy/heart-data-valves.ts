import type { HeartStructure } from "./heart-types";

// The four cardiac valves. Fibrous leaflets are paler and glossier than
// myocardium because they are covered by endocardium.

const annulusNote =
  "The annulus fibrosus is part of the fibrous skeleton of the heart and electrically insulates atria from ventricles.";

export const HEART_VALVES: HeartStructure[] = [
  {
    id: "tricuspid-valve",
    label: "Tricuspid valve",
    shortLabel: "TV",
    layer: "valves",
    color: "#e2d2b6",
    roughness: 0.42,
    focus: [-1.55, 1.55, 0.3],
    distance: 10,
    animates: "av",
    valve: "av",
    facts: {
      latin: "Valva tricuspidalis",
      location:
        "Right atrioventricular orifice, between the right atrium and right ventricle, at the level of the 4th–5th intercostal space near the sternum.",
      shape:
        "Three leaflets — anterior, posterior (inferior) and septal — suspended from a large annulus (~11–12 cm circumference, 4–6 cm² orifice).",
      internalFeatures: [
        "Three cusps with a 'sail-like' free edge scalloped by chordal insertions.",
        "Three papillary muscles (anterior largest, posterior, septal).",
        "Chordae tendineae inserting into the free edges and ventricular surfaces of the leaflets.",
        "Commissures between the leaflets.",
      ],
      wallsAndRelations: [
        "Lies superficial to the membranous interventricular septum; the bundle of His and the AV node are close by.",
        "The septal leaflet is related to the VSD and to the conduction axis.",
        annulusNote,
      ],
      bloodSupply:
        "Right coronary artery (atrial and ventricular branches); the septal leaflet is supplied by the AV nodal artery.",
      venousDrainage: "Coronary sinus tributaries.",
      nerveSupply: "Autonomic cardiac plexus; no intrinsic sensory innervation of the leaflets.",
      function:
        "Prevents backflow from the right ventricle into the right atrium during systole; closure produces the T1 component of S1.",
      clinical: [
        "Tricuspid regurgitation causes a pansystolic murmur at the lower left sternal edge with giant v-waves and pulsatile liver.",
        "Ebstein anomaly: apically displaced septal leaflet with an atrialized right ventricle, ASD and WPW; lithium exposure in pregnancy.",
        "Carcinoid syndrome damages the tricuspid and pulmonary valves because serotonin reaches the right heart before pulmonary metabolism.",
        "Right-sided endocarditis is typical in intravenous drug users (Staphylococcus aureus) and often seeds the tricuspid valve.",
      ],
      highYield: [
        "Tricuspid = 3 leaflets, 3 papillary muscles; it is the largest valve orifice.",
        "Carcinoid affects right-sided valves; left-sided involvement requires a right-to-left shunt or bronchial carcinoid.",
        "Ebstein anomaly is associated with maternal lithium and with WPW syndrome.",
        "IV drug endocarditis = tricuspid valve, S. aureus; septic pulmonary emboli.",
      ],
      examQuestions: [
        {
          q: "Why do carcinoid tumours preferentially affect the tricuspid valve?",
          a: "Serotonin and other vasoactive substances from the portal circulation reach the right heart before being inactivated in the lungs, causing plaque-like endocardial fibrosis and leaflet retraction.",
        },
        {
          q: "Which murmur is produced by tricuspid regurgitation and where is it best heard?",
          a: "A pansystolic murmur at the lower left sternal border that increases with inspiration (Carvallo's sign), due to increased right-sided venous return.",
        },
      ],
      memoryAid: "TV: 3-3-3 — 3 leaflets, 3 papillary muscles, 3rd–4th left intercostal space.",
    },
  },
  {
    id: "mitral-valve",
    label: "Mitral valve",
    shortLabel: "MV",
    layer: "valves",
    color: "#e7d8c0",
    roughness: 0.4,
    focus: [0.4, 1.7, -0.8],
    distance: 10,
    animates: "av",
    valve: "av",
    facts: {
      latin: "Valva mitralis",
      location:
        "Left atrioventricular orifice between the left atrium and left ventricle; projects to the 4th intercostal space at the apex.",
      shape:
        "Two unequal leaflets with a saddle-shaped annulus (~9–10 cm circumference, 4–6 cm²): a large anterior (aortic/mural) leaflet and a smaller posterior (mural) leaflet with three scallops (P1–P3).",
      internalFeatures: [
        "Anterior leaflet in fibrous continuity with the aortic root (aortomitral continuity) — the only fibrous continuity between an AV valve and a semilunar valve.",
        "Posterior leaflet scallops P1, P2, P3.",
        "Two papillary muscles: anterolateral and posteromedial.",
        "Primary, secondary and tertiary chordae inserting into the free edge, body and base of the leaflets.",
      ],
      wallsAndRelations: [
        "The anterolateral commissure is near the left border; the posteromedial commissure is near the posteromedial papillary muscle.",
        "The anteromedial papillary muscle has a dual blood supply; the posteromedial one is supplied only by the PDA and is more susceptible to ischaemic rupture.",
        annulusNote,
      ],
      bloodSupply:
        "Circumflex artery and, at the anterior commissure, a branch of the LAD; the posteromedial papillary muscle is supplied by the PDA.",
      venousDrainage: "Great cardiac vein and coronary sinus.",
      nerveSupply: "Autonomic cardiac plexus.",
      function:
        "Guards the left AV orifice; closes at the start of isovolumetric contraction (M1 of S1) and opens at the end of isovolumetric relaxation.",
      clinical: [
        "Rheumatic mitral stenosis produces commissural fusion and a 'fish-mouth' orifice with a loud S1 and an opening snap.",
        "Mitral valve prolapse is myxomatous degeneration with mid-systolic click and late systolic murmur; risk of arrhythmia and endocarditis.",
        "Mitral regurgitation from papillary muscle rupture after inferior MI causes acute pulmonary oedema and a new pansystolic murmur.",
        "Functional MR with annular dilatation is common in dilated cardiomyopathy and is treated with annuloplasty.",
        "Systolic anterior motion (SAM) of the anterior leaflet in HOCM worsens outflow obstruction.",
      ],
      highYield: [
        "Mitral = 2 leaflets, 2 papillary muscles; posterior leaflet has 3 scallops (P1–P3).",
        "Mitral stenosis: loud S1 and opening snap; best heard at the apex, murmur is mid-diastolic (low-pitched, with presystolic accentuation), exacerbated by Valsalva.",
        "Posteromedial papillary muscle is most vulnerable to ischaemic rupture (single blood supply).",
        "Aortomitral continuity means aortic root pathology can affect the mitral valve and vice versa.",
      ],
      examQuestions: [
        {
          q: "A patient develops sudden pulmonary oedema and a new harsh pansystolic murmur after an inferior MI. What is the mechanism?",
          a: "Rupture of the posteromedial papillary muscle (supplied only by the PDA), causing acute severe mitral regurgitation.",
        },
        {
          q: "Where is the mitotic systolic click of mitral valve prolapse heard and what causes it?",
          a: "At the apex; it is caused by sudden tensing of the prolapsing leaflets and is followed by a late systolic murmur of regurgitation.",
        },
      ],
      memoryAid: "Mitral 2 leaflets, 2 papillary muscles; anterior leaflet is the 'aortic' leaflet.",
    },
  },
  {
    id: "pulmonary-valve",
    label: "Pulmonary valve",
    shortLabel: "PV",
    layer: "valves",
    color: "#ddd0bb",
    roughness: 0.45,
    focus: [-1.05, 2.6, 1.05],
    distance: 10,
    animates: "semilunar",
    valve: "semilunar",
    facts: {
      latin: "Valva trunci pulmonalis",
      location:
        "Anterior and superior on the right ventricular outflow tract, at the level of the left 3rd costal cartilage; it is the most anteriorly placed valve.",
      shape:
        "Three semilunar cusps (anterior, right and left) with thin lunules and nodules; no papillary muscles.",
      internalFeatures: [
        "Cusps attached to a fibrous annulus; lunula at the free edge and a central nodule (nodule of Arantius).",
        "Sinus of the pulmonary trunk behind each cusp — no coronary ostia arise here.",
        "Coaptation of the three cusps in diastole closes the orifice.",
      ],
      wallsAndRelations: [
        "Lies anterior to the aortic valve, separated by the infundibulum.",
        "Related to the left auricle and the left coronary artery on its left side.",
        "Typically 1–2 cm above the aortic valve plane — makes it suitable for the pulmonary valve in the Ross procedure.",
      ],
      bloodSupply: "Conus branch of the right coronary artery and branches from the pulmonary trunk.",
      venousDrainage: "Coronary sinus and anterior cardiac veins.",
      nerveSupply: "Autonomic cardiac plexus.",
      function:
        "Prevents regurgitation from the pulmonary trunk into the right ventricle during diastole; closure produces P2 of S2.",
      clinical: [
        "Pulmonary stenosis is classically congenital, associated with tetralogy of Fallot and Noonan syndrome.",
        "Severe stenosis produces a harsh ejection systolic murmur at the left upper sternal edge with an ejection click and a widely split S2.",
        "Balloon pulmonary valvuloplasty is the treatment of choice for isolated valvular stenosis.",
        "Carcinoid syndrome causes pulmonary stenosis and regurgitation.",
      ],
      highYield: [
        "Pulmonary valve is the most anterior valve; the aortic valve is central.",
        "Tetralogy of Fallot = VSD + overriding aorta + RVOT obstruction + RVH.",
        "P2 is delayed in pulmonary stenosis and in RBBB, causing wide splitting of S2.",
      ],
      examQuestions: [
        {
          q: "Why is the pulmonary valve the most suitable valve for a Ross procedure?",
          a: "It is autologous, has similar haemodynamics to the aortic valve and is positioned to be transferred as a pulmonary autograft, with a homograft placed in the pulmonary position.",
        },
        {
          q: "What are the four components of tetralogy of Fallot and which determines severity?",
          a: "VSD, overriding aorta, pulmonary outflow obstruction and right ventricular hypertrophy; the degree of pulmonary stenosis determines the shunt direction and cyanosis.",
        },
      ],
      memoryAid: "Pulmonary = most anterior valve; P2 closes after A2 (A2P2).",
    },
  },
  {
    id: "aortic-valve",
    label: "Aortic valve",
    shortLabel: "AV",
    layer: "valves",
    color: "#e4d5bd",
    roughness: 0.45,
    focus: [0.15, 2.1, -0.5],
    distance: 10,
    animates: "semilunar",
    valve: "semilunar",
    facts: {
      latin: "Valva aortae",
      location:
        "Central valve at the aortic orifice, at the level of the left 3rd intercostal space near the sternum; it is the central valve of the heart.",
      shape:
        "Three semilunar cusps — left coronary, right coronary and non-coronary — each with a sinus of Valsalva; the annulus is the strongest part of the fibrous skeleton.",
      internalFeatures: [
        "Sinus of Valsalva behind each cusp; the right and left coronary sinuses give origin to the coronary arteries.",
        "Lunules and nodules at the free edges.",
        "The membranous interventricular septum lies immediately below the right and non-coronary cusps.",
      ],
      wallsAndRelations: [
        "Related anteriorly to the right ventricular outflow tract and pulmonary valve; posteriorly to the anterior mitral leaflet.",
        "The non-coronary cusp is related to the interatrial septum and the conduction axis.",
        annulusNote,
      ],
      bloodSupply: "Coronary arteries arise from the right and left sinuses; the valve itself is avascular.",
      venousDrainage: "Not applicable (avascular leaflets).",
      nerveSupply: "Autonomic cardiac plexus.",
      function:
        "Prevents aortic regurgitation during diastole; closure produces A2 of S2. Coronary perfusion occurs mainly in diastole.",
      clinical: [
        "Calcific aortic stenosis in the elderly and bicuspid aortic valve in younger patients are the commonest causes; bicuspid valve affects 1–2% of the population.",
        "Severe aortic stenosis causes the triad of angina, syncope and exertional dyspnoea; the murmur is ejection systolic, radiating to the carotids, with a slow-rising pulse.",
        "Aortic regurgitation gives a collapsing pulse, wide pulse pressure and an early diastolic murmur at the left sternal edge.",
        "Transcatheter aortic valve implantation (TAVI) is used in high-risk patients; surgical replacement remains standard for younger patients.",
        "Aortic root dilatation in Marfan syndrome and bicuspid valve predisposes to dissection.",
      ],
      highYield: [
        "Aortic valve is central; the right and left sinuses give off the coronaries.",
        "AS triad: angina, syncope, dyspnoea. Ejection systolic murmur radiating to the carotids; pulsus parvus et tardus.",
        "Bicuspid aortic valve is the commonest congenital cardiac anomaly overall (~1–2%) and predisposes to endocarditis, stenosis and dissection.",
        "Coronary flow is predominantly diastolic — tachycardia impairs LV perfusion.",
      ],
      examQuestions: [
        {
          q: "Which cusps of the aortic valve give origin to the coronary arteries?",
          a: "The right and left coronary cusps, from their respective sinuses of Valsalva; the non-coronary cusp does not.",
        },
        {
          q: "Why does severe aortic stenosis cause syncope on exertion?",
          a: "Fixed obstruction prevents the increase in cardiac output required by exertion, causing cerebral hypoperfusion; arrhythmias and baroreceptor-mediated vasodilatation also contribute.",
        },
      ],
      memoryAid: "Aortic valve: 3 cusps, 2 coronary ostia, 2 diseases (stenosis/regurgitation).",
    },
  },
];
