"use client";

// ============================================================
// SpineLab — a purpose-built, per-structure vertebral column
//
// Why this exists: the shipped BodyParts3D atlas stores the spine as three
// single meshes (spine_cervical / spine_thoracic / spine_lumbar), so no
// individual vertebra can honestly be selected there. This lab builds every
// vertebra, the sacrum, the coccyx, the discs, the cord and the sacral
// landmarks as their own geometry, so a click maps to something real.
//
// It is an ANATOMICAL RECONSTRUCTION (parametric bone geometry), not a
// segmented patient scan, and the panel says so. Structure text comes from
// shared/data/kb/spineAnatomy.ts.
// ============================================================

import { useEffect, useMemo, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, ContactShadows } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import {
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Focus,
  RotateCcw,
  Search,
  Sparkles,
  Target,
  Move3d,
} from "lucide-react";
import { cn } from "@/lib/utils";
import SpriteLabel from "./SpriteLabel";
import {
  SPINE_REGIONS,
  SPINE_STRUCTURES,
  SPINE_STRUCTURE_BY_ID,
  SPINE_TOUR,
  getSpineStructure,
  searchSpineStructures,
  type SpineRegionId,
  type SpineViewId,
} from "@pg/shared/data/kb/spineAnatomy";

// ── Geometry helpers ────────────────────────────────────────

interface Ring {
  y: number;
  rx: number;
  rz: number;
  /** Anterior shift of the ring centre (the vertebral body is not a cylinder). */
  cz?: number;
}

/**
 * Loft an organic solid through elliptical rings. This is the body of a
 * vertebra: waisted, slightly concave posteriorly, closed at both ends.
 */
