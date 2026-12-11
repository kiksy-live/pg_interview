// ============================================================
// Stroke-font coverage tests
//
// The board must never show a stand-in letter: a character with no glyph is
// drawn as a visible placeholder and logged, not swapped for a similar glyph.
// This test walks every string the app can put on the board — the reference
// lesson and every knowledge-base lesson in every style — and fails when one
// character has no stroke data.
// ============================================================

import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { buildSync } from "esbuild";

const ROOT = path.join(import.meta.dirname, "..", "..");
const FRONTEND = path.join(ROOT, "frontend");
const toPosix = (value) => value.split(path.sep).join("/");

let bundleDir;
let glyphs;
let pen;
let sample;

function bundle(entryCode, name) {
  const entry = path.join(bundleDir, `${name}.entry.ts`);
  const outfile = path.join(bundleDir, `${name}.mjs`);
  writeFileSync(entry, entryCode);
  buildSync({
    entryPoints: [entry],
    outfile,
    bundle: true,
    format: "esm",
    platform: "node",
    target: "node20",
    logLevel: "silent",
    absWorkingDir: FRONTEND,
    tsconfig: path.join(FRONTEND, "tsconfig.json"),
  });
  return import(pathToFileURL(outfile).href);
}

before(async () => {
  bundleDir = mkdtempSync(path.join(tmpdir(), "pg-glyphs-"));

  glyphs = await bundle(
    `export * from ${JSON.stringify(toPosix(path.join(FRONTEND, "lib/handwriting/glyphs.ts")))};`,
    "glyphs"
  );

  pen = await bundle(
    `export * from ${JSON.stringify(toPosix(path.join(FRONTEND, "lib/pen/ink.ts")))};`,
    "ink"
  );

  sample = await bundle(
    [
      `export { ALCOHOL_LESSON } from ${JSON.stringify(
        toPosix(path.join(FRONTEND, "components/live/alcoholLesson.ts"))
      )};`,
      `export { planToLesson } from ${JSON.stringify(
        toPosix(path.join(FRONTEND, "lib/live/fromPlan.ts"))
      )};`,
      `export { buildLessonPlan } from ${JSON.stringify(
        toPosix(path.join(FRONTEND, "lib/tutor/plan.ts"))
      )};`,
      `export { SUBJECTS } from "@pg/shared/data/kb/subjects";`,
      `export { TEACHING_STYLES } from "@/lib/tutor/types";`,
    ].join("\n"),
    "sample"
  );
});

after(() => {
  if (bundleDir) rmSync(bundleDir, { recursive: true, force: true });
});

/** Every string that a lesson can write on the board. */
function lessonTexts(lesson) {
  const out = [lesson.title, lesson.subject];
  for (const step of lesson.steps) {
    out.push(step.concept_title);
    for (const action of step.actions) {
      if ("text" in action && typeof action.text === "string") out.push(action.text);
    }
  }
  return out;
}

function collectStrings() {
  const texts = lessonTexts(sample.ALCOHOL_LESSON);
  const plans = [];

  for (const subject of sample.SUBJECTS) {
    for (const topic of subject.topics) {
      for (const style of sample.TEACHING_STYLES) {
        const plan = sample.buildLessonPlan({
          sessionId: "coverage",
          topicId: topic.id,
          language: "en",
          style: style.id,
        });
        if (plan) plans.push(sample.planToLesson(plan));
      }
    }
  }

  for (const lesson of plans) texts.push(...lessonTexts(lesson));
  return { texts, topics: plans.length };
}

function missingChars(texts) {
  const missing = new Set();
  for (const text of texts) {
    for (const char of text) {
      if (char === " " || char === "\n" || char === "\t") continue;
      if (!glyphs.glyphFor(char)) missing.add(char);
    }
  }
  return [...missing];
}

describe("stroke-font coverage", () => {
  it("writes the punctuation and symbols that lesson copy uses", () => {
    for (const char of "&%+=/?!()[]\"':;,.-0123456789") {
      assert.ok(glyphs.glyphFor(char), `no stroke glyph for ${JSON.stringify(char)}`);
    }
  });

  it("has a glyph for every character in every sample lesson", () => {
    const { texts, topics } = collectStrings();
    assert.ok(topics > 0, "no lesson plans were built for the sample");
    const missing = missingChars(texts);
    assert.deepEqual(
      missing,
      [],
      `characters with no stroke glyph: ${missing.map((char) => `${char} (U+${char.codePointAt(0).toString(16)})`).join(", ")}`
    );
  });

  it("draws a visible placeholder instead of a lookalike for a missing character", () => {
    const layout = pen.layoutText({
      text: "\u2603",
      x: 10,
      y: 40,
      size: 24,
      color: "#16161d",
      maxWidth: 200,
    });
    assert.ok(layout.strokes.length > 0, "a missing character must still leave a visible mark");
    assert.ok(layout.width > 0);
  });

  it("keeps one pen width per letter and only small jitter", () => {
    const layout = pen.layoutText({
      text: "Optic",
      x: 20,
      y: 60,
      size: 24,
      color: "#16161d",
      maxWidth: 300,
    });
    for (const stroke of layout.strokes) {
      assert.ok(stroke.width >= 2.5 && stroke.width <= 2.9, `width ${stroke.width} is out of range`);
    }
  });
});
