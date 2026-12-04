// ============================================================
// Heart model assembly — 25 separately addressable structures
// Coordinates: +X = patient's left, +Y = superior, +Z = anterior.
// 1 unit = 1 cm; adult heart ~12 cm long, 9 cm wide.
// ============================================================

import * as THREE from "three";
import {
  chamberShell,
  ellipsoidShell,
  leaflet,
  leafletFreeEdgePoint,
  plate,
  tube,
} from "./heartGeometry";
import type { HeartStructure } from "@/lib/anatomy/heart-types";
import { HEART_STRUCTURES } from "@/lib/anatomy/heart";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export interface BuiltPart {
  geometry: THREE.BufferGeometry;
  /** Leaflets are scaled about the annulus centre by the cardiac-cycle engine. */
  animated?: boolean;
}

export interface BuiltStructure {
  id: string;
  parts: BuiltPart[];
  /** Local frame for valve leaflets (annulus plane = local XY). */
  position?: [number, number, number];
  quaternion?: [number, number, number, number];
}

export interface ValvePlacement {
  position: [number, number, number];
  normal: [number, number, number];
  radius: number;
  depth: number;
  leaflets: [number, number][];
  semilunar: boolean;
}

export const VALVE_PLACEMENT: Record<string, ValvePlacement> = {
  "tricuspid-valve": {
    position: [-1.55, 1.52, 0.45],
    normal: [0.12, 0.95, 0.28],
    radius: 1.18,
    depth: 0.72,
    leaflets: [
      [-8, 102],
      [112, 222],
      [232, 342],
    ],
    semilunar: false,
  },
  "mitral-valve": {
    position: [0.4, 1.68, -0.72],
    normal: [0.18, 0.9, -0.35],
    radius: 1.02,
    depth: 0.76,
    leaflets: [
      [14, 194],
      [204, 350],
    ],
    semilunar: false,
  },
  "pulmonary-valve": {
    position: [-1.15, 2.5, 0.95],
    normal: [-0.08, 0.95, 0.3],
    radius: 0.62,
    depth: 0.42,
    leaflets: [
      [-4, 116],
      [124, 236],
      [244, 356],
    ],
    semilunar: true,
  },
  "aortic-valve": {
    position: [0.25, 2.05, -0.5],
    normal: [0.05, 0.9, -0.28],
    radius: 0.7,
    depth: 0.48,
    leaflets: [
      [-4, 116],
      [124, 236],
      [244, 356],
    ],
    semilunar: true,
  },
};

export function valveQuaternion(id: string): THREE.Quaternion {
  const p = VALVE_PLACEMENT[id];
  if (!p) return new THREE.Quaternion();
  return new THREE.Quaternion().setFromUnitVectors(
    V(0, 0, 1),
    V(p.normal[0], p.normal[1], p.normal[2]).normalize()
  );
}

function valveWorld(id: string, local: THREE.Vector3): THREE.Vector3 {
  const p = VALVE_PLACEMENT[id];
  const q = valveQuaternion(id);
  return local.clone().applyQuaternion(q).add(V(p.position[0], p.position[1], p.position[2]));
}

function buildValve(id: string): BuiltStructure {
  const p = VALVE_PLACEMENT[id];
  const q = valveQuaternion(id);
  const parts: BuiltPart[] = [];

  // Fibrous annulus.
  const annulus = new THREE.TorusGeometry(p.radius, 0.055, 10, 64);
  annulus.rotateX(0);
  parts.push({ geometry: annulus });

  for (const [a0, a1] of p.leaflets) {
    parts.push({
      geometry: leaflet(p.radius * 0.985, a0, a1, p.depth, {
        semilunar: p.semilunar,
        coapt: p.semilunar ? 0.6 : 0.7,
      }),
      animated: true,
    });
  }

  return {
    id,
    parts,
    position: p.position,
    quaternion: [q.x, q.y, q.z, q.w],
  };
}

function buildPulmonaryTrunk(): THREE.BufferGeometry[] {
  return [
    tube(
      [V(-1.15, 2.35, 0.95), V(-1.15, 3.0, 0.85), V(-0.95, 3.6, 0.62), V(-0.7, 3.95, 0.42)],
      (t) => 0.55 - 0.1 * t,
      { samples: 24 }
    ),
    tube(
      [V(-0.7, 3.95, 0.42), V(0.2, 4.1, 0.2), V(1.2, 4.0, -0.15), V(2.5, 3.7, -0.5)],
      (t) => 0.34 - 0.12 * t,
      { samples: 26 }
    ),
    tube(
      [V(-0.7, 3.95, 0.42), V(-1.6, 3.95, 0.35), V(-2.5, 3.75, 0.2), V(-3.2, 3.45, 0.05)],
      (t) => 0.33 - 0.11 * t,
      { samples: 26 }
    ),
  ];
}

