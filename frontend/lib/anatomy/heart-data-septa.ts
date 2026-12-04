import type { HeartStructure } from "./heart-types";

// Septa and the fossa ovalis.

export const HEART_SEPTA: HeartStructure[] = [
  {
    id: "interventricular-septum",
    label: "Interventricular septum",
    shortLabel: "IVS",
    layer: "septa",
    color: "#9b3f36",
    roughness: 0.66,
    focus: [0.6, -0.9, 0.85],
    distance: 13,
    animates: "none",
    facts: {
      latin: "Septum interventriculare",
      location:
        "Oblique partition between the two ventricles, running from the anterior interventricular groove to the posterior interventricular groove and from the base to the apex.",
      shape:
        "Muscular plate that bulges convexly into the right ventricle; its upper posterior part is a thin fibrous membrane.",
      internalFeatures: [
        "Muscular part (pars muscularis) — thick and trabeculated on both surfaces.",
        "Membranous part (pars membranacea) — thin fibrous sheet just below the aortic valve between the right and non-coronary cusps.",
        "Conducting tissue: the atrioventricular bundle (of His) and bundle branches run in its substance.",
      ],
      wallsAndRelations: [
        "Separates the LV (high pressure) from the RV (low pressure), so it bulges into the RV.",
        "Anteriorly related to the LAD; posteriorly to the posterior descending artery.",
        "Its membranous part is related to the septal leaflet of the tricuspid valve and the aortic root.",
      ],
      bloodSupply:
        "Anterior two-thirds from septal branches of the LAD; posterior third from the posterior descending artery (usually the RCA in right dominance).",
      venousDrainage: "Septal veins draining to the coronary sinus and to the ventricular cavities.",
      nerveSupply:
        "Conducts the cardiac impulse through the bundle of His; sympathetic and vagal modulation occurs at the AV node.",
      function:
        "Electrically and mechanically separates the ventricles while transmitting the conduction impulse from atrium to ventricles.",
      clinical: [
        "Ventricular septal defect is the commonest congenital cardiac anomaly; the perimembranous type is commonest.",
        "Rupture of the septum after anterior MI causes a new harsh pansystolic murmur with cardiogenic shock.",
        "Hypertrophic cardiomyopathy typically causes asymmetric septal hypertrophy with dynamic LV outflow obstruction and systolic anterior motion of the mitral valve.",
        "Septal alcohol ablation or surgical myectomy relieves drug-refractory obstructive HCM.",
      ],
      highYield: [
        "Most common VSD = perimembranous; it lies immediately below the aortic valve and may cause aortic regurgitation.",
        "The bundle of His runs along the posteroinferior margin of the membranous septum — at risk during VSD closure.",
        "HOCM: autosomal dominant, sarcomere mutations (MYH7, MYBPC3), sudden death in young athletes.",
      ],
      examQuestions: [
        {
          q: "Why is the membranous interventricular septum clinically important?",
          a: "It is thin, lies just below the aortic valve and is the commonest site of VSD; the conduction bundle runs along its lower border.",
        },
        {
          q: "Which artery supplies the anterior two-thirds of the interventricular septum?",
          a: "Septal branches of the left anterior descending artery.",
        },
      ],
      memoryAid: "Anterior 2/3 = LAD; posterior 1/3 = PDA. Membranous septum = commonest VSD.",
    },
  },
  {
    id: "interatrial-septum",
    label: "Interatrial septum",
    shortLabel: "IAS",
    layer: "septa",
    color: "#a5544b",
    roughness: 0.6,
    focus: [-1.65, 2.1, -1.45],
    distance: 12,
    animates: "none",
    facts: {
      latin: "Septum interatriale",
      location:
        "Partition between the right and left atria, running obliquely posteroanteriorly and to the left.",
      shape:
        "Thin muscular sheet with a central oval thinning (the fossa ovalis) and a muscular rim (limbus).",
      internalFeatures: [
        "Fossa ovalis — remnant of the foramen ovale, on the right atrial side.",
        "Limbus fossae ovalis — raised muscular rim.",
        "Valve of the foramen ovale on the left atrial side, which persists as a flap.",
      ],
      wallsAndRelations: [
        "Related anteriorly to the aortic root and posteriorly to the pulmonary veins.",
        "Overlaps the atrioventricular node and the tendon of Todaro, forming Koch's triangle with the coronary sinus ostium.",
      ],
      bloodSupply: "Branches of the RCA and circumflex artery.",
      venousDrainage: "Thebesian veins.",
      nerveSupply: "Cardiac plexus; the AV node lies in its lower anterior part.",
      function:
        "Separates the atria; in fetal life the foramen ovale shunts oxygenated umbilical blood from RA to LA.",
      clinical: [
        "Atrial septal defect (ostium secundum) is common and causes a fixed split S2 with a pulmonary flow murmur.",
        "A patent foramen ovale is present in ~25% of adults and permits paradoxical embolism (stroke, decompression illness).",
        "Ostium primum ASD is part of the endocardial cushion defect spectrum with a cleft mitral valve.",
        "A patent foramen ovale is treated by percutaneous closure after cryptogenic stroke in selected patients.",
      ],
      highYield: [
        "Ostium secundum is the commonest ASD; it causes left-to-right shunting with fixed splitting of S2.",
        "The fossa ovalis is on the right atrial side; the valve of the foramen ovale is on the left.",
        "Koch's triangle (tendon of Todaro, coronary sinus ostium, tricuspid annulus) contains the AV node.",
      ],
      examQuestions: [
        {
          q: "Why does an ASD produce a fixed split second heart sound?",
          a: "The left-to-right shunt increases right ventricular stroke volume, delaying pulmonary valve closure; the delay is independent of respiration because RV filling is already maximal.",
        },
        {
          q: "Which structure on the interatrial septum marks the fetal foramen ovale?",
          a: "The fossa ovalis, with its limbus, on the right atrial side.",
        },
      ],
      memoryAid: "ASD = fixed split S2; secundum commonest; PFO = paradoxical embolism.",
    },
  },
  {
    id: "fossa-ovalis",
    label: "Fossa ovalis",
    shortLabel: "FO",
    layer: "septa",
    color: "#b9897c",
    roughness: 0.55,
    focus: [-1.45, 2.0, -1.1],
    distance: 11,
    animates: "none",
    facts: {
      latin: "Fossa ovalis",
      location:
        "Oval depression in the lower part of the right side of the interatrial septum.",
      shape: "Shallow oval depression ~2 cm long, bounded by the limbus fossae ovalis.",
      internalFeatures: [
        "Thin floor formed by the septum primum.",
        "Limbus derived from the septum secundum.",
        "Microscopic patency (PFO) in a quarter of adults.",
      ],
      wallsAndRelations: [
        "Related on its left side to the valve of the foramen ovale and the left atrium.",
        "Lies within Koch's triangle, close to the AV node and coronary sinus ostium.",
      ],
      bloodSupply: "RCA and circumflex atrial branches.",
      venousDrainage: "Thebesian veins.",
      nerveSupply: "Cardiac plexus (autonomic).",
      function:
        "Fetal right-to-left shunt closes functionally within minutes of birth and anatomically over months as the septa fuse.",
      clinical: [
        "Probe patency is common and usually benign.",
        "PFO is associated with cryptogenic stroke, migraine with aura and decompression illness.",
        "Closure is performed percutaneously in selected patients with recurrent cryptogenic stroke.",
      ],
      highYield: [
        "PFO ~25% of adults; ASD is an actual defect, PFO a flap-like patency.",
        "Aneurysm of the interatrial septum is an associated finding with PFO and stroke.",
      ],
      examQuestions: [
        {
          q: "Differentiate a PFO from an ASD.",
          a: "A PFO is a flap valve with no septal tissue deficiency; an ASD is a true defect with left-to-right shunting and volume overload of the right heart.",
        },
      ],
      memoryAid: "Fossa ovalis = scar of the fossa; limbus = secondary septum.",
    },
  },
];
