#!/usr/bin/env node
// ============================================================
// Platform audit — syllabus, content, exam system and feature matrix.
//
// Usage (repo root): node scripts/audit/platform-audit.mjs
//
// Reads the live knowledge base (the 116 topics students actually see), the
// separate curriculum inventory used by /library, the PYQ bank and the video
// set, then writes:
//   docs/PLATFORM_AUDIT.md      — feature matrix + per-subject coverage
//   docs/TOPIC_READINESS.md     — one row per study-KB topic
//
// Structural errors exit non-zero. Missing content is reported, never marked
// complete: nothing here claims clinical review.
//
// Requires Node 22.6+ for .ts type stripping (Node 24 here).
// ============================================================

import fs from "node:fs";
import path from "node:path";
import { SUBJECTS } from "../../frontend/shared/data/kb/subjects.ts";
import { PYQ_BANK } from "../../frontend/shared/data/kb/pyqs.ts";
import { VERIFIED_VIDEOS } from "../../frontend/shared/data/kb/videos.ts";
import { resolveVisualization } from "../../frontend/shared/data/kb/visualizations.ts";
import { CURRICULUM, flatCurriculum } from "../../frontend/data/curriculum/inventory.ts";

const ROOT = path.resolve(import.meta.dirname, "../..");
const DOCS = path.join(ROOT, "docs");
fs.mkdirSync(DOCS, { recursive: true });

const errors = [];
const warnings = [];
const err = (m) => errors.push(m);
const warn = (m) => warnings.push(m);

// ── Topic index ──────────────────────────────────────────────
const topics = [];
for (const subject of SUBJECTS) {
  for (const topic of subject.topics) {
    topics.push({ ...topic, subjectId: subject.id, subjectName: subject.name });
  }
}
const topicById = new Map(topics.map((t) => [t.id, t]));
const subjectIds = new Set(SUBJECTS.map((s) => s.id));

// ── Topic integrity ──────────────────────────────────────────
const seenIds = new Set();
const seenTitles = new Map();
for (const t of topics) {
  if (seenIds.has(t.id)) err(`duplicate topic id: ${t.id}`);
  seenIds.add(t.id);
  const key = `${t.subjectId}::${t.title.trim().toLowerCase()}`;
  if (seenTitles.has(key)) err(`duplicate topic title in ${t.subjectId}: ${t.title}`);
  seenTitles.set(key, t.id);
  if (!t.title?.trim()) err(`${t.id}: empty title`);
}

// ── PYQ integrity ────────────────────────────────────────────
const pyqByTopic = new Map();
const pyqBySubject = new Map();
const questionTexts = new Map();
for (const q of PYQ_BANK) {
  if (!q.id) err(`PYQ with no id: ${q.question?.slice(0, 40)}`);
  if (!topicById.has(q.topicId)) err(`PYQ ${q.id}: unknown topicId ${q.topicId}`);
  if (!subjectIds.has(q.subjectId)) err(`PYQ ${q.id}: unknown subjectId ${q.subjectId}`);
  const topic = topicById.get(q.topicId);
  if (topic && topic.subjectId !== q.subjectId) {
    err(`PYQ ${q.id}: subjectId ${q.subjectId} does not match topic subject ${topic.subjectId}`);
  }
  const ids = (q.options ?? []).map((o) => o.id).sort().join("");
  if (ids !== "ABCD") err(`PYQ ${q.id}: options must be exactly A,B,C,D (got ${ids || "none"})`);
  if (!["A", "B", "C", "D"].includes(q.correctOptionId)) {
    err(`PYQ ${q.id}: invalid correctOptionId ${q.correctOptionId}`);
  }
  if (!q.correctExplanation || q.correctExplanation.trim().length < 40) {
    err(`PYQ ${q.id}: correct explanation missing or too short`);
  }
  for (const option of q.options ?? []) {
    if (option.id === q.correctOptionId) continue;
    if (!q.distractorReasons?.[option.id]) {
      err(`PYQ ${q.id}: no reason for wrong option ${option.id}`);
    }
  }
  const normalised = (q.question ?? "").toLowerCase().replace(/\s+/g, " ").trim();
  if (questionTexts.has(normalised)) {
    err(`duplicate PYQ question text: ${questionTexts.get(normalised)} and ${q.id}`);
  }
  questionTexts.set(normalised, q.id);
  if (!Number.isInteger(q.year) || q.year < 2000 || q.year > new Date().getFullYear()) {
    warn(`PYQ ${q.id}: implausible exam year ${q.year}`);
  }
  if (!pyqByTopic.has(q.topicId)) pyqByTopic.set(q.topicId, []);
  pyqByTopic.get(q.topicId).push(q);
  if (!pyqBySubject.has(q.subjectId)) pyqBySubject.set(q.subjectId, []);
  pyqBySubject.get(q.subjectId).push(q);
}