function loftGeometry(rings: Ring[], segments = 28): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const ringPoint = (ring: Ring, i: number) => {
    const angle = (i / segments) * Math.PI * 2;
    return [
      Math.cos(angle) * ring.rx,
      ring.y,
      Math.sin(angle) * ring.rz + (ring.cz ?? 0),
    ] as const;
  };

  for (const ring of rings) {
    for (let i = 0; i < segments; i += 1) {
      positions.push(...ringPoint(ring, i));
    }
  }
  for (let r = 0; r < rings.length - 1; r += 1) {
    for (let i = 0; i < segments; i += 1) {
      const next = (i + 1) % segments;
      const a = r * segments + i;
      const b = r * segments + next;
      const c = (r + 1) * segments + i;
      const d = (r + 1) * segments + next;
      indices.push(a, c, b, b, c, d);
    }
  }
  // Caps.
  const bottomCentre = positions.length / 3;
  positions.push(0, rings[0].y, rings[0].cz ?? 0);
  const topCentre = positions.length / 3;
  positions.push(0, rings[rings.length - 1].y, rings[rings.length - 1].cz ?? 0);
  for (let i = 0; i < segments; i += 1) {
    const next = (i + 1) % segments;
    indices.push(bottomCentre, next, i);
    const topBase = (rings.length - 1) * segments;
    indices.push(topCentre, topBase + i, topBase + next);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

type Vec3 = [number, number, number];

function strut(from: Vec3, to: Vec3, radius: number, flare = 1.35): THREE.BufferGeometry {
  const start = new THREE.Vector3(...from);
  const end = new THREE.Vector3(...to);
  const mid = start.clone().lerp(end, 0.55);
  const curve = new THREE.CatmullRomCurve3([start, mid, end]);
  const geometry = new THREE.TubeGeometry(curve, 12, radius, 10, false);
  // Taper the far end so processes read as bone rather than as pipes.
  const position = geometry.attributes.position as THREE.BufferAttribute;
  const axis = end.clone().sub(start);
  const length = axis.length();
  const direction = axis.clone().normalize();
  const temporary = new THREE.Vector3();
  for (let i = 0; i < position.count; i += 1) {
    temporary.fromBufferAttribute(position, i).sub(start);
    const along = temporary.dot(direction) / length;
    const scale = 1 - (1 - 1 / flare) * along;
    temporary.multiplyScalar(scale).add(start);
    position.setXYZ(i, temporary.x, temporary.y, temporary.z);
  }
  position.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

// ── Column layout ───────────────────────────────────────────

interface VertebraSpec {
  id: string;
  region: SpineRegionId;
  y: number;
  z: number;
  height: number;
  bodyRx: number;
  bodyRz: number;
  canal: number;
  spinous: number;
  transverse: number;
  tilt: number;
}

const REGION_SIZES: Record<
  SpineRegionId,
  { height: number; disc: number; bodyRx: number; bodyRz: number; canal: number; spinous: number; transverse: number }
> = {
  cervical: { height: 0.9, disc: 0.4, bodyRx: 0.8, bodyRz: 0.64, canal: 0.42, spinous: 0.78, transverse: 0.92 },
  thoracic: { height: 1.08, disc: 0.46, bodyRx: 1.1, bodyRz: 0.9, canal: 0.4, spinous: 1.24, transverse: 0.86 },
  lumbar: { height: 1.42, disc: 0.72, bodyRx: 1.48, bodyRz: 1.1, canal: 0.55, spinous: 1.0, transverse: 1.2 },
  sacral: { height: 4.4, disc: 0.5, bodyRx: 1.9, bodyRz: 1.4, canal: 0.5, spinous: 0, transverse: 2.1 },
};

/** Sagittal profile: cervical lordosis, thoracic kyphosis, lumbar lordosis. */
function curveOffset(region: SpineRegionId, t: number): number {
  switch (region) {
    case "cervical":
      return 1.45 - 1.55 * Math.sin(t * Math.PI);
    case "thoracic":
      return -0.9 - 2.1 * Math.sin(t * Math.PI);
    case "lumbar":
      return 0.85 + 1.85 * Math.sin(t * Math.PI);
    default:
      return -0.6 - 1.1 * t;
  }
}

function buildColumn(): {
  vertebrae: VertebraSpec[];
  discs: { id: string; above: VertebraSpec; below: VertebraSpec; y: number; z: number; radius: number; height: number }[];
  sacrumY: number;
  sacrumZ: number;
  coccyxY: number;
  coccyxZ: number;
  top: number;
  bottom: number;
} {
  const list: VertebraSpec[] = [];
  let cursor = 0;
  const order: { region: SpineRegionId; count: number; prefix: string }[] = [
    { region: "cervical", count: 7, prefix: "c" },
    { region: "thoracic", count: 12, prefix: "t" },
    { region: "lumbar", count: 5, prefix: "l" },
  ];

  for (const { region, count, prefix } of order) {
    const size = REGION_SIZES[region];
    for (let i = 0; i < count; i += 1) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const y = cursor - size.height / 2;
      const z = curveOffset(region, t);
      const prev = list[list.length - 1];
      const tilt = prev ? Math.atan2(z - prev.z, -(size.height + prev.height) / 2) * 0.3 : 0;
      list.push({
        id: `${prefix}${i + 1}`,
        region,
        y,
        z,
        height: size.height,
        bodyRx: size.bodyRx,
        bodyRz: size.bodyRz,
        canal: size.canal,
        spinous: size.spinous,
        transverse: size.transverse,
        tilt,
      });
      cursor -= size.height + size.disc;
    }
  }

  const discs: {
    id: string;
    above: VertebraSpec;
    below: VertebraSpec;
    y: number;
    z: number;
    radius: number;
    height: number;
  }[] = [];
  for (let i = 0; i < list.length - 1; i += 1) {
    const above = list[i];
    const below = list[i + 1];
    if (above.region !== below.region && above.region === "lumbar") continue;
    discs.push({
      id: `disc-${above.id}-${below.id}`,
      above,
      below,
      y: (above.y - above.height / 2 + below.y + below.height / 2) / 2,
      z: (above.z + below.z) / 2,
      radius: Math.min(above.bodyRx, below.bodyRx) * 0.94,
      height: REGION_SIZES[above.region].disc * 0.92,
    });
  }

  const sacrumY = cursor - REGION_SIZES.sacral.height / 2 + 0.55;
  const coccyxY = sacrumY - REGION_SIZES.sacral.height / 2 - 0.95;
  // Anchor the sacrum and coccyx to the last lumbar vertebra so the column
  // stays continuous instead of floating behind the pelvis.
  const lastLumbar = list[list.length - 1];
  const sacrumZ = lastLumbar.z - 0.35;
  const coccyxZ = sacrumZ - 0.55;

  return {
    vertebrae: list,
    discs,
    sacrumY,
    sacrumZ,
    coccyxY,
    coccyxZ,
    top: list[0].y + list[0].height / 2 + 0.4,
    bottom: coccyxY - 1.4,
  };
}

const COLUMN = buildColumn();
const MID_Y = (COLUMN.top + COLUMN.bottom) / 2;
const COLUMN_HEIGHT = COLUMN.top - COLUMN.bottom;

// ── Materials ───────────────────────────────────────────────

const BONE = "#E9DFCB";
const BONE_DEEP = "#CDBFA6";
const DISC = "#93A9BE";
const CORD = "#F2D9C4";

// ── Vertebra ────────────────────────────────────────────────

interface VertebraProps {
  spec: VertebraSpec;
  selected: boolean;
  hovered: boolean;
  activePart: string | null;
  dimmed: boolean;
  labelsVisible: boolean;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}

function Vertebra({
  spec,
  selected,
  hovered,
  activePart,
  dimmed,
  labelsVisible,
  onSelect,
  onHover,
}: VertebraProps) {
  const geometry = useMemo(() => {
    const bodyRings: Ring[] = [
      { y: -spec.height / 2, rx: spec.bodyRx * 0.9, rz: spec.bodyRz * 0.86, cz: 0 },
      { y: -spec.height * 0.32, rx: spec.bodyRx, rz: spec.bodyRz, cz: 0.02 },
      { y: 0, rx: spec.bodyRx * 0.94, rz: spec.bodyRz * 0.9, cz: 0 },
      { y: spec.height * 0.32, rx: spec.bodyRx, rz: spec.bodyRz, cz: 0.02 },
      { y: spec.height / 2, rx: spec.bodyRx * 0.9, rz: spec.bodyRz * 0.86, cz: 0 },
    ];
    const body = loftGeometry(bodyRings);
    const half = spec.bodyRx * 0.55;
    const back = -spec.bodyRz * 0.72;
    // Local alias used by the process struts below.
    const pedicleL = strut([half, spec.height * 0.16, back], [spec.bodyRx * 0.98, 0, back - 0.34], 0.17);
    const pedicleR = strut([-half, spec.height * 0.16, back], [-spec.bodyRx * 0.98, 0, back - 0.34], 0.17);
    const laminaL = strut([spec.bodyRx * 0.98, 0, back - 0.34], [0, -0.02, back - spec.canal - 0.22], 0.15);
    const laminaR = strut([-spec.bodyRx * 0.98, 0, back - 0.34], [0, -0.02, back - spec.canal - 0.22], 0.15);
    const spinousAngle = spec.region === "thoracic" ? -0.55 : spec.region === "cervical" ? 0.18 : -0.1;
    const spinous = strut(
      [0, -0.02, back - spec.canal - 0.22],
      [0, Math.sin(spinousAngle) * spec.spinous, back - spec.canal - 0.3 - Math.cos(spinousAngle) * spec.spinous],
      spec.region === "lumbar" ? 0.24 : 0.17,
      1.6
    );
    const transverseL = strut(
      [spec.bodyRx * 0.8, 0.02, back - 0.3],
      [spec.bodyRx * 0.8 + spec.transverse, 0.05, back - 0.38],
      0.13
    );
    const transverseR = strut(
      [-spec.bodyRx * 0.8, 0.02, back - 0.3],
      [-(spec.bodyRx * 0.8 + spec.transverse), 0.05, back - 0.38],
      0.13
    );
    return { body, pedicleL, pedicleR, laminaL, laminaR, spinous, transverseL, transverseR };
  }, [spec]);

  const back = -spec.bodyRz * 0.72;
  const isHighlighted = selected || hovered;
  const material = (part: string) => (
    <meshStandardMaterial
      color={
        activePart === part
          ? "#F59E0B"
          : isHighlighted
            ? "#D9B478"
            : spec.region === "sacral"
              ? BONE_DEEP
              : BONE
      }
      roughness={0.62}
      metalness={0.04}
      emissive={isHighlighted ? "#B45309" : "#000000"}
      emissiveIntensity={isHighlighted ? 0.28 : 0}
      transparent={dimmed}
      opacity={dimmed ? 0.16 : 1}
    />
  );

  const handlers = {
    onClick: (event: { stopPropagation: () => void }) => {
      event.stopPropagation();
      onSelect(spec.id);
    },
    onPointerOver: (event: { stopPropagation: () => void }) => {
      event.stopPropagation();
      onHover(spec.id);
    },
    onPointerOut: () => onHover(null),
  };

  const labelPosition: Vec3 = [spec.bodyRx + 1.5, 0, back - 0.5];

  return (
    <group position={[0, spec.y - MID_Y, spec.z]} rotation={[spec.tilt, 0, 0]}>
      <mesh geometry={geometry.body} userData={{ part: "body" }} {...handlers}>
        {material("body")}
      </mesh>
      <mesh geometry={geometry.pedicleL} userData={{ part: "pedicle" }} {...handlers}>
        {material("pedicle")}
      </mesh>
      <mesh geometry={geometry.pedicleR} userData={{ part: "pedicle" }} {...handlers}>
        {material("pedicle")}
      </mesh>
      <mesh geometry={geometry.laminaL} userData={{ part: "lamina" }} {...handlers}>
        {material("lamina")}
      </mesh>
      <mesh geometry={geometry.laminaR} userData={{ part: "lamina" }} {...handlers}>
        {material("lamina")}
      </mesh>
      <mesh geometry={geometry.spinous} userData={{ part: "spinous" }} {...handlers}>
        {material("spinous")}
      </mesh>
      <mesh geometry={geometry.transverseL} userData={{ part: "transverse" }} {...handlers}>
        {material("transverse")}
      </mesh>
      <mesh geometry={geometry.transverseR} userData={{ part: "transverse" }} {...handlers}>
        {material("transverse")}
      </mesh>

      {/* Facet joints: small articular masses above and below the arch. */}
      <mesh position={[spec.bodyRx * 0.92, spec.height * 0.42, back - 0.42]} userData={{ part: "facets" }} {...handlers}>
        <sphereGeometry args={[0.2, 14, 12]} />
        {material("facets")}
      </mesh>
      <mesh position={[-spec.bodyRx * 0.92, spec.height * 0.42, back - 0.42]} userData={{ part: "facets" }} {...handlers}>
        <sphereGeometry args={[0.2, 14, 12]} />
        {material("facets")}
      </mesh>
      <mesh position={[spec.bodyRx * 0.92, -spec.height * 0.42, back - 0.42]} userData={{ part: "facets" }} {...handlers}>
        <sphereGeometry args={[0.2, 14, 12]} />
        {material("facets")}
      </mesh>
      <mesh position={[-spec.bodyRx * 0.92, -spec.height * 0.42, back - 0.42]} userData={{ part: "facets" }} {...handlers}>
        <sphereGeometry args={[0.2, 14, 12]} />
        {material("facets")}
      </mesh>

      {labelsVisible && (
        <SpriteLabel
          position={labelPosition}
          text={spec.id.toUpperCase()}
          height={1}
          selected={selected}
          onClick={() => onSelect(spec.id)}
        />
      )}
    </group>
  );
}

// ── Sacrum, coccyx, discs, cord ─────────────────────────────

function Sacrum({
  selected,
  hovered,
  onSelect,
  onHover,
  labelsVisible,
  activeForamina,
  activePromontory,
}: {
  selected: boolean;
  hovered: boolean;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
  labelsVisible: boolean;
  activeForamina: boolean;
  activePromontory: boolean;
}) {
  const geometry = useMemo(() => {
    const h = REGION_SIZES.sacral.height;
    return loftGeometry(
      [
        { y: -h / 2, rx: 0.55, rz: 0.62, cz: 0.5 },
        { y: -h * 0.18, rx: 1.05, rz: 0.96, cz: 0.2 },
        { y: h * 0.12, rx: 1.62, rz: 1.2, cz: 0 },
        { y: h * 0.32, rx: 1.95, rz: 1.36, cz: -0.1 },
        { y: h / 2, rx: 2.05, rz: 1.42, cz: -0.16 },
      ],
      32
    );
  }, []);

  const highlight = selected || hovered;
  const foramina = [0.9, 0.05, -0.8, -1.55];

  return (
    <group position={[0, COLUMN.sacrumY - MID_Y, COLUMN.sacrumZ]}>
      <mesh
        geometry={geometry}
        onClick={(e) => {
          e.stopPropagation();
          onSelect("sacrum");
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover("sacrum");
        }}
        onPointerOut={() => onHover(null)}
      >
        <meshStandardMaterial
          color={highlight ? "#D9B478" : BONE_DEEP}
          roughness={0.66}
          metalness={0.04}
          emissive={highlight ? "#B45309" : "#000000"}
          emissiveIntensity={highlight ? 0.25 : 0}
        />
      </mesh>

      {/* Anterior sacral foramina (four pairs). */}
      {foramina.map((y) =>
        [-0.62, 0.62].map((x) => (
          <mesh
            key={`${y}-${x}`}
            position={[x, y, 0.95]}
            rotation={[Math.PI / 2, 0, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onSelect("sacral-foramina");
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              onHover("sacral-foramina");
            }}
            onPointerOut={() => onHover(null)}
          >
            <torusGeometry args={[0.17, 0.055, 10, 20]} />
            <meshStandardMaterial
              color={activeForamina ? "#F59E0B" : "#6B7280"}
              roughness={0.5}
              emissive={activeForamina ? "#B45309" : "#000000"}
              emissiveIntensity={activeForamina ? 0.4 : 0}
            />
          </mesh>
        ))
      )}

      {/* Sacral promontory: the anterior ridge of S1. */}
      <mesh
        position={[0, 2.05, 0.9]}
        rotation={[0.35, 0, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect("sacral-promontory");
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover("sacral-promontory");
        }}
        onPointerOut={() => onHover(null)}
      >
        <sphereGeometry args={[0.36, 18, 14]} />
        <meshStandardMaterial
          color={activePromontory ? "#F59E0B" : BONE}
          roughness={0.6}
          emissive={activePromontory ? "#B45309" : "#000000"}
          emissiveIntensity={activePromontory ? 0.35 : 0}
        />
      </mesh>

      {labelsVisible && (
        <SpriteLabel
          position={[2.4, 1.4, 0]}
          text="Sacrum"
          height={1}
          onClick={() => onSelect("sacrum")}
        />
      )}
    </group>
  );
}

function Coccyx({ selected, onSelect }: { selected: boolean; onSelect: (id: string) => void }) {
  const segments = [0, -0.55, -1.02];
  return (
    <group position={[0, COLUMN.coccyxY - MID_Y, COLUMN.coccyxZ]}>
      {segments.map((offset, index) => (
        <mesh
          key={offset}
          position={[0, offset, 0.3 + index * 0.16]}
          rotation={[0.5, 0, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onSelect("coccyx");
          }}
        >
          <sphereGeometry args={[0.36 - index * 0.09, 14, 12]} />
          <meshStandardMaterial
            color={selected ? "#D9B478" : BONE_DEEP}
            roughness={0.7}
            emissive={selected ? "#B45309" : "#000000"}
            emissiveIntensity={selected ? 0.3 : 0}
          />
        </mesh>
      ))}
    </group>
  );
}

function Discs({
  activeId,
  onSelect,
}: {
  activeId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <group>
      {COLUMN.discs.map((disc) => (
        <Disc key={disc.id} disc={disc} active={activeId === "landmark-disc"} onSelect={onSelect} />
      ))}
    </group>
  );
}

function Disc({
  disc,
  active,
  onSelect,
}: {
  disc: (typeof COLUMN.discs)[number];
  active: boolean;
  onSelect: (id: string) => void;
}) {
  // The disc follows the body it sits on: an elliptical, slightly waisted
  // annulus rather than a flat cylinder plate.
  const geometry = useMemo(() => {
    const rx = Math.min(disc.above.bodyRx, disc.below.bodyRx) * 0.92;
    const rz = Math.min(disc.above.bodyRz, disc.below.bodyRz) * 0.92;
    const h = disc.height;
    return loftGeometry(
      [
        { y: -h / 2, rx: rx * 0.94, rz: rz * 0.94 },
        { y: -h * 0.18, rx, rz },
        { y: h * 0.18, rx, rz },
        { y: h / 2, rx: rx * 0.96, rz: rz * 0.96 },
      ],
      24
    );
  }, [disc]);

  return (
    <mesh
      geometry={geometry}
      position={[0, disc.y - MID_Y, disc.z]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect("landmark-disc");
      }}
    >
      <meshStandardMaterial
        color={active ? "#F59E0B" : DISC}
        roughness={0.5}
        metalness={0.02}
        transparent
        opacity={active ? 1 : 0.88}
        emissive={active ? "#B45309" : "#000000"}
        emissiveIntensity={active ? 0.3 : 0}
      />
    </mesh>
  );
}

