// ============================================================
// Central topic → visualization registry
//
// ONE place decides which renderer a topic gets.
//
// POLICY (anatomical integrity):
//   A topic shown as *anatomy* must resolve to a genuine, sourced mesh — the
//   BodyParts3D atlas or the segmented Z-Anatomy heart. There is no procedural
//   anatomy any more: the six primitive "3D schematic" renderers (cylinders,
//   boxes, capsules standing in for vertebrae, a skull, an eye, a heart) were
//   removed. A topic without a verified asset resolves to `unavailable`, which
//   the viewer renders as a labelled "model not available" panel — never as
//   fake geometry and never as another topic's organ.
//
//   Teaching diagrams stay. A 2D labelled SVG of the Denis columns or the
//   cardiac Wiggers cycle is honest about being a diagram; it is not presented
//   as a 3D anatomical model and carries its own caveat in the UI.
//
// It deliberately has no runtime dependencies: the audit script and the client
// both import it, and it only receives a topic id + config.
// ============================================================

import type { ThreeDConfig } from "./subjects";
// Explicit extension: the coverage audit imports this file with Node's native
// type stripping, where an extensionless relative specifier does not resolve.
import { DIAGRAMS } from "./diagrams.ts";

export type VisualizationType =
  | "anatomy-3d"
  /** Labelled 2D anatomical diagram — never a mesh or a scan. */
  | "anatomy-diagram"
  | "physiology-simulation"
  | "biochemistry-pathway"
  | "pathology-histology"
  | "pharmacology-simulation"
  | "microbiology-3d"
  | "microbiology-diagram"
  | "radiology-viewer"
  | "clinical-diagram"
  | "procedure-simulation"
  | "none";

/**
 * Every renderer that can appear in the app.
 *
 * There is intentionally no `procedural-*` member: a renderer id that builds
 * anatomy from primitives cannot be constructed, so no topic can select one.
 */
export type RendererId =
  /** Real segmented Z-Anatomy heart (`/models/heart-zanatomy.glb`). */
  | "heart-dataset"
  /** Real BodyParts3D whole-body atlas, isolated to this topic's structures. */
  | "anatomy-atlas"
  /** An externally supplied glTF/GLB asset declared on the topic. */
  | "gltf-model"
  /** Per-vertebra vertebral column reconstruction with its own registry. */
  | "spine-lab"
  /** Declarative teaching diagram (SVG) — explicitly not a 3D model. */
  | "schematic-diagram"
  | "embed"
  /** No verified asset: the viewer shows a labelled unavailable panel. */
  | "unavailable";

export interface SourcedAsset {
  id: string;
  path: string;
  licence: string;
  attribution: string;
}

/** BodyParts3D atlas shipped inside the app; one file, topic-isolated structures. */
export const ATLAS_ASSET: SourcedAsset = {
  id: "bodyparts3d-male",
  path: "/models/anatomy-male.glb",
  licence: "CC BY 4.0",
  attribution: "BodyParts3D © DBCLS — open-anatomy-3d (CC BY 4.0)",
};

/** Z-Anatomy segmented heart, used only by the heart topic. */
export const HEART_DATASET_ASSET: SourcedAsset = {
  id: "zanatomy-heart",
  path: "/models/heart-zanatomy.glb",
  licence: "CC BY-SA 4.0",
  attribution:
    "Z-Anatomy — The libre 3D atlas of anatomy — Gauthier Kervyn, Marcin Zielinski; derived from BodyParts3D.",
};

export interface TopicVisualization {
  topicId: string;
  visualizationType: VisualizationType;
  rendererId: RendererId;
  /** Stable id of the asset or simulation backing this topic. */
  assetId?: string;
  /** Only set for file-backed renderers. */
  assetPath?: string;
  /** Real structures the renderer isolates (atlas topics only). */
  structures?: string[];
  /**
   * True when the topic also has a real-anatomy atlas view (its structures are
   * nodes in the shipped BodyParts3D model), independently of its primary
   * renderer.
   */
  anatomyAvailable: boolean;
  stages: number;
  notes: number;
  available: boolean;
  /** Why there is no 3D visualization. Never a silent fallback. */
  reason?: string;
  licence?: string;
  attribution?: string;
}

/**
 * Organ-/topic-specific renderers. A renderer in this map may only be used by
 * the topic named here; the audit fails if another topic resolves to it.
 */
export const EXCLUSIVE_RENDERERS: Partial<Record<RendererId, string>> = {
  "heart-dataset": "anatomy-heart",
  "spine-lab": "anatomy-vertebral-column",
};

/**
 * Interactive 2D teaching diagrams that are selected by `proceduralModel`.
 *
 * These are SVG/HTML diagrams, not 3D geometry. The field keeps its historical
 * name so existing topic configs and the diagram picker keep working, but it
 * can no longer resolve to a 3D renderer.
 */
const SCHEMATIC_MODELS: Record<
  NonNullable<ThreeDConfig["proceduralModel"]>,
  { visualizationType: VisualizationType; label: string }
> = {
  "cardiac-cycle": {
    visualizationType: "physiology-simulation",
    label: "Wiggers diagram + phase-synchronised valve telemetry",
  },
  "skull-foramina": {
    visualizationType: "anatomy-diagram",
    label: "Cranial base foramina diagram (superior view)",
  },
  "apoptosis-pathway": {
    visualizationType: "biochemistry-pathway",
    label: "Intrinsic / extrinsic apoptosis cascade diagram",
  },
  "thoracolumbar-spine": {
    visualizationType: "clinical-diagram",
    label: "Denis three-column concept — lateral and axial illustration",
  },
  "spine-lab": {
    visualizationType: "anatomy-3d",
    label: "Per-vertebra 3D spine lab with structure explorer and guided tour",
  },
  "eye-orbit": {
    visualizationType: "clinical-diagram",
    label: "Clinical H-test vector diagram for the extraocular muscles",
  },
  "tetralogy-fallot": {
    visualizationType: "clinical-diagram",
    label: "Tetralogy of Fallot four-defect hemodynamic diagram",
  },
};