// ── Videos ───────────────────────────────────────────────────
const videoByTopic = new Map();
for (const v of VERIFIED_VIDEOS) {
  if (!videoByTopic.has(v.topicId)) videoByTopic.set(v.topicId, []);
  videoByTopic.get(v.topicId).push(v);
}

// ── Inventory (separate from the study KB) ───────────────────
const inventoryRows = flatCurriculum();
const inventoryBySubject = new Map();
for (const row of inventoryRows) {
  if (!inventoryBySubject.has(row.subjectId)) inventoryBySubject.set(row.subjectId, []);
  inventoryBySubject.get(row.subjectId).push(row);
}
const normaliseTitle = (s) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
const kbTitles = new Set(topics.map((t) => normaliseTitle(t.title)));
const inventoryMatched = inventoryRows.filter((r) => kbTitles.has(normaliseTitle(r.title)));
const inventoryOnly = inventoryRows.filter((r) => !kbTitles.has(normaliseTitle(r.title)));

if (inventoryRows.length !== topics.length) {
  warn(
    `curriculum inventory (${inventoryRows.length} topics) and study KB (${topics.length} topics) are different lists; ${inventoryMatched.length} titles match exactly`
  );
}
const inventorySubjectIds = new Set(CURRICULUM.map((s) => s.id));
for (const id of subjectIds) {
  if (!inventorySubjectIds.has(id)) err(`subject ${id} exists in the study KB but not the inventory`);
}
for (const id of inventorySubjectIds) {
  if (!subjectIds.has(id)) err(`subject ${id} exists in the inventory but not the study KB`);
}

// ── Per-topic readiness ──────────────────────────────────────
// The KB has no curated notes field: a topic carries a 3D summary, structure
// notes and an LLM/derived description, nothing more. That is reported as
// "derived", never as authored study notes.
const readinessRows = topics.map((t) => {
  const viz = resolveVisualization(t.id, t.threeDConfig);
  const videos = videoByTopic.get(t.id) ?? [];
  const pyqs = pyqByTopic.get(t.id) ?? [];
  const hasDerivedNotes = Boolean(t.threeDConfig?.summary || t.threeDConfig?.partNotes?.length);
  const hasStages = Boolean(t.threeDConfig?.stages?.length);
  const resources = Number(viz.available) + Number(videos.length > 0) + Number(pyqs.length > 0);

  let status = "not-started";
  if (resources === 3) status = "partial"; // content present, but notes uncurated + no review
  else if (resources > 0) status = "partial";

  return {
    ...t,
    viz,
    videos,
    pyqs,
    hasDerivedNotes,
    hasStages,
    status,
    complete: false,
    clinicallyReviewed: false,
  };
});

// ── Feature matrix (from the actual filesystem) ──────────────
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));
const hasFile = (dir, pattern) => {
  const abs = path.join(ROOT, dir);
  if (!fs.existsSync(abs)) return false;
  const stack = [abs];
  while (stack.length) {
    const current = stack.pop();
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      if (entry.name === "node_modules" || entry.name.startsWith(".next")) continue;
      const next = path.join(current, entry.name);
      if (entry.isDirectory()) stack.push(next);
      else if (pattern.test(entry.name)) return true;
    }
  }
  return false;
};