function SpinalCord({ active }: { active: boolean }) {
  const geometry = useMemo(() => {
    const points: THREE.Vector3[] = [];
    for (const vertebra of COLUMN.vertebrae) {
      if (vertebra.region === "lumbar" && Number(vertebra.id.slice(1)) > 1) continue;
      points.push(new THREE.Vector3(0, vertebra.y - MID_Y, vertebra.z - 0.95));
    }
    points.push(new THREE.Vector3(0, COLUMN.vertebrae[18].y - MID_Y - 0.7, COLUMN.vertebrae[18].z - 0.95));
    const curve = new THREE.CatmullRomCurve3(points);
    return new THREE.TubeGeometry(curve, 90, 0.26, 12, false);
  }, []);
  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial
        color={active ? "#F59E0B" : CORD}
        roughness={0.5}
        emissive={active ? "#B45309" : "#000000"}
        emissiveIntensity={active ? 0.35 : 0}
      />
    </mesh>
  );
}

// ── Camera ──────────────────────────────────────────────────

const VIEW_OFFSETS: Record<SpineViewId, Vec3> = {
  anterior: [0, 0.25, 1],
  posterior: [0, 0.15, -1],
  left: [1, 0.1, 0.08],
  right: [-1, 0.1, 0.08],
  superior: [0.12, 1, 0.1],
  inferior: [0.12, -1, 0.1],
  reset: [1, 0.1, 0.42],
};

