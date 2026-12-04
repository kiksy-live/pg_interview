#!/usr/bin/env node
// ============================================================
// Topic coverage + data-integrity audit.
//
// Usage (from the repository root):
//   node scripts/audit/topic-coverage.mjs
//
// Writes docs/TOPIC_3D_COVERAGE.md and docs/TOPIC_VIDEO_COVERAGE.md from the
// live knowledge base and fails (exit 1) on structural errors.
//
// Requires Node 22.6+ (or 24) because it imports the .ts knowledge base using
// native type stripping. It is a development tool and is never deployed.
// ============================================================

import fs from "node:fs";
import path from "node:path";
import { SUBJECTS } from "../../frontend/shared/data/kb/subjects.ts";
import {
  VERIFIED_VIDEOS,
  extractYouTubeId,
} from "../../frontend/shared/data/kb/videos.ts";
import {
  ATLAS_ASSET,
  EXCLUSIVE_RENDERERS,
  resolveVisualization,
} from "../../frontend/shared/data/kb/visualizations.ts";
import { DIAGRAMS, hydrateConfig } from "../../frontend/shared/data/kb/diagrams.ts";

const ROOT = path.resolve(import.meta.dirname, "../..");
const DOCS = path.join(ROOT, "docs");
fs.mkdirSync(DOCS, { recursive: true });

const topics = [];
for (const subject of SUBJECTS) {
  for (const topic of subject.topics) {
    topics.push({ ...topic, subjectId: subject.id, subjectName: subject.name });
  }
}
const topicById = new Map(topics.map((t) => [t.id, t]));
const subjectIds = new Set(SUBJECTS.map((s) => s.id));

const errors = [];
const warnings = [];
const err = (m) => errors.push(m);
const warn = (m) => warnings.push(m);

// Renderer resolution comes from the same registry the app uses, so the audit
// cannot drift from runtime behaviour (that drift is what produced the
// Tetralogy-of-Fallot default in ThreeDScene).
const publicAsset = (relPath) =>
  path.join(ROOT, "frontend/public", relPath.replace(/^\/+/, ""));

/** Node names inside a .glb, so structure ids can be checked against the mesh. */
function glbNodeNames(relPath) {
  const buf = fs.readFileSync(path.join(ROOT, "frontend/public", relPath));
  const jsonLen = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString("utf8"));
  return new Set((json.nodes ?? []).map((n) => n.name).filter(Boolean));
}

// ── Visualization mapping checks (single registry) ──
const threeDRows = [];
const vizRows = [];
const assetUsage = new Map();
const atlasNodes = new Map();

