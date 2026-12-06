// ============================================================
// Denis spine materials — the single place to tune the look
//
// MeshPhysicalMaterial everywhere: no flat colours, no toon shading. Values
// are the agreed starting points; change them here and every part of the
// scene follows.
//
// Textures baked into the GLB (AO / normal / roughness) are preserved: each
// mesh keeps the maps it shipped with, only the base surface parameters are
// replaced.
// ============================================================

import * as THREE from "three";
import { columnForNode } from "@/data/denis";

export type DenisMaterialKey =
  | "bone"
  | "discAnnulus"
  | "discNucleus"
  | "ligamentLongitudinal"
  | "ligamentFlavum"
  | "ligamentSpinous"
  | "facetCapsule";

interface SurfaceValues {
  color: string;
  roughness: number;
  metalness: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
  transmission?: number;
  thickness?: number;
  ior?: number;
  transparent?: boolean;
  opacity?: number;
}

export const DENIS_SURFACES: Record<DenisMaterialKey, SurfaceValues> = {
  // Cortical bone: matte, faint sheen from the periosteum.
  bone: { color: "#E6DCC6", roughness: 0.72, metalness: 0, clearcoat: 0.05 },
  // Fibrocartilaginous annulus: drier and rougher than bone.
  discAnnulus: { color: "#CFC9BC", roughness: 0.55, metalness: 0 },
  // Gelatinous nucleus: slightly transmissive so it reads as hydrated.
  discNucleus: {
    color: "#B9C7D1",
    roughness: 0.35,
    metalness: 0,
    transmission: 0.3,
    thickness: 0.6,
    ior: 1.35,
    transparent: true,
  },
  // ALL / PLL: dense collagen, glossier than bone.
  ligamentLongitudinal: {
    color: "#EDE6D6",
    roughness: 0.45,
    metalness: 0,
    clearcoat: 0.3,
  },
  // Ligamentum flavum is naturally yellow from elastin.
  ligamentFlavum: {
    color: "#D9C66B",
    roughness: 0.5,
    metalness: 0,
    clearcoat: 0.2,
  },
  // Interspinous / supraspinous: paler, mostly fibrous.
  ligamentSpinous: {
    color: "#E4DCC8",
    roughness: 0.5,
    metalness: 0,
    clearcoat: 0.2,
  },
  // Facet capsules share the pale fibrous family; tune here if the asset wants
  // a distinct look.
  facetCapsule: {
    color: "#E4DCC8",
    roughness: 0.48,
    metalness: 0,
    clearcoat: 0.25,
  },
};

/** Which surface a node uses, decided from its contract name alone. */
export function materialKeyForNode(nodeName: string): DenisMaterialKey {
  const name = nodeName.trim();

  if (/^L\d+_(Anterior|Middle|Posterior)$/.test(name)) return "bone";
  if (/^Disc_.*_(Ant|Post)$/.test(name)) return "discAnnulus";
  if (/^Nucleus/i.test(name)) return "discNucleus";
  if (name === "ALL" || name === "PLL") return "ligamentLongitudinal";
  if (name === "LigFlavum") return "ligamentFlavum";
  if (name === "Interspinous" || name === "Supraspinous") return "ligamentSpinous";
  if (/^FacetCapsule_[LR]$/.test(name)) return "facetCapsule";

  // Unnamed / unknown mesh: bone is the least misleading default, and the dev
  // node audit reports the name so the asset can be fixed.
  return "bone";
}

function buildMaterial(values: SurfaceValues): THREE.MeshPhysicalMaterial {
  const material = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(values.color),
    roughness: values.roughness,
    metalness: values.metalness,
    clearcoat: values.clearcoat ?? 0,
    clearcoatRoughness: values.clearcoatRoughness ?? 0.3,
    transmission: values.transmission ?? 0,
    thickness: values.thickness ?? 0,
    ior: values.ior ?? 1.5,
    transparent: values.transparent ?? false,
    opacity: values.opacity ?? 1,
  });
  material.name = "denis-surface";
  // Base state for step 2's column highlight: dimming must be reversible
  // without rebuilding the material or losing the GLB's baked maps.
  material.userData.baseOpacity = values.opacity ?? 1;
  material.userData.baseTransparent = values.transparent ?? false;
  return material;
}

/**
 * Carry the GLB's own maps (AO, normal, roughness, base colour) onto the new
 * surface so baked detail is not thrown away when the material is replaced.
 */
function copyBakedMaps(
  target: THREE.MeshPhysicalMaterial,
  source: THREE.Material
): void {
  const from = source as THREE.MeshStandardMaterial;
  if (from.map) target.map = from.map;
  if (from.aoMap) {
    target.aoMap = from.aoMap;
    target.aoMapIntensity = from.aoMapIntensity ?? 1;
  }
  if (from.normalMap) {
    target.normalMap = from.normalMap;
    target.normalScale.copy(from.normalScale ?? new THREE.Vector2(1, 1));
  }
  if (from.roughnessMap) target.roughnessMap = from.roughnessMap;
  if (from.metalnessMap) target.metalnessMap = from.metalnessMap;
  target.needsUpdate = true;
}

export interface DenisMaterialReport {
  /** Mesh node names whose surface was replaced. */
  shaded: string[];
  /** Contract nodes present in the GLB. */
  present: string[];
  /** Mesh nodes that are not part of the contract. */
  unknown: string[];
  /** Restores the loader's own materials and frees the created ones. */
  restore: () => void;
}

/**
 * Apply the realistic surfaces to every mesh under `root`.
 *
 * Each mesh gets its own material instance (so per-mesh baked maps stay
 * independent). `restore()` puts the loader's materials back and disposes what
 * this function created — required because useGLTF caches the scene and React
 * Strict Mode mounts effects twice.
 */
export function applyDenisMaterials(root: THREE.Object3D): DenisMaterialReport {
  const created: THREE.Material[] = [];
  const shaded: string[] = [];
  const present: string[] = [];
  const unknown: string[] = [];
  const originals: Array<{ mesh: THREE.Mesh; material: THREE.Material | THREE.Material[] }> = [];

  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;

    const name = mesh.name || "";
    present.push(name);
    if (!columnForNode(name) && !/^Nucleus/i.test(name)) unknown.push(name);

    const original = mesh.material;
    const source = Array.isArray(original) ? original[0] : original;

    const material = buildMaterial(DENIS_SURFACES[materialKeyForNode(name)]);
    if (source) copyBakedMaps(material, source);

    originals.push({ mesh, material: original });
    mesh.material = material;
    created.push(material);
    shaded.push(name);
  });

  return {
    shaded,
    present,
    unknown,
    restore: () => {
      for (const { mesh, material } of originals) mesh.material = material;
      for (const material of created) material.dispose();
    },
  };
}
