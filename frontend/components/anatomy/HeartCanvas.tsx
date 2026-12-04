"use client";

// ============================================================
// HeartViewport — WebGL canvas for the heart anatomy lab
// Renders 25 independently selectable, hollow, clinically
// proportioned structures with PBR tissue shading, clipping
// cross-sections, valve mechanics and particle blood flow.
// ============================================================

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import type { RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import { HEART_BY_ID, HEART_STRUCTURES } from "@/lib/anatomy/heart";
import { getHeartModel, BLOOD_FLOW_PATHS } from "./heartModel";
import type { BuiltStructure } from "./heartModel";

type PathologyMode = "normal" | "lvh" | "dcm";

export interface HeartViewportProps {
  visibleIds: string[];
  selectedId: string | null;
  quizTargetId: string | null;
  opacity: number;
  explode: number;
  labels: boolean;
  autoRotate: boolean;
  view: { position: [number, number, number]; target: [number, number, number]; nonce: number };
  clipping: { enabled: boolean; axis: "x" | "y" | "z"; offset: number };
  pathology: PathologyMode;
  showFlow: boolean;
  flowSpeed: number;
  phaseIndex: number;
  valveAnimation: boolean;
  beat: boolean;
  onSelect: (id: string) => void;
}

// ── Procedural tissue maps (no external texture dependency) ──
let tissueCache: { bump: THREE.Texture; rough: THREE.Texture } | null = null;

function makeTissueTextures() {
  if (tissueCache) return tissueCache;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const img = ctx.createImageData(size, size);
  let seed = 7;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const fibre =
        Math.sin((x * 0.7 + Math.sin(y * 0.09) * 16) * 0.5) * 9 +
        Math.sin(y * 0.31) * 6;
      const grain = (rand() - 0.5) * 22;
      const v = Math.max(0, Math.min(255, 128 + fibre + grain));
      const i = (y * size + x) * 4;
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const bump = new THREE.CanvasTexture(canvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(3, 3);
  bump.anisotropy = 4;

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext("2d");
  if (rctx) {
    rctx.drawImage(canvas, 0, 0);
    rctx.globalCompositeOperation = "multiply";
    rctx.fillStyle = "#d0d0d0";
    rctx.fillRect(0, 0, size, size);
  }
  const rough = new THREE.CanvasTexture(roughCanvas);
  rough.wrapS = THREE.RepeatWrapping;
  rough.wrapT = THREE.RepeatWrapping;
  rough.repeat.set(3, 3);

  tissueCache = { bump, rough };
  return tissueCache;
}

// ── In-scene label sprites (no React portal; robust in React 19) ──
function labelTexture(text: string, active: boolean) {
  const dpr = 2;
  const fontSize = 40;
  const font = `600 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  const measure = document.createElement("canvas").getContext("2d");
  if (!measure) return null;
  measure.font = font;
  const textWidth = measure.measureText(text).width;
  const width = Math.ceil(textWidth) + 34;
  const height = 62;

  const canvas = document.createElement("canvas");
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.scale(dpr, dpr);

  ctx.fillStyle = active ? "rgba(245,158,11,0.97)" : "rgba(9,14,25,0.86)";
  const radius = height / 2;
  ctx.beginPath();
  ctx.moveTo(radius, 0);
  ctx.lineTo(width - radius, 0);
  ctx.arc(width - radius, radius, radius, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(radius, height);
  ctx.arc(radius, radius, radius, Math.PI / 2, -Math.PI / 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = active ? "rgba(255,255,255,0.9)" : "rgba(148,163,184,0.45)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = active ? "#1F2937" : "#F8FAFC";
  ctx.font = font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, width / 2, height / 2 + 1);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 4;
  return { texture, aspect: width / height };
}

function Label({
  position,
  text,
  active,
  selected,
  onClick,
}: {
  position: [number, number, number];
  text: string;
  active: boolean;
  selected: boolean;
  onClick: () => void;
}) {
  const data = useMemo(() => labelTexture(text, active), [text, active]);
  useEffect(() => () => data?.texture.dispose(), [data]);
  if (!data) return null;
  const h = 0.58;
  return (
    <sprite
      position={position}
      scale={[h * data.aspect, h, 1]}
      userData={{ selected }}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      renderOrder={10}
    >
      <spriteMaterial
        map={data.texture}
        transparent
        depthTest={false}
        depthWrite={false}
        toneMapped={false}
      />
    </sprite>
  );
}

/**
 * Screen-space label decluttering. Sprite labels are placed in world space at
 * each structure's anchor, so structures that sit close together (the four
 * valves, fossa ovalis, coronary sinus) stack into an unreadable pile. Every
 * frame the labels are projected to pixels and a label that would overlap an
 * already-accepted one is hidden; the selected structure's label always wins.
 */
function Labels({
  structures,
  selectedId,
  onSelect,
}: {
  structures: { id: string; focus: [number, number, number]; shortLabel: string }[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const group = useRef<THREE.Group>(null);
  const projected = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ camera, size }) => {
    const g = group.current;
    if (!g) return;
    const persp = camera as THREE.PerspectiveCamera;
    const scaleY = size.height / (2 * Math.tan((persp.fov * Math.PI) / 360));
    const boxes: { x1: number; y1: number; x2: number; y2: number }[] = [];

    const ordered = [...g.children].sort(
      (a, b) => Number(Boolean(b.userData.selected)) - Number(Boolean(a.userData.selected))
    );

    for (const child of ordered) {
      child.getWorldPosition(projected);
      const distance = camera.position.distanceTo(projected);
      projected.project(camera);
      const offscreen =
        projected.z > 1 || Math.abs(projected.x) > 1.2 || Math.abs(projected.y) > 1.2;
      if (offscreen || distance < 0.001) {
        child.visible = false;
        continue;
      }
      const px = (projected.x * 0.5 + 0.5) * size.width;
      const py = (-projected.y * 0.5 + 0.5) * size.height;
      const wPx = (child.scale.x * scaleY) / distance;
      const hPx = (child.scale.y * scaleY) / distance;
      const box = {
        x1: px - wPx / 2,
        y1: py - hPx / 2,
        x2: px + wPx / 2,
        y2: py + hPx / 2,
      };
      const overlaps = boxes.some(
        (b) =>
          box.x1 < b.x2 + 2 && box.x2 > b.x1 - 2 && box.y1 < b.y2 + 2 && box.y2 > b.y1 - 2
      );
      const keep = child.userData.selected || !overlaps;
      child.visible = keep;
      if (keep) boxes.push(box);
    }
  });

  return (
    <group ref={group}>
      {structures.map((s) => (
        <Label
          key={`label-${s.id}`}
          position={s.focus}
          text={s.shortLabel}
          active={selectedId === s.id}
          selected={selectedId === s.id}
          onClick={() => onSelect(s.id)}
        />
      ))}
    </group>
  );
}

// ── One selectable structure ──────────────────────────────────
function StructureGroup({
  built,
  color,
  roughness,
  visible,
  selected,
  quizTarget,
  opacity,
  explode,
  clipping,
  phaseIndex,
  valveAnimation,
  beat,
  onSelect,
}: {
  built: BuiltStructure;
  color: string;
  roughness: number;
  visible: boolean;
  selected: boolean;
  quizTarget: boolean;
  opacity: number;
  explode: number;
  clipping: { enabled: boolean; axis: "x" | "y" | "z"; offset: number };
  phaseIndex: number;
  valveAnimation: boolean;
  beat: boolean;
  onSelect: () => void;
}) {
  const leaflets = useRef<THREE.Group>(null);
  const tex = useMemo(() => makeTissueTextures(), []);
  const structure = HEART_BY_ID[built.id];
  const isAv = structure?.valve === "av";
  const isSemilunar = structure?.valve === "semilunar";
  const [hovered, setHovered] = useState(false);

  const offset = useMemo(() => {
    if (!structure || explode === 0) return [0, 0, 0] as [number, number, number];
    const c = new THREE.Vector3(0.05, 0.85, -0.55);
    const dir = new THREE.Vector3(...structure.focus).sub(c).normalize();
    return [dir.x * explode * 2.4, dir.y * explode * 2.4, dir.z * explode * 2.4] as [
      number,
      number,
      number,
    ];
  }, [explode, structure]);

  const plane = useMemo(() => {
    if (!clipping.enabled) return [];
    const axis =
      clipping.axis === "x"
        ? new THREE.Vector3(-1, 0, 0)
        : clipping.axis === "y"
          ? new THREE.Vector3(0, -1, 0)
          : new THREE.Vector3(0, 0, -1);
    return [new THREE.Plane(axis, clipping.offset)];
  }, [clipping.enabled, clipping.axis, clipping.offset]);

  const valvesOpen =
    (isAv && phaseIndex === 0) || (isSemilunar && phaseIndex === 2);

  useFrame(() => {
    if (leaflets.current) {
      const target = valveAnimation && valvesOpen ? 1.26 : 1;
      const current = leaflets.current.scale.x;
      const next = THREE.MathUtils.lerp(current, target, 0.16);
      leaflets.current.scale.set(next, next, 1);
    }
  });

  const beatScale =
    beat && phaseIndex === 2 ? 0.985 : beat && phaseIndex === 1 ? 1.005 : 1;

  if (!visible) return null;

  const emissive = selected
    ? "#f59e0b"
    : quizTarget
      ? "#fbbf24"
      : hovered
        ? "#7dd3fc"
        : "#000000";
  // Keep the selection readable without washing out the tissue shading:
  // a full-strength amber emissive turns a chamber into a flat orange panel.
  const emissiveIntensity = selected ? 0.07 : quizTarget ? 0.34 : hovered ? 0.16 : 0;

  // The pericardial sac always stays translucent so it never hides the organ.
  const effectiveOpacity =
    structure?.layer === "pericardium" ? Math.min(opacity, 0.22) : opacity;

  const material = () => (
    <meshPhysicalMaterial
      color={color}
      roughness={Math.max(0.05, roughness)}
      metalness={0.02}
      clearcoat={0.16}
      clearcoatRoughness={0.55}
      sheen={0.35}
      sheenColor="#ffd9cf"
      sheenRoughness={0.85}
      transparent={effectiveOpacity < 0.99}
      opacity={Math.max(0.08, effectiveOpacity)}
      depthWrite={effectiveOpacity > 0.82}
      side={THREE.DoubleSide}
      emissive={emissive}
      emissiveIntensity={emissiveIntensity}
      bumpMap={tex?.bump ?? null}
      bumpScale={0.012}
      roughnessMap={tex?.rough ?? null}
      envMapIntensity={0.75}
      clippingPlanes={plane}
    />
  );

  const parts = built.parts;

  return (
    <group position={offset} scale={[beatScale, beatScale, beatScale]}>
      <group
        position={built.position}
        quaternion={
          built.quaternion
            ? new THREE.Quaternion(...built.quaternion)
            : undefined
        }
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = "auto";
        }}
      >
        {parts
          .filter((p) => !p.animated)
          .map((p, i) => (
            <mesh key={`s-${i}`} geometry={p.geometry} dispose={null}>
              {material()}
            </mesh>
          ))}
        <group ref={leaflets}>
          {parts
            .filter((p) => p.animated)
            .map((p, i) => (
              <mesh key={`a-${i}`} geometry={p.geometry} dispose={null}>
                {material()}
              </mesh>
            ))}
        </group>
      </group>
    </group>
  );
}

// ── Blood flow particles ─────────────────────────────────────
function FlowParticles({ speed }: { speed: number }) {
  const venousCurve = useMemo(
    () => new THREE.CatmullRomCurve3(BLOOD_FLOW_PATHS.venous as unknown as THREE.Vector3[]),
    []
  );
  const arterialCurve = useMemo(
    () => new THREE.CatmullRomCurve3(BLOOD_FLOW_PATHS.arterial as unknown as THREE.Vector3[]),
    []
  );

  const makeGeometry = (n: number) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)
    );
    return g;
  };

  const venousGeo = useMemo(() => makeGeometry(90), []);
  const arterialGeo = useMemo(() => makeGeometry(90), []);
  const venousRef = useRef<THREE.Points>(null);
  const arterialRef = useRef<THREE.Points>(null);
  const offsets = useMemo(
    () => Array.from({ length: 90 }, (_, i) => i / 90),
    []
  );

  useFrame(({ clock }) => {
    const t = clock.elapsedTime * speed;
    const update = (
      ref: RefObject<THREE.Points | null>,
      geo: THREE.BufferGeometry,
      curve: THREE.CatmullRomCurve3
    ) => {
      if (!ref.current) return;
      const attr = geo.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < offsets.length; i += 1) {
        const u = (offsets[i] + t * 0.11) % 1;
        const p = curve.getPointAt(u);
        attr.setXYZ(i, p.x, p.y, p.z);
      }
      attr.needsUpdate = true;
    };
    update(venousRef, venousGeo, venousCurve);
    update(arterialRef, arterialGeo, arterialCurve);
  });

  return (
    <>
      <points ref={venousRef} geometry={venousGeo} dispose={null}>
        <pointsMaterial
          color="#7dd3fc"
          size={0.16}
          sizeAttenuation
          transparent
          opacity={0.95}
          depthWrite={false}
          toneMapped={false}
        />
      </points>
      <points ref={arterialRef} geometry={arterialGeo} dispose={null}>
        <pointsMaterial
          color="#f87171"
          size={0.16}
          sizeAttenuation
          transparent
          opacity={0.95}
          depthWrite={false}
          toneMapped={false}
        />
      </points>
    </>
  );
}

// ── Camera rig with smooth transitions ──────────────────────
function CameraRig({
  view,
  autoRotate,
}: {
  view: HeartViewportProps["view"];
  autoRotate: boolean;
}) {
  const controls = useRef<OrbitControlsImpl>(null);
  const camera = useThree((s) => s.camera);
  const startPos = useRef(new THREE.Vector3());
  const startTarget = useRef(new THREE.Vector3());
  const goalPos = useRef(new THREE.Vector3(...view.position));
  const goalTarget = useRef(new THREE.Vector3(...view.target));
  const progress = useRef(1);

  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    startPos.current.copy(camera.position);
    startTarget.current.copy(c.target);
    goalPos.current.set(...view.position);
    goalTarget.current.set(...view.target);
    progress.current = 0;
  }, [view.nonce, view.position, view.target, camera]);

  useFrame((_, delta) => {
    const c = controls.current;
    if (!c || progress.current >= 1) return;
    progress.current = Math.min(1, progress.current + delta * 1.5);
    const e = 1 - Math.pow(1 - progress.current, 3);
    camera.position.lerpVectors(startPos.current, goalPos.current, e);
    c.target.lerpVectors(startTarget.current, goalTarget.current, e);
    c.update();
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={2.5}
      maxDistance={45}
      autoRotate={autoRotate}
      autoRotateSpeed={0.7}
    />
  );
}

export default function HeartViewport(props: HeartViewportProps) {
  const model = useMemo(() => getHeartModel(props.pathology), [props.pathology]);
  const visible = useMemo(() => new Set(props.visibleIds), [props.visibleIds]);

  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [9, 5.8, 14], fov: 40, near: 0.05, far: 200 }}
      gl={{ antialias: true, powerPreference: "high-performance", alpha: false }}
      onCreated={({ gl }) => {
        gl.localClippingEnabled = true;
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
      }}
      onPointerMissed={() => undefined}
    >
      <color attach="background" args={["#070b14"]} />
      <fog attach="fog" args={["#070b14", 30, 70]} />

      <ambientLight intensity={0.5} />
      <hemisphereLight args={["#dbeafe", "#0b1120", 0.55]} />
      <directionalLight position={[6, 9, 8]} intensity={2.4} color="#fff7ed" />
      <directionalLight position={[-8, 2, -6]} intensity={0.85} color="#93c5fd" />
      <spotLight
        position={[0, 8, 6]}
        angle={0.6}
        penumbra={0.9}
        intensity={30}
        distance={30}
        color="#ffffff"
      />
      <Environment resolution={192}>
        <Lightformer form="rect" intensity={2.2} position={[0, 6, 5]} scale={[8, 4, 1]} color="#ffffff" />
        <Lightformer form="rect" intensity={1.1} position={[-6, 2, -3]} scale={[4, 4, 1]} color="#bfdbfe" />
        <Lightformer form="rect" intensity={0.9} position={[6, -2, -4]} scale={[4, 4, 1]} color="#fecaca" />
        <Lightformer form="circle" intensity={0.5} position={[0, -6, 0]} scale={5} color="#0b1120" />
      </Environment>

      <Suspense fallback={null}>
        <group>
          {HEART_STRUCTURES.map((s) => (
            <StructureGroup
              key={s.id}
              built={model[s.id]}
              color={s.color}
              roughness={s.roughness}
              visible={visible.has(s.id)}
              selected={props.selectedId === s.id}
              quizTarget={props.quizTargetId === s.id}
              opacity={props.opacity}
              explode={props.explode}
              clipping={props.clipping}
              phaseIndex={props.phaseIndex}
              valveAnimation={props.valveAnimation}
              beat={props.beat}
              onSelect={() => props.onSelect(s.id)}
            />
          ))}
        </group>
        {props.labels && (
          <Labels
            structures={HEART_STRUCTURES.filter((s) => visible.has(s.id))}
            selectedId={props.selectedId}
            onSelect={props.onSelect}
          />
        )}
        {props.showFlow && <FlowParticles speed={props.flowSpeed} />}
      </Suspense>

      <CameraRig view={props.view} autoRotate={props.autoRotate} />
    </Canvas>
  );
}