for (const t of topics) {
  // Same hydration the viewer uses, so the audit checks the stages and part
  // notes a learner actually sees.
  const config = hydrateConfig(t.threeDConfig);
  const viz = resolveVisualization(t.id, config);
  const status = viz.available ? viz.visualizationType : "unavailable";

  // A topic-exclusive renderer may only serve the topic that owns it.
  const owner = EXCLUSIVE_RENDERERS[viz.rendererId];
  if (owner && owner !== t.id) {
    err(`${t.id}: renderer "${viz.rendererId}" belongs to ${owner} and must not be reused`);
  }

  // A configured topic that resolves to `unavailable` is a routing bug: a
  // renderer was dropped without providing the topic its own resource.
  if (config && !viz.available) {
    err(`${t.id}: has a threeDConfig but resolves to unavailable`);
  }
  if (viz.available && viz.rendererId === "unavailable") {
    err(`${t.id}: marked available without a renderer`);
  }

  if (viz.available) {
    if (viz.rendererId === "anatomy-atlas" && !viz.structures?.length) {
      err(`${t.id}: anatomy-atlas renderer without structures`);
    }
    if (viz.assetPath) {
      if (!fs.existsSync(publicAsset(viz.assetPath))) {
        err(`${t.id}: asset ${viz.assetPath} does not exist in frontend/public`);
      }
    }
    if (viz.rendererId === "anatomy-atlas" && viz.structures?.length) {
      if (!atlasNodes.has("atlas")) {
        atlasNodes.set("atlas", glbNodeNames(ATLAS_ASSET.path));
      }
      const nodes = atlasNodes.get("atlas");
      for (const key of viz.structures) {
        if (!nodes.has(key)) {
          err(`${t.id}: atlas structure "${key}" is not a node in ${ATLAS_ASSET.path}`);
        }
      }
    }
  }

  if (viz.assetId && viz.available) {
    if (!assetUsage.has(viz.assetId)) assetUsage.set(viz.assetId, []);
    assetUsage.get(viz.assetId).push({
      topicId: t.id,
      subject: t.subjectName,
      structures: [...(viz.structures ?? [])].sort().join("|"),
    });
  }

  if (config) {
    if (!config.stages?.length) warn(`${t.id}: threeDConfig has no stages`);
    if (!config.partNotes?.length) warn(`${t.id}: threeDConfig has no partNotes`);

    // Structure ids must exist in the topic's own declared structure set.
    // Diagram-backed topics are exempt: their part ids are diagram nodes, not
    // atlas mesh nodes (the diagram resolver checks them separately below).
    if (
      config.anatomyKeys?.length &&
      !config.proceduralModel &&
      !config.heartDataset &&
      !config.heartLab &&
      !config.diagramId
    ) {
      for (const note of config.partNotes ?? []) {
        if (!config.anatomyKeys.includes(note.partId)) {
          err(`${t.id}: partNote "${note.partId}" is not in anatomyKeys`);
        }
      }
      for (const stage of config.stages ?? []) {
        if (stage.presetKey && !config.anatomyKeys.includes(stage.presetKey)) {
          err(`${t.id}: stage presetKey "${stage.presetKey}" is not in anatomyKeys`);
        }
      }
    }

    // Declarative teaching diagrams: every id must resolve inside the spec, and
    // the spec must carry real teaching content, not an empty drawing.
    if (config.diagramId) {
      const spec = DIAGRAMS[config.diagramId];
      if (!spec) {
        err(`${t.id}: unknown diagramId "${config.diagramId}"`);
      } else {
        const nodeIds = new Set(spec.nodes.map((n) => n.id));
        const partIds = new Set(spec.parts.map((p) => p.id));
        if (nodeIds.size !== spec.nodes.length) {
          err(`${t.id}: diagram "${spec.id}" has duplicate node ids`);
        }
        for (const node of spec.nodes) {
          if (!node.label) err(`${t.id}: diagram node "${node.id}" has no label`);
        }
        for (const part of spec.parts) {
          if (!nodeIds.has(part.id)) {
            err(`${t.id}: diagram part "${part.id}" has no matching node`);
          }
          if (!part.clinical || !part.highYield) {
            err(`${t.id}: diagram part "${part.id}" lacks clinical or high-yield content`);
          }
        }
        for (const edge of spec.edges) {
          if (!nodeIds.has(edge.from) || !nodeIds.has(edge.to)) {
            err(`${t.id}: diagram edge ${edge.from}->${edge.to} references a missing node`);
          }
        }
        for (const stage of spec.stages) {
          for (const id of stage.highlight ?? []) {
            if (!nodeIds.has(id)) {
              err(`${t.id}: diagram stage "${stage.id}" highlights a missing node "${id}"`);
            }
          }
        }
        for (const item of spec.quiz) {
          if (item.nodeId && !partIds.has(item.nodeId)) {
            err(`${t.id}: diagram quiz targets "${item.nodeId}", which is not a selectable part`);
          }
        }
        if (!spec.objectives?.length) err(`${t.id}: diagram has no learning objectives`);
        if (!spec.stages?.length) err(`${t.id}: diagram has no stages`);
        if (!spec.quiz?.length) err(`${t.id}: diagram has no self-assessment items`);
        if (!spec.caption) err(`${t.id}: diagram has no caption stating what it is`);
      }
    }

    // A label must correspond to a structure the heart mesh actually contains.
    if (config.heartDataset) {
      const nodes = glbNodeNames("models/heart-zanatomy.glb");
      for (const note of config.partNotes ?? []) {
        if (!nodes.has(note.partId)) {
          err(`${t.id}: partNote "${note.partId}" is not a node in heart-zanatomy.glb`);
        }
      }
      for (const stage of config.stages ?? []) {
        if (stage.presetKey && nodes.has(stage.presetKey) === false) {
          warn(`${t.id}: stage presetKey "${stage.presetKey}" does not focus a mesh structure`);
        }
      }
      if (!config.assetAttribution || !config.assetLicence) {
        err(`${t.id}: heartDataset needs assetAttribution and assetLicence`);
      }
    }
  }

  threeDRows.push({
    id: t.id,
    subject: t.subjectName,
    renderer: viz.rendererId,
    status,
    stages: viz.stages,
    notes: viz.notes,
  });
  vizRows.push({
    ...viz,
    subjectId: t.subjectId,
    subject: t.subjectName,
    topicTitle: t.title,
    sharedWith: [],
  });
}

// ── Cross-topic reuse checks ──
// Two different subjects may legitimately teach the same organ. The check
// exists to catch a topic *silently inheriting* another topic's model, so an
// explicitly acknowledged organ pair is allowed; anything else still fails.
const SHARED_STRUCTURE_ALLOWLIST = new Map([
  [
    "anatomy-eye|ophthal-retina",
    "Gross anatomy of the eye and the ophthalmology retina/optic-nerve topic are " +
      "different curricula over the same two globe meshes; the atlas has no " +
      "separately segmented retina or optic nerve node.",
  ],
]);
const sharedKey = (...ids) => [...ids].sort().join("|");

