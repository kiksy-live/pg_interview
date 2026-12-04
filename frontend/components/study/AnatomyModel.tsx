"use client";

// ============================================================
// AnatomyModel — real anatomical glTF model (open-anatomy-3d)
// Isolates the structures relevant to the current topic, frames
// them in the camera, labels them, and lets the learner click or
// hide a structure.
// Model: BodyParts3D © DBCLS, CC BY 4.0 (see ATTRIBUTION).
// ============================================================

import { useEffect, useMemo, useState } from "react";

import { useThree } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { ANATOMY_BY_KEY, modelUrl } from "open-anatomy-3d";
import SpriteLabel from "@/components/anatomy/SpriteLabel";

export const ANATOMY_MODEL_URL = modelUrl("male", "/models/");
const MODEL_URL = ANATOMY_MODEL_URL;

// One shared load per browser session. Loading through an explicit loader
// (instead of a suspense cache) keeps the viewer mount deterministic: the
// canvas always re-renders when the scene arrives.
let atlasPromise: Promise<THREE.Group> | null = null;
function loadAtlas(): Promise<THREE.Group> {
  if (!atlasPromise) {
    const pending = new Promise<THREE.Group>((resolve, reject) => {
      const loader = new GLTFLoader();
      // The shipped atlas GLB uses EXT_meshopt_compression; without this the
      // loader rejects the file and the viewer silently stays empty.
      loader.setMeshoptDecoder(MeshoptDecoder);
      loader.load(
        MODEL_URL,
        (gltf) => resolve(gltf.scene),
        undefined,
        (error) => reject(error)
      );
    });
    atlasPromise = pending;
    pending.catch(() => {
      atlasPromise = null;
    });
  }
  return atlasPromise;
}

function getStructureKey(object: THREE.Object3D | null): string | null {
  let current: THREE.Object3D | null = object;
  while (current) {
    const structure = ANATOMY_BY_KEY[current.name];
    if (structure) return structure.key;
    current = current.parent;
  }
  return null;
}

interface AnatomyModelProps {
  anatomyKeys: string[];
  selectedKey: string | null;
  onSelect: (key: string) => void;
  resetSignal: number;
  /** Keys the learner has switched off in the structure explorer. */
  hiddenKeys?: string[];
  /** Independent visibility of the anatomical name labels. */
  showLabels?: boolean;
}

