// ============================================================
// Exam patterns, eligibility gate and scoring
//
// Bundles shared/data/kb/examPatterns.ts with esbuild so the numbers the mock
// screen claims are asserted against the real module, including the current
// bank's honest eligibility (0 verified PYQs).
// ============================================================

import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { buildSync } from "esbuild";

let exam;
let bundleDir;

before(async () => {
  bundleDir = mkdtempSync(path.join(tmpdir(), "pg-exam-patterns-"));
  const outfile = path.join(bundleDir, "examPatterns.mjs");
  buildSync({
    entryPoints: [
      path.join(import.meta.dirname, "..", "shared", "data", "kb", "examPatterns.ts"),
    ],
    bundle: true,
    format: "esm",
    platform: "node",
    target: "node20",
    outfile,
    logLevel: "silent",
  });
  exam = await import(pathToFileURL(outfile).href);
});

after(() => {
  if (bundleDir) rmSync(bundleDir, { recursive: true, force: true });
});

const question = (id, overrides = {}) => ({
  id,
  subjectId: "anatomy",
  topicId: "anatomy-skull",
  year: 2024,
  exam: "NEET PG",
  question: `Question ${id}?`,
  options: [
    { id: "A", text: "alpha" },
    { id: "B", text: "beta" },
  ],
  correctOptionId: "A",
  correctExplanation: "A long enough explanation for quality validation.",
  distractorReasons: {},
  provenance: { category: "unverified", source: null, verified: false, confidence: "low" },
  ...overrides,
});

describe("NEET-PG reference pattern", () => {
  it("has the configured questions, sections, duration and marks", () => {
    const pattern = exam.NEET_PG_2026;
    assert.equal(pattern.totalQuestions, 180);
    assert.equal(pattern.durationMinutes, 210);
    assert.equal(pattern.maxMarks, 720);
    assert.deepEqual(pattern.marks, { correct: 4, incorrect: -1, unanswered: 0 });
    assert.equal(pattern.sections.length, 5);
    for (const section of pattern.sections) {
      assert.equal(section.questionCount, 36);
      assert.equal(section.minutes, 42);
    }
    assert.deepEqual(exam.patternProblems(pattern), []);
  });

  it("is labelled a reference, not a verified bulletin", () => {
    const pattern = exam.NEET_PG_2026;
    assert.equal(pattern.reference.verifiedAgainstBulletin, false);
    assert.match(pattern.reference.basis, /Not yet checked/);
  });
});

describe("INI-CET reference pattern", () => {
  it("has the configured questions, sections, duration and marks", () => {
    const pattern = exam.INI_CET_JAN_2027;
    assert.equal(pattern.totalQuestions, 200);
    assert.equal(pattern.durationMinutes, 180);
    assert.equal(pattern.maxMarks, 200);
    assert.deepEqual(pattern.marks, { correct: 1, incorrect: -1 / 3, unanswered: 0 });
    assert.equal(pattern.sections.length, 4);
    for (const section of pattern.sections) {
      assert.equal(section.questionCount, 50);
      assert.equal(section.minutes, 45);
    }
    assert.deepEqual(exam.patternProblems(pattern), []);
  });
});