for (const [assetId, users] of assetUsage) {
  const row = vizRows.filter((v) => v.assetId === assetId);
  if (users.length > 1) {
    // Organ-exclusive assets may never be shared.
    if (assetId === "zanatomy-heart") {
      err(`asset ${assetId} is used by ${users.map((u) => u.topicId).join(", ")}; it belongs to the heart topic only`);
    }
    // The shared atlas is allowed, but not when two topics show exactly the
    // same structure set (that would be the same visualization under two ids).
    if (assetId === ATLAS_ASSET.id) {
      const bySignature = new Map();
      for (const u of users) {
        if (!u.structures) continue;
        if (bySignature.has(u.structures)) {
          const other = bySignature.get(u.structures);
          if (!SHARED_STRUCTURE_ALLOWLIST.has(sharedKey(other, u.topicId))) {
            err(
              `${other} and ${u.topicId} show an identical structure set (${u.structures}) from the shared atlas`
            );
          }
        }
        bySignature.set(u.structures, u.topicId);
      }
    }
  }
  for (const v of row) v.sharedWith = users.map((u) => u.topicId).filter((id) => id !== v.topicId);
}

// ── Video checks ──
const videosByTopic = new Map();
for (const v of VERIFIED_VIDEOS) {
  if (!topicById.has(v.topicId)) err(`video ${v.id}: unknown topicId ${v.topicId}`);
  if (!subjectIds.has(v.subjectId)) err(`video ${v.id}: unknown subjectId ${v.subjectId}`);
  if (topicById.has(v.topicId) && topicById.get(v.topicId).subjectId !== v.subjectId) {
    err(`video ${v.id}: subjectId ${v.subjectId} does not match topic subject ${topicById.get(v.topicId).subjectId}`);
  }
  if (!extractYouTubeId(v.url)) err(`video ${v.id}: URL is not a direct YouTube video/playlist URL`);
  if (/youtube\.com\/results|youtube\.com\/@/.test(v.url)) {
    err(`video ${v.id}: search or channel URL used as a lecture entry`);
  }
  if (!videosByTopic.has(v.topicId)) videosByTopic.set(v.topicId, []);
  videosByTopic.get(v.topicId).push(v);
}
const seenUrl = new Map();
for (const v of VERIFIED_VIDEOS) {
  if (seenUrl.has(v.url)) err(`duplicate URL ${v.url} (${seenUrl.get(v.url)} and ${v.id})`);
  seenUrl.set(v.url, v.id);
}

const videoRows = topics.map((t) => {
  const vids = videosByTopic.get(t.id) ?? [];
  return {
    id: t.id,
    subject: t.subjectName,
    count: vids.length,
    verified: vids.filter((v) => v.verificationStatus === "verified").length,
    status: vids.length === 0 ? "missing" : "mapped",
  };
});

// ── Docs ──
const with3d = threeDRows.filter((r) => r.status !== "unavailable");
const unavailable = threeDRows.filter((r) => r.status === "unavailable");
const videoMapped = videoRows.filter((r) => r.count > 0);

const fileAssets = [...assetUsage.keys()].filter((id) => !id.startsWith("procedural:"));
const proceduralTopics = vizRows.filter((v) => v.rendererId.startsWith("procedural-"));
const diagramTopics = vizRows.filter((v) => v.rendererId === "schematic-diagram");
const diagramTopicsSecondary = topics.filter(
  (t) => t.threeDConfig?.diagramId && t.threeDConfig?.anatomyKeys?.length
);
const atlasUsers = assetUsage.get(ATLAS_ASSET.id) ?? [];

const assetExists = (relPath) =>
  relPath ? fs.existsSync(publicAsset(relPath)) : null;

const md3d = [
  "# Topic 3D / visualization coverage",
  "",
  "Generated by `node scripts/audit/topic-coverage.mjs` — do not edit by hand.",
  "",
  `- Subjects: **${SUBJECTS.length}**`,
  `- Topics: **${topics.length}**`,
  `- Topics with a verified visualization: **${with3d.length}**`,
  `- Topics resolving to an explicit unavailable state: **${unavailable.length}**`,
  `- Unique file-backed assets: **${fileAssets.length}** (${fileAssets.join(", ")})`,
  `- Procedural 3D anatomy (must be 0; see anatomy-models audit): **${proceduralTopics.length}**`,
  `- Declarative teaching diagrams (primary): **${diagramTopics.length}**`,
  `- Topics whose diagram is a secondary mode beside a real atlas: **${diagramTopicsSecondary.length}**`,
  `- Diagram specs in the registry: **${Object.keys(DIAGRAMS).length}**`,
  "",
  "`status` is the resolved visualization type. It is **not** a statement of",
  "clinical review: nothing here is marked clinically verified.",
  "",
  "| Topic ID | Subject | Renderer | Status | Stages | Part notes |",
  "|---|---|---|---|---:|---:|",
  ...threeDRows.map(
    (r) => `| \`${r.id}\` | ${r.subject} | ${r.renderer} | ${r.status} | ${r.stages} | ${r.notes} |`
  ),
  "",
].join("\n");

