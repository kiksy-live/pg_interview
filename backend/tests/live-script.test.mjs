// ============================================================
// Phase 3 tests — script, cache, generator, session, snapshots, intents, doubt
//
//   - the script schema accepts a good lesson and rejects a bad one (unknown
//     action, out-of-range coordinates, long narration, no steps);
//   - scenes flatten into the step list the pen draws;
//   - the cache reads back per (topic, level) and expires;
//   - the generator retries once with the validator messages, then keeps the
//     last lesson by returning a failure;
//   - a snapshot restores to the same step and word;
//   - nested interruptions unwind last-in, first-out;
//   - the local classifier and the intent schema agree;
//   - the doubt plan picks the right action for every intent.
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

let dir;
let live;

before(async () => {
  dir = mkdtempSync(path.join(tmpdir(), "pg-script-"));
  const entry = path.join(dir, "entry.ts");
  writeFileSync(
    entry,
    [
      `export * from "@/lib/live/script";`,
      `export * from "@/lib/live/cache";`,
      `export * from "@/lib/live/generator";`,
      `export * from "@/lib/live/session";`,
      `export * from "@/lib/live/snapshots";`,
      `export * from "@/lib/live/intents";`,
      `export * from "@/lib/live/doubt";`,
      `export { buildTimeline } from "@/components/live/engine";`,
      `export { ALCOHOL_LESSON } from "@/components/live/alcoholLesson";`,
    ].join("\n")
  );
  const outfile = path.join(dir, "live.mjs");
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
  live = await import(pathToFileURL(outfile).href);
});

after(() => {
  if (dir) rmSync(dir, { recursive: true, force: true });
});

function makeScript() {
  const step = (id, concept, text) => ({
    id,
    concept_id: concept,
    concept_title: concept,
    narration: "Blood carries alcohol to the brain.",
    actions: [
      { type: "write_text", id: `${id}-text`, text, x: 40, y: 120, size: 22 },
      { type: "draw_shape", id: `${id}-dot`, shape: "circle", x: 300, y: 300, r: 20, color: "red" },
    ],
  });
  return {
    id: "brain",
    title: "Alcohol and the brain",
    subject: "Physiology",
    level: "standard",
    scenes: [
      { id: "s1", title: "Drink", steps: [step("a", "drink", "Human drinks alcohol."), step("b", "drink", "It goes to the blood.")] },
      { id: "s2", title: "Brain", steps: [step("c", "brain", "Blood reaches the brain.")] },
    ],
  };
}

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, value),
    removeItem: (key) => map.delete(key),
    get length() {
      return map.size;
    },
    key: (index) => [...map.keys()][index] ?? null,
  };
}

describe("lesson script schema", () => {
  it("accepts a good script and flattens the scenes into steps", () => {
    const parsed = live.parseScript(makeScript());
    assert.equal(parsed.ok, true);
    const lesson = live.scriptToLesson(parsed.script);
    assert.equal(lesson.steps.length, 3);
    assert.equal(lesson.steps[0].id, "s1-a");
    const index = live.conceptIndex(lesson);
    assert.equal(index.get("drink").stepIds.length, 2);
  });

  it("keeps only the first scene for a fast start", () => {
    const parsed = live.parseScript(makeScript());
    const first = live.firstSceneLesson(parsed.script);
    assert.equal(first.steps.length, 2);
  });

  it("rejects an unknown action type", () => {
    const bad = makeScript();
    bad.scenes[0].steps[0].actions = [{ type: "teleport", x: 1, y: 1 }];
    const parsed = live.parseScript(bad);
    assert.equal(parsed.ok, false);
    assert.match(parsed.issues.join(" "), /actions/);
  });

  it("rejects coordinates outside the board and a long narration", () => {
    const off = makeScript();
    off.scenes[0].steps[0].actions[0] = { type: "write_text", text: "x", x: 1200, y: 20, size: 20 };
    assert.equal(live.parseScript(off).ok, false);

    const wordy = makeScript();
    wordy.scenes[0].steps[0].narration = Array.from({ length: 24 }, () => "word").join(" ");
    const parsed = live.parseScript(wordy);
    assert.equal(parsed.ok, false);
    assert.match(parsed.issues.join(" "), /20 words/);
  });

  it("rejects a script with no scenes and a step with no actions", () => {
    assert.equal(live.parseScript({ ...makeScript(), scenes: [] }).ok, false);
    const empty = makeScript();
    empty.scenes[0].steps[0].actions = [];
    assert.equal(live.parseScript(empty).ok, false);
  });
});