function CameraDirector({
  view,
  focusY,
  resetSignal,
}: {
  view: SpineViewId;
  focusY: number | null;
  resetSignal: number;
}) {
  const { camera } = useThree();
  const controls = useThree((state) => state.controls) as OrbitControlsImpl | null;

  // Deterministic framing: on a view change (or reset) place the camera and
  // retarget the controls once. Animating every frame fought OrbitControls'
  // own spherical state and pulled the camera inside the model.
  useEffect(() => {
    if (!controls) return;
    const target = new THREE.Vector3(0, focusY ?? 0, 0);
    const distance =
      COLUMN_HEIGHT * (view === "superior" || view === "inferior" ? 0.82 : 1.55);
    const offset = new THREE.Vector3(...VIEW_OFFSETS[view])
      .normalize()
      .multiplyScalar(distance);
    camera.position.copy(target).add(offset);
    camera.near = 0.5;
    camera.far = COLUMN_HEIGHT * 6;
    camera.updateProjectionMatrix();
    controls.target.copy(target);
    controls.minDistance = COLUMN_HEIGHT * 0.18;
    controls.maxDistance = COLUMN_HEIGHT * 3;
    controls.update();
  }, [view, focusY, controls, camera, resetSignal]);

  return null;
}

// ── Scene ───────────────────────────────────────────────────