const FEATURES = [
  {
    name: "Topic workspace (video / notes / 3D)",
    present: exists("frontend/app/study/page.tsx"),
    detail: "`/study`: syllabus, video, interactive visual, notes, MCQ, viva",
  },
  {
    name: "Topic-wise MCQ quiz",
    present: hasFile("frontend/components/mcq", /MCQRunner\.tsx$/),
    detail: "PYQ-backed quiz with distractor explanations",
  },
  {
    name: "Timed mock / subject test",
    present: exists("frontend/app/exam/page.tsx"),
    detail: "`/exam`: configurable timed test, negative marking, palette, analytics, review",
  },
  {
    name: "Previous-year question bank page",
    present: exists("frontend/app/pyq/page.tsx"),
    detail: "Filter/search bank; provenance is labelled per entry but not externally verified",
  },
  {
    name: "Viva / oral practice",
    present: exists("frontend/app/viva/page.tsx"),
    detail: "LLM-backed question deck with fallback cards",
  },
  {
    name: "Notes and important points",
    present: hasFile("frontend/components/notes", /NotesPanel\.tsx$/),
    detail: "Personal notes and pinned points, persisted locally",
  },
  {
    name: "3D anatomy explorer",
    present: exists("frontend/shared/data/kb/visualizations.ts"),
    detail: "Central registry; 13 topics mapped, 103 unavailable",
  },
  {
    name: "Dashboard",
    present: exists("frontend/app/dashboard"),
    detail: "`/dashboard`: progress, weak topics, mock tests and recently studied topics",
  },
  {
    name: "Accounts / authentication",
    present:
      exists("frontend/app/login/page.tsx") &&
      exists("backend/src/routes/auth.ts"),
    detail:
      "Student register/sign-in, scrypt password hashes, HMAC sessions, guest mode",
  },
  {
    name: "Progress tracking",
    present:
      exists("frontend/lib/learning-progress.ts") &&
      exists("backend/src/auth/progress.ts"),
    detail:
      "Per-student viewed topics, quiz scores, mock tests and study history; synced to the API when signed in",
  },
  {
    name: "Spaced repetition / flashcards",
    present: exists("frontend/lib/revision.ts"),
    detail: "`/revision`: question deck, SM-2-style scheduling, local state",
  },
  {
    name: "Study planner",
    present: false,
    detail: "Not implemented",
  },
  {
    name: "Bookmarks",
    present: false,
    detail: "Important points exist; no topic/MCQ bookmark collections",
  },
  {
    name: "Clinical case library",
    present: false,
    detail: "Not implemented",
  },
  {
    name: "Radiology / DICOM viewer",
    present: false,
    detail: "No imaging assets or viewer; radiology topics resolve to unavailable",
  },
  {
    name: "AI tutor",
    present: exists("backend/src/llm/describe.ts"),
    detail: "Topic descriptions and viva via Gemini when a key is set; no chat tutor",
  },
  {
    name: "Live tutor (handwritten board + voice)",
    present: exists("frontend/app/tutor/lesson/page.tsx") && exists("backend/src/routes/tutor.ts"),
    detail:
      "`/tutor/lesson`: scripted handwritten board, doubts and browser voice; `/tutor/classic` keeps notes, transcript and quiz",
  },
  {
    name: "Automated audits",
    present: true,
    detail:
      "`audit:coverage`, `audit:platform`, `audit:tracker`, `audit:anatomy`, `audit:pyq`, `audit:syllabus`",
  },
];

for (const f of FEATURES) {
  if (!f.present) warn(`feature not implemented: ${f.name}`);
}

// ── Subject matrix ───────────────────────────────────────────
const subjectRows = SUBJECTS.map((subject) => {
  const rows = readinessRows.filter((t) => t.subjectId === subject.id);
  const inv = inventoryBySubject.get(subject.id) ?? [];
  return {
    id: subject.id,
    name: subject.name,
    phase: subject.phase,
    kbTopics: rows.length,
    inventoryTopics: inv.length,
    withVisual: rows.filter((r) => r.viz.available).length,
    withVideo: rows.filter((r) => r.videos.length > 0).length,
    withPyq: rows.filter((r) => r.pyqs.length > 0).length,
    withNotes: rows.filter((r) => r.hasDerivedNotes).length,
    highYield: rows.filter((r) => r.highYield).length,
    pyqs: rows.reduce((n, r) => n + r.pyqs.length, 0),
  };
});

const totals = {
  subjects: SUBJECTS.length,
  topics: topics.length,
  inventoryTopics: inventoryRows.length,
  inventoryMatched: inventoryMatched.length,
  inventoryOnly: inventoryOnly.length,
  withVisual: readinessRows.filter((r) => r.viz.available).length,
  withVideo: readinessRows.filter((r) => r.videos.length > 0).length,
  withPyq: readinessRows.filter((r) => r.pyqs.length > 0).length,
  withoutAny: readinessRows.filter(
    (r) => !r.viz.available && r.videos.length === 0 && r.pyqs.length === 0
  ).length,
  withDerivedNotes: readinessRows.filter((r) => r.hasDerivedNotes).length,
  pyqs: PYQ_BANK.length,
  videos: VERIFIED_VIDEOS.length,
  clinicallyReviewed: 0,
};

