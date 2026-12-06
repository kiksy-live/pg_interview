// ============================================================
// Trend / high-yield ranking rules — fixture tests
//
// The production bank currently has no verified sourced question, so the happy
// path (repetition across years, priority tiers) cannot be observed through the
// HTTP API. This bundles shared/data/kb/pyqTrends.ts with esbuild and runs the
// ranking rules against synthetic fixtures, so the logic that will rank real
// PYQs is actually exercised. Fixtures are test data, not bank content.
// ============================================================

import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { buildSync } from "esbuild";

let trends;
let bundleDir;

before(async () => {
  bundleDir = mkdtempSync(path.join(tmpdir(), "pg-pyq-trends-"));
  const outfile = path.join(bundleDir, "pyqTrends.mjs");
  buildSync({
    entryPoints: [
      path.join(
        import.meta.dirname,
        "..",
        "shared",
        "data",
        "kb",
        "pyqTrends.ts"
      ),
    ],
    bundle: true,
    format: "esm",
    platform: "node",
    target: "node20",
    outfile,
    logLevel: "silent",
  });
  trends = await import(pathToFileURL(outfile).href);
});

after(() => {
  if (bundleDir) rmSync(bundleDir, { recursive: true, force: true });
});

const SUBJECTS = [
  {
    id: "anatomy",
    name: "Anatomy",
    phase: "pre-clinical",
    color: "",
    topics: [
      { id: "anatomy-a", title: "Topic A", highYield: false },
      { id: "anatomy-b", title: "Topic B", highYield: false },
      { id: "anatomy-empty", title: "Topic Empty", highYield: false },
    ],
  },
];

function question({
  id,
  topicId,
  year,
  exam = "NEET PG",
  category = "official",
  verified = true,
  source = { label: "Official paper" },
}) {
  return {
    id,
    subjectId: "anatomy",
    topicId,
    year,
    exam,
    question: "fixture",
    options: [],
    correctOptionId: "A",
    correctExplanation: "",
    distractorReasons: {},
    provenance: { category, source, verified, confidence: "high" },
  };
}