function buildAorta(): THREE.BufferGeometry[] {
  const main = tube(
    [
      V(0.25, 2.05, -0.52),
      V(0.45, 2.9, -0.45),
      V(0.6, 3.7, -0.25),
      V(0.55, 4.35, 0.1),
      V(0.2, 4.8, 0.4),
      V(-0.45, 4.88, 0.72),
      V(-1.05, 4.5, 1.0),
      V(-1.4, 3.7, 1.2),
      V(-1.55, 2.2, 1.3),
      V(-1.6, 0.3, 1.35),
      V(-1.62, -1.6, 1.35),
    ],
    (t) => 0.6 - 0.22 * t,
    { samples: 60, segments: 22 }
  );

  const brachiocephalic = tube(
    [V(0.3, 4.55, 0.42), V(0.36, 5.2, 0.42), V(0.4, 6.1, 0.45)],
    (t) => 0.19 - 0.05 * t,
    { samples: 12, segments: 14 }
  );
  const leftCarotid = tube(
    [V(-0.35, 4.78, 0.65), V(-0.42, 5.4, 0.68), V(-0.48, 6.2, 0.72)],
    (t) => 0.14 - 0.04 * t,
    { samples: 12, segments: 14 }
  );
  const leftSubclavian = tube(
    [V(-0.9, 4.5, 0.94), V(-1.35, 5.1, 0.95), V(-1.85, 5.9, 0.95)],
    (t) => 0.15 - 0.05 * t,
    { samples: 12, segments: 14 }
  );

  return [main, brachiocephalic, leftCarotid, leftSubclavian];
}

function buildCoronaries(): THREE.BufferGeometry[] {
  const lad = tube(
    [
      V(0.55, 2.0, -0.1),
      V(0.32, 1.2, 0.95),
      V(0.2, 0.2, 1.3),
      V(0.2, -1.1, 1.45),
      V(0.3, -2.4, 1.45),
      V(0.45, -3.4, 1.3),
    ],
    (t) => 0.12 - 0.05 * t,
    { samples: 34, segments: 12 }
  );
  const diagonal1 = tube(
    [V(0.28, 0.55, 1.22), V(0.9, -0.1, 1.35), V(1.5, -0.9, 1.25)],
    () => 0.06,
    { samples: 10, segments: 10 }
  );
  const diagonal2 = tube(
    [V(0.24, -0.45, 1.33), V(0.85, -1.1, 1.4), V(1.35, -1.9, 1.25)],
    () => 0.05,
    { samples: 10, segments: 10 }
  );

  const lcx = tube(
    [
      V(0.85, 1.95, -0.55),
      V(1.7, 1.75, -0.15),
      V(2.4, 1.45, 0.35),
      V(2.75, 1.1, 0.95),
      V(2.55, 0.85, 1.5),
    ],
    (t) => 0.1 - 0.04 * t,
    { samples: 28, segments: 12 }
  );
  const marginal = tube(
    [V(2.4, 1.42, 0.4), V(2.75, 0.7, 0.55), V(2.85, -0.2, 0.45)],
    () => 0.055,
    { samples: 10, segments: 10 }
  );

  const rca = tube(
    [
      V(-0.4, 2.05, 0.2),
      V(-1.35, 1.85, 0.95),
      V(-2.2, 1.6, 0.9),
      V(-2.75, 1.2, 0.4),
      V(-2.85, 0.7, -0.35),
      V(-2.55, 0.3, -1.0),
    ],
    (t) => 0.11 - 0.04 * t,
    { samples: 32, segments: 12 }
  );
  const pda = tube(
    [V(-2.55, 0.3, -1.0), V(-1.9, -0.15, -1.9), V(-1.1, -1.0, -2.05), V(-0.5, -2.0, -1.75)],
    (t) => 0.075 - 0.03 * t,
    { samples: 22, segments: 10 }
  );
  const rightMarginal = tube(
    [V(-2.55, 1.35, 0.5), V(-3.0, 0.55, 0.75), V(-3.05, -0.3, 0.55)],
    () => 0.05,
    { samples: 10, segments: 10 }
  );

  return [lad, diagonal1, diagonal2, lcx, marginal, rca, pda, rightMarginal];
}

