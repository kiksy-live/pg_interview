// ============================================================
// Live Tutor lesson schema tests
//
// The hardcoded reference lesson must pass the schema, and the validator must
// reject the mistakes a model actually makes: an over-long sentence, an
// unknown action, a step with no actions and a lesson with no steps.
// ============================================================

import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { buildSync } from "esbuild";

const ROOT = path.join(import.meta.dirname, "..", "..");
const FRONTEND = path.join(ROOT, "frontend");

let schema;
let lesson;
let bundleDir;

before(async () => {
  bundleDir = mkdtempSync(path.join(tmpdir(), "pg-live-"));
  const files = [
    ["schema", path.join(FRONTEND, "lib", "live", "schema.ts")],
    ["lesson", path.join(FRONTEND, "components", "live", "alcoholLesson.ts")],
  ];
  for (const [name, entry] of files) {
    buildSync({
      entryPoints: [entry],
      outfile: path.join(bundleDir, `${name}.mjs`),
      bundle: true,
      format: "esm",
      platform: "node",
      target: "node20",
      logLevel: "silent",
    });
  }
  schema = await import(pathToFileURL(path.join(bundleDir, "schema.mjs")).href);
  lesson = await import(pathToFileURL(path.join(bundleDir, "lesson.mjs")).href);
});

after(() => {
  if (bundleDir) rmSync(bundleDir, { recursive: true, force: true });
});

describe("lesson schema", () => {
  it("accepts the hardcoded reference lesson", () => {
    const result = schema.parseLesson(lesson.ALCOHOL_LESSON);
    assert.equal(result.ok, true, result.ok ? "" : result.issues.join("; "));
    assert.ok(result.lesson.steps.length >= 4);
  });

  it("rejects narration longer than 20 words", () => {
    const long = {
      ...lesson.ALCOHOL_LESSON,
      steps: [
        {
          ...lesson.ALCOHOL_LESSON.steps[0],
          narration: Array.from({ length: 24 }, () => "word").join(" "),
        },
      ],
    };
    const result = schema.parseLesson(long);
    assert.equal(result.ok, false);
    assert.match(result.issues.join(" "), /20 words/);
  });

  it("rejects an unknown action type", () => {
    const bad = {
      ...lesson.ALCOHOL_LESSON,
      steps: [{ ...lesson.ALCOHOL_LESSON.steps[0], actions: [{ type: "magic", x: 1 }] }],
    };
    const result = schema.parseLesson(bad);
    assert.equal(result.ok, false);
  });

  it("rejects a step with no actions and a lesson with no steps", () => {
    const emptyActions = {
      ...lesson.ALCOHOL_LESSON,
      steps: [{ ...lesson.ALCOHOL_LESSON.steps[0], actions: [] }],
    };
    assert.equal(schema.parseLesson(emptyActions).ok, false);
    assert.equal(schema.parseLesson({ ...lesson.ALCOHOL_LESSON, steps: [] }).ok, false);
  });

  it("retries once with the validator messages", async () => {
    let calls = 0;
    const result = await schema.parseLessonWithRetry(async (issues) => {
      calls += 1;
      return calls === 1 ? { title: "x" } : lesson.ALCOHOL_LESSON;
    });
    assert.equal(calls, 2);
    assert.equal(result.ok, true);
  });
});
