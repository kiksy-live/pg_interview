#!/usr/bin/env node
/**
 * Syllabus / resource coverage report (Phase 2 audit).
 *
 * Reads the knowledge base and prints, per subject and per topic, which
 * resources actually exist. It never invents a resource: a topic with no
 * lecture or no PYQ is reported as missing, not as complete.
 *
 *   node scripts/audit/syllabus-report.mjs                # summary table
 *   node scripts/audit/syllabus-report.mjs --topics       # every topic row
 *   node scripts/audit/syllabus-report.mjs --markdown     # docs/SYLLABUS_COVERAGE.md
 *
 * Exit code is 0 unless the taxonomy itself is broken (wrong subject count,
 * duplicate topic ids, a topic pointing at a missing subject).
 */
import { writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { SUBJECTS } from "../../frontend/shared/data/kb/subjects.ts";
import { VERIFIED_VIDEOS, getVideosForTopic } from "../../frontend/shared/data/kb/videos.ts";
import { PYQ_BANK, getPYQsByTopic } from "../../frontend/shared/data/kb/pyqs.ts";
import { resolveVisualization } from "../../frontend/shared/data/kb/visualizations.ts";

const ROOT = path.resolve(import.meta.dirname, "../..");
const join = path.join;

const showTopics = process.argv.includes("--topics");
const asMarkdown = process.argv.includes("--markdown");

// ── Taxonomy integrity ────────────────────────────────────
const problems = [];
const seenTopicIds = new Set();
const subjectIds = new Set(SUBJECTS.map((s) => s.id));

if (SUBJECTS.length !== 19) problems.push(`expected 19 subjects, found ${SUBJECTS.length}`);

for (const subject of SUBJECTS) {
  if (!subject.topics || subject.topics.length === 0) {
    problems.push(`${subject.id} has no topics`);
  }
  for (const topic of subject.topics ?? []) {
    if (seenTopicIds.has(topic.id)) problems.push(`duplicate topic id: ${topic.id}`);
    seenTopicIds.add(topic.id);
    if (topic.subjectId && !subjectIds.has(topic.subjectId)) {
      problems.push(`${topic.id} points at unknown subject ${topic.subjectId}`);
    }
  }
}

// ── Per-topic resources ───────────────────────────────────
const rows = [];
for (const subject of SUBJECTS) {
  for (const topic of subject.topics ?? []) {
    const videos = getVideosForTopic(topic.id);
    const pyqs = getPYQsForSafe(topic.id);
    const visual = resolveVisualization(topic.id, topic.threeDConfig);
    const visualKind = visual.available ? visual.rendererId : "none";
    // The KB schema carries no separate objectives/notes fields: the topic's
    // study material is `threeDConfig.summary` (indexed in RAG) and its
    // clinical content is the per-structure `highYieldTip` / `note` text.
    const cfg = topic.threeDConfig;
    const parts = cfg?.partNotes ?? [];
    rows.push({
      subjectId: subject.id,
      subject: subject.name,
      phase: subject.phase,
      topicId: topic.id,
      topic: topic.title,
      highYield: Boolean(topic.highYield),
      structures: parts.length,
      studyMaterial: Boolean(cfg?.summary && cfg.summary.length > 0),
      videos: videos.length,
      visual: visualKind,
      pyqs: pyqs.length,
      clinical: parts.some((p) => Boolean(p.highYieldTip) || Boolean(p.clinical)),
    });
  }
}

function getPYQsForSafe(topicId) {
  try {
    return getPYQsByTopic(topicId);
  } catch {
    return PYQ_BANK.filter((q) => q.topicId === topicId);
  }
}

// ── Aggregates ────────────────────────────────────────────
const perSubject = SUBJECTS.map((subject) => {
  const subjectRows = rows.filter((r) => r.subjectId === subject.id);
  return {
    id: subject.id,
    name: subject.name,
    phase: subject.phase,
    topics: subjectRows.length,
    withVideo: subjectRows.filter((r) => r.videos > 0).length,
    withVisual: subjectRows.filter((r) => r.visual !== "none").length,
    withPyq: subjectRows.filter((r) => r.pyqs > 0).length,
    withStructures: subjectRows.filter((r) => r.structures > 0).length,
    withClinical: subjectRows.filter((r) => r.clinical).length,
    missingAll: subjectRows.filter((r) => r.videos === 0 && r.pyqs === 0 && r.visual === "none").length,
  };
});

const totals = {
  subjects: SUBJECTS.length,
  topics: rows.length,
  videos: VERIFIED_VIDEOS.length,
  topicsWithVideo: rows.filter((r) => r.videos > 0).length,
  topicsWithoutVideo: rows.filter((r) => r.videos === 0).length,
  topicsWithVisual: rows.filter((r) => r.visual !== "none").length,
  topicsWithoutVisual: rows.filter((r) => r.visual === "none").length,
  pyqs: PYQ_BANK.length,
  topicsWithPyq: rows.filter((r) => r.pyqs > 0).length,
  topicsWithStructures: rows.filter((r) => r.structures > 0).length,
  topicsWithStudyMaterial: rows.filter((r) => r.studyMaterial).length,
  topicsWithClinical: rows.filter((r) => r.clinical).length,
};

// ── Output ────────────────────────────────────────────────
const pad = (value, width) => String(value).padEnd(width);
const num = (value, width) => String(value).padStart(width);

if (asMarkdown) {
  const lines = [];
  lines.push("# Syllabus coverage (generated)");
  lines.push("");
  lines.push(
    "Generated by `node scripts/audit/syllabus-report.mjs --markdown`. Do not edit by hand."
  );
  lines.push("");
  lines.push(`- Subjects: **${totals.subjects}**`);
  lines.push(`- Topics: **${totals.topics}**`);
  lines.push(`- Topics with a verified lecture: **${totals.topicsWithVideo}** (missing: ${totals.topicsWithoutVideo})`);
  lines.push(`- Topics with a visual: **${totals.topicsWithVisual}** (missing: ${totals.topicsWithoutVisual})`);
  lines.push(`- Topics with at least one PYQ: **${totals.topicsWithPyq}** of ${totals.topics}`);
  lines.push(`- PYQs in bank: **${totals.pyqs}**`);
  lines.push("");
  lines.push("## Per subject");
  lines.push("");
  lines.push("| Subject | Phase | Topics | Video | Visual | PYQ | Structured notes | Clinical | No resources |");
  lines.push("| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |");
  for (const s of perSubject) {
    lines.push(
      `| ${s.name} | ${s.phase} | ${s.topics} | ${s.withVideo} | ${s.withVisual} | ${s.withPyq} | ${s.withStructures} | ${s.withClinical} | ${s.missingAll} |`
    );
  }
  lines.push("");
  lines.push(
    `Topics carrying study material (a 3D/diagram summary): **${totals.topicsWithStudyMaterial}** of ${totals.topics}.`
  );
  lines.push("");
  lines.push("## Topics missing a verified lecture");
  lines.push("");
  const noVideo = rows.filter((r) => r.videos === 0);
  if (noVideo.length === 0) lines.push("None.");
  for (const r of noVideo) lines.push(`- ${r.subject} / ${r.topic} (\`${r.topicId}\`)`);
  lines.push("");
  lines.push("## Topics with no PYQ");
  lines.push("");
  const noPyq = rows.filter((r) => r.pyqs === 0);
  if (noPyq.length === 0) lines.push("None.");
  for (const r of noPyq) lines.push(`- ${r.subject} / ${r.topic} (\`${r.topicId}\`)`);
  lines.push("");
  lines.push("## Topics that are completely empty (no video, no visual, no PYQ)");
  lines.push("");
  const empty = rows.filter((r) => r.videos === 0 && r.pyqs === 0 && r.visual === "none");
  if (empty.length === 0) lines.push("None.");
  for (const r of empty) lines.push(`- ${r.subject} / ${r.topic} (\`${r.topicId}\`)`);

  const outDir = join(ROOT, "docs");
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "SYLLABUS_COVERAGE.md"), lines.join("\n") + "\n");
  console.log(`wrote docs/SYLLABUS_COVERAGE.md (${rows.length} topics, ${perSubject.length} subjects)`);
} else {
  console.log(
    `${pad("SUBJECT", 34)} ${num("TOPICS", 6)} ${num("VIDEO", 6)} ${num("VISUAL", 7)} ${num("PYQ", 5)} ${num("PARTS", 5)} ${num("CLIN", 5)}`
  );
  for (const s of perSubject) {
    console.log(
      `${pad(s.name.slice(0, 33), 34)} ${num(s.topics, 6)} ${num(s.withVideo, 6)} ${num(s.withVisual, 7)} ${num(s.withPyq, 5)} ${num(s.withStructures, 5)} ${num(s.withClinical, 5)}`
    );
  }
  console.log(
    `\ntopics=${totals.topics} withVideo=${totals.topicsWithVideo} withoutVideo=${totals.topicsWithoutVideo} withVisual=${totals.topicsWithVisual} withoutVisual=${totals.topicsWithoutVisual} pyqs=${totals.pyqs} topicsWithPyq=${totals.topicsWithPyq}`
  );

  if (showTopics) {
    console.log("\nEvery topic:");
    for (const r of rows) {
      console.log(
        `${pad(r.topicId, 34)} v=${r.videos} pyq=${String(r.pyqs).padStart(2)} vis=${pad(r.visual, 15)} parts=${r.structures} ${r.topic}`
      );
    }
  }

  if (problems.length > 0) {
    console.log("\nTAXONOMY PROBLEMS:");
    for (const p of problems) console.log(`  - ${p}`);
  } else {
    console.log("\nTaxonomy OK: 19 subjects, unique topic ids, no orphan subject references.");
  }
}

process.exit(problems.length > 0 ? 1 : 0);