function buildPapillary(): THREE.BufferGeometry[] {
  // Left ventricle: anterolateral + posteromedial.
  const lvAntero = tube(
    [V(2.1, -0.5, 0.95), V(1.85, 0.3, 1.0), V(1.55, 1.0, 0.9)],
    (t) => 0.38 - 0.22 * t,
    { samples: 12, segments: 14 }
  );
  const lvPostero = tube(
    [V(0.35, -0.6, -1.2), V(0.3, 0.2, -1.15), V(0.25, 1.0, -0.95)],
    (t) => 0.36 - 0.2 * t,
    { samples: 12, segments: 14 }
  );
  // Right ventricle: anterior (largest), posterior, septal.
  const rvAnterior = tube(
    [V(-1.45, -0.8, 1.25), V(-1.55, 0.15, 1.2), V(-1.6, 0.95, 0.95)],
    (t) => 0.36 - 0.2 * t,
    { samples: 12, segments: 14 }
  );
  const rvPosterior = tube(
    [V(-2.05, -0.75, 0.05), V(-2.05, 0.2, 0.2), V(-1.95, 0.95, 0.3)],
    (t) => 0.3 - 0.16 * t,
    { samples: 12, segments: 14 }
  );
  const rvSeptal = tube(
    [V(-0.65, -0.9, 1.05), V(-0.7, 0.05, 1.0), V(-0.8, 0.9, 0.75)],
    (t) => 0.24 - 0.13 * t,
    { samples: 12, segments: 14 }
  );
  return [lvAntero, lvPostero, rvAnterior, rvPosterior, rvSeptal];
}

function buildChordae(): THREE.BufferGeometry[] {
  const geos: THREE.BufferGeometry[] = [];
  const targets: Record<string, [number, number, number][]> = {
    "tricuspid-valve": [
      [-1.5, 0.95, 1.1],
      [-1.9, 0.95, 0.25],
      [-0.8, 0.9, 0.7],
    ],
    "mitral-valve": [
      [1.55, 0.95, 0.85],
      [0.25, 0.95, -0.9],
    ],
  };

  for (const [id, tips] of Object.entries(targets)) {
    const p = VALVE_PLACEMENT[id];
    p.leaflets.forEach(([a0, a1], idx) => {
      const tip = tips[Math.min(idx, tips.length - 1)];
      for (const frac of [0.3, 0.7]) {
        const angle = a0 + (a1 - a0) * frac;
        const local = leafletFreeEdgePoint(p.radius, angle, p.depth, 0.7);
        const from = valveWorld(id, local);
        geos.push(
          tube(
            [V(tip[0], tip[1], tip[2]), from.clone().lerp(V(tip[0], tip[1], tip[2]), 0.5), from],
            () => 0.022,
            { samples: 8, segments: 6, amp: 0 }
          )
        );
      }
    });
  }
  return geos;
}

function buildTrabeculae(): THREE.BufferGeometry[] {
  const geos: THREE.BufferGeometry[] = [];
  // Deterministic ridges inside both ventricular cavities.
  const seeds = Array.from({ length: 18 }, (_, i) => i);
  for (const i of seeds) {
    const theta = (i / seeds.length) * Math.PI * 2 + 0.3;
    const t0 = 0.25 + ((i * 37) % 40) / 100;
    const side = i % 2 === 0 ? 1 : -1;
    const cx = side === 1 ? 0.85 : -1.05;
    const r = (side === 1 ? 1.15 : 0.85) * (1 - t0 * 0.55);
    const points: THREE.Vector3[] = [];
    for (let k = 0; k <= 3; k += 1) {
      const tt = t0 + k * 0.055;
      const ang = theta + k * 0.18;
      points.push(
        V(
          cx + Math.cos(ang) * r * 0.85,
          1.5 - tt * 4.0,
          (side === 1 ? -0.15 : 0.8) + Math.sin(ang) * r * 0.7
        )
      );
    }
    geos.push(tube(points, () => 0.055, { samples: 8, segments: 6, amp: 0.6 }));
  }
  return geos;
}

export type PathologyMode = "normal" | "lvh" | "dcm";