// ── Docs ─────────────────────────────────────────────────────
const mdAudit = [
  "# Platform audit",
  "",
  "Generated by `node scripts/audit/platform-audit.mjs` — do not edit by hand.",
  "Nothing below is marked clinically reviewed; no reviewer has signed any content.",
  "",
  "## Study knowledge base",
  "",
  `- Subjects: **${totals.subjects}**`,
  `- Topics in the study KB: **${totals.topics}**`,
  `- Separate planning inventory used by /library: **${totals.inventoryTopics}** topics, ${totals.inventoryMatched} titles matching the study KB`,
  `- Topics with a verified visualization: **${totals.withVisual}**`,
  `- Topics with a mapped lecture: **${totals.withVideo}**`,
  `- Topics with an MCQ: **${totals.withPyq}**`,
  `- Topics with video, MCQ and visual: **${
    readinessRows.filter((r) => r.viz.available && r.videos.length > 0 && r.pyqs.length > 0).length
  }**`,
  `- Topics with none of the three: **${totals.withoutAny}**`,
  `- Curated study notes in the KB: **0** (only 3D summaries, structure notes and derived descriptions)`,
  `- PYQs in the bank: **${totals.pyqs}** across ${pyqBySubject.size} subjects`,
  `- Lectures mapped: **${totals.videos}**`,
  "",
  "## Subject matrix",
  "",
  "| Subject | Phase | KB topics | Inventory topics | Visual | Video | MCQ | Notes (derived) | PYQs |",
  "|---|---|---:|---:|---:|---:|---:|---:|---:|",
  ...subjectRows.map(
    (s) =>
      `| ${s.name} | ${s.phase} | ${s.kbTopics} | ${s.inventoryTopics} | ${s.withVisual} | ${s.withVideo} | ${s.withPyq} | ${s.withNotes} | ${s.pyqs} |`
  ),
  "",
  "## Feature matrix",
  "",
  "| Feature | Status | Detail |",
  "|---|---|---|",
  ...FEATURES.map(
    (f) => `| ${f.name} | ${f.present ? "present" : "**missing**"} | ${f.detail} |`
  ),
  "",
  "## Structural errors found",
  "",
  ...(errors.length ? errors.map((e) => `- ${e}`) : ["- none"]),
  "",
  "## Audit warnings",
  "",
  ...(warnings.length ? warnings.map((w) => `- ${w}`) : ["- none"]),
  "",
  "## Honest status vocabulary",
  "",
  "- **not-started** — topic shell only.",
  "- **partial** — has a video, MCQ and/or visual, but no curated notes and no clinical review.",
  "- **complete** — never used: curated notes + visual + video + MCQs + clinical review are all required.",
  "",
  "Every topic is reported in `docs/TOPIC_READINESS.md`.",
  "",
].join("\n");

const mdReadiness = [
  "# Topic readiness",
  "",
  "Generated by `node scripts/audit/platform-audit.mjs` — do not edit by hand.",
  "Status is derived from what exists, not from intent. No topic is complete.",
  "",
  "| Topic ID | Subject | HY | Visual | Video | MCQ | Notes | Status |",
  "|---|---|---:|---|---:|---:|---|---|",
  ...readinessRows.map(
    (r) =>
      `| \`${r.id}\` | ${r.subjectName} | ${r.highYield ? "yes" : "—"} | ${
        r.viz.available ? r.viz.rendererId : "**unavailable**"
      } | ${r.videos.length} | ${r.pyqs.length} | ${
        r.hasDerivedNotes ? "derived" : "**none**"
      } | ${r.status} |`
  ),
  "",
  `- Topics: **${readinessRows.length}**`,
  `- Partial: **${readinessRows.filter((r) => r.status === "partial").length}**`,
  `- Not started: **${readinessRows.filter((r) => r.status === "not-started").length}**`,
  `- Complete: **0**`,
  "",
].join("\n");

fs.writeFileSync(path.join(DOCS, "PLATFORM_AUDIT.md"), mdAudit);
fs.writeFileSync(path.join(DOCS, "TOPIC_READINESS.md"), mdReadiness);

// ── Report ───────────────────────────────────────────────────
console.log("=== platform audit ===");
console.log(
  `subjects=${totals.subjects} topics=${totals.topics} inventoryTopics=${totals.inventoryTopics} inventoryTitleMatches=${totals.inventoryMatched}`
);
console.log(
  `visual=${totals.withVisual} video=${totals.withVideo} mcq=${totals.withPyq} noResources=${totals.withoutAny}`
);
console.log(`pyqs=${totals.pyqs} videos=${totals.videos} curatedNotes=0 clinicallyReviewed=0`);
console.log(`featuresMissing=${FEATURES.filter((f) => !f.present).length}/${FEATURES.length}`);
console.log(`\n=== errors (${errors.length}) ===`);
for (const e of errors) console.log("  ERROR " + e);
console.log(`\n=== warnings (${warnings.length}) ===`);
for (const w of warnings) console.log("  WARN  " + w);
console.log("\nwrote docs/PLATFORM_AUDIT.md and docs/TOPIC_READINESS.md");
process.exit(errors.length ? 1 : 0);