const mdViz = [
  "# Topic → visualization map",
  "",
  "Generated by `node scripts/audit/topic-coverage.mjs` from the central",
  "registry in `frontend/shared/data/kb/visualizations.ts` — do not edit by hand.",
  "",
  `- Mapped topics: **${with3d.length} / ${topics.length}**`,
  `- Unavailable topics: **${unavailable.length}**`,
  `- Unique file-backed assets: **${fileAssets.length}**`,
  `- Shared atlas asset: **${ATLAS_ASSET.path}** used by ${atlasUsers.length} topic(s)`,
  "",
  "| Topic ID | Subject | Type | Renderer | Asset | Asset exists | Shared with | Valid |",
  "|---|---|---|---|---|---|---|",
  ...vizRows.map((v) => {
    const exists = assetExists(v.assetPath);
    const shared = v.assetId && !String(v.assetId).startsWith("procedural:")
      ? (assetUsage.get(v.assetId) ?? []).length > 1
      : false;
    const sharedWith = shared
      ? (assetUsage.get(v.assetId) ?? []).map((u) => u.topicId).filter((id) => id !== v.topicId).join(", ")
      : "—";
    return `| \`${v.topicId}\` | ${v.subject} | ${v.visualizationType} | ${v.rendererId} | \`${v.assetPath ?? v.assetId ?? "—"}\` | ${exists === null ? "n/a" : exists ? "yes" : "**missing**"} | ${sharedWith} | ${v.available ? "yes" : "**unavailable**"} |`;
  }),
  "",
  "## Unavailable topics",
  "",
  ...unavailable.map((r) => `- \`${r.id}\` — ${r.subject}: ${r.reason ?? "no renderer mapped"}`),
  "",
].join("\n");

const mdVideo = [
  "# Topic video coverage",
  "",
  "Generated by `node scripts/audit/topic-coverage.mjs` — do not edit by hand.",
  "",
  `- Videos in the KB: **${VERIFIED_VIDEOS.length}**`,
  `- Topics with a directly mapped lecture: **${videoMapped.length}**`,
  `- Topics with no direct lecture: **${topics.length - videoMapped.length}**`,
  "",
  "A mapping means an entry exists for that topic; entries added from 2026-12-02",
  "were checked with YouTube oEmbed (HTTP 200 + title/channel read back).",
  "Older entries were checked the same way on 2026-12-02 but carry no",
  "`verificationStatus` field.",
  "",
  "| Topic ID | Subject | Videos | Verified | Status |",
  "|---|---|---:|---:|---|",
  ...videoRows.map(
    (r) => `| \`${r.id}\` | ${r.subject} | ${r.count} | ${r.verified} | ${r.status} |`
  ),
  "",
].join("\n");

fs.writeFileSync(path.join(DOCS, "TOPIC_3D_COVERAGE.md"), md3d);
fs.writeFileSync(path.join(DOCS, "TOPIC_VIDEO_COVERAGE.md"), mdVideo);
fs.writeFileSync(path.join(DOCS, "TOPIC_VISUALIZATION_MAP.md"), mdViz);

// ── Report ──
console.log("=== coverage ===");
console.log(`subjects=${SUBJECTS.length} topics=${topics.length}`);
console.log(`with-visualization=${with3d.length} unavailable=${unavailable.length}`);
console.log(`unique-file-assets=${fileAssets.length} procedural=${proceduralTopics.length} diagrams=${diagramTopics.length} diagramSpecs=${Object.keys(DIAGRAMS).length}`);
console.log(`diagrams-beside-atlas=${diagramTopicsSecondary.length}`);
console.log(`atlas-shared-by=${atlasUsers.length}`);
console.log(`videos=${VERIFIED_VIDEOS.length} topicsWithVideo=${videoMapped.length} without=${topics.length - videoMapped.length}`);
console.log("\n=== errors (" + errors.length + ") ===");
for (const e of errors) console.log("  ERROR " + e);
console.log("\n=== warnings (" + warnings.length + ") ===");
for (const w of warnings) console.log("  WARN  " + w);
console.log("\nwrote docs/TOPIC_3D_COVERAGE.md, docs/TOPIC_VIDEO_COVERAGE.md and docs/TOPIC_VISUALIZATION_MAP.md");
process.exit(errors.length ? 1 : 0);