/** Chamber geometry genuinely changes with the pathology, not just its scale. */
const LV_PARAMS: Record<PathologyMode, { wall: number; ring: { x: number; z: number } }> = {
  normal: { wall: 1.18, ring: { x: 2.18, z: 1.86 } },
  lvh: { wall: 1.58, ring: { x: 2.1, z: 1.8 } },
  dcm: { wall: 0.84, ring: { x: 2.52, z: 2.14 } },
};

function buildHeartModel(mode: PathologyMode = "normal"): Record<string, BuiltStructure> {
  const model: Record<string, BuiltStructure> = {};
  const lvParams = LV_PARAMS[mode];
  const add = (id: string, parts: THREE.BufferGeometry[] | BuiltPart[], extra?: Partial<BuiltStructure>) => {
    model[id] = {
      id,
      parts: parts.map((p) => ("geometry" in p ? p : { geometry: p })),
      ...extra,
    };
  };

  // ── Atria ────────────────────────────────────────────────
  const ra = ellipsoidShell(V(-2.55, 1.95, -0.15), V(1.62, 1.72, 1.5), 0.18, {
    seed: 1.3,
    amp: 1.2,
  });
  const raAuricle = ellipsoidShell(V(-1.55, 2.62, 0.95), V(0.72, 0.5, 0.62), 0.1, {
    seed: 2.7,
    amp: 1.4,
    rings: 16,
  });
  add("right-atrium", [ra, raAuricle]);

  const la = ellipsoidShell(V(-0.2, 2.1, -2.1), V(1.95, 1.42, 1.5), 0.18, {
    seed: 4.1,
    amp: 1.1,
  });
  const laAuricle = ellipsoidShell(V(1.4, 2.32, -1.6), V(0.62, 0.46, 0.55), 0.09, {
    seed: 5.2,
    amp: 1.3,
    rings: 14,
  });
  add("left-atrium", [la, laAuricle]);

  // ── Ventricles (real cavity + wall thickness) ────────────
  const lv = chamberShell(
    V(0.85, 1.6, -0.15),
    V(1.62, -4.25, 0.95),
    lvParams.ring,
    (t) => lvParams.wall * (1 - 0.78 * t) + 0.12,
    { seed: 0.7, amp: 1.1, samples: 30 }
  );
  const lvOutflow = tube(
    [V(0.6, 1.15, -0.25), V(0.4, 1.7, -0.45), V(0.28, 2.02, -0.5)],
    (t) => 0.92 - 0.2 * t,
    { samples: 10, segments: 22 }
  );
  add("left-ventricle", [lv, lvOutflow]);

  const rv = chamberShell(
    V(-1.05, 1.5, 0.78),
    V(-0.25, -3.45, 1.35),
    { x: 1.64, z: 1.24 },
    (t) => 0.36 * (1 - 0.5 * t) + 0.1,
    {
      seed: 2.2,
      amp: 1.5,
      samples: 28,
      bow: (t) => V(-0.3 * Math.sin(Math.PI * t), 0, 0.35 * Math.sin(Math.PI * t)),
    }
  );
  const rvOutflow = tube(
    [V(-1.15, 1.1, 0.85), V(-1.2, 1.75, 0.92), V(-1.15, 2.42, 0.95)],
    (t) => 0.78 - 0.16 * t,
    { samples: 10, segments: 22 }
  );
  add("right-ventricle", [rv, rvOutflow]);

  // ── Septa ───────────────────────────────────────────────
  const ivsNormal = V(-0.99, -0.096, 0.099).normalize();
  const ivsThickness = mode === "lvh" ? 0.32 : mode === "dcm" ? 0.14 : 0.18;
  const ivs = plate(
    (u, v) => {
      const base = V(0.05, 1.55, 0.55);
      const vertical = V(0.5, -4.85, 0.4);
      const width = V(0.1, 0, 1).normalize();
      const w = 1.2 * (1 - 0.48 * u);
      return base
        .clone()
        .addScaledVector(vertical, u)
        .addScaledVector(width, (v - 0.5) * w)
        .addScaledVector(ivsNormal, -0.32 * Math.sin(Math.PI * v) * (1 - 0.4 * u));
    },
    ivsNormal,
    ivsThickness,
    20,
    18
  );
  add("interventricular-septum", [ivs]);

  const iasNormal = V(0.75, 0, -0.66).normalize();
  const ias = plate(
    (u, v) => {
      const base = V(-1.62, 1.45, -1.2);
      const vertical = V(-0.22, 1.45, -0.28);
      const width = V(0.66, 0, 0.75).normalize();
      return base
        .clone()
        .addScaledVector(vertical, u)
        .addScaledVector(width, (v - 0.5) * 1.2);
    },
    iasNormal,
    0.09,
    16,
    14
  );
  add("interatrial-septum", [ias]);

  const fossa = plate(
    (u, v) => {
      const c = V(-1.5, 1.98, -1.06);
      const up = V(-0.14, 1, -0.14).normalize();
      const across = V(0.66, 0, 0.75).normalize();
      return c
        .clone()
        .addScaledVector(up, (u - 0.5) * 0.95)
        .addScaledVector(across, (v - 0.5) * 0.82)
        .addScaledVector(iasNormal, -0.05 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v));
    },
    iasNormal,
    0.035,
    12,
    12
  );
  add("fossa-ovalis", [fossa]);

  // ── Valves ──────────────────────────────────────────────
  for (const id of Object.keys(VALVE_PLACEMENT)) {
    model[id] = buildValve(id);
  }

  // ── Great vessels ───────────────────────────────────────
  add("aorta", buildAorta());
  add("pulmonary-trunk", buildPulmonaryTrunk());

  add("superior-vena-cava", [
    tube(
      [V(-2.92, 5.6, -0.2), V(-2.82, 4.4, -0.2), V(-2.68, 3.2, -0.15), V(-2.58, 2.5, -0.1)],
      (t) => 0.44 - 0.03 * t,
      { samples: 18, segments: 18 }
    ),
  ]);
  add("inferior-vena-cava", [
    tube(
      [V(-2.45, -3.0, -0.55), V(-2.5, -1.4, -0.45), V(-2.55, 0.2, -0.38), V(-2.58, 1.0, -0.32)],
      (t) => 0.52 - 0.04 * t,
      { samples: 18, segments: 18 }
    ),
  ]);

  add("pulmonary-veins", [
    tube(
      [V(2.7, 3.15, -3.2), V(1.7, 2.7, -2.7), V(0.9, 2.35, -2.3)],
      (t) => 0.3 - 0.05 * t,
      { samples: 12, segments: 14 }
    ),
    tube(
      [V(2.6, 0.65, -3.3), V(1.7, 1.15, -2.8), V(0.9, 1.5, -2.4)],
      (t) => 0.29 - 0.05 * t,
      { samples: 12, segments: 14 }
    ),
    tube(
      [V(-3.2, 3.0, -3.1), V(-2.1, 2.65, -2.7), V(-1.35, 2.35, -2.3)],
      (t) => 0.29 - 0.05 * t,
      { samples: 12, segments: 14 }
    ),
    tube(
      [V(-3.1, 0.8, -3.2), V(-2.1, 1.25, -2.8), V(-1.35, 1.55, -2.45)],
      (t) => 0.28 - 0.05 * t,
      { samples: 12, segments: 14 }
    ),
  ]);

  // ── Coronary circulation ────────────────────────────────
  const coronaries = buildCoronaries();
  add("lad", coronaries.slice(0, 3));
  add("lcx", coronaries.slice(3, 5));
  add("rca", coronaries.slice(5));
  add("coronary-sinus", [
    tube(
      [V(-0.55, 1.0, -2.25), V(-1.4, 1.2, -1.95), V(-2.2, 1.38, -1.25), V(-2.55, 1.5, -0.55)],
      (t) => 0.17 - 0.02 * t,
      { samples: 16, segments: 14 }
    ),
  ]);

  // ── Internal features ───────────────────────────────────
  add("papillary-muscles", buildPapillary());
  add("chordae-tendineae", buildChordae());
  add("trabeculae-carneae", buildTrabeculae());
  add("moderator-band", [
    tube(
      [V(-0.5, -1.05, 1.1), V(-1.0, -0.72, 1.25), V(-1.55, 0.1, 1.15)],
      (t) => 0.12 - 0.03 * t,
      { samples: 12, segments: 10 }
    ),
  ]);

  // ── Pericardium ─────────────────────────────────────────
  add("pericardium", [
    ellipsoidShell(V(0.05, 0.85, -0.55), V(5.3, 6.5, 4.5), 0.07, {
      seed: 8.1,
      amp: 0.4,
      segments: 40,
      rings: 22,
    }),
  ]);

  // Every catalogued structure must have geometry — this guards the contract.
  for (const s of HEART_STRUCTURES) {
    if (!model[s.id]) {
      model[s.id] = {
        id: s.id,
        parts: [{ geometry: new THREE.SphereGeometry(0.15, 8, 8) }],
      };
      if (typeof console !== "undefined") {
        console.warn(`[heart-lab] missing geometry for ${s.id}`);
      }
    }
  }
  return model;
}

