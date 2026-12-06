"use client";

// ============================================================
// Denis 3-column spine — real mesh scene (step 1: load + look)
//
// Every visible surface comes from /models/spine/denis-l1-l3.glb. There is no
// primitive geometry in this file, and none may be added: a missing node is
// skipped and reported, never modelled from a cylinder or a box.
//
// Step 1 scope: load the GLB, apply the realistic surfaces (see
// lib/three/denis-materials.ts), studio lighting, contact shadows, AO and the
// lateral framing with damped orbit. Column highlighting (step 2), discs and
// ligaments as selectable parts (step 3), labels (step 4) and the burst
// animation (step 5) build on this file.
// ============================================================

import {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Bounds,
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
  PerformanceMonitor,
} from "@react-three/drei";
import { GLTFLoader } from "three-stdlib";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { EffectComposer, N8AO } from "@react-three/postprocessing";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import {
  DENIS_ASSETS,
  DENIS_CAMERA,
  DENIS_COLUMN_BY_ID,
  DENIS_REQUIRED_NODES,
  columnForNode,
  columnForPartId,
  type DenisColumnId,
} from "@/data/denis";
import { applyDenisMaterials } from "@/lib/three/denis-materials";
import { isModelSupplied, useAssetManifest } from "@/lib/three/assetManifest";
import DenisNodeAudit from "./DenisNodeAudit";
// Kept as the labelled 2D teaching diagram for the asset-missing state: a
// diagram is honest about being a diagram, unlike placeholder 3D anatomy.
import DenisColumnsVisual from "@/components/study/DenisColumnsVisual";

interface DenisSpineVisualProps {
  isPlaying?: boolean;
  activeStageId?: string;
  selectedPartId?: string | null;
  onSelectPart?: (partId: string) => void;
  /** Bumped by the Reset View button. */
  resetSignal?: number;
}

// ── Model ───────────────────────────────────────────────────

interface NodeReport {
  present: string[];
  missing: string[];
  unknown: string[];
}

interface LoadedSpine {
  scene: THREE.Group;
  animations: THREE.AnimationClip[];
}

// One fetch per URL for the whole page session: React Strict Mode mounts the
// scene twice, and re-parsing a 6 MB mesh for the second mount would stutter.
const spineCache = new Map<string, Promise<LoadedSpine>>();
/** Download progress listeners for the in-flight parse of each URL. */
const spineProgress = new Map<string, Set<(fraction: number) => void>>();

export function subscribeSpineProgress(
  url: string,
  listener: (fraction: number) => void
): () => void {
  const set = spineProgress.get(url) ?? new Set();
  set.add(listener);
  spineProgress.set(url, set);
  return () => {
    set.delete(listener);
  };
}

function loadSpine(url: string): Promise<LoadedSpine> {
  const cached = spineCache.get(url);
  if (cached) return cached;

  const promise = new Promise<LoadedSpine>((resolve, reject) => {
    const loader = new GLTFLoader();
    // The assets ship meshopt-compressed (docs/ASSETS.md).
    loader.setMeshoptDecoder(MeshoptDecoder);
    loader.load(
      url,
      (gltf) => resolve({ scene: gltf.scene, animations: gltf.animations }),
      (event) => {
        if (!event.total) return;
        const fraction = Math.min(1, event.loaded / event.total);
        for (const listener of spineProgress.get(url) ?? []) listener(fraction);
      },
      (error) => reject(error instanceof Error ? error : new Error(String(error)))
    );
  });

  spineCache.set(url, promise);
  // A failed parse must not poison the cache: the next mount retries.
  promise.catch(() => spineCache.delete(url));
  return promise;
}

/**
 * Loads the spine, applies the realistic surfaces and reports what the file
 * actually contains. Deliberately not suspense-based: a suspended loader that
 * never settles leaves an empty viewport with no error, which is exactly the
 * failure this component must not hide.
 */
