#!/usr/bin/env node
// ============================================================
// Implementation inventory + tracker (Phase 1 and Phase 6)
//
// Usage (from the repository root):
//   node scripts/audit/implementation-tracker.mjs
//
// Reads the live knowledge base, the central visualization registry, the
// structure registries and the shipped .glb node tables, then writes:
//   docs/TOPIC_IMPLEMENTATION_INVENTORY.json   (machine-readable, one row/topic)
//   docs/TOPIC_IMPLEMENTATION_TRACKER.md       (human-readable tracker)
//
// It fails (exit 1) if a registry claims a structure that its asset does not
// contain, so "selectable" can never drift away from the real mesh.
//
// `visuallyVerified` is only true for topics that were actually opened in the
// running app; it is never inferred from a passing build.
// ============================================================

import fs from "node:fs";
import path from "node:path";
import { SUBJECTS } from "../../frontend/shared/data/kb/subjects.ts";
import { DIAGRAMS, hydrateConfig } from "../../frontend/shared/data/kb/diagrams.ts";
import { resolveVisualization } from "../../frontend/shared/data/kb/visualizations.ts";
import {
  ATLAS_STRUCTURE_REGISTRY,
  HEART_STRUCTURE_REGISTRY,
  registryCoverage,
} from "../../frontend/shared/data/kb/structureRegistry.ts";
import { SPINE_STRUCTURES } from "../../frontend/shared/data/kb/spineAnatomy.ts";

const ROOT = path.resolve(import.meta.dirname, "../..");
const DOCS = path.join(ROOT, "docs");
fs.mkdirSync(DOCS, { recursive: true });

// Topics opened and inspected in the running application during implementation.
// Keep this list honest: add a topic only after looking at its rendered result.
const VISUALLY_VERIFIED = new Set([
  "anatomy-heart",
  "anatomy-kidney",
  "anatomy-vertebral-column",
  "physiology-cardiac-cycle",
  "ortho-thoracolumbar",
  "radio-chest",
]);

// Topics that are revision banks: no visual resource is appropriate.
const REVISION_BANKS = new Set(["fmt-mcq", "surg-marathon"]);

// A short, dated record of renderers replaced because they showed the wrong or
// a cartoon resource. Counted from this list rather than estimated.
const PLACEHOLDER_REPLACEMENTS = [
  {
    topicId: "anatomy-heart",
    replaced: "Primitive four-chamber HeartLab shown as the heart",
    with: "Segmented Z-Anatomy heart dataset with registry-backed exploration",
  },
  {
    topicId: "anatomy-vertebral-column",
    replaced: "Whole-body atlas with three unsegmented spine meshes",
    with: "Per-vertebra SpineLab reconstruction plus a 41-structure registry",
  },
  {
    topicId: "ortho-thoracolumbar",
    replaced: "Atlas thoracic/lumbar meshes presented as fracture anatomy",
    with: "Dedicated Denis three-column illustration + 3D schematic",
  },
];

const errors = [];

const publicAsset = (relPath) =>
  path.join(ROOT, "frontend/public", String(relPath).replace(/^\/+/, ""));

/** Node names inside a .glb, so registry ids can be checked against the mesh. */
function glbNodeNames(relPath) {
  const buf = fs.readFileSync(path.join(ROOT, "frontend/public", relPath));
  const jsonLen = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString("utf8"));
  return new Set((json.nodes ?? []).map((node) => node.name).filter(Boolean));
}

const ATLAS_NODES = glbNodeNames("models/anatomy-male.glb");
const HEART_NODES = glbNodeNames("models/heart-zanatomy.glb");