export default function AnatomyModel({
  anatomyKeys,
  selectedKey,
  onSelect,
  resetSignal,
  hiddenKeys = [],
  showLabels = true,
}: AnatomyModelProps) {
  const camera = useThree((state) => state.camera);
  const controls = useThree((state) => state.controls) as
    | {
        target: THREE.Vector3;
        minDistance: number;
        maxDistance: number;
        update: () => void;
      }
    | null;

  const [model, setModel] = useState<THREE.Group | null>(null);
  const [hoverKey, setHoverKey] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    loadAtlas()
      .then((scene) => {
        if (alive) setModel(scene);
      })
      .catch((error) => console.error("[atlas] model failed to load", error));
    return () => {
      alive = false;
    };
  }, []);

  const signature = anatomyKeys.join("|");
  const hiddenSignature = hiddenKeys.join("|");
  const wanted = useMemo(() => new Set(anatomyKeys), [signature]); // eslint-disable-line react-hooks/exhaustive-deps
  const hidden = useMemo(() => new Set(hiddenKeys), [hiddenSignature]); // eslint-disable-line react-hooks/exhaustive-deps

  // Label anchors come from each structure's real geometry bounds, so a label
  // always sits on the organ it names and moves with the model.
  const labels = useMemo(() => {
    if (!model) return [];
    const anchors: Array<{
      key: string;
      label: string;
      anchor: [number, number, number];
      position: [number, number, number];
      labelHeight: number;
    }> = [];
    const overall = new THREE.Box3();
    for (const key of anatomyKeys) {
      if (hidden.has(key)) continue;
      const object = model.getObjectByName(key);
      if (!object) continue;
      const box = new THREE.Box3().setFromObject(object);
      if (box.isEmpty()) continue;
      overall.union(box);
      const centre = box.getCenter(new THREE.Vector3());
      anchors.push({
        key,
        label: ANATOMY_BY_KEY[key]?.label ?? key,
        anchor: [centre.x, centre.y, centre.z],
        position: [centre.x, centre.y, centre.z],
        labelHeight: 0,
      });
    }

    if (anchors.length === 0) return anchors;
    const sphere = overall.getBoundingSphere(new THREE.Sphere());
    // Labels are sprites, so their size is world-space. Scale it with the
    // framed anatomy to keep a pill at roughly the same on-screen size whether
    // the topic isolates a kidney or shows the whole trunk.
    const labelHeight = Math.max(sphere.radius * 0.11, 0.006);
    for (const entry of anchors) entry.labelHeight = labelHeight;

    // Structures such as the heart and its coronary arteries share a centroid,
    // so fan the labels out vertically around the group's own size. Each label
    // keeps a leader dot on its true anchor.
    if (anchors.length > 1) {
      const spread = Math.max(sphere.radius * 0.42, 0.05);
      anchors.forEach((entry, index) => {
        const offset = (index - (anchors.length - 1) / 2) * spread * 2;
        entry.position = [entry.position[0], entry.position[1] + offset, entry.position[2]];
      });
    }
    return anchors;
  }, [model, anatomyKeys, hidden]);

  // Show only the requested structures, tint them and frame them.
  useEffect(() => {
    if (!model) return;

    model.traverse((object) => {
      const key = ANATOMY_BY_KEY[object.name]?.key;
      if (key) object.visible = wanted.has(key) && !hidden.has(key);
    });

    // The glTF surfaces are untextured, so use each structure's catalog colour
    // to make organs readable instead of uniform white.
    for (const key of wanted) {
      const structure = model.getObjectByName(key);
      const catalogColor = ANATOMY_BY_KEY[key]?.color;
      structure?.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (!mesh.isMesh || !mesh.material) return;
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const material of materials) {
          const standard = material as THREE.MeshStandardMaterial;
          standard.roughness = 0.5;
          standard.metalness = 0.02;
          standard.envMapIntensity = 1.15;
          if (catalogColor && standard.color) standard.color.set(catalogColor);
        }
      });
    }

    const box = new THREE.Box3();
    for (const key of wanted) {
      if (hidden.has(key)) continue;
      const structure = model.getObjectByName(key);
      if (structure) box.expandByObject(structure);
    }
    if (box.isEmpty()) return;

    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const perspective = camera as THREE.PerspectiveCamera;
    const halfFov = (perspective.fov * Math.PI) / 360;
    const distance = (sphere.radius / Math.sin(halfFov)) * 1.12;
    const direction = new THREE.Vector3(0.55, 0.3, 1).normalize();

    perspective.position.copy(sphere.center).addScaledVector(direction, distance);
    perspective.near = Math.max(distance / 1000, 0.001);
    perspective.far = distance * 12;
    perspective.updateProjectionMatrix();
    perspective.lookAt(sphere.center);

    if (controls?.target) {
      controls.target.copy(sphere.center);
      controls.minDistance = distance * 0.3;
      controls.maxDistance = distance * 5;
      controls.update();
    }
  }, [model, camera, controls, wanted, hidden, resetSignal]);

  // Highlight the selected (and hovered) structure.
  useEffect(() => {
    if (!model) return;
    model.traverse((object) => {
      const key = ANATOMY_BY_KEY[object.name]?.key;
      const mesh = object as THREE.Mesh;
      if (!key || !mesh.isMesh || !mesh.material) return;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of materials) {
        const standard = material as THREE.MeshStandardMaterial;
        if (!standard.emissive) continue;
        if (key === selectedKey) {
          standard.emissive.set("#F59E0B");
          standard.emissiveIntensity = 0.55;
        } else if (key === hoverKey) {
          standard.emissive.set("#38BDF8");
          standard.emissiveIntensity = 0.35;
        } else {
          standard.emissive.set("#000000");
          standard.emissiveIntensity = 0;
        }
      }
    });
  }, [model, selectedKey, hoverKey, signature, hidden]);

  if (!model) return null;

  return (
    <>
      <primitive
        object={model}
        // The model is shared between mounts — never dispose its geometry.
        dispose={null}
        onClick={(event: ThreeEvent<MouseEvent>) => {
          event.stopPropagation();
          const key = getStructureKey(event.object);
          if (key) onSelect(key);
        }}
        onPointerOver={(event: ThreeEvent<PointerEvent>) => {
          event.stopPropagation();
          const key = getStructureKey(event.object);
          if (key && key !== hoverKey) setHoverKey(key);
        }}
        onPointerOut={() => setHoverKey(null)}
      />
      {showLabels &&
        labels.map((entry) => (
          <group key={entry.key}>
            <SpriteLabel
              position={entry.position}
              text={entry.label}
              height={entry.labelHeight}
              selected={entry.key === selectedKey}
            />
            <mesh position={entry.anchor}>
              <sphereGeometry args={[0.012, 8, 8]} />
              <meshBasicMaterial color={entry.key === selectedKey ? "#F59E0B" : "#38BDF8"} />
            </mesh>
          </group>
        ))}
    </>
  );
}
