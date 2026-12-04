"use client";

// ============================================================
// ThreeDScene — the WebGL surface for asset-backed visualization only.
//
// Historical note: this file used to contain six "procedural" models that
// built anatomy out of capsules, cylinders and boxes (a four-chamber heart, a
// cranial base, a vertebral segment, an eye, a Tetralogy of Fallot heart, an
// apoptosome). They were removed because a shape that merely stands for an
// organ teaches the wrong geometry. Anatomical topics now render the shipped
// BodyParts3D / Z-Anatomy meshes, and topics without a verified asset show the
// labelled unavailable panel instead of placeholder anatomy.
//
// Do not add primitive geometry here to "fill in" a missing model.
// ============================================================

import { Suspense, useEffect, useRef } from "react";
import { Canvas } from "@react-three/fiber";
import {
  OrbitControls,
  useGLTF,
  useAnimations,
  Environment,
  Lightformer,
  ContactShadows,
} from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import type { ThreeDConfig } from "@pg/shared/data/kb/subjects";
import type { RendererId } from "@pg/shared/data/kb/visualizations";
import AnatomyModel from "@/components/study/AnatomyModel";

interface ThreeDSceneProps {
  config: ThreeDConfig;
  /** Resolved by the central visualization registry — never inferred here. */
  rendererId: RendererId;
  isPlaying: boolean;
  activeStageId: string;
  selectedPartId: string | null;
  onSelectPart: (partId: string) => void;
  resetSignal: number;
  anatomyKeys?: string[];
  /** Structures switched off in the atlas structure explorer. */
  hiddenKeys?: string[];
  /** Anatomical name labels over the atlas meshes. */
  showLabels?: boolean;
}

// ── External GLTF / GLB Model Loader ─────────────────────────
function GLTFModel({
  url,
  isPlaying,
  clipName,
  onSelectPart,
}: {
  url: string;
  isPlaying: boolean;
  clipName?: string;
  onSelectPart: (name: string) => void;
}) {
  const group = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF(url);
  const { actions, names } = useAnimations(animations, group);

  useEffect(() => {
    const targetName = clipName && actions[clipName] ? clipName : names[0];
    if (!targetName || !actions[targetName]) return;
    const action = actions[targetName];
    if (isPlaying) {
      action.reset().play();
      action.paused = false;
    } else {
      action.paused = true;
    }
    return () => {
      action.stop();
    };
  }, [actions, names, clipName, isPlaying]);

  return (
    <primitive
      ref={group}
      object={scene}
      onClick={(e: { stopPropagation: () => void; object: THREE.Object3D }) => {
        e.stopPropagation();
        if (e.object?.name) onSelectPart(e.object.name);
      }}
    />
  );
}

// ── Camera Reset Rig ─────────────────────────────────────────
function CameraRig({
  resetSignal,
  anatomy,
}: {
  resetSignal: number;
  anatomy: boolean;
}) {
  const controlsRef = useRef<OrbitControlsImpl>(null);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    // The anatomy mode frames each structure itself (metre-scale organs), so
    // the schematic camera fit and its zoom limits must not fight it.
    if (anatomy) return;

    controls.object.position.set(0, 0.5, 5);
    controls.target.set(0, 0.1, 0);
    controls.minDistance = 2.1;
    controls.maxDistance = 8;
    controls.update();
  }, [resetSignal, anatomy]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={2.1}
      maxDistance={8}
    />
  );
}

export default function ThreeDScene({
  config,
  rendererId,
  isPlaying,
  activeStageId,
  selectedPartId,
  onSelectPart,
  resetSignal,
  anatomyKeys,
  hiddenKeys,
  showLabels,
}: ThreeDSceneProps) {
  const activeStage = config.stages?.find((s) => s.id === activeStageId);

  return (
    <Canvas
      camera={{ position: [0, 0.5, 5], fov: 45 }}
      dpr={[1, 2]}
      className="w-full h-full"
      onCreated={({ gl }) => {
        // Filmic tone mapping keeps highlights from blowing out so the tissue
        // materials keep their shading instead of flattening to solid colour.
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.1;
      }}
    >
      <color attach="background" args={["#0B1120"]} />

      {/* Studio rig: soft global fill + warm key + cool rim + reflected highlights */}
      <ambientLight intensity={0.38} />
      <hemisphereLight args={["#E2E8F0", "#0F172A", 0.55]} />
      <directionalLight position={[4, 6, 5]} intensity={2.1} color="#FFF7ED" />
      <directionalLight position={[-5, -2, -4]} intensity={0.7} color="#93C5FD" />
      <spotLight
        position={[0, 5.5, 3]}
        angle={0.55}
        penumbra={0.85}
        intensity={22}
        distance={18}
        color="#F8FAFC"
      />
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={2.4} position={[0, 4, 3]} scale={[6, 3, 1]} color="#FFFFFF" />
        <Lightformer form="rect" intensity={1.1} position={[-4, 1, -2]} scale={[3, 3, 1]} color="#BFDBFE" />
        <Lightformer form="rect" intensity={0.8} position={[4, -1, -3]} scale={[3, 3, 1]} color="#FCA5A5" />
        <Lightformer form="circle" intensity={0.6} position={[0, -4, 0]} scale={4} color="#0F172A" />
      </Environment>

      <Suspense fallback={null}>
        {/* Asset-backed rendering only. There is deliberately no catch-all:
            an unknown renderer must never display another topic's model. */}
        {rendererId === "anatomy-atlas" && anatomyKeys && anatomyKeys.length > 0 ? (
          <AnatomyModel
            anatomyKeys={anatomyKeys}
            selectedKey={selectedPartId}
            onSelect={onSelectPart}
            resetSignal={resetSignal}
            hiddenKeys={hiddenKeys}
            showLabels={showLabels}
          />
        ) : rendererId === "gltf-model" && config.modelUrl ? (
          <GLTFModel
            url={config.modelUrl}
            isPlaying={isPlaying}
            clipName={activeStage?.clipName}
            onSelectPart={onSelectPart}
          />
        ) : null}
      </Suspense>

      <ContactShadows
        position={[0, -1.7, 0]}
        opacity={0.55}
        scale={12}
        blur={2.6}
        far={6}
        resolution={512}
        color="#020617"
      />

      <CameraRig resetSignal={resetSignal} anatomy={Boolean(anatomyKeys?.length)} />
    </Canvas>
  );
}