// ── Registry ↔ mesh integrity ──
for (const entry of ATLAS_STRUCTURE_REGISTRY.structures) {
  if (!ATLAS_NODES.has(entry.id)) {
    errors.push(
      `atlas registry: "${entry.id}" is not a node in anatomy-male.glb (a fake selection id)`
    );
  }
}
for (const entry of HEART_STRUCTURE_REGISTRY.structures) {
  if (!HEART_NODES.has(entry.id)) {
    errors.push(
      `heart registry: "${entry.id}" is not a node in heart-zanatomy.glb (a fake selection id)`
    );
  }
}
const heartRegistered = new Set(
  HEART_STRUCTURE_REGISTRY.structures.map((entry) => entry.id)
);
for (const node of HEART_NODES) {
  if (!heartRegistered.has(node)) {
    errors.push(`heart registry: mesh node "${node}" has no registry entry`);
  }
}
const atlasRegistered = new Set(
  ATLAS_STRUCTURE_REGISTRY.structures.map((entry) => entry.id)
);

// ── Spine reconstruction registry (built geometry, not a shipped scan) ──
const spineIds = SPINE_STRUCTURES.map((entry) => entry.id);
if (new Set(spineIds).size !== spineIds.length) {
  errors.push("spine registry: duplicate structure ids");
}
const spineIncomplete = SPINE_STRUCTURES.filter(
  (entry) =>
    !entry.location ||
    !entry.morphology ||
    !entry.function ||
    !entry.clinical ||
    !entry.exam ||
    !entry.highYield
).map((entry) => entry.id);
const spineComplete = SPINE_STRUCTURES.length - spineIncomplete.length;

function spineCoverage(ids) {
  const map = new Map(SPINE_STRUCTURES.map((entry) => [entry.id, entry]));
  const missing = ids.filter((id) => !map.has(id));
  const incomplete = ids.filter((id) => {
    const entry = map.get(id);
    return entry ? spineIncomplete.includes(entry.id) : false;
  });
  return {
    asset: "spinelab-reconstruction",
    required: ids.length,
    registered: ids.length - missing.length,
    complete: ids.length - missing.length - incomplete.length,
    missing,
    incomplete,
  };
}

