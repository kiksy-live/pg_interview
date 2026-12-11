// ============================================================
// Lesson planner and whiteboard contract tests
//
// Bundles the frontend tutor modules (with the @pg → shared alias) together
// with the backend's own event validator, so the tests prove the exact contract
// the classroom relies on:
//   - a real topic produces an ordered lesson read from the KB;
//   - every board instruction it emits passes the server's validator;
//   - English and Telugu plans cover the same steps;
//   - spoken commands are classified deterministically.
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

let plan;
let intents;
let notes;
let events;
let bundleDir;

before(async () => {
  bundleDir = mkdtempSync(path.join(tmpdir(), "pg-tutor-"));
  const outDir = path.join(bundleDir, "out");
  // Two builds: the shared kernel options differ only in output layout, and
  // mixing entry points from two roots would push esbuild's outbase to the
  // repository root.
  const shared = {
    bundle: true,
    format: "esm",
    platform: "node",
    target: "node20",
    outExtension: { ".js": ".mjs" },
    // The app's tsconfig maps "@pg/*" to <frontend>/*, so @pg/shared/... resolves
    // to <frontend>/shared/... .
    alias: { "@pg": FRONTEND },
    logLevel: "silent",
  };
  buildSync({
    ...shared,
    entryPoints: [
      path.join(FRONTEND, "lib", "tutor", "plan.ts"),
      path.join(FRONTEND, "lib", "tutor", "intents.ts"),
      path.join(FRONTEND, "lib", "tutor", "notes.ts"),
    ],
    outdir: outDir,
    outbase: path.join(FRONTEND, "lib", "tutor"),
  });
  buildSync({
    ...shared,
    entryPoints: [path.join(import.meta.dirname, "..", "src", "tutor", "events.ts")],
    outfile: path.join(outDir, "events.mjs"),
  });
  plan = await import(pathToFileURL(path.join(outDir, "plan.mjs")).href);
  intents = await import(pathToFileURL(path.join(outDir, "intents.mjs")).href);
  notes = await import(pathToFileURL(path.join(outDir, "notes.mjs")).href);
  events = await import(pathToFileURL(path.join(outDir, "events.mjs")).href);
});

after(() => {
  if (bundleDir) rmSync(bundleDir, { recursive: true, force: true });
});

const SESSION = "sess_plan_test";

function buildPlan(overrides = {}) {
  return plan.buildLessonPlan({
    sessionId: SESSION,
    topicId: "anatomy-heart",
    language: "en",
    style: "concept",
    ...overrides,
  });
}

