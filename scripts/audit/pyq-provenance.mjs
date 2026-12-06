#!/usr/bin/env node
/**
 * PYQ provenance audit.
 *
 * Reads both copies of the question bank as text (no build step needed) and
 * reports how many questions can honestly be called previous-year questions.
 *
 * It fails, rather than warns, when:
 *   - a question has no provenance record at all;
 *   - a question is marked verified without a recorded source;
 *   - a question claims a PYQ category without verification.
 *
 *   node scripts/audit/pyq-provenance.mjs
 *
 * Exit codes: 0 = bank is internally honest, 1 = a rule is broken.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const FILES = {
  frontend: join(ROOT, "frontend", "shared", "data", "kb", "pyqs.ts"),
  backend: join(ROOT, "backend", "shared", "data", "kb", "pyqs.ts"),
};

const PYQ_CATEGORIES = new Set([
  "official",
  "verified-source",
  "recalled",
  "reconstructed",
  "pyq-inspired",
  "ai-practice",
  "unverified",
]);

/** Split the bank into per-question source blocks. */
function parseBank(rawSource) {
  // Normalise CRLF so the entry split below works on every checkout.
  const source = rawSource.replace(/\r\n/g, "\n");
  const bankStart = source.indexOf("PYQ_BANK");
  const body = source.slice(bankStart);
  // Entries start at a two-space `{` followed by an id line.
  const chunks = body.split(/\n {2}\{\n/).slice(1);
  return chunks
    .map((chunk) => {
      const id = chunk.match(/id:\s*"([^"]+)"/)?.[1] ?? "(no id)";
      const subjectId = chunk.match(/subjectId:\s*"([^"]+)"/)?.[1] ?? null;
      const topicId = chunk.match(/topicId:\s*"([^"]+)"/)?.[1] ?? null;
      const year = chunk.match(/year:\s*(\d{4})/)?.[1] ?? null;
      const exam = chunk.match(/exam:\s*"([^"]+)"/)?.[1] ?? null;
      const category = chunk.match(/category:\s*"([^"]+)"/)?.[1] ?? null;
      const verified = chunk.match(/verified:\s*(true|false)/)?.[1] === "true";
      const hasSourceObject = /source:\s*\{/.test(chunk);
      const sourceNull = /source:\s*null/.test(chunk);
      const confidence = chunk.match(/confidence:\s*"(high|medium|low)"/)?.[1] ?? null;
      return {
        id,
        subjectId,
        topicId,
        year,
        exam,
        category,
        verified,
        source: sourceNull ? null : hasSourceObject ? "recorded" : "missing",
        confidence,
      };
    })
    .filter((question) => question.subjectId !== null);
}

const problems = [];
const banks = {};

for (const [side, path] of Object.entries(FILES)) {
  const questions = parseBank(readFileSync(path, "utf8"));
  banks[side] = questions;

  for (const question of questions) {
    if (!question.category) {
      problems.push(`${side}/${question.id}: no provenance record`);
      continue;
    }
    if (!PYQ_CATEGORIES.has(question.category)) {
      problems.push(`${side}/${question.id}: unknown category "${question.category}"`);
    }
    if (question.verified && question.source !== "recorded") {
      problems.push(`${side}/${question.id}: marked verified with no recorded source`);
    }
    if (
      (question.category === "official" || question.category === "verified-source") &&
      !question.verified
    ) {
      problems.push(
        `${side}/${question.id}: labelled "${question.category}" but not verified`
      );
    }
  }
}

const frontendIds = banks.frontend.map((question) => question.id).sort();
const backendIds = banks.backend.map((question) => question.id).sort();
if (frontendIds.join(",") !== backendIds.join(",")) {
  problems.push("frontend and backend copies disagree on which questions exist");
}

const questions = banks.frontend;

// A parser that finds nothing would otherwise "pass" while auditing nothing.
if (questions.length === 0) {
  problems.push("parsed 0 questions from the bank; the audit cannot be trusted");
}
const byCategory = new Map();
const bySubject = new Map();
const byExam = new Map();
const byYear = new Map();
const topics = new Set();
let verifiedPyq = 0;

for (const question of questions) {
  byCategory.set(
    question.category,
    (byCategory.get(question.category) ?? 0) + 1
  );
  bySubject.set(question.subjectId, (bySubject.get(question.subjectId) ?? 0) + 1);
  byExam.set(question.exam, (byExam.get(question.exam) ?? 0) + 1);
  byYear.set(question.year, (byYear.get(question.year) ?? 0) + 1);
  topics.add(question.topicId);
  const isPyqCategory =
    question.category === "official" || question.category === "verified-source";
  if (isPyqCategory && question.verified && question.source === "recorded") {
    verifiedPyq += 1;
  }
}

const sortDesc = (map) =>
  [...map.entries()].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])));

console.log("PYQ PROVENANCE AUDIT");
console.log(`  questions:            ${questions.length}`);
console.log(`  verified PYQ:         ${verifiedPyq}`);
console.log(`  distinct topics:      ${topics.size}`);
console.log(`  subjects covered:     ${bySubject.size}/19`);
console.log("\nBy category");
for (const [category, count] of sortDesc(byCategory)) {
  console.log(`  ${String(category).padEnd(16)} ${count}`);
}
console.log("\nBy subject");
for (const [subject, count] of sortDesc(bySubject)) {
  console.log(`  ${String(subject).padEnd(20)} ${count}`);
}
console.log("\nBy exam");
for (const [exam, count] of sortDesc(byExam)) {
  console.log(`  ${String(exam).padEnd(20)} ${count}`);
}
console.log("\nBy claimed year");
for (const [year, count] of sortDesc(byYear)) {
  console.log(`  ${String(year).padEnd(20)} ${count}`);
}

// ── Trend evidence ─────────────────────────────────────────
// shared/data/kb/pyqTrends.ts counts a question only when isVerifiedPyq()
// passes, so trend and high-yield numbers cannot exceed this count.
const evidenceYearsByTopic = new Map();
for (const question of questions) {
  const isPyqCategory =
    question.category === "official" || question.category === "verified-source";
  if (!(isPyqCategory && question.verified && question.source === "recorded")) {
    continue;
  }
  const years = evidenceYearsByTopic.get(question.topicId) ?? new Set();
  if (question.year) years.add(question.year);
  evidenceYearsByTopic.set(question.topicId, years);
}
const repeatedTopics = [...evidenceYearsByTopic.values()].filter(
  (years) => years.size >= 2
);
const veryHighTopics = [...evidenceYearsByTopic.values()].filter(
  (years) => years.size >= 3
);
console.log("\nTrend evidence");
console.log(`  evidence-eligible:    ${verifiedPyq} of ${questions.length}`);
console.log(`  topics with evidence: ${evidenceYearsByTopic.size} of ${topics.size}`);
console.log(`  repeated (>=2 yrs):   ${repeatedTopics.length}`);
console.log(`  very high (>=3 yrs):  ${veryHighTopics.length}`);
if (verifiedPyq === 0) {
  console.log(
    "  => no trend or high-yield claim is supported; the report must say so."
  );
}

if (problems.length > 0) {
  console.error(`\nFAILED: ${problems.length} provenance problem(s)`);
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}

console.log("\nOK: every question declares where it came from.");