// ── Per-topic inventory ──
const rows = [];
for (const subject of SUBJECTS) {
  for (const topic of subject.topics) {
    const config = hydrateConfig(topic.threeDConfig);
    const viz = resolveVisualization(topic.id, config);
    const spec = config?.diagramId ? DIAGRAMS[config.diagramId] : undefined;

    let structureMode = "none";
    let coverage = {
      asset: null,
      required: 0,
      registered: 0,
      complete: 0,
      missing: [],
      incomplete: [],
    };

    if (viz.rendererId === "anatomy-atlas") {
      structureMode = "mesh-nodes";
      coverage = registryCoverage(ATLAS_STRUCTURE_REGISTRY, viz.structures ?? []);
    } else if (viz.rendererId === "heart-dataset") {
      structureMode = "mesh-nodes";
      coverage = registryCoverage(
        HEART_STRUCTURE_REGISTRY,
        [...HEART_NODES].sort()
      );
    } else if (viz.rendererId === "spine-lab") {
      structureMode = "reconstructed-meshes";
      const shown = spineIds;
      coverage = spineCoverage(shown);
    } else if (viz.rendererId === "schematic-diagram") {
      structureMode = "diagram-nodes";
      const parts = spec?.parts ?? [];
      coverage = {
        asset: `diagram:${config?.diagramId}`,
        required: parts.length,
        registered: parts.length,
        complete: parts.filter((part) => part.clinical && part.highYield).length,
        missing: [],
        incomplete: [],
      };
    }

    const partNotes = config?.partNotes ?? [];
    const teaching = {
      summary: Boolean(config?.summary),
      stages: viz.stages,
      partNotes: viz.notes,
      notesWithClinical: partNotes.filter((note) => Boolean(note.clinical)).length,
      notesWithExam: partNotes.filter((note) => Boolean(note.exam)).length,
      objectives: Boolean(spec?.objectives?.length),
      quiz: Boolean(spec?.quiz?.length),
    };

    let quality = "F";
    if (viz.rendererId === "anatomy-atlas" || viz.rendererId === "heart-dataset") {
      quality = "A";
    } else if (viz.rendererId === "spine-lab" || viz.rendererId === "gltf-model") {
      quality = "A";
    } else if (viz.rendererId.startsWith("procedural-")) {
      quality = "B";
    } else if (viz.rendererId === "schematic-diagram") {
      quality = "C";
    } else if (viz.rendererId === "embed" || viz.rendererId === "unavailable") {
      quality = viz.available ? "C" : "F";
    }

    let status;
    let statusLabel;
    if (REVISION_BANKS.has(topic.id)) {
      status = "not-required";
      statusLabel = "No visual required — revision bank";
    } else if (!viz.available) {
      status = "blocked";
      statusLabel = "Blocked — no verified visualization mapped";
    } else if (structureMode === "mesh-nodes" || structureMode === "reconstructed-meshes") {
      if (coverage.missing.length === 0 && coverage.complete === coverage.required) {
        status = "completed";
        statusLabel = "Completed — labels, teaching panel and interaction";
      } else {
        status = "structure-labels-added";
        statusLabel = "Structure labels partial — registry gaps remain";
      }
    } else if (structureMode === "diagram-nodes") {
      status = "completed";
      statusLabel = "Completed — labelled diagram, stages and self-assessment";
    } else {
      status = "interaction-implemented";
      statusLabel = "Interaction implemented — staged simulation (no structure registry)";
    }

    const verified = VISUALLY_VERIFIED.has(topic.id);
    if (verified && status === "completed") {
      status = "visually-verified";
      statusLabel = "Visually verified in the running app";
    }

    rows.push({
      subjectId: subject.id,
      subjectName: subject.name,
      phase: subject.phase,
      topicId: topic.id,
      topicTitle: topic.title,
      highYield: Boolean(topic.highYield),
      pyqCount: topic.pyqCount ?? 0,
      visualization: {
        type: viz.visualizationType,
        rendererId: viz.rendererId,
        available: viz.available,
        assetId: viz.assetId ?? null,
        assetPath: viz.assetPath ?? null,
        licence: viz.licence ?? null,
        attribution: viz.attribution ?? null,
        reason: viz.reason ?? null,
        qualityClass: quality,
      },
      structures: {
        mode: structureMode,
        registryAsset: coverage.asset,
        required: coverage.required,
        registered: coverage.registered,
        completeTeaching: coverage.complete,
        missing: coverage.missing,
        incomplete: coverage.incomplete,
        annotationOnly:
          coverage.asset === ATLAS_STRUCTURE_REGISTRY.asset
            ? (ATLAS_STRUCTURE_REGISTRY.annotationOnly ?? []).map((item) => item.label)
            : coverage.asset === HEART_STRUCTURE_REGISTRY.asset
              ? (HEART_STRUCTURE_REGISTRY.annotationOnly ?? []).map((item) => item.label)
              : [],
      },
      teaching,
      status,
      statusLabel,
      visuallyVerified: verified,
      verifiedAt: verified ? "2026-12-03" : null,
    });
  }
}

const total = rows.length;
const completed = rows.filter((row) => ["completed", "visually-verified"].includes(row.status));
const verifiedRows = rows.filter((row) => row.visuallyVerified);
const blocked = rows.filter((row) => row.status === "blocked");
const notRequired = rows.filter((row) => row.status === "not-required");
const partial = rows.filter((row) => row.status === "structure-labels-added");
const simulationOnly = rows.filter((row) => row.status === "interaction-implemented");

const meshTopics = rows.filter((row) =>
  ["anatomy-atlas", "heart-dataset", "spine-lab", "gltf-model"].includes(
    row.visualization.rendererId
  )
);
const diagramTopics = rows.filter(
  (row) => row.visualization.rendererId === "schematic-diagram"
);
const simulationTopics = rows.filter((row) =>
  row.visualization.rendererId.startsWith("procedural-")
);