function SpineModel({
  url,
  activeColumn,
  onReport,
  onError,
  onSelectColumn,
}: {
  url: string;
  activeColumn: DenisColumnId | null;
  onReport: (report: NodeReport) => void;
  onError: (error: Error) => void;
  onSelectColumn: (column: DenisColumnId) => void;
}) {
  const [loaded, setLoaded] = useState<LoadedSpine | null>(null);
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    let cancelled = false;

    loadSpine(url)
      .then((next) => {
        if (!cancelled) setLoaded(next);
      })
      .catch((error: Error) => {
        if (!cancelled) onError(error);
      });

    return () => {
      cancelled = true;
    };
  }, [url, onError]);

  useEffect(() => {
    if (!loaded) return;

    const result = applyDenisMaterials(loaded.scene);

    onReport({
      present: result.present,
      missing: DENIS_REQUIRED_NODES.filter((name) => !result.present.includes(name)),
      unknown: result.unknown,
    });

    if (result.unknown.length > 0) {
      console.warn(
        "[denis] GLB contains nodes outside the contract:",
        result.unknown.join(", ")
      );
    }
    if (
      DENIS_REQUIRED_NODES.some((name) => !result.present.includes(name))
    ) {
      console.warn(
        "[denis] GLB is missing contract nodes; they are skipped, not substituted."
      );
    }

    invalidate();
    // Restores the loader's own materials and disposes the created ones, so a
    // Strict Mode remount or a topic change leaves the cached scene clean.
    return () => result.restore();
  }, [loaded, onReport, invalidate]);

  // Step 2: the selected column keeps its surface and gains a tint; every other
  // column dims. Only materials are touched — no geometry is added or scaled,
  // so the split comes from the GLB's own three meshes per vertebra.
  useEffect(() => {
    if (!loaded) return;

    const tint = activeColumn
      ? new THREE.Color(DENIS_COLUMN_BY_ID[activeColumn].colour)
      : null;

    loaded.scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;

      const nodeColumn = columnForNode(mesh.name || "");
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];

      for (const entry of materials) {
        const material = entry as THREE.MeshPhysicalMaterial;
        if (!material || !("opacity" in material)) continue;

        const baseOpacity =
          (material.userData.baseOpacity as number | undefined) ?? 1;
        const baseTransparent =
          (material.userData.baseTransparent as boolean | undefined) ?? false;

        if (!tint || !nodeColumn) {
          material.emissive.setHex(0x000000);
          material.emissiveIntensity = 1;
          material.opacity = baseOpacity;
          material.transparent = baseTransparent;
          material.depthWrite = true;
          continue;
        }

        if (nodeColumn === activeColumn) {
          material.emissive.copy(tint);
          material.emissiveIntensity = 0.42;
          material.opacity = baseOpacity;
          material.transparent = baseTransparent;
          material.depthWrite = true;
        } else {
          // Dim, not hide: the other columns stay readable as context.
          material.emissive.setHex(0x000000);
          material.emissiveIntensity = 1;
          material.opacity = baseOpacity * 0.22;
          material.transparent = true;
          material.depthWrite = false;
        }
        material.needsUpdate = true;
      }
    });

    invalidate();
  }, [loaded, activeColumn, invalidate]);

  if (!loaded) return null;
  // dispose={null}: the scene lives in the module cache and is reused on the
  // next mount, so React must not dispose its geometry or textures.
  return (
    <primitive
      object={loaded.scene}
      dispose={null}
      onClick={(event: { object: THREE.Object3D; stopPropagation: () => void }) => {
        const column = columnForNode(event.object.name || "");
        if (!column) return;
        event.stopPropagation();
        onSelectColumn(column);
      }}
    />
  );
}

// ── Lighting ────────────────────────────────────────────────

/**
 * Soft studio HDRI when the CC0 file is supplied, otherwise an equivalent
 * lightformer studio so the scene is lit correctly either way. Lighting is not
 * anatomy: the fallback is lighting, not fake structure.
 */
function StudioEnvironment() {
  const state = useAssetManifest();
  const hdri = state.status === "ready" ? state.manifest.hdri : null;

  if (hdri) {
    return <Environment files={hdri} resolution={256} background={false} />;
  }

  return (
    <Environment resolution={256}>
      <Lightformer form="rect" intensity={2.2} position={[0, 3, 2]} scale={[6, 3, 1]} color="#FFFFFF" />
      <Lightformer form="rect" intensity={1.0} position={[-3, 1, -2]} scale={[3, 3, 1]} color="#BFDBFE" />
      <Lightformer form="rect" intensity={0.7} position={[3, -1, -2]} scale={[3, 3, 1]} color="#FDE68A" />
    </Environment>
  );
}

// ── Demand-frameloop driver ─────────────────────────────────

/**
 * With frameloop="demand" nothing renders unless something asks for a frame.
 * Camera fit and the burst animation need a short run of real frames, so this
 * keeps invalidating until `until` passes. OrbitControls `regress` covers
 * interaction; this covers programmatic motion.
 */