const cache: Partial<Record<PathologyMode, Record<string, BuiltStructure>>> = {};

export function getHeartModel(
  mode: PathologyMode = "normal"
): Record<string, BuiltStructure> {
  if (!cache[mode]) cache[mode] = buildHeartModel(mode);
  return cache[mode] as Record<string, BuiltStructure>;
}

export function getStructureAnchor(s: HeartStructure): THREE.Vector3 {
  return V(s.focus[0], s.focus[1], s.focus[2]);
}

/** Blood-flow centrelines used by the particle engine. */
export const BLOOD_FLOW_PATHS = {
  venous: [
    V(-2.9, 5.4, -0.2),
    V(-2.7, 3.2, -0.1),
    V(-2.55, 2.1, 0.0),
    V(-2.2, 1.6, 0.3),
    V(-1.6, 1.4, 0.5),
    V(-1.2, 0.4, 1.0),
    V(-0.9, -1.2, 1.2),
    V(-0.8, -2.4, 1.1),
    V(-1.0, -2.0, 0.9),
    V(-1.1, 0.2, 0.9),
    V(-1.15, 1.6, 0.95),
    V(-1.15, 2.9, 0.85),
    V(-0.9, 3.8, 0.5),
    V(0.4, 4.0, 0.1),
    V(1.6, 3.9, -0.3),
  ],
  arterial: [
    V(2.6, 3.4, -2.9),
    V(1.6, 2.7, -2.6),
    V(0.6, 2.3, -2.3),
    V(-0.2, 2.0, -1.8),
    V(0.1, 1.7, -1.0),
    V(0.4, 0.9, -0.6),
    V(0.6, -0.6, 0.1),
    V(0.8, -2.2, 0.6),
    V(0.6, -1.2, -0.1),
    V(0.4, 0.6, -0.45),
    V(0.35, 1.9, -0.5),
    V(0.6, 3.2, -0.4),
    V(0.5, 4.3, 0.05),
    V(0.1, 4.8, 0.4),
    V(-0.8, 4.6, 0.95),
    V(-1.5, 3.4, 1.25),
    V(-1.6, 1.2, 1.32),
    V(-1.62, -1.6, 1.35),
  ],
} as const;