describe("eligibility against the current bank", () => {
  it("has zero verified PYQs, so a PYQ-only paper cannot start", () => {
    const availability = exam.modeAvailability("pyq-only", exam.NEET_PG_2026);
    assert.equal(availability.available, 0);
    assert.equal(availability.required, 180);
    assert.equal(availability.shortage, 180);
    assert.equal(availability.canStart, false);
    assert.match(availability.note, /180 more verified PYQ questions needed/);
  });

  it("reports the INI-CET PYQ-only shortage as 200", () => {
    const availability = exam.modeAvailability("pyq-only", exam.INI_CET_JAN_2027);
    assert.equal(availability.available, 0);
    assert.equal(availability.shortage, 200);
    assert.equal(availability.canStart, false);
  });

  it("reports the mixed shortfall without pretending the bank is verified", () => {
    const neet = exam.modeAvailability("mixed", exam.NEET_PG_2026);
    const ini = exam.modeAvailability("mixed", exam.INI_CET_JAN_2027);
    assert.equal(neet.available, 29);
    assert.equal(neet.shortage, 151);
    assert.equal(neet.canStart, false);
    assert.equal(ini.available, 29);
    assert.equal(ini.shortage, 171);
    assert.equal(ini.canStart, false);
    assert.equal(neet.counts.verifiedPyq, 0);
    assert.equal(neet.counts.practice, 29);
    assert.equal(neet.counts.byCategory.unverified, 29);
  });

  it("keeps all 29 questions in practice mode", () => {
    const availability = exam.modeAvailability("practice", exam.NEET_PG_2026);
    assert.equal(availability.required, null);
    assert.equal(availability.available, 29);
    assert.equal(availability.canStart, true);
    assert.equal(exam.eligibleQuestions("practice").length, 29);
  });

  it("never lets duplicates inflate the eligible count", () => {
    const bank = exam.eligibleQuestions("practice");
    const doubled = [...bank, ...bank.map((q) => ({ ...q, id: `${q.id}-copy` }))];
    assert.equal(doubled.length, bank.length * 2);
    assert.equal(exam.eligibleQuestions("practice", doubled).length, bank.length);
  });

  it("rejects questions that fail basic quality checks", () => {
    const base = question("q1");
    assert.equal(exam.passesQualityCheck(base), true);
    assert.equal(
      exam.passesQualityCheck({ ...base, correctExplanation: "Too short." }),
      false
    );
    assert.equal(exam.passesQualityCheck({ ...base, options: [] }), false);
    assert.equal(exam.passesQualityCheck({ ...base, question: "   " }), false);
    assert.equal(
      exam.passesQualityCheck({ ...base, correctOptionId: "D" }),
      false
    );
  });

  it("counts a verified source question as a PYQ only when verified", () => {
    const verified = question("q-verified", {
      provenance: {
        category: "official",
        source: { label: "paper" },
        verified: true,
        confidence: "high",
      },
    });
    const unverifiedSource = question("q-unverified", {
      provenance: {
        category: "official",
        source: null,
        verified: false,
        confidence: "low",
      },
    });
    assert.equal(exam.eligibleQuestions("pyq-only", [verified, unverifiedSource]).length, 1);
    assert.equal(exam.eligibleQuestions("practice", [verified, unverifiedSource]).length, 1);
  });
});

describe("scoring", () => {
  it("applies NEET-PG +4 / -1", () => {
    const score = exam.scoreAttempt(
      exam.NEET_PG_2026.marks,
      exam.NEET_PG_2026.maxMarks,
      { correct: 90, incorrect: 10, unanswered: 80 }
    );
    assert.equal(score.score, 350);
    assert.equal(score.attempted, 100);
    assert.equal(score.accuracy, 90);
    assert.equal(score.percentage, 48.6);
    assert.equal(score.maxMarks, 720);
  });

  it("applies INI-CET +1 / -1/3 with fractional precision", () => {
    const score = exam.scoreAttempt(
      exam.INI_CET_JAN_2027.marks,
      exam.INI_CET_JAN_2027.maxMarks,
      { correct: 100, incorrect: 30, unanswered: 70 }
    );
    assert.equal(score.score, 90);
    assert.equal(score.maxMarks, 200);
    assert.equal(score.accuracy, 76.9);
    assert.equal(score.percentage, 45);

    const fractional = exam.scoreAttempt(
      exam.INI_CET_JAN_2027.marks,
      exam.INI_CET_JAN_2027.maxMarks,
      { correct: 1, incorrect: 1, unanswered: 0 }
    );
    assert.equal(fractional.score, 0.67);
  });

  it("scores a paper from its answers and counts unanswered", () => {
    const questions = [question("a"), question("b"), question("c")];
    const score = exam.scoreQuestions(
      exam.NEET_PG_2026.marks,
      12,
      questions,
      { a: "A", b: "B" }
    );
    assert.equal(score.correct, 1);
    assert.equal(score.incorrect, 1);
    assert.equal(score.unanswered, 1);
    assert.equal(score.score, 3);
  });
});
