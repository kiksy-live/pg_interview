// ============================================================
// PYQ source: database mapping + fallback
//
// The repository loads @prisma/client lazily, so these tests bundle
// src/data/pyqSource.ts with esbuild externalising Prisma and inject the rows.
// That exercises the code that serves real database rows without requiring a
// live Postgres, and proves the bank fallback for empty/failed/unconfigured.
// ============================================================

import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { buildSync } from "esbuild";

let source;
let bundleDir;
const originalDatabaseUrl = process.env.DATABASE_URL;

before(async () => {
  bundleDir = mkdtempSync(path.join(tmpdir(), "pg-pyq-source-"));
  const outfile = path.join(bundleDir, "pyqSource.mjs");
  buildSync({
    entryPoints: [
      path.join(import.meta.dirname, "..", "src", "data", "pyqSource.ts"),
    ],
    bundle: true,
    format: "esm",
    platform: "node",
    target: "node20",
    external: ["@prisma/client"],
    outfile,
    logLevel: "silent",
  });
  source = await import(pathToFileURL(outfile).href);
});

after(() => {
  if (bundleDir) rmSync(bundleDir, { recursive: true, force: true });
  if (originalDatabaseUrl === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = originalDatabaseUrl;
});

beforeEach(() => {
  delete process.env.DATABASE_URL;
});

const BASE_ROW = {
  id: "db-1",
  topicId: "anatomy-skull",
  subjectId: "anatomy",
  year: 2024,
  exam: "NEET PG",
  question: "Which nerve exits the hypoglossal canal?",
  options: [
    { id: "A", text: "CN IX" },
    { id: "B", text: "CN XII" },
  ],
  correctOptionId: "B",
  correctExplanation: "CN XII exits through the hypoglossal canal.",
  distractorReasons: { A: "CN IX uses the jugular foramen.", B: 42 },
  difficulty: "easy",
  tags: ["skull", 7],
  provenanceCategory: "official",
  provenanceSourceLabel: "NBEMS NEET-PG 2024 paper, Q.42",
  provenanceSourceUrl: "https://example.org/neetpg-2024.pdf",
  provenanceVerified: true,
  provenanceConfidence: "high",
};

describe("row mapping", () => {
  it("rebuilds the nested provenance from the stored columns", () => {
    const question = source.rowToQuestion(BASE_ROW);
    assert.deepEqual(question.provenance, {
      category: "official",
      source: {
        label: "NBEMS NEET-PG 2024 paper, Q.42",
        url: "https://example.org/neetpg-2024.pdf",
      },
      verified: true,
      confidence: "high",
    });
    assert.equal(question.id, "db-1");
    assert.equal(question.exam, "NEET PG");
    // Non-string tags and distractor reasons are dropped, not served.
    assert.deepEqual(question.tags, ["skull"]);
    assert.deepEqual(question.distractorReasons, { A: "CN IX uses the jugular foramen." });
  });

  it("keeps a stored row without a source unconfirmed", () => {
    const question = source.rowToQuestion({
      ...BASE_ROW,
      provenanceCategory: "unverified",
      provenanceSourceLabel: null,
      provenanceSourceUrl: null,
      provenanceVerified: false,
      provenanceConfidence: "low",
    });
    assert.equal(question.provenance.source, null);
    assert.equal(question.provenance.verified, false);
    assert.equal(question.provenance.category, "unverified");
  });

  it("downgrades a verified row that has no recorded source", () => {
    const question = source.rowToQuestion({
      ...BASE_ROW,
      provenanceSourceLabel: null,
      provenanceSourceUrl: null,
    });
    assert.equal(question.provenance.verified, false);
    assert.equal(question.provenance.category, "unverified");
    assert.equal(question.provenance.source, null);
  });

  it("falls back to safe provenance values it cannot recognise", () => {
    const question = source.rowToQuestion({
      ...BASE_ROW,
      provenanceCategory: "made-up",
      provenanceConfidence: "certain",
      difficulty: "extreme",
    });
    assert.equal(question.provenance.category, "unverified");
    assert.equal(question.provenance.confidence, "low");
    assert.equal(question.difficulty, "medium");
  });

  it("skips structurally unusable rows and reports how many", () => {
    const rows = [
      BASE_ROW,
      { ...BASE_ROW, id: "db-2", exam: "MCI" },
      { ...BASE_ROW, id: "db-3", options: "not-json" },
      { ...BASE_ROW, id: "db-4", correctOptionId: "Z" },
      { ...BASE_ROW, id: "db-5", year: 0 },
      { ...BASE_ROW, id: "db-6", question: "  " },
    ];
    const { questions, skipped } = source.mapPyqRows(rows);
    assert.deepEqual(questions.map((q) => q.id), ["db-1"]);
    assert.equal(skipped, 5);
  });
});

describe("source selection", () => {
  it("serves database rows when configured and non-empty", async () => {
    process.env.DATABASE_URL = "postgresql://stub";
    const result = await source.loadPyqSource({
      fetchRows: async () => [BASE_ROW],
    });
    assert.equal(result.source, "database");
    assert.deepEqual(result.questions.map((q) => q.id), ["db-1"]);
    assert.equal(Object.hasOwn(result, "skipped"), false);
  });

  it("falls back to the bank when the table is empty", async () => {
    process.env.DATABASE_URL = "postgresql://stub";
    const result = await source.loadPyqSource({ fetchRows: async () => [] });
    assert.equal(result.source, "bank");
    assert.ok(result.questions.length > 0);
    assert.notEqual(result.questions[0].id, "db-1");
  });

  it("falls back to the bank when the database throws", async () => {
    process.env.DATABASE_URL = "postgresql://stub";
    const result = await source.loadPyqSource({
      fetchRows: async () => {
        throw Object.assign(new Error("connect ECONNREFUSED"), { code: "P1001" });
      },
    });
    assert.equal(result.source, "bank");
    assert.ok(result.questions.length > 0);
  });

  it("does not touch the database when it is not configured", async () => {
    let asked = false;
    const result = await source.loadPyqSource({
      fetchRows: async () => {
        asked = true;
        return [BASE_ROW];
      },
    });
    assert.equal(asked, false);
    assert.equal(result.source, "bank");
  });
});