export const PHASES = [
  {
    id: "filling",
    label: "Ventricular filling",
    short: "Diastole",
    valves: "AV valves open · semilunar valves closed",
    lv: "LV pressure 2–8 mmHg, rising",
    sound: "S3 if dilated; S4 with a stiff ventricle",
    description:
      "Blood flows from the atria into the relaxing ventricles. The atria contract at the end (atrial kick), contributing up to 25% of filling.",
  },
  {
    id: "isovolumetric-contraction",
    label: "Isovolumetric contraction",
    short: "Systole begins",
    valves: "All four valves closed",
    lv: "LV pressure rises 8 → 80 mmHg",
    sound: "S1 — closure of mitral (M1) and tricuspid (T1)",
    description:
      "Ventricular pressure rises with no volume change until it exceeds aortic and pulmonary pressure. The AV valves bulge but remain closed.",
  },
  {
    id: "ejection",
    label: "Ventricular ejection",
    short: "Systole",
    valves: "Semilunar valves open · AV valves closed",
    lv: "LV pressure 80 → 120 → 100 mmHg",
    sound: "Silent (ejection murmur if stenotic)",
    description:
      "Blood is ejected into the aorta and pulmonary trunk. About 70 mL leaves the ventricle; the semilunar valves remain open until pressure falls.",
  },
  {
    id: "isovolumetric-relaxation",
    label: "Isovolumetric relaxation",
    short: "Diastole begins",
    valves: "All four valves closed",
    lv: "LV pressure falls 100 → 8 mmHg",
    sound: "S2 — closure of aortic (A2) and pulmonary (P2)",
    description:
      "Ventricular pressure falls rapidly while the AV valves remain closed. Coronary perfusion occurs mainly during this phase and early diastole.",
  },
] as const;
