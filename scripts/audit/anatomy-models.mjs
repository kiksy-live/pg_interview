#!/usr/bin/env node
// ============================================================
// Anatomical model integrity audit.
//
// Usage (from the repository root):
//   node scripts/audit/anatomy-models.mjs
//
// Enforces the policy that replaced the old "3D schematic" models:
//
//   1. No topic may resolve to a primitive/procedural anatomy renderer.
//   2. Every `anatomy-atlas` topic's structures must be real nodes in the
//      shipped BodyParts3D GLB.
//   3. Every `heart-dataset` topic must point at the shipped Z-Anatomy GLB.
//   4. No primitive 3D geometry may be introduced into a file that renders
//      anatomy (capsules/cylinders/boxes/cones as organs).
//
// Writes docs/ANATOMY_MODEL_INVENTORY.md and exits 1 on any violation, so a
// cartoon model cannot quietly return.
//
// Requires Node 22.6+ (or 24) because it imports the .ts knowledge base using
// native type stripping. Development tool only; never deployed.
// ============================================================

import fs from "node:fs";
import path from "node:path";
import { SUBJECTS } from "../../frontend/shared/data/kb/subjects.ts";
import {
  ATLAS_ASSET,
  HEART_DATASET_ASSET,
  resolveVisualization,
} from "../../frontend/shared/data/kb/visualizations.ts";
import { hydrateConfig } from "../../frontend/shared/data/kb/diagrams.ts";

const ROOT = path.resolve(import.meta.dirname, "../..");
const FRONTEND = path.join(ROOT, "frontend");
const DOCS = path.join(ROOT, "docs");
fs.mkdirSync(DOCS, { recursive: true });

const errors = [];
const warnings = [];
const err = (m) => errors.push(m);

// ── GLB node tables ─────────────────────────────────────────
function glbNodeNames(relPath) {
  const file = path.join(FRONTEND, "public", relPath.replace(/^\/+/, ""));
  if (!fs.existsSync(file)) {
    err(`missing asset ${relPath}`);
    return new Set();
  }
  const buf = fs.readFileSync(file);
  const jsonLen = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString("utf8"));
  return new Set((json.nodes ?? []).map((n) => n.name).filter(Boolean));
}

const atlasNodes = glbNodeNames(ATLAS_ASSET.path);
const heartNodes = glbNodeNames(HEART_DATASET_ASSET.path);

// ── Policy: the only renderers allowed to show anatomy ──────
const ASSET_BACKED = new Set([
  "anatomy-atlas",
  "heart-dataset",
  "gltf-model",
  "spine-lab",
]);
const FORBIDDEN_RENDERER_PREFIX = "procedural-";

// ── 1–3. Resolve every topic and verify its asset ───────────
const topics = [];
for (const subject of SUBJECTS) {
  for (const topic of subject.topics) {
    topics.push({ ...topic, subjectId: subject.id, subjectName: subject.name });
  }
}

const rows = [];
for (const topic of topics) {
  const config = hydrateConfig(topic.threeDConfig);
  if (!config) continue;
  const viz = resolveVisualization(topic.id, config);

  if (viz.rendererId.startsWith(FORBIDDEN_RENDERER_PREFIX)) {
    err(`${topic.id}: resolves to removed procedural renderer "${viz.rendererId}"`);
  }
  if (viz.available && viz.visualizationType === "anatomy-3d" && !ASSET_BACKED.has(viz.rendererId)) {
    err(
      `${topic.id}: claims anatomy-3d but renderer "${viz.rendererId}" has no verified anatomical asset`
    );
  }

  let assetStatus = "—";
  if (viz.rendererId === "anatomy-atlas") {
    const missing = (viz.structures ?? []).filter((key) => !atlasNodes.has(key));
    if (!viz.structures?.length) {
      err(`${topic.id}: anatomy-atlas renderer with no structures`);
    }
    for (const key of missing) {
      err(`${topic.id}: structure "${key}" is not a node in ${ATLAS_ASSET.path}`);
    }
    assetStatus = missing.length === 0 ? "verified" : "**missing nodes**";
  }
  if (viz.rendererId === "heart-dataset") {
    const nodes = heartNodes.size;
    assetStatus = nodes > 0 ? `verified (${nodes} nodes)` : "**asset empty**";
    if (nodes === 0) err(`${topic.id}: heart dataset GLB has no nodes`);
  }
  if (viz.rendererId === "spine-lab") {
    assetStatus = "reconstruction";
  }
  if (viz.rendererId === "gltf-model") {
    const file = path.join(FRONTEND, "public", viz.assetPath.replace(/^\/+/, ""));
    assetStatus = fs.existsSync(file) ? "verified" : "**file missing**";
    if (!fs.existsSync(file)) err(`${topic.id}: declared model ${viz.assetPath} does not exist`);
  }

  rows.push({
    subject: topic.subjectName,
    topicId: topic.id,
    title: topic.title,
    renderer: viz.rendererId,
    type: viz.visualizationType,
    asset: viz.assetPath ?? viz.assetId ?? "—",
    structures: viz.structures?.length ?? 0,
    assetStatus,
    available: viz.available,
  });
}