function SpineScene({
  selectedId,
  hoveredId,
  onSelect,
  onHover,
  hidden,
  isolated,
  labelsOn,
  labelRegions,
  view,
  focusY,
  resetNonce,
}: {
  selectedId: string | null;
  hoveredId: string | null;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
  hidden: Set<string>;
  isolated: string | null;
  labelsOn: boolean;
  labelRegions: Record<SpineRegionId, boolean>;
  view: SpineViewId;
  focusY: number | null;
  resetNonce: number;
}) {
  const selected = getSpineStructure(selectedId);
  const activePart = useMemo(() => {
    if (!selected || selected.kind !== "landmark") return null;
    return selected.id.replace("landmark-", "");
  }, [selected]);

  const visible = (id: string, region?: SpineRegionId) => {
    if (hidden.has(id)) return false;
    if (isolated) return isolated === id;
    if (region && !labelRegions[region]) return true; // labels only; geometry stays
    return true;
  };

  return (
    <>
      <color attach="background" args={["#0B1120"]} />
      <ambientLight intensity={0.55} />
      <hemisphereLight args={["#E2E8F0", "#0F172A", 0.6]} />
      <directionalLight position={[8, 12, 10]} intensity={2.2} color="#FFF7ED" />
      <directionalLight position={[-8, -4, -8]} intensity={0.8} color="#93C5FD" />
      <spotLight position={[0, 14, 8]} angle={0.6} penumbra={0.8} intensity={26} color="#F8FAFC" />

      <group>
        {COLUMN.vertebrae.map((spec) => {
          const isHidden = hidden.has(spec.id) || (isolated !== null && isolated !== spec.id && isolated !== "landmark-disc");
          if (isHidden) return null;
          return (
            <Vertebra
              key={spec.id}
              spec={spec}
              selected={selectedId === spec.id || (selected?.kind === "landmark" && activePart !== null && false)}
              hovered={hoveredId === spec.id}
              activePart={selected?.kind === "landmark" ? activePart : null}
              dimmed={false}
              labelsVisible={labelsOn && labelRegions[spec.region]}
              onSelect={onSelect}
              onHover={onHover}
            />
          );
        })}

        {isolated === null && <Discs activeId={selectedId} onSelect={onSelect} />}
        {isolated === null && <SpinalCord active={selectedId === "landmark-cord"} />}
        {visible("sacrum") && (
          <Sacrum
            selected={selectedId === "sacrum"}
            hovered={hoveredId === "sacrum"}
            onSelect={onSelect}
            onHover={onHover}
            labelsVisible={labelsOn && labelRegions.sacral}
            activeForamina={selectedId === "sacral-foramina"}
            activePromontory={selectedId === "sacral-promontory"}
          />
        )}
        {isolated === null && <Coccyx selected={selectedId === "coccyx"} onSelect={onSelect} />}
      </group>

      <CameraDirector view={view} focusY={focusY} resetSignal={resetNonce} />
      <OrbitControls makeDefault enableDamping dampingFactor={0.08} minDistance={12} maxDistance={COLUMN_HEIGHT * 2.4} />
      <ContactShadows position={[0, COLUMN.bottom / 2 - 2, 0]} opacity={0.4} scale={COLUMN_HEIGHT} blur={2.6} far={12} color="#020617" />
    </>
  );
}

