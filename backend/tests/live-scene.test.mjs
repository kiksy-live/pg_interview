// ============================================================
// Scene and action tests for the pen timeline
//
// Two jobs:
//   1. the reference scene keeps the coordinates from the spec (crown, head,
//      cup, vessel, labels, "blood" pop);
//   2. every Phase 1 action leaves the right trace: ink for point_to, annotate
//      and parking_lot_note; an erase mark and hidden strokes for erase_region;
//      scene cuts for wipe_board; events for split_board and restore_snapshot.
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

let dir;
let engine;
let lesson;

before(async () => {
  dir = mkdtempSync(path.join(tmpdir(), "pg-scene-"));
  const entry = path.join(dir, "entry.ts");
  writeFileSync(
    entry,
    [
      `export { buildTimeline } from ${JSON.stringify(toPosix(path.join(FRONTEND, "components/live/engine.ts")))};`,
      `export { ALCOHOL_LESSON } from ${JSON.stringify(
        toPosix(path.join(FRONTEND, "components/live/alcoholLesson.ts"))
      )};`,
    ].join("\n")
  );
  const outfile = path.join(dir, "scene.mjs");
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
  const mod = await import(pathToFileURL(outfile).href);
  engine = mod.buildTimeline;
  lesson = mod.ALCOHOL_LESSON;
});

after(() => {
  if (dir) rmSync(dir, { recursive: true, force: true });
});

const bounds = (strokes) => {
  const xs = strokes.flatMap((stroke) => stroke.points.map((point) => point.x));
  const ys = strokes.flatMap((stroke) => stroke.points.map((point) => point.y));
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
};

describe("reference scene", () => {
  it("draws the crowned figure inside the spec coordinates", () => {
    const timeline = engine(lesson);
    const human = timeline.strokes.filter((stroke) => stroke.elementId === "human");
    assert.ok(human.length >= 8, "the figure needs crown, head, body, arms, legs and cup");
    const box = bounds(human);
    assert.ok(box.minY <= 92 && box.minY >= 86, `crown top is at ${box.minY}, expected about 90`);
    assert.ok(box.maxY >= 242 && box.maxY <= 246, `legs end at ${box.maxY}, expected about 244`);
    assert.ok(box.minX >= 56 && box.maxX >= 122, "cup reaches x 124");
  });

  it("draws the vessel from x 250 to x 490 with three cells", () => {
    const timeline = engine(lesson);
    const vessel = timeline.strokes.filter((stroke) => stroke.elementId === "vessel");
    assert.equal(vessel.length, 5, "two walls plus three cells");
    const box = bounds(vessel);
    assert.ok(Math.abs(box.minX - 250) <= 2, `vessel starts at ${box.minX}`);
    assert.ok(Math.abs(box.maxX - 490) <= 3, `vessel ends at ${box.maxX}`);
    assert.ok(Math.abs(box.minY - 163) <= 4, `vessel top is ${box.minY}`);
  });

  it("pops 'blood' at (254,213), size 52, tilt -3", () => {
    const timeline = engine(lesson);
    const pop = timeline.pops.find((item) => item.text === "blood");
    assert.ok(pop);
    assert.equal(pop.x, 254);
    assert.equal(pop.y, 213);
    assert.equal(pop.size, 52);
    assert.equal(pop.rotation, -3);
    assert.equal(pop.t1 - pop.t0, 260);
  });

  it("tags the title, labels and the elephant in element ids", () => {
    const timeline = engine(lesson);
    for (const id of ["title", "human-label", "alcohol-label"]) {
      assert.ok(
        timeline.strokes.some((stroke) => stroke.elementId === id),
        `no strokes for ${id}`
      );
    }
  });
});

describe("Phase 1 actions", () => {
  const base = {
    id: "phase1",
    title: "Phase one",
    subject: "Test",
    steps: [
      {
        id: "s1",
        concept_id: "a",
        concept_title: "A",
        narration: "Start.",
        actions: [
          { type: "write_title", id: "title", text: "Board test", x: 36, y: 34, size: 32, underline: true },
          { type: "write_text", id: "note", text: "Old text here", x: 40, y: 140, size: 24 },
        ],
      },
      {
        id: "s2",
        concept_id: "b",
        concept_title: "B",
        narration: "Second.",
        actions: [
          { type: "point_to", x: 400, y: 300 },
          { type: "annotate", id: "anno", text: "river", x: 120, y: 300, size: 18 },
          { type: "parking_lot_note", id: "parked", text: "ask later" },
          { type: "split_board", ratio: 0.6 },
          { type: "restore_snapshot", id: "snap-1" },
        ],
      },
      {
        id: "s3",
        concept_id: "c",
        concept_title: "C",
        narration: "Third.",
        actions: [
          { type: "erase_region", x: 20, y: 110, w: 300, h: 80 },
          { type: "wipe_board" },
        ],
      },
    ],
  };

  it("adds elems for point_to, annotate and the parking lot note", () => {
    const timeline = engine(base);
    assert.ok(timeline.strokes.some((stroke) => stroke.elementId === "anno"), "annotate strokes are tagged");
    assert.ok(timeline.strokes.some((stroke) => stroke.elementId === "parked"), "note strokes are tagged");
    const blue = timeline.strokes.filter((stroke) => stroke.color.toLowerCase() === "#2447c9");
    assert.ok(blue.length >= 4, "point_to draws an arrow plus a ring in blue");
  });

  it("records split and restore as layout events", () => {
    const timeline = engine(base);
    const kinds = timeline.events.map((event) => event.kind);
    assert.deepEqual(kinds, ["split", "restore", "wipe"]);
    assert.equal(timeline.events[0].ratio, 0.6);
    assert.equal(timeline.events[1].id, "snap-1");
  });

  it("rubs out the strokes inside an erase region and leaves a rub mark", () => {
    const timeline = engine(base);
    const erased = timeline.strokes.filter((stroke) => stroke.eraseAt !== undefined);
    assert.ok(erased.length > 0, "the covered text is erased");
    assert.ok(erased.every((stroke) => stroke.eraseAt > stroke.t1), "a stroke is never erased before it is drawn");
    assert.ok(timeline.strokes.some((stroke) => stroke.eraser), "an eraser rub mark is drawn");
  });

  it("cuts the scene on wipe_board, so the board starts empty", () => {
    const timeline = engine(base);
    assert.equal(timeline.clears.length, 1);
    assert.ok(timeline.events.some((event) => event.kind === "wipe"), "the wipe is recorded");
    assert.ok(timeline.strokes.every((stroke) => stroke.scene === 0), "nothing is drawn after the wipe");
  });
});