describe("script cache", () => {
  it("reads back per topic and level, and expires", () => {
    const storage = memoryStorage();
    const now = 1_000_000;
    live.writeCachedScript("t1", "standard", makeScript(), { storage, now });
    assert.ok(live.readCachedScript("t1", "standard", { storage, now }));
    assert.equal(live.readCachedScript("t1", "basic", { storage, now }), null);
    const later = now + 8 * 24 * 60 * 60 * 1000;
    assert.equal(live.readCachedScript("t1", "standard", { storage, now: later }), null);
  });
});

describe("lesson generator", () => {
  it("uses the cache before the network", async () => {
    const storage = memoryStorage();
    live.writeCachedScript("t2", "standard", makeScript(), { storage });
    let calls = 0;
    const result = await live.generateScript(
      { topicId: "t2", level: "standard" },
      {
        storage,
        fetchImpl: async () => {
          calls += 1;
          return { ok: true, json: async () => ({ script: makeScript() }) };
        },
      }
    );
    assert.equal(result.ok, true);
    assert.equal(result.provider, "cache");
    assert.equal(calls, 0, "a cached lesson must not spend a model call");
  });

  it("retries once with the validator messages, then succeeds", async () => {
    const bodies = [];
    const storage = memoryStorage();
    const result = await live.generateScript(
      { topicId: "t3", level: "standard" },
      {
        storage,
        fetchImpl: async (_url, init) => {
          bodies.push(JSON.parse(init.body));
          return bodies.length === 1
            ? { ok: true, json: async () => ({ script: { id: "x" } }) }
            : { ok: true, json: async () => ({ script: makeScript() }) };
        },
      }
    );
    assert.equal(result.ok, true);
    assert.equal(bodies.length, 2);
    assert.ok(Array.isArray(bodies[1].issues) && bodies[1].issues.length > 0, "the retry sends issues");
    assert.ok(live.readCachedScript("t3", "standard", { storage }), "a good script is cached");
  });

  it("fails with a friendly line when the model stays wrong", async () => {
    let calls = 0;
    const result = await live.generateScript(
      { topicId: "t4", level: "standard" },
      {
        storage: memoryStorage(),
        fetchImpl: async () => {
          calls += 1;
          return { ok: true, json: async () => ({ script: { nope: true } }) };
        },
      }
    );
    assert.equal(result.ok, false);
    assert.equal(calls, 2, "one retry, no more");
    assert.match(result.reason, /last lesson is still on the board/);
  });

  it("fails cleanly with no network", async () => {
    const result = await live.generateScript(
      { topicId: "t5", level: "standard" },
      { storage: memoryStorage(), fetchImpl: async () => Promise.reject(new Error("offline")) }
    );
    assert.equal(result.ok, false);
    assert.equal(result.provider, "none");
  });

  it("reads a validated cached script without the network", () => {
    const storage = memoryStorage();
    live.writeCachedScript("t6", "standard", makeScript(), { storage });
    const script = live.cachedScriptFor({ topicId: "t6", level: "standard" }, { storage });
    assert.ok(script);
    assert.equal(script.scenes.length, 2);

    live.writeCachedScript("t7", "standard", { nope: true }, { storage });
    assert.equal(live.cachedScriptFor({ topicId: "t7", level: "standard" }, { storage }), null);
  });

  it("reports a lesson model only when the capabilities endpoint says so", async () => {
    const reply = (body) => async () => ({ ok: true, json: async () => body });

    assert.equal(await live.lessonModelAvailable({ fetchImpl: reply({ lesson: { configured: true } }) }), true);
    assert.equal(await live.lessonModelAvailable({ fetchImpl: reply({ lesson: { configured: false } }) }), false);
    // Older deployments only reported narration configurability.
    assert.equal(await live.lessonModelAvailable({ fetchImpl: reply({ narration: { configured: true } }) }), true);
    assert.equal(await live.lessonModelAvailable({ fetchImpl: reply({ narration: { configured: false } }) }), false);
    // An unreachable API stays with the saved lesson rather than firing a request.
    assert.equal(await live.lessonModelAvailable({ fetchImpl: async () => Promise.reject(new Error("offline")) }), false);
  });
});