describe("lesson planning", () => {
  it("returns null for a topic that is not in the knowledge base", () => {
    assert.equal(plan.buildLessonPlan({ sessionId: SESSION, topicId: "no-such-topic", language: "en", style: "concept" }), null);
  });

  it("builds an ordered lesson for a real syllabus topic", () => {
    const lesson = buildPlan();
    assert.ok(lesson, "plan expected");
    assert.equal(lesson.subjectName, "Anatomy");
    assert.equal(lesson.topicTitle, "Heart — Chambers & Valves");
    assert.ok(lesson.steps.length >= 4, `expected several steps, got ${lesson.steps.length}`);
    assert.deepEqual(
      lesson.steps.map((s) => s.index),
      lesson.steps.map((_, i) => i),
      "step indexes must be contiguous"
    );
    assert.equal(lesson.steps[0].kind, "intro");
    assert.equal(lesson.steps.at(-1).kind, "recap");
  });

  it("gives every step speech, board actions and a named source", () => {
    const lesson = buildPlan();
    for (const step of lesson.steps) {
      assert.ok(step.speech.length > 30, `${step.id}: speech too short`);
      assert.ok(step.actions.length > 0, `${step.id}: no board actions`);
      assert.ok(step.source.label.length > 0, `${step.id}: no source label`);
      assert.ok(["diagram", "topic", "pyq", "none"].includes(step.source.registry));
      assert.equal(step.source.topicId, "anatomy-heart");
    }
  });

  it("emits only board instructions the server validator accepts", () => {
    const lesson = buildPlan();
    let checked = 0;
    for (const step of lesson.steps) {
      step.actions.forEach((action, index) => {
        const raw = {
          ...action,
          eventId: `evt_${step.id}_${index}`.replace(/[^A-Za-z0-9_-]/g, "_"),
          sessionId: SESSION,
          sequence: index + 1,
          stepId: step.id,
          at: Date.now(),
        };
        const result = events.validateEvent(raw, SESSION);
        assert.equal(result.ok, true, `${step.id} action ${index} (${action.type}): ${result.reason}`);
        checked += 1;
      });
    }
    assert.ok(checked > 20, `expected a substantial board programme, validated ${checked} actions`);
  });

  it("keeps drawn shapes inside the 1000x600 canvas", () => {
    const lesson = buildPlan();
    for (const step of lesson.steps) {
      for (const action of step.actions) {
        if (action.type === "draw_shape") {
          assert.ok(action.x + action.w <= 1000, `${step.id}: shape exceeds width`);
          assert.ok(action.y + action.h <= 600, `${step.id}: shape exceeds height`);
        }
        if (action.type === "draw_table") {
          const height = 40 + action.rows.length * 44;
          assert.ok(action.y + height <= 600, `${step.id}: table exceeds height (${action.y + height})`);
        }
      }
    }
  });

  it("builds the same steps for Telugu, so switching language keeps the lesson position", () => {
    const en = buildPlan();
    const te = buildPlan({ language: "te" });
    assert.equal(te.language, "te");
    assert.equal(te.steps.length, en.steps.length);
    assert.deepEqual(te.steps.map((s) => s.id), en.steps.map((s) => s.id));
  });

  it("adapts length to the teaching style", () => {
    const beginner = buildPlan({ style: "beginner" });
    const pg = buildPlan({ style: "pg" });
    assert.ok(beginner.steps.length < pg.steps.length, "beginner should be shorter than PG level");
    const revision = buildPlan({ style: "revision" });
    assert.ok(revision.steps.every((s) => s.speech.length > 0));
  });

  it("states its limitations instead of inventing content", () => {
    const heart = buildPlan();
    assert.ok(heart.limitations.length >= 1);
    assert.ok(heart.limitations.some((l) => /verified, sourced PYQ/i.test(l)));
    // The heart topic has a licensed 3D view, and the board stays 2D by design.
    assert.ok(heart.limitations.some((l) => /source-licensed 3D view/i.test(l)));

    const renal = buildPlan({ topicId: "physiology-renal" });
    assert.ok(renal.diagramCaption, "a diagram topic must carry its caption caveat");
    assert.ok(renal.limitations.some((l) => /not a 3D model/i.test(l)));
  });

  it("draws the nephron diagram as labelled shapes and arrows, step by step", () => {
    const renal = buildPlan({ topicId: "physiology-renal", style: "diagram" });
    assert.equal(renal.diagramId, "nephron");
    const diagramSteps = renal.steps.filter((s) => s.kind === "diagram");
    assert.ok(diagramSteps.length >= 2);
    const first = diagramSteps[0].actions;
    assert.ok(first.some((a) => a.type === "draw_shape"), "shapes expected");
    assert.ok(first.some((a) => a.type === "write_heading"), "heading expected");
    // Later stages reveal more than the first: the board is progressive.
    const count = (s) => s.actions.filter((a) => a.type === "draw_shape").length;
    assert.ok(
      count(diagramSteps.at(-1)) > count(diagramSteps[0]),
      "later stages must add structures rather than redraw the same set"
    );
    assert.ok(diagramSteps.some((s) => s.actions.some((a) => a.type === "draw_arrow")));
  });

  it("produces a topic without a diagram without claiming to draw one", () => {
    // A topic with stages but no diagram registry entry.
    const entry = plan.findTopic("anatomy-heart");
    assert.ok(entry);
    const lesson = buildPlan({ topicId: "anatomy-skull", style: "concept" });
    assert.ok(lesson);
    assert.equal(lesson.diagramId, undefined);
    assert.ok(lesson.steps.length >= 2);
  });
});

describe("notes", () => {
  it("groups generated notes by teaching section with source labels", () => {
    const lesson = buildPlan();
    const generated = notes.buildNotes(lesson);
    assert.ok(generated.blocks.length >= 2);
    assert.ok(generated.blocks.every((b) => b.heading.length > 0 && b.lines.length > 0));
    assert.ok(generated.sources.length > 0);
    assert.match(generated.title, /Heart/);
  });

  it("only includes steps already taught when a step index is given", () => {
    const lesson = buildPlan();
    const early = notes.buildNotes(lesson, 0);
    const full = notes.buildNotes(lesson);
    assert.ok(early.blocks.length < full.blocks.length);
  });
});

describe("spoken commands", () => {
  it("classifies control phrases deterministically", () => {
    assert.equal(intents.parseIntent("explain this again").kind, "repeat");
    assert.equal(intents.parseIntent("మళ్ళీ చెప్పు").kind, "repeat");
    assert.equal(intents.parseIntent("explain in telugu").kind, "language");
    assert.equal(intents.parseIntent("explain in telugu").language, "te");
    assert.equal(intents.parseIntent("switch back to english").language, "en");
    assert.equal(intents.parseIntent("draw this diagram").kind, "diagram");
    assert.equal(intents.parseIntent("what is important for NEET PG").kind, "exam");
    assert.equal(intents.parseIntent("ask me questions").kind, "quiz");
    assert.equal(intents.parseIntent("give me a clinical example").kind, "clinical");
    assert.equal(intents.parseIntent("summarise the lesson").kind, "summary");
    assert.equal(intents.parseIntent("move to the next topic").kind, "next_topic");
    assert.equal(intents.parseIntent("stop").kind, "stop");
  });

  it("treats an unrecognised sentence as a question, with filler removed", () => {
    const intent = intents.parseIntent("Please, why does the mitral valve have two leaflets?");
    assert.equal(intent.kind, "question");
    assert.equal(intent.question, "why does the mitral valve have two leaflets");
  });

  it("ignores empty input", () => {
    assert.equal(intents.parseIntent("   "), null);
  });

  it("answers a language switch in that language", () => {
    const control = intents.intentResponse({ kind: "language", language: "te" }, "en");
    assert.equal(control.language, "te");
    assert.match(control.speech, /తెలుగు/);
  });
});