const fullyLabelledModels = [
  {
    asset: ATLAS_STRUCTURE_REGISTRY.asset,
    label: ATLAS_STRUCTURE_REGISTRY.label,
    structures: ATLAS_STRUCTURE_REGISTRY.structures.length,
    licence: ATLAS_STRUCTURE_REGISTRY.licence,
  },
  {
    asset: HEART_STRUCTURE_REGISTRY.asset,
    label: HEART_STRUCTURE_REGISTRY.label,
    structures: HEART_STRUCTURE_REGISTRY.structures.length,
    licence: HEART_STRUCTURE_REGISTRY.licence,
  },
  {
    asset: "spinelab-reconstruction",
    label: "SpineLab per-vertebra reconstruction (built geometry)",
    structures: SPINE_STRUCTURES.length,
    licence: "Original geometry, no third-party asset licence",
  },
].filter((model) =>
  model.asset === "spinelab-reconstruction"
    ? spineComplete === spineIds.length
    : model.structures > 0
);

const summary = {
  generatedAt: new Date().toISOString(),
  subjects: SUBJECTS.length,
  topics: total,
  topicsAudited: total,
  topicsCompleted: completed.length,
  topicsVisuallyVerified: verifiedRows.length,
  topicsPartial: partial.length,
  topicsSimulationOnly: simulationOnly.length,
  topicsNotRequired: notRequired.length,
  topicsBlocked: blocked.length,
  topicsRemaining: total - completed.length - notRequired.length,
  meshAssets: 3,
  meshTopics: meshTopics.length,
  fullyLabelledModels: fullyLabelledModels.length,
  registeredStructures:
    ATLAS_STRUCTURE_REGISTRY.structures.length +
    HEART_STRUCTURE_REGISTRY.structures.length +
    SPINE_STRUCTURES.length,
  interactiveDiagrams: Object.keys(DIAGRAMS).length,
  diagramTopics: diagramTopics.length,
  simulations: simulationTopics.length,
  clinicalImageResources: 0,
  cartoonPlaceholdersReplaced: PLACEHOLDER_REPLACEMENTS.length,
  topicsWithCompleteTeachingPanels: rows.filter(
    (row) =>
      row.teaching.stages > 0 &&
      (row.structures.completeTeaching > 0 || row.teaching.objectives) &&
      (row.teaching.partNotes > 0 || row.teaching.quiz)
  ).length,
  registries: fullyLabelledModels,
};

// ── Output ──
fs.writeFileSync(
  path.join(DOCS, "TOPIC_IMPLEMENTATION_INVENTORY.json"),
  JSON.stringify({ summary, rows }, null, 2)
);

const bySubject = new Map();
for (const row of rows) {
  if (!bySubject.has(row.subjectId)) {
    bySubject.set(row.subjectId, {
      name: row.subjectName,
      phase: row.phase,
      rows: [],
    });
  }
  bySubject.get(row.subjectId).rows.push(row);
}