export const SCHEMATIC_MODEL_LABEL: Record<string, string> = Object.fromEntries(
  Object.entries(SCHEMATIC_MODELS).map(([model, r]) => [model, r.label])
);

const UNAVAILABLE_REASON =
  "No verified 3D model or simulation is mapped to this topic yet.";

/**
 * Resolve exactly one visualization for a topic. `config` must be the topic's
 * own `threeDConfig`; passing another topic's config cannot happen through this
 * API because the id and the config are resolved together by the caller.
 *
 * Order matters: a real mesh always wins over a teaching diagram, so a topic
 * with atlas keys shows genuine anatomy first and keeps its diagram as the
 * secondary "Interactive Diagram" mode.
 */
export function resolveVisualization(
  topicId: string,
  config?: ThreeDConfig | null
): TopicVisualization {
  // A diagram topic declares only its diagram id; its stage and part counts
  // come from the spec, exactly as the viewer hydrates them.
  const diagram = config?.diagramId ? DIAGRAMS[config.diagramId] : undefined;
  const base: Pick<TopicVisualization, "stages" | "notes" | "anatomyAvailable"> = {
    stages: diagram
      ? diagram.stages.length + (config?.extraStages?.length ?? 0)
      : config?.stages?.length ?? 0,
    notes: diagram ? diagram.parts.length : config?.partNotes?.length ?? 0,
    anatomyAvailable: Boolean(config?.anatomyKeys?.length),
  };

  if (!config) {
    return {
      topicId,
      visualizationType: "none",
      rendererId: "unavailable",
      ...base,
      available: false,
      reason: UNAVAILABLE_REASON,
    };
  }

  // 1. Real segmented heart mesh — the only renderer allowed to show this asset.
  if (config.heartDataset) {
    return {
      topicId,
      visualizationType: "anatomy-3d",
      rendererId: "heart-dataset",
      assetId: HEART_DATASET_ASSET.id,
      assetPath: HEART_DATASET_ASSET.path,
      licence: HEART_DATASET_ASSET.licence,
      attribution: HEART_DATASET_ASSET.attribution,
      ...base,
      available: true,
    };
  }

  // 2. Real BodyParts3D structures. This branch deliberately precedes
  //    `proceduralModel`: a topic that declares genuine atlas keys renders
  //    the real organ, and its primitive schematic is used only as the
  //    secondary 2D diagram mode (skull, eye, cardiac cycle, TOF, spine).
  if (config.anatomyKeys && config.anatomyKeys.length > 0) {
    return {
      topicId,
      visualizationType: "anatomy-3d",
      rendererId: "anatomy-atlas",
      assetId: ATLAS_ASSET.id,
      assetPath: ATLAS_ASSET.path,
      structures: [...config.anatomyKeys],
      licence: config.assetLicence ?? ATLAS_ASSET.licence,
      attribution: config.assetAttribution ?? ATLAS_ASSET.attribution,
      ...base,
      available: true,
    };
  }

  // 3. The dedicated per-vertebra column lab (its own anatomy registry).
  if (config.proceduralModel === "spine-lab") {
    return {
      topicId,
      visualizationType: "anatomy-3d",
      rendererId: "spine-lab",
      assetId: "procedural:spine-lab-reconstruction",
      ...base,
      available: true,
    };
  }

  // 4. Declarative teaching diagram (SVG). Never presented as a 3D model.
  if (config.diagramId) {
    const spec = DIAGRAMS[config.diagramId];
    if (!spec) {
      return {
        topicId,
        visualizationType: "none",
        rendererId: "unavailable",
        ...base,
        available: false,
        reason: `Unknown diagram id "${config.diagramId}" — no visualization is shown.`,
      };
    }
    return {
      topicId,
      visualizationType: spec.visualizationType,
      rendererId: "schematic-diagram",
      assetId: `diagram:${spec.id}`,
      structures: config.anatomyKeys,
      ...base,
      available: true,
    };
  }

  // 5. Interactive 2D teaching diagram selected by `proceduralModel`.
  if (config.proceduralModel) {
    const schematic = SCHEMATIC_MODELS[config.proceduralModel];
    if (schematic) {
      return {
        topicId,
        visualizationType: schematic.visualizationType,
        rendererId: "schematic-diagram",
        assetId: `schematic:${config.proceduralModel}`,
        ...base,
        available: true,
      };
    }
  }

  // 6. An externally supplied, topic-declared mesh.
  if (config.modelUrl) {
    return {
      topicId,
      visualizationType: "anatomy-3d",
      rendererId: "gltf-model",
      assetId: config.modelUrl,
      assetPath: config.modelUrl,
      licence: config.assetLicence,
      attribution: config.assetAttribution,
      ...base,
      available: true,
    };
  }

  if (config.embedUrl) {
    return {
      topicId,
      visualizationType: "clinical-diagram",
      rendererId: "embed",
      assetId: config.embedUrl,
      ...base,
      available: true,
    };
  }

  return {
    topicId,
    visualizationType: "none",
    rendererId: "unavailable",
    ...base,
    available: false,
    reason:
      "This topic has a 3D configuration but no asset-backed renderer. " +
      "It is shown as unavailable instead of drawing placeholder anatomy.",
  };
}

/** True when the viewer should offer an asset-unavailable panel for this topic. */
export function isVisualizationUnavailable(viz: TopicVisualization): boolean {
  return !viz.available || viz.rendererId === "unavailable";
}
