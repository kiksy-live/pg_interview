"use client";

// ============================================================
// HeartDatasetViewer — segmented cadaveric heart dataset
//
// Renders the staged Z-Anatomy export (18 genuinely separated
// structures) with per-structure selection, visibility, isolation,
// labels and camera presets. It is deliberately separate from the
// parametric heart lab: that lab keeps the 25-structure teaching
// content, tour and quiz, which this dataset cannot fully supply.
//
// Licence: CC BY-SA 4.0. Attribution is shown in the UI and the
// licence text ships beside the model in public/models.
// ============================================================

import {
  Component,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Canvas, useThree, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { AlertTriangle, RotateCcw, Scan } from "lucide-react";
import { cn } from "@/lib/utils";
import StructureExplorer from "@/components/anatomy/StructureExplorer";
import {
  HEART_STRUCTURE_REGISTRY,
  getStructure,
} from "@pg/shared/data/kb/structureRegistry";

const MODEL_URL = "/models/heart-zanatomy.glb";
const SCALE = 100; // authored in metres; render in cm-scale units

type ViewId = "front" | "back" | "left" | "right" | "superior" | "inferior" | "reset";

const VIEWS: { id: ViewId; label: string; position: [number, number, number] }[] = [
  { id: "front", label: "Anterior", position: [0, 0, 34] },
  { id: "back", label: "Posterior", position: [0, 0, -34] },
  { id: "left", label: "Left", position: [34, 0, 0] },
  { id: "right", label: "Right", position: [-34, 0, 0] },
  { id: "superior", label: "Superior", position: [0, 34, 0.01] },
  { id: "inferior", label: "Inferior", position: [0, -34, 0.01] },
  { id: "reset", label: "Reset", position: [22, 14, 26] },
];

interface StructureMeta {
  id: string;
  label: string;
  center: [number, number, number];
}

/**
 * Label drawn into a sprite canvas texture instead of a drei <Html> overlay.
 * <Html> mounts its own React root, and React 19 refuses to unmount that root
 * synchronously while a render pass is in progress — the source of the
 * "Attempted to synchronously unmount a root" console error on tab swaps.
 */
function buildStructureLabel(text: string, selected: boolean) {
  const fontSize = 44;
  const padX = 20;
  const padY = 12;
  const font = `600 ${fontSize}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  const measure = document.createElement("canvas").getContext("2d");
  if (!measure) return null;
  measure.font = font;
  const width = Math.ceil(measure.measureText(text).width) + padX * 2;
  const height = fontSize + padY * 2;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.font = font;
  ctx.fillStyle = selected ? "rgba(245, 158, 11, 0.96)" : "rgba(15, 23, 42, 0.88)";
  const radius = height / 2;
  ctx.beginPath();
  ctx.moveTo(radius, 0);
  ctx.lineTo(width - radius, 0);
  ctx.arc(width - radius, radius, radius, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(radius, height);
  ctx.arc(radius, radius, radius, Math.PI / 2, -Math.PI / 2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = selected ? "#451A03" : "#F8FAFC";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, width / 2, height / 2 + 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 4;
  return { texture, aspect: width / height };
}

function StructureLabel({
  position,
  text,
  selected,
  onSelect,
}: {
  position: [number, number, number];
  text: string;
  selected: boolean;
  onSelect: () => void;
}) {
  const label = useMemo(() => buildStructureLabel(text, selected), [text, selected]);

  useEffect(() => {
    return () => label?.texture.dispose();
  }, [label]);

  if (!label) return null;
  // Metres: the parent group scales the model to centimetre-scale units.
  const height = 0.012;

  return (
    <sprite
      position={position}
      scale={[height * label.aspect, height, 1]}
      onClick={(event) => {
        event.stopPropagation();
        onSelect();
      }}
    >
      <spriteMaterial
        map={label.texture}
        transparent
        depthTest={false}
        depthWrite={false}
        toneMapped={false}
      />
    </sprite>
  );
}

function DatasetModel({
  selectedId,
  hidden,
  isolated,
  labels,
  onSelect,
}: {
  selectedId: string | null;
  hidden: Set<string>;
  isolated: string | null;
  labels: boolean;
  onSelect: (id: string) => void;
}) {
  const { scene } = useGLTF(MODEL_URL);
  const { camera } = useThree();

  const { model, structures } = useMemo(() => {
    const root = scene.clone(true);
    const metas: StructureMeta[] = [];

    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      if (material) {
        const cloned = Array.isArray(mesh.material)
          ? mesh.material.map((m) => m.clone())
          : mesh.material.clone();
        mesh.material = cloned;
        const first = (Array.isArray(cloned) ? cloned[0] : cloned) as THREE.MeshStandardMaterial;
        mesh.userData.baseEmissive = first.emissive?.getHex() ?? 0x000000;
        mesh.userData.baseEmissiveIntensity = first.emissiveIntensity ?? 1;
      }
    });

    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const center = box.getCenter(new THREE.Vector3());
    root.position.set(-center.x, -center.y, -center.z);
    root.updateMatrixWorld(true);

    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh || !mesh.name) return;
      const meshBox = new THREE.Box3().setFromObject(mesh);
      const c = meshBox.getCenter(new THREE.Vector3()).sub(center);
      metas.push({
        id: mesh.name,
        label:
          getStructure(HEART_STRUCTURE_REGISTRY, mesh.name)?.label ??
          mesh.name.replace(/-/g, " "),
        center: [c.x, c.y, c.z],
      });
    });

    metas.sort((a, b) => a.label.localeCompare(b.label));
    return { model: root, structures: metas };
  }, [scene]);

  // Camera defaults.
  useEffect(() => {
    camera.position.set(22, 14, 26);
    camera.lookAt(0, 0, 0);
  }, [camera]);

  // Selection highlight.
  useEffect(() => {
    model.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const isSelected = mesh.name === selectedId;
      for (const material of materials) {
        const standard = material as THREE.MeshStandardMaterial;
        if (!standard.emissive) continue;
        if (isSelected) {
          standard.emissive.set("#f59e0b");
          standard.emissiveIntensity = 0.55;
        } else {
          standard.emissive.setHex(mesh.userData.baseEmissive ?? 0x000000);
          standard.emissiveIntensity = mesh.userData.baseEmissiveIntensity ?? 1;
        }
      }
    });
  }, [model, selectedId]);

  // Visibility / isolation.
  useEffect(() => {
    model.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const visible = !hidden.has(mesh.name) && (!isolated || isolated === mesh.name);
      mesh.visible = visible;
    });
  }, [model, hidden, isolated]);

  return (
    <group scale={SCALE}>
      <primitive
        object={model}
        onClick={(event: ThreeEvent<MouseEvent>) => {
          event.stopPropagation();
          if (event.object.name) onSelect(event.object.name);
        }}
        onPointerOver={() => {
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "auto";
        }}
      />
      {labels &&
        structures.map((structure) => (
          <StructureLabel
            key={structure.id}
            position={structure.center}
            text={structure.label}
            selected={structure.id === selectedId}
            onSelect={() => onSelect(structure.id)}
          />
        ))}
    </group>
  );
}

function CameraRig({
  view,
  controlsRef,
}: {
  view: { id: ViewId; nonce: number };
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}) {
  const { camera } = useThree();
  useEffect(() => {
    const preset = VIEWS.find((v) => v.id === view.id) ?? VIEWS[0];
    camera.position.set(...preset.position);
    camera.lookAt(0, 0, 0);
    if (controlsRef.current) {
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
    }
  }, [view, camera, controlsRef]);
  return null;
}

class ViewerErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error("[heart dataset] failed to load", error);
  }

  render() {
    if (this.state.failed) {
      return (
        <div className="flex h-[460px] flex-col items-center justify-center gap-2 rounded-xl border border-slate-800 bg-[#070b14] text-center text-xs text-slate-300">
          <AlertTriangle className="h-5 w-5 text-amber-400" />
          <p>The segmented dataset could not be loaded.</p>
          <p className="text-slate-500">
            Check that <code>/models/heart-zanatomy.glb</code> is being served.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

interface HeartDatasetNote {
  partId: string;
  name: string;
  note: string;
  highYieldTip?: string;
}

interface HeartDatasetStage {
  id: string;
  label: string;
  description: string;
  presetKey?: string;
}

export default function HeartDatasetViewer({
  notes = [],
  stages = [],
  summary,
}: {
  notes?: HeartDatasetNote[];
  stages?: HeartDatasetStage[];
  summary?: string;
}) {
  const [activeStageId, setActiveStageId] = useState<string>(stages[0]?.id ?? "");
  // Start on a real structure so the teaching panel is populated on mount.
  const [selectedId, setSelectedId] = useState<string | null>(
    HEART_STRUCTURE_REGISTRY.structures[0]?.id ?? null
  );
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [isolated, setIsolated] = useState<string | null>(null);
  const [labels, setLabels] = useState(true);
  const [view, setView] = useState<{ id: ViewId; nonce: number }>({ id: "reset", nonce: 0 });
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  const preset = (id: ViewId) => setView((v) => ({ id, nonce: v.nonce + 1 }));

  const toggleHidden = (id: string) => {
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    if (isolated === id) setIsolated(null);
  };

  const structureIds = useMemo(
    () => HEART_STRUCTURE_REGISTRY.structures.map((entry) => entry.id),
    []
  );
  const activeStage = stages.find((stage) => stage.id === activeStageId);
  const activeNote = notes.find((note) => note.partId === selectedId);

  return (
    <ViewerErrorBoundary>
      <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#070b14]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-3 py-2">
        <div className="flex items-center gap-2">
          <Scan className="h-4 w-4 text-rose-400" />
          <div>
            <p className="text-[12px] font-bold text-slate-100">Segmented cadaveric dataset</p>
            <p className="text-[10px] text-slate-400">
              Z-Anatomy · 18 separated structures · CC BY-SA 4.0
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setHidden(new Set());
              setIsolated(null);
              preset("reset");
            }}
            className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2 py-1 text-[10px] font-semibold text-slate-300 hover:text-white"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        </div>
      </div>

      {/* Topic summary and guided stages, rendered from the knowledge base
          config that surrounds the dataset viewport. A stage also selects the
          structure it focuses, so the stage buttons are not decorative. */}
      {(summary || stages.length > 0) && (
        <section className="space-y-2 border-b border-slate-800 px-3 py-2">
          {summary && (
            <p className="text-[11px] leading-relaxed text-slate-300">{summary}</p>
          )}
          {stages.length > 0 && (
            <div className="flex flex-wrap items-center gap-1">
              {stages.map((stage) => (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => {
                    setActiveStageId(stage.id);
                    if (stage.presetKey) setSelectedId(stage.presetKey);
                  }}
                  className={cn(
                    "rounded-md border px-2 py-1 text-[10px] font-semibold transition-colors",
                    activeStageId === stage.id
                      ? "border-rose-400 bg-rose-400/15 text-rose-200"
                      : "border-slate-700 text-slate-300 hover:text-white"
                  )}
                >
                  {stage.label}
                </button>
              ))}
            </div>
          )}
          {activeStage && (
            <p className="text-[10px] leading-relaxed text-slate-400">
              <span className="font-semibold text-slate-200">{activeStage.label}: </span>
              {activeStage.description}
            </p>
          )}
        </section>
      )}

      <div className="grid lg:grid-cols-[minmax(0,1fr)_220px]">
        <div className="relative h-[380px] sm:h-[460px]">
          <Canvas
            camera={{ position: [22, 14, 26], fov: 40, near: 0.1, far: 500 }}
            dpr={[1, 2]}
            onCreated={({ gl }) => {
              gl.toneMapping = THREE.ACESFilmicToneMapping;
              gl.toneMappingExposure = 1.05;
            }}
          >
            <color attach="background" args={["#070b14"]} />
            <ambientLight intensity={0.85} />
            <hemisphereLight args={["#dbeafe", "#1e293b", 0.7]} />
            <directionalLight position={[8, 12, 10]} intensity={2.1} />
            <directionalLight position={[-10, -6, -8]} intensity={0.7} />
            {/* No drei <Html> fallback: React 19 cannot unmount an Html root
                during a render pass, which throws removeChild errors when the
                topic tab swaps. The dark canvas background is the loading state. */}
            <Suspense fallback={null}>
              <DatasetModel
                selectedId={selectedId}
                hidden={hidden}
                isolated={isolated}
                labels={labels}
                onSelect={setSelectedId}
              />
            </Suspense>
            <OrbitControls
              ref={controlsRef}
              enableDamping
              dampingFactor={0.08}
              minDistance={8}
              maxDistance={80}
              makeDefault
            />
            <CameraRig view={view} controlsRef={controlsRef} />
          </Canvas>

          <div className="absolute bottom-2 left-2 flex flex-wrap gap-1">
            {VIEWS.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => preset(v.id)}
                className="rounded border border-slate-700 bg-slate-900/85 px-2 py-0.5 text-[10px] font-medium text-slate-300 hover:text-white"
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>

        <aside className="border-t border-slate-800 p-2 lg:border-l lg:border-t-0">
          <StructureExplorer
            registry={HEART_STRUCTURE_REGISTRY}
            ids={structureIds}
            selectedId={selectedId}
            onSelect={setSelectedId}
            hiddenIds={[...hidden]}
            onToggleHidden={toggleHidden}
            isolatedId={isolated}
            onToggleIsolate={(id) => setIsolated(id)}
            labelsOn={labels}
            onToggleLabels={() => setLabels((v) => !v)}
            onShowAll={() => {
              setHidden(new Set());
              setIsolated(null);
            }}
            listClassName="max-h-[300px]"
            className="border-0 bg-transparent p-0"
            actions={
              activeNote ? (
                <p className="text-[11px] leading-relaxed text-amber-900/90 dark:text-amber-200/90">
                  <span className="font-semibold">Topic note: </span>
                  {activeNote.note}
                </p>
              ) : undefined
            }
          />
        </aside>
      </div>

      <div className="border-t border-slate-800 px-3 py-2 text-[10px] leading-relaxed text-slate-500">
        Z-Anatomy — The libre 3D atlas of anatomy — CC BY-SA 4.0 · Gauthier Kervyn (design, 3D,
        anatomy), Marcin Zielinski (script) · derived from BodyParts3D. Not clinically reviewed;
        for study only.
        </div>
      </div>
    </ViewerErrorBoundary>
  );
}

useGLTF.preload(MODEL_URL);