describe("session, snapshots and resume", () => {
  it("snapshots the board and restores the same step and word", () => {
    const lesson = live.ALCOHOL_LESSON;
    const timeline = live.buildTimeline(lesson);
    const mid = timeline.captions[1].t0 + 40;
    const snapshot = live.takeSnapshot(timeline, { id: "snap-1", stepIndex: 1, timeMs: mid });
    const point = live.restorePoint(snapshot);
    assert.equal(point.stepIndex, 1);
    assert.equal(point.timeMs, mid);
    assert.ok(snapshot.strokeCount > 0);
    assert.equal(live.strokesAt(timeline, mid), snapshot.strokeCount);
  });

  it("does not count cleared strokes in a snapshot", () => {
    const lesson = {
      id: "clear-test",
      title: "Clear test",
      subject: "Test",
      steps: [
        {
          id: "one",
          concept_id: "one",
          concept_title: "One",
          narration: "First part.",
          actions: [{ type: "write_text", text: "one two three", x: 40, y: 60, size: 20 }],
        },
        {
          id: "two",
          concept_id: "two",
          concept_title: "Two",
          narration: "Second part.",
          actions: [
            { type: "clear_board" },
            { type: "write_text", text: "four five six", x: 40, y: 60, size: 20 },
          ],
        },
      ],
    };
    const timeline = live.buildTimeline(lesson);
    const snapshot = live.takeSnapshot(timeline, {
      id: "snap-clear",
      stepIndex: 1,
      timeMs: timeline.durationMs,
    });
    assert.equal(snapshot.clears, 1);
    assert.ok(snapshot.strokeCount > 0, "the second scene is on the board");
    assert.ok(
      snapshot.strokeCount < timeline.strokes.length,
      "the cleared first scene is not counted"
    );
    assert.equal(live.strokesAt(timeline, timeline.durationMs), snapshot.strokeCount);
  });

  it("unwinds nested interruptions last-in, first-out", () => {
    let state = live.createSession("anatomy-skull");
    state = live.pushResume(state, { stepIndex: 2, wordIndex: 3, timeMs: 900, snapshotId: "a", reason: "doubt" });
    state = live.pushResume(state, { stepIndex: 5, wordIndex: 1, timeMs: 2200, snapshotId: "b", reason: "barge-in" });
    const second = live.topResume(state);
    assert.equal(second.stepIndex, 5);

    const firstPop = live.popResume(state);
    assert.equal(firstPop.point.stepIndex, 5);
    const secondPop = live.popResume(firstPop.state);
    assert.equal(secondPop.point.stepIndex, 2);
    assert.ok(
      live.sameResumePoint(firstPop.point, { stepIndex: 5, wordIndex: 1 }),
      "the resume keeps step and word"
    );
    assert.equal(live.popResume(secondPop.state).point, null);
  });

  it("moves the student to the basic level after two confusions", () => {
    let state = live.createSession("t");
    const first = live.noteConfusion(state, "gfr");
    assert.equal(first.level, "standard");
    assert.equal(first.suggestQuiz, false);
    const second = live.noteConfusion(first.state, "gfr");
    assert.equal(second.level, "basic");
    assert.equal(second.suggestQuiz, true);
    state = live.markTaught(second.state, "gfr");
    assert.equal(live.hasTaught(state, "gfr"), true);
  });
});