function FrameDriver({ untilRef }: { untilRef: React.RefObject<number> }) {
  const invalidate = useThree((state) => state.invalidate);
  useFrame(() => {
    if (performance.now() < untilRef.current) invalidate();
  });
  return null;
}

// ── Reset / framing ─────────────────────────────────────────

function ResetRig({
  resetSignal,
  onRefit,
  untilRef,
}: {
  resetSignal: number;
  onRefit: () => void;
  untilRef: React.RefObject<number>;
}) {
  const camera = useThree((state) => state.camera);
  const controls = useThree((state) => state.controls) as OrbitControlsImpl | null;
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    // resetSignal 0 is the mount state: keep the initial framing.
    if (resetSignal === 0) return;

    camera.position.set(...DENIS_CAMERA.defaultPosition);
    if (controls) {
      controls.target.set(...DENIS_CAMERA.defaultTarget);
      controls.update();
    }
    untilRef.current = performance.now() + 1400;
    onRefit();
    invalidate();
  }, [resetSignal, camera, controls, onRefit, untilRef, invalidate]);

  return null;
}

// ── Error boundary ──────────────────────────────────────────

class DenisBoundary extends Component<
  { url: string; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error("[denis] spine mesh failed to decode", error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <MissingMesh
        title="Spine mesh could not be decoded"
        detail="The file exists but meshopt decoding or glTF parsing failed. Re-export it following docs/ASSETS.md (meshopt, metres, Y-up)."
        url={this.props.url}
      />
    );
  }
}

// ── Missing-asset states ────────────────────────────────────

function MissingMesh({
  title,
  detail,
  url,
}: {
  title: string;
  detail: string;
  url: string;
}) {
  return (
    <div className="flex h-full w-full items-center justify-center bg-slate-950 p-4">
      <div className="max-w-sm space-y-2 text-center">
        <p className="text-sm font-semibold text-slate-100">{title}</p>
        <p className="text-[11.5px] leading-relaxed text-slate-400">{detail}</p>
        <p className="break-all rounded bg-slate-900 px-2 py-1 font-mono text-[10px] text-amber-300">
          {url}
        </p>
        <p className="text-[10.5px] text-slate-500">
          No placeholder anatomy is shown. The 2D column diagram remains available.
        </p>
      </div>
    </div>
  );
}

// ── Canvas ──────────────────────────────────────────────────