// ── 4. Source guard against primitive anatomy ───────────────
// Files allowed to contain primitives, each with a reason. Anything else that
// draws anatomy with a capsule/cylinder/box/cone/torus is a regression.
const PRIMITIVE_ALLOWLIST = new Map([
  [
    "frontend/components/anatomy/SpineLab.tsx",
    "Parametric per-vertebra reconstruction (lofted bodies + tube processes); " +
      "the only per-vertebra option because the atlas ships the spine as three meshes.",
  ],
  [
    "frontend/components/study/AnatomyModel.tsx",
    "Small sphere leader dot for a name label, not anatomy.",
  ],
  [
    "frontend/components/anatomy/HeartLab.tsx",
    "Unreferenced legacy component; no route or viewer imports it.",
  ],
  [
    "frontend/components/anatomy/HeartCanvas.tsx",
    "Unreferenced legacy component; no route or viewer imports it.",
  ],
  [
    "frontend/components/anatomy/heartModel.ts",
    "Unreferenced legacy model builder; no route or viewer imports it.",
  ],
  [
    "frontend/components/anatomy/heartGeometry.ts",
    "Geometry helpers for the unreferenced legacy heart lab.",
  ],
]);

const PRIMITIVE = /\b(capsuleGeometry|cylinderGeometry|boxGeometry|coneGeometry|torusGeometry|ringGeometry)\b/;
function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (/\.(tsx?|jsx?)$/.test(entry.name)) out.push(full);
  }
  return out;
}

const sourceFiles = walk(path.join(FRONTEND, "components"));
for (const file of sourceFiles) {
  const rel = path.relative(ROOT, file).split(path.sep).join("/");
  const source = fs.readFileSync(file, "utf8");
  if (!PRIMITIVE.test(source)) continue;
  if (PRIMITIVE_ALLOWLIST.has(rel)) continue;
  // Only files that actually build a 3D scene are in scope.
  if (!/@react-three\/fiber|three\/examples/.test(source)) continue;
  err(`${rel}: primitive 3D geometry in a scene file — anatomy must come from a sourced asset`);
}

// ── Inventory document ──────────────────────────────────────
const byRenderer = new Map();
for (const row of rows) byRenderer.set(row.renderer, (byRenderer.get(row.renderer) ?? 0) + 1);

const lines = [];
lines.push("# Anatomical 3D Model Inventory");
lines.push("");
lines.push("Generated by `node scripts/audit/anatomy-models.mjs`. Do not edit by hand.");
lines.push("");
lines.push("## Policy");
lines.push("");
lines.push(
  "A topic is shown in 3D **only** when it resolves to a sourced anatomical mesh " +
    "(BodyParts3D whole-body atlas or the segmented Z-Anatomy heart) or to the " +
    "per-vertebra spine reconstruction. There are no procedural/cartoon anatomy " +
    "renderers: the six primitive models (cardiac capsules, box vertebrae, a " +
    "sphere eye, a box skull base, a torus apoptosome, a cylinder TOF heart) were " +
    "removed. A topic with no verified asset shows a labelled unavailable panel " +
    "instead of placeholder geometry."
);
lines.push("");
lines.push("## Shipped anatomical assets");
lines.push("");
lines.push("| Asset | File | Licence |");
lines.push("| --- | --- | --- |");
lines.push(
  `| ${ATLAS_ASSET.id} | \`${ATLAS_ASSET.path}\` | ${ATLAS_ASSET.licence} |`
);
lines.push(
  `| ${HEART_DATASET_ASSET.id} | \`${HEART_DATASET_ASSET.path}\` | ${HEART_DATASET_ASSET.licence} |`
);
lines.push("");
lines.push("## Renderer distribution");
lines.push("");
lines.push("| Renderer | Topics |");
lines.push("| --- | --- |");
for (const [renderer, count] of [...byRenderer.entries()].sort()) {
  lines.push(`| \`${renderer}\` | ${count} |`);
}
lines.push("");
lines.push("## Topic-by-topic");
lines.push("");
lines.push("| Subject | Topic | Renderer | Asset | Structures | Asset check | Available |");
lines.push("| --- | --- | --- | --- | --- | --- | --- |");
for (const row of rows) {
  lines.push(
    `| ${row.subject} | \`${row.topicId}\` ${row.title} | \`${row.renderer}\` | \`${row.asset}\` | ${row.structures} | ${row.assetStatus} | ${row.available ? "yes" : "**unavailable**"} |`
  );
}
lines.push("");
lines.push("## Known limitations");
lines.push("");
lines.push(
  "- `spine-lab` is an anatomically proportioned reconstruction with separate " +
    "vertebral bodies, pedicles, laminae, processes, facets, discs and cord, not a " +
    "segmented patient scan. The atlas stores the spine as three regional meshes, " +
    "so individual vertebrae cannot be selected from it."
);
lines.push(
  "- Individual structures inside a single atlas node (for example the cranial " +
    "nerve foramina within the `skull` mesh) are described in the teaching panel " +
    "but are not separately selectable meshes, because the source asset does not " +
    "segment them."
);
lines.push(
  "- Authored pathological specimens (burst fracture, Tetralogy of Fallot) are " +
    "taught with labelled 2D diagrams and the real organ mesh; no fabricated 3D " +
    "pathology mesh is shown."
);
lines.push("");

fs.writeFileSync(path.join(DOCS, "ANATOMY_MODEL_INVENTORY.md"), lines.join("\n"));

// ── Report ──────────────────────────────────────────────────
for (const warning of warnings) console.warn(`warn  ${warning}`);
for (const error of errors) console.error(`error ${error}`);

const counts = [...byRenderer.entries()]
  .sort()
  .map(([renderer, count]) => `${renderer}=${count}`)
  .join(" ");
console.log(`topics-with-3d-config=${rows.length} ${counts}`);
console.log(`wrote docs/ANATOMY_MODEL_INVENTORY.md`);

if (errors.length > 0) {
  console.error(`\n${errors.length} anatomical-model violation(s).`);
  process.exit(1);
}
console.log("anatomical model audit: OK");