describe("intent classifier and doubt plan", () => {
  it("classifies common student messages", () => {
    assert.equal(live.classifyLocally("Can you repeat that?").intent, "repeat_request");
    assert.equal(live.classifyLocally("I am confused about this").intent, "confusion");
    assert.equal(live.classifyLocally("Give me an example").intent, "example_request");
    assert.equal(live.classifyLocally("What did we see earlier?").intent, "doubt_past");
    assert.equal(live.classifyLocally("Which match is on tonight?").intent, "off_topic");
    assert.equal(live.classifyLocally("Why does alcohol reach the brain?").intent, "doubt_current");
  });

  it("asks one clarifying question for a two-word message", () => {
    const result = live.classifyLocally("blood?");
    assert.equal(result.intent, "doubt_current");
    assert.ok(result.clarifying_question, "a short message gets a question back");
    assert.equal(live.intentSchema.safeParse(result).success, true);
  });

  it("validates a remote intent and falls back when it is bad", async () => {
    const good = await live.classifyIntent({
      question: "Why does alcohol reach the brain?",
      fetchImpl: async () => ({
        ok: true,
        json: async () => ({ intent: "example_request", confidence: 0.8, reason: "model" }),
      }),
    });
    assert.equal(good.intent, "example_request");

    const bad = await live.classifyIntent({
      question: "I am confused",
      fetchImpl: async () => ({ ok: true, json: async () => ({ intent: "banana" }) }),
    });
    assert.equal(bad.intent, "confusion", "an invalid answer falls back to the local rules");
  });

  it("picks the right action for every intent", () => {
    assert.equal(live.planDoubt("doubt_current").openPanel, true);
    assert.equal(live.planDoubt("doubt_past").kind, "rewind");
    assert.equal(live.planDoubt("doubt_future").kind, "park");
    assert.equal(live.planDoubt("doubt_future").park, true);
    assert.equal(live.planDoubt("off_topic").openPanel, false);
    assert.equal(live.planDoubt("quiz_answer").kind, "voice_only");
  });

  it("lays the doubt explanation out as a blue board step", () => {
    const lesson = live.buildDoubtLesson({
      question: "Why blood?",
      explanation: "Blood is the road that carries alcohol to the brain.",
      analogy: "Think of blood as a river and alcohol as a boat.",
      check: "Can you say where the boat goes?",
    });
    assert.equal(lesson.steps.length, 1);
    const actions = lesson.steps[0].actions;
    assert.ok(actions.some((action) => action.type === "write_text" && action.color === "blue"));
    assert.ok(lesson.steps[0].narration.split(/\s+/).length <= 20);
  });

  it("keeps a long answer short enough for the board column", () => {
    const long = `${"Blood carries alcohol through the body. ".repeat(12)}`;
    const lesson = live.buildDoubtLesson({
      question: "Why blood?",
      explanation: long,
      analogy: long,
      check: "",
    });
    const written = lesson.steps[0].actions
      .filter((action) => action.type === "write_text")
      .map((action) => action.text);
    assert.equal(written.length, 2);
    for (const text of written) assert.ok(text.length <= 181, `too long: ${text.length}`);
  });
});

describe("progressive generation", () => {
  it("hands over the opening scene before the rest of the lesson arrives", async () => {
    const storage = memoryStorage();
    const seen = [];
    const bodies = [];
    const result = await live.generateScriptInSteps(
      { topicId: "t6", level: "standard" },
      {
        storage,
        fetchImpl: async (_url, init) => {
          const body = JSON.parse(init.body);
          bodies.push(body);
          const full = makeScript();
          const scenes = body.stage === "first" ? [full.scenes[0]] : [full.scenes[1]];
          return { ok: true, json: async () => ({ script: { ...full, scenes } }) };
        },
      },
      (script) => seen.push(script.scenes.length)
    );

    assert.deepEqual(seen, [1, 2], "one scene first, then the full lesson");
    assert.equal(result.ok, true);
    assert.equal(result.script.scenes.length, 2);
    assert.equal(bodies[0].stage, "first");
    assert.equal(bodies[1].stage, "rest");
    assert.deepEqual(bodies[1].sceneTitles, ["Drink"]);
    assert.ok(live.readCachedScript("t6", "standard", { storage }), "the complete script is cached");
  });

  it("keeps the opening scene when the rest fails", async () => {
    const storage = memoryStorage();
    const seen = [];
    const result = await live.generateScriptInSteps(
      { topicId: "t7", level: "standard" },
      {
        storage,
        fetchImpl: async (_url, init) => {
          const body = JSON.parse(init.body);
          if (body.stage === "first") {
            return { ok: true, json: async () => ({ script: makeScript() }) };
          }
          return { ok: false, status: 503, json: async () => ({}) };
        },
      },
      (script) => seen.push(script.scenes.length)
    );

    assert.equal(result.ok, true);
    assert.equal(result.script.scenes.length, 1, "the opening scene stays on the board");
    assert.deepEqual(seen, [1]);
    assert.equal(
      live.readCachedScript("t7", "standard", { storage }),
      null,
      "an incomplete lesson is not cached"
    );
  });

  it("uses a complete cached script and asks the model nothing", async () => {
    const storage = memoryStorage();
    live.writeCachedScript("t8", "standard", makeScript(), { storage });
    let calls = 0;
    const seen = [];
    const result = await live.generateScriptInSteps(
      { topicId: "t8", level: "standard" },
      {
        storage,
        fetchImpl: async () => {
          calls += 1;
          return { ok: true, json: async () => ({ script: makeScript() }) };
        },
      },
      (script) => seen.push(script.scenes.length)
    );
    assert.equal(result.provider, "cache");
    assert.equal(calls, 0);
    assert.deepEqual(seen, [2]);
  });
});