function DenisCanvas({
  url,
  resetSignal,
  selectedPartId,
  onSelectPart,
}: {
  url: string;
  resetSignal: number;
  selectedPartId: string | null;
  onSelectPart?: (partId: string) => void;
}) {
  const activeColumn = columnForPartId(selectedPartId);
  const [ao, setAo] = useState(true);
  const [frameKey, setFrameKey] = useState(0);
  const [report, setReport] = useState<NodeReport>({ present: [], missing: [], unknown: [] });
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const untilRef = useRef(0);

  // Stable callbacks: the model effects must not re-run per render.
  const handleReport = useCallback((next: NodeReport) => {
    setReport(next);
    setStatus("ready");
  }, []);
  const handleError = useCallback((error: Error) => {
    console.error("[denis] spine mesh failed to load", error);
    setStatus("error");
  }, []);
  const refit = useMemo(() => () => setFrameKey((key) => key + 1), []);

  useEffect(() => subscribeSpineProgress(url, setProgress), [url]);

  useEffect(() => {
    // The initial Bounds fit also needs frames.
    untilRef.current = performance.now() + 1400;
  }, []);

  return (
    <div className="relative h-full w-full">
      <Canvas
        frameloop="demand"
        dpr={[1, 1.75]}
        camera={{
          fov: DENIS_CAMERA.fov,
          near: 0.001,
          far: 50,
          position: DENIS_CAMERA.defaultPosition,
        }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
        }}
      >
        <color attach="background" args={["#0B1120"]} />

        {/* Warm key + cool rim: the pair that makes bone read as bone. */}
        <ambientLight intensity={0.35} />
        <directionalLight position={[1.4, 1.8, 1.2]} intensity={2.4} color="#FFF3E2" />
        <directionalLight position={[-1.6, 0.6, -1.2]} intensity={0.9} color="#BFDBFE" />

        <StudioEnvironment />

        <Bounds key={frameKey} fit clip observe margin={1.18}>
          <SpineModel
            url={url}
            activeColumn={activeColumn}
            onReport={handleReport}
            onError={handleError}
            onSelectColumn={(column) =>
              onSelectPart?.(DENIS_COLUMN_BY_ID[column].partId)
            }
          />
        </Bounds>

        <ContactShadows
          position={[0, -0.14, 0]}
          opacity={0.45}
          scale={0.9}
          blur={2.4}
          far={0.6}
          resolution={512}
          color="#020617"
        />

        {ao && (
          <EffectComposer enableNormalPass={false} multisampling={0}>
            <N8AO aoRadius={0.045} distanceFalloff={0.6} intensity={1.6} quality="performance" halfRes />
          </EffectComposer>
        )}

        <PerformanceMonitor
          onDecline={() => setAo(false)}
          // A slow device loses AO and keeps the mesh; it never loses the mesh.
          flipflops={2}
        />

        <OrbitControls
          makeDefault
          regress
          enableDamping
          dampingFactor={DENIS_CAMERA.damping}
          enablePan={false}
          minDistance={DENIS_CAMERA.minDistance}
          maxDistance={DENIS_CAMERA.maxDistance}
          minPolarAngle={DENIS_CAMERA.minPolarAngle}
          maxPolarAngle={DENIS_CAMERA.maxPolarAngle}
        />

        <FrameDriver untilRef={untilRef} />
        <ResetRig resetSignal={resetSignal} onRefit={refit} untilRef={untilRef} />
      </Canvas>

      {status === "loading" && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col gap-1 p-2">
          <p className="text-[10.5px] text-slate-400">
            Loading spine mesh… {Math.round(progress * 100)}%
          </p>
          <div className="h-0.5 w-full max-w-[12rem] overflow-hidden rounded bg-slate-800">
            <div
              className="h-full bg-sky-400 transition-[width] duration-200"
              style={{ width: `${Math.max(4, Math.round(progress * 100))}%` }}
            />
          </div>
        </div>
      )}

      {status === "error" && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-950/95 p-4">
          <MissingMesh
            title="Spine mesh could not be decoded"
            detail="The file exists but meshopt decoding or glTF parsing failed. Re-export it following docs/ASSETS.md (meshopt, metres, Y-up)."
            url={url}
          />
        </div>
      )}

      <DenisNodeAudit
        url={url}
        present={report.present}
        missing={report.missing}
        unknown={report.unknown}
      />
    </div>
  );
}

// ── Entry point ─────────────────────────────────────────────

/**
 * Diagram-slot entry point: the Denis topic passes the same props the 2D
 * visuals receive, so the viewer's Play/Reset/chips/info-card layout above it
 * is unchanged.
 */
export default function DenisSpineVisual({
  resetSignal = 0,
  activeStageId = "three-columns",
  selectedPartId = null,
  onSelectPart,
  // Used from step 5 (burst clip). Kept in the contract now so the viewer's
  // Play button is already wired for this scene.
  isPlaying = true,
}: DenisSpineVisualProps) {
  const url = DENIS_ASSETS.intact;
  const manifestState = useAssetManifest();
  const [show2d, setShow2d] = useState(false);

  if (manifestState.status === "loading") {
    return (
      <div className="flex h-full w-full items-center justify-center bg-slate-950 text-xs text-slate-400">
        Checking spine asset…
      </div>
    );
  }

  const supplied =
    manifestState.status === "ready" &&
    isModelSupplied(manifestState.manifest, url);

  if (!supplied) {
    if (show2d) {
      return (
        <DenisColumnsVisual
          activeStageId={activeStageId}
          selectedPartId={selectedPartId}
          onSelectPart={(partId) => onSelectPart?.(partId)}
        />
      );
    }
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-slate-950 p-4">
        <MissingMesh
          title="Spine model not supplied yet"
          detail="Drop the prepared GLB at the path below. Until it is present this panel is shown instead of placeholder anatomy."
          url={url}
        />
        <button
          type="button"
          onClick={() => setShow2d(true)}
          className="rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-100 hover:bg-slate-700"
        >
          Show the 2D column diagram
        </button>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full">
      <DenisBoundary url={url}>
        <DenisCanvas
          url={url}
          resetSignal={resetSignal}
          selectedPartId={selectedPartId}
          onSelectPart={onSelectPart}
        />
      </DenisBoundary>

      {/* Playback state is owned by the viewer; step 5 consumes it. */}
      <span className="sr-only" aria-live="polite">
        {isPlaying ? "Spine animation playing" : "Spine animation paused"}
      </span>
    </div>
  );
}