// ── Panel ───────────────────────────────────────────────────

const REGION_TABS: { id: SpineRegionId | "general"; label: string }[] = [
  { id: "cervical", label: "Cervical" },
  { id: "thoracic", label: "Thoracic" },
  { id: "lumbar", label: "Lumbar" },
  { id: "sacral", label: "Sacrum" },
  { id: "general", label: "Landmarks" },
];

function DetailRow({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className="space-y-0.5">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="text-[12px] leading-relaxed text-foreground/90">{value}</p>
    </div>
  );
}

export default function SpineLab({
  title = "Vertebral Column & Spinal Cord",
  summary,
}: {
  title?: string;
  summary?: string;
}) {
  const [selectedId, setSelectedId] = useState<string>("t7");
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [regionTab, setRegionTab] = useState<SpineRegionId | "general">("cervical");
  const [labelsOn, setLabelsOn] = useState(true);
  const [labelRegions, setLabelRegions] = useState<Record<SpineRegionId, boolean>>({
    cervical: true,
    thoracic: true,
    lumbar: true,
    sacral: true,
  });
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [isolated, setIsolated] = useState<string | null>(null);
  const [view, setView] = useState<SpineViewId>("reset");
  const [tourIndex, setTourIndex] = useState<number | null>(null);
  const [identify, setIdentify] = useState<{ target: string; tries: number; result: "idle" | "right" | "wrong" } | null>(null);
  const [explorerOpen, setExplorerOpen] = useState(true);
  const [resetNonce, setResetNonce] = useState(0);

  const selected = getSpineStructure(selectedId);
  const results = useMemo(() => searchSpineStructures(query), [query]);
  const tourStep = tourIndex === null ? null : SPINE_TOUR[tourIndex];

  const focusY = useMemo(() => {
    const vertebra = COLUMN.vertebrae.find((item) => item.id === selectedId);
    if (vertebra) return vertebra.y - MID_Y;
    if (selectedId === "sacrum" || selectedId === "sacral-promontory" || selectedId === "sacral-foramina") {
      return COLUMN.sacrumY - MID_Y;
    }
    if (selectedId === "coccyx") return COLUMN.coccyxY - MID_Y;
    return null;
  }, [selectedId]);

  const select = (id: string) => {
    setSelectedId(id);
    if (identify && id === identify.target) {
      setIdentify({ ...identify, result: "right", tries: identify.tries });
    } else if (identify) {
      setIdentify({ ...identify, result: "wrong", tries: identify.tries + 1 });
    }
  };

  const startTour = () => {
    setTourIndex(0);
    const step = SPINE_TOUR[0];
    setSelectedId(step.focusId);
    setView(step.view);
    setLabelsOn(true);
  };

  const applyTourStep = (index: number) => {
    setTourIndex(index);
    const step = SPINE_TOUR[index];
    setSelectedId(step.focusId);
    setView(step.view);
  };

  const toggleHidden = (id: string) => {
    setHidden((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const startIdentify = () => {
    const pool = SPINE_STRUCTURES.filter(
      (structure) => structure.kind === "vertebra" || structure.kind === "landmark"
    );
    const target = pool[Math.floor(Math.random() * pool.length)];
    setIdentify({ target: target.id, tries: 0, result: "idle" });
    setSelectedId(target.id);
    setLabelsOn(false);
  };

  const resetAll = () => {
    setHidden(new Set());
    setIsolated(null);
    setView("reset");
    setResetNonce((n) => n + 1);
    setQuery("");
    setLabelsOn(true);
    setTourIndex(null);
    setIdentify(null);
  };

  const regionStructures = results.filter((structure) =>
    regionTab === "general"
      ? structure.kind === "landmark" || structure.kind === "disc" || structure.kind === "cord"
      : structure.region === regionTab
  );

  return (
    <div className="w-full flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          {summary && <p className="text-[11px] text-muted-foreground max-w-2xl">{summary}</p>}
        </div>
        <span className="text-[10px] text-muted-foreground">
          Anatomical reconstruction · {SPINE_STRUCTURES.length} labelled structures
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-3">
        {/* Viewer */}
        <div className="relative rounded-xl border border-slate-800 bg-slate-950 overflow-hidden min-h-[420px] h-[62vh] lg:h-[68vh]">
          <Canvas camera={{ position: [20, 6, 58], fov: 42 }} dpr={[1, 2]}>
            <SpineScene
              selectedId={selectedId}
              hoveredId={hoveredId}
              onSelect={select}
              onHover={setHoveredId}
              hidden={hidden}
              isolated={isolated}
              labelsOn={labelsOn}
              labelRegions={labelRegions}
              view={view}
              focusY={focusY}
              resetNonce={resetNonce}
            />
          </Canvas>

          {/* Floating view controls */}
          <div className="absolute left-2 top-2 flex flex-col gap-1">
            <div className="rounded-lg bg-slate-900/85 p-1 ring-1 ring-slate-700 backdrop-blur">
              {(
                [
                  ["anterior", "Ant"],
                  ["posterior", "Post"],
                  ["left", "Left"],
                  ["right", "Right"],
                  ["superior", "Sup"],
                  ["inferior", "Inf"],
                ] as [SpineViewId, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setView(id)}
                  className={cn(
                    "block w-11 rounded px-1 py-1 text-[10px] font-semibold transition-colors",
                    view === id ? "bg-[#1D4ED8] text-white" : "text-slate-300 hover:bg-slate-800"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="absolute right-2 top-2 flex flex-col gap-1">
            <button
              onClick={() => setLabelsOn((value) => !value)}
              title="Toggle all labels"
              className={cn(
                "inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold ring-1 backdrop-blur",
                labelsOn
                  ? "bg-slate-900/85 text-emerald-300 ring-emerald-700"
                  : "bg-slate-900/85 text-slate-300 ring-slate-700"
              )}
            >
              {labelsOn ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
              Labels
            </button>
            <button
              onClick={() => setIsolated(selectedId)}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900/85 px-2 py-1 text-[10px] font-semibold text-slate-200 ring-1 ring-slate-700 backdrop-blur"
            >
              <Focus className="w-3 h-3" /> Isolate
            </button>
            <button
              onClick={() => setIsolated(null)}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900/85 px-2 py-1 text-[10px] font-semibold text-slate-200 ring-1 ring-slate-700 backdrop-blur"
            >
              <Move3d className="w-3 h-3" /> Show all
            </button>
            <button
              onClick={resetAll}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900/85 px-2 py-1 text-[10px] font-semibold text-slate-200 ring-1 ring-slate-700 backdrop-blur"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          </div>

          {/* Region label toggles */}
          <div className="absolute bottom-2 left-2 flex flex-wrap gap-1">
            {SPINE_REGIONS.map((region) => (
              <button
                key={region.id}
                onClick={() =>
                  setLabelRegions((current) => ({ ...current, [region.id]: !current[region.id] }))
                }
                className={cn(
                  "rounded px-1.5 py-0.5 text-[10px] font-semibold ring-1 backdrop-blur",
                  labelRegions[region.id]
                    ? "bg-slate-900/85 text-slate-100 ring-slate-600"
                    : "bg-slate-900/60 text-slate-500 ring-slate-800"
                )}
              >
                {region.count}
              </button>
            ))}
          </div>

          {/* Identify prompt */}
          {identify && (
            <div className="absolute bottom-2 right-2 max-w-[240px] rounded-lg bg-slate-900/90 p-2 text-[11px] text-slate-100 ring-1 ring-slate-700">
              <p className="font-semibold text-amber-300">
                Identify: {SPINE_STRUCTURE_BY_ID[identify.target]?.label}
              </p>
              <p className="mt-0.5 text-slate-400">
                {identify.result === "right"
                  ? "Correct."
                  : identify.result === "wrong"
                    ? "Not that one — try again."
                    : "Click the structure in the model."}
              </p>
              <div className="mt-1 flex gap-1">
                <button onClick={startIdentify} className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px]">
                  New target
                </button>
                <button onClick={() => setIdentify(null)} className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px]">
                  Exit
                </button>
              </div>
            </div>
          )}

          {tourStep && (
            <div className="absolute bottom-10 right-2 max-w-[280px] rounded-lg bg-slate-900/92 p-2.5 text-[11px] text-slate-100 ring-1 ring-slate-700">
              <p className="font-semibold text-sky-300">{tourStep.label}</p>
              <p className="mt-1 leading-relaxed text-slate-300">{tourStep.description}</p>
              <div className="mt-1.5 flex items-center gap-1">
                <button
                  onClick={() => applyTourStep(Math.max(0, (tourIndex ?? 0) - 1))}
                  className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px]"
                >
                  Prev
                </button>
                <button
                  onClick={() => applyTourStep(Math.min(SPINE_TOUR.length - 1, (tourIndex ?? 0) + 1))}
                  className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px]"
                >
                  Next
                </button>
                <span className="text-[10px] text-slate-400">
                  {(tourIndex ?? 0) + 1}/{SPINE_TOUR.length}
                </span>
                <button onClick={() => setTourIndex(null)} className="ml-auto rounded bg-slate-800 px-1.5 py-0.5 text-[10px]">
                  Exit
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Explorer + details */}
        <div className="flex flex-col gap-2">
          <div className="rounded-xl border border-border bg-card">
            <button
              onClick={() => setExplorerOpen((value) => !value)}
              className="flex w-full items-center justify-between px-3 py-2 text-xs font-semibold"
            >
              <span className="inline-flex items-center gap-1.5">
                <Search className="w-3.5 h-3.5" /> Structure explorer
              </span>
              {explorerOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            </button>
            {explorerOpen && (
              <div className="px-2 pb-2 space-y-2">
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search C1, T7, L4, dens, pedicle…"
                  className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-xs outline-none focus:border-[#1D4ED8]"
                />
                <div className="flex flex-wrap gap-1">
                  {REGION_TABS.map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setRegionTab(tab.id)}
                      className={cn(
                        "rounded px-1.5 py-0.5 text-[10px] font-semibold",
                        regionTab === tab.id
                          ? "bg-[#1D4ED8] text-white"
                          : "bg-muted text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <div className="max-h-56 overflow-y-auto rounded-md border border-border/60">
                  {regionStructures.length === 0 && (
                    <p className="px-2 py-2 text-[11px] text-muted-foreground">No structure matches that search.</p>
                  )}
                  {regionStructures.map((structure) => (
                    <div
                      key={structure.id}
                      className={cn(
                        "flex items-center justify-between gap-1 px-2 py-1 text-[11.5px] border-b border-border/40 last:border-0",
                        selectedId === structure.id ? "bg-amber-50 dark:bg-amber-950/30" : ""
                      )}
                    >
                      <button
                        onClick={() => select(structure.id)}
                        className="flex-1 text-left truncate hover:text-[#1D4ED8]"
                        title={structure.label}
                      >
                        {structure.label}
                      </button>
                      <button
                        onClick={() => toggleHidden(structure.id)}
                        title={hidden.has(structure.id) ? "Show" : "Hide"}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        {hidden.has(structure.id) ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1 pt-0.5">
                  <button
                    onClick={startTour}
                    className="inline-flex items-center gap-1 rounded-md bg-[#1D4ED8] px-2 py-1 text-[10px] font-semibold text-white"
                  >
                    <Sparkles className="w-3 h-3" /> Guided tour
                  </button>
                  <button
                    onClick={startIdentify}
                    className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[10px] font-semibold"
                  >
                    <Target className="w-3 h-3" /> Identify mode
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-border bg-card p-3 space-y-2 min-h-[220px]">
            {selected ? (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-foreground">{selected.label}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {selected.kind === "vertebra"
                        ? `${SPINE_REGIONS.find((region) => region.id === selected.region)?.label ?? ""}${
                            selected.level ? ` · ${selected.level}` : ""
                          }`
                        : selected.kind === "landmark"
                          ? "Vertebral landmark — shown across the column"
                          : selected.kind === "disc"
                            ? "Intervertebral disc"
                            : "Neural structure"}
                    </p>
                  </div>
                  <button
                    onClick={() => setIsolated(isolated === selected.id ? null : selected.id)}
                    className="rounded border border-border px-1.5 py-0.5 text-[10px] font-semibold"
                  >
                    {isolated === selected.id ? "Show all" : "Isolate"}
                  </button>
                </div>
                <div className="space-y-2 max-h-[46vh] overflow-y-auto pr-1">
                  <DetailRow label="Location" value={selected.location} />
                  <DetailRow label="Morphology" value={selected.morphology} />
                  <DetailRow label="Relations" value={selected.relations} />
                  <DetailRow label="Attachments" value={selected.attachments} />
                  <DetailRow label="Blood supply" value={selected.bloodSupply} />
                  <DetailRow label="Nerve supply" value={selected.nerveSupply} />
                  <DetailRow label="Function" value={selected.function} />
                  <DetailRow label="Clinical" value={selected.clinical} />
                  <DetailRow label="Exam point" value={selected.exam} />
                  <p className="inline-flex items-start gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                    <Sparkles className="w-3 h-3 mt-0.5 shrink-0" />
                    {selected.highYield}
                  </p>
                </div>
              </>
            ) : (
              <p className="text-xs text-muted-foreground">Select a structure to read its anatomy.</p>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-muted-foreground">
        <span>
          Drag to orbit · scroll to zoom · click a vertebra, disc, sacral foramen or landmark. Labels are per region.
        </span>
        <span>
          Parametric anatomical reconstruction — not a segmented patient scan. Vertebrae, sacrum, coccyx, discs and cord
          are separate selectable meshes.
        </span>
      </div>
    </div>
  );
}