describe("trend evidence", () => {
  it("ranks nothing when no question has a recorded source", () => {
    const report = trends.buildTrendReport(
      [
        question({ id: "q1", topicId: "anatomy-a", year: 2024, category: "unverified", verified: false, source: null }),
        question({ id: "q2", topicId: "anatomy-a", year: 2023, category: "unverified", verified: false, source: null }),
      ],
      SUBJECTS
    );

    assert.equal(report.eligibleQuestions, 0);
    assert.equal(report.insufficientEvidence, true);
    assert.equal(report.excluded.noSource, 2);
    assert.equal(report.highYield.ranked.length, 0);
    assert.equal(report.highYield.unranked.length, 0);
    const topic = report.topics.find((t) => t.topicId === "anatomy-a");
    assert.equal(topic.state, "no-verified-source");
    assert.match(topic.note, /none has a verified source/);
    assert.match(report.headline, /no repetition trend or high-yield priority/);
  });

  it("excludes questions that are verified but not a PYQ category", () => {
    const report = trends.buildTrendReport(
      [
        question({ id: "q1", topicId: "anatomy-a", year: 2024, category: "recalled" }),
        question({ id: "q2", topicId: "anatomy-b", year: 2023, category: "pyq-inspired" }),
      ],
      SUBJECTS
    );

    assert.equal(report.excluded.notPyqCategory, 2);
    assert.equal(report.eligibleQuestions, 0);
    assert.equal(report.highYield.ranked.length, 0);
  });

  it("excludes sourced questions that were never verified", () => {
    const report = trends.buildTrendReport(
      [question({ id: "q1", topicId: "anatomy-a", year: 2024, verified: false })],
      SUBJECTS
    );

    assert.equal(report.excluded.notVerified, 1);
    assert.equal(report.eligibleQuestions, 0);
  });

  it("names a topic repeated at two years and places it in the high tier", () => {
    const report = trends.buildTrendReport(
      [
        question({ id: "q1", topicId: "anatomy-a", year: 2024 }),
        question({ id: "q2", topicId: "anatomy-a", year: 2022 }),
      ],
      SUBJECTS
    );

    assert.equal(report.eligibleQuestions, 2);
    assert.equal(report.insufficientEvidence, false);
    const topic = report.topics.find((t) => t.topicId === "anatomy-a");
    assert.equal(topic.state, "repeated");
    assert.deepEqual(topic.years, [2024, 2022]);
    assert.equal(report.highYield.ranked.length, 1);
    assert.equal(report.highYield.ranked[0].tier, "high");
    assert.equal(report.highYield.ranked[0].priority, 2);
    assert.match(report.highYield.ranked[0].reasons[0], /2 examination years/);
  });

  it("gives the top tier at three distinct years, newest year first", () => {
    const report = trends.buildTrendReport(
      [
        question({ id: "q1", topicId: "anatomy-a", year: 2022 }),
        question({ id: "q2", topicId: "anatomy-a", year: 2024, exam: "INI-CET" }),
        question({ id: "q3", topicId: "anatomy-a", year: 2023 }),
      ],
      SUBJECTS
    );

    const topic = report.topics.find((t) => t.topicId === "anatomy-a");
    assert.deepEqual(topic.years, [2024, 2023, 2022]);
    assert.deepEqual(topic.exams, ["INI-CET", "NEET PG"]);
    assert.equal(report.highYield.ranked[0].tier, "very-high");
    assert.equal(report.highYield.ranked[0].priority, 1);
    assert.match(report.highYield.ranked[0].reasons[0], /3 different examination years/);
  });

  it("does not rank a single-year topic and says why", () => {
    const report = trends.buildTrendReport(
      [question({ id: "q1", topicId: "anatomy-a", year: 2024 })],
      SUBJECTS
    );

    const topic = report.topics.find((t) => t.topicId === "anatomy-a");
    assert.equal(topic.state, "single-year");
    assert.match(topic.note, /cannot show repetition/);
    assert.equal(report.highYield.ranked.length, 0);
    assert.equal(report.highYield.unranked.length, 1);
    assert.equal(report.highYield.unranked[0].priority, null);
    assert.match(report.highYield.unranked[0].reasons[0], /repetition cannot be inferred/);
  });

  it("reports syllabus topics that hold no question", () => {
    const report = trends.buildTrendReport([], SUBJECTS);
    const empty = report.topics.find((t) => t.topicId === "anatomy-empty");
    assert.equal(empty.state, "no-questions");
    assert.equal(empty.bankQuestions, 0);
    assert.match(empty.note, /nothing to measure/);
  });

  it("flags bank questions whose topic the syllabus does not define", () => {
    const report = trends.buildTrendReport(
      [question({ id: "q1", topicId: "anatomy-nope", year: 2024 })],
      SUBJECTS
    );
    assert.deepEqual(report.unmappedTopicIds, ["anatomy-nope"]);
  });

  it("accounts for every question exactly once", () => {
    const bank = [
      question({ id: "q1", topicId: "anatomy-a", year: 2024 }),
      question({ id: "q2", topicId: "anatomy-a", year: 2023, verified: false }),
      question({ id: "q3", topicId: "anatomy-b", year: 2022, category: "unverified", verified: false, source: null }),
      question({ id: "q4", topicId: "anatomy-b", year: 2021, category: "recalled" }),
    ];
    const report = trends.buildTrendReport(bank, SUBJECTS);
    const buckets = Object.values(report.excluded).reduce((a, b) => a + b, 0);
    assert.equal(buckets + report.eligibleQuestions, bank.length);
  });

  it("never prints a guaranteed-question claim", () => {
    const report = trends.buildTrendReport(
      [
        question({ id: "q1", topicId: "anatomy-a", year: 2024 }),
        question({ id: "q2", topicId: "anatomy-a", year: 2023 }),
        question({ id: "q3", topicId: "anatomy-a", year: 2022 }),
      ],
      SUBJECTS
    );
    const text = JSON.stringify(report);
    const refused = [
      "100% expected",
      "guaranteed question",
      "will be asked",
      "sure-shot",
    ];
    for (const claim of refused) {
      assert.equal(text.toLowerCase().includes(claim.toLowerCase()), false, claim);
    }
    assert.match(report.highYield.caveat, /does not predict/);
  });
});