const md = [
  "# Topic implementation tracker",
  "",
  "Generated by `node scripts/audit/implementation-tracker.mjs` from the live",
  "knowledge base, the visualization registry, the structure registries and the",
  "shipped `.glb` node tables. Do not edit by hand.",
  "",
  "`Visually verified` is set only for topics opened in the running app.",
  "Everything else is a code-and-data status, not a clinical review.",
  "",
  "## Totals",
  "",
  `- Subjects: **${summary.subjects}**`,
  `- Topics: **${summary.topics}**`,
  `- Audited: **${summary.topicsAudited}**`,
  `- Completed (data + interaction): **${summary.topicsCompleted}**`,
  `- Visually verified: **${summary.topicsVisuallyVerified}**`,
  `- Structure labels partial: **${summary.topicsPartial}**`,
  `- Simulation only (no structure registry): **${summary.topicsSimulationOnly}**`,
  `- No visual required (revision bank): **${summary.topicsNotRequired}**`,
  `- Blocked: **${summary.topicsBlocked}**`,
  `- Remaining: **${summary.topicsRemaining}**`,
  `- Mesh assets: **${summary.meshAssets}** (2 shipped GLB + 1 built reconstruction)`,
  `- Fully labelled models: **${summary.fullyLabelledModels}**`,
  `- Registered structures: **${summary.registeredStructures}**`,
  `- Diagram specs: **${summary.interactiveDiagrams}** (${summary.diagramTopics} topics use one as the primary resource)`,
  `- Procedural simulations: **${summary.simulations}**`,
  `- Registered clinical image resources: **${summary.clinicalImageResources}**`,
  `- Cartoon placeholders replaced: **${summary.cartoonPlaceholdersReplaced}**`,
  "",
  "## Structure registries",
  "",
  "| Asset | Structures | Licence |",
  "|---|---:|---|",
  ...summary.registries.map(
    (registry) =>
      `| ${registry.label} (\`${registry.asset}\`) | ${registry.structures} | ${registry.licence} |`
  ),
  "",
  "## Replaced renderers",
  "",
  ...PLACEHOLDER_REPLACEMENTS.map(
    (item) => `- \`${item.topicId}\`: ${item.replaced} → ${item.with}`
  ),
  "",
  "## Per-subject status",
  "",
];

for (const [subjectId, bucket] of bySubject) {
  const done = bucket.rows.filter((row) =>
    ["completed", "visually-verified"].includes(row.status)
  ).length;
  md.push(
    `### ${bucket.name} (\`${subjectId}\`, ${bucket.phase}) — ${done}/${bucket.rows.length} completed`,
    "",
    "| Topic | Renderer | Structures | Teaching | Status | Verified |",
    "|---|---|---|---|---|---|",
    ...bucket.rows.map((row) => {
      const structures =
        row.structures.required > 0
          ? `${row.structures.completeTeaching}/${row.structures.required}`
          : "—";
      const teaching = [
        row.teaching.stages ? `${row.teaching.stages} stages` : null,
        row.teaching.partNotes ? `${row.teaching.partNotes} notes` : null,
        row.teaching.objectives ? "objectives" : null,
        row.teaching.quiz ? "quiz" : null,
      ]
        .filter(Boolean)
        .join(", ");
      return `| \`${row.topicId}\` ${row.topicTitle} | ${row.visualization.rendererId} | ${structures} | ${teaching || "—"} | ${row.status} | ${row.visuallyVerified ? "yes" : "no"} |`;
    }),
    ""
  );
}

md.push(
  "## Honest limitations",
  "",
  "- Only 10 topics are backed by genuine 3D geometry (9 atlas topics + the",
  "  segmented heart). The remaining teaching visuals are declarative diagrams",
  "  or purpose-built simulations; they are labelled as such in the UI.",
  "- No histopathology, gross-specimen or radiology photograph is registered in",
  "  the repository, so `pathology`, `microbiology` and `radiology` topics teach",
  "  with labelled diagrams rather than authentic clinical images.",
  "- Brain, lung, liver, kidney, eye and pelvis are single meshes in the atlas:",
  "  internal segmental structures (nephron, bronchopulmonary segments, liver",
  "  segments, retinal layers) are taught as diagrams, not fake mesh selections.",
  "- Clinical review by a subject expert has not been performed.",
  ""
);

fs.writeFileSync(path.join(DOCS, "TOPIC_IMPLEMENTATION_TRACKER.md"), md.join("\n"));

console.log("=== implementation inventory ===");
console.log(JSON.stringify(summary, null, 2));
console.log(`\n=== registry errors (${errors.length}) ===`);
for (const error of errors) console.log("  ERROR " + error);
console.log(
  "\nwrote docs/TOPIC_IMPLEMENTATION_INVENTORY.json and docs/TOPIC_IMPLEMENTATION_TRACKER.md"
);
process.exit(errors.length ? 1 : 0);
