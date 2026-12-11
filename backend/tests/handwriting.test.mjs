// ============================================================
// Handwriting engine tests
//
// The pen is the signature feature, so its output is tested as data:
//   - every stroke is a real polyline of at least two points;
//   - timings are monotonic, so replay draws forwards only;
//   - pen lifts happen between strokes and the pen moves between words;
//   - text stays inside the requested width and wraps instead of running off;
//   - the result is deterministic (same text + seed = same strokes);
//   - characters without stroke data fall back one run at a time, so the
//     rest of the line is still written;
//   - Telugu is reported, never drawn as guessed shapes.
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

let handwriting;
let glyphs;
let bundleDir;

before(async () => {
  bundleDir = mkdtempSync(path.join(tmpdir(), "pg-ink-"));
  const outfile = path.join(bundleDir, "handwriting.mjs");
  buildSync({
    entryPoints: [path.join(FRONTEND, "lib", "handwriting", "index.ts")],
    outfile,
    bundle: true,
    format: "esm",
    platform: "node",
    target: "node20",
    logLevel: "silent",
  });
  handwriting = await import(pathToFileURL(outfile).href);

  const glyphFile = path.join(bundleDir, "glyphs.mjs");
  buildSync({
    entryPoints: [path.join(FRONTEND, "lib", "handwriting", "glyphs.ts")],
    outfile: glyphFile,
    bundle: true,
    format: "esm",
    platform: "node",
    target: "node20",
    logLevel: "silent",
  });
  glyphs = await import(pathToFileURL(glyphFile).href);
});

after(() => {
  if (bundleDir) rmSync(bundleDir, { recursive: true, force: true });
});

describe("stroke data", () => {
  it("writes every Latin letter, digit and punctuation mark as ≥2-point strokes", () => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .,:;!?-+=×÷/()%<>'\"→°±≈_/";
    for (const char of chars) {
      const glyph = glyphs.glyphFor(char);
      assert.ok(glyph, `missing glyph for ${JSON.stringify(char)}`);
      for (const stroke of glyph.strokes) {
        assert.ok(stroke.length >= 2, `${char}: stroke with ${stroke.length} point(s)`);
        for (const point of stroke) {
          assert.equal(point.length, 2);
          assert.ok(Number.isFinite(point[0]) && Number.isFinite(point[1]), `${char}: non-finite point`);
        }
      }
    }
  });

  it("keeps glyph drawing inside the em box", () => {
    for (const char of "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789") {
      const glyph = glyphs.glyphFor(char);
      for (const stroke of glyph.strokes) {
        for (const [x, y] of stroke) {
          assert.ok(x >= -12 && x <= glyph.advance + 12, `${char} x out of span: ${x}`);
          assert.ok(y >= -30 && y <= 102, `${char} y out of span: ${y}`);
        }
      }
    }
  });
});

describe("planWriting", () => {
  it("produces ordered, monotonic strokes for a definition", () => {
    const plan = handwriting.planWriting("Cardiac output is the volume pumped in one minute.", {
      x: 40,
      y: 100,
      size: 20,
      maxWidth: 600,
    });
    assert.equal(plan.canStroke, true);
    assert.ok(plan.strokes.length > 30, `expected many strokes, got ${plan.strokes.length}`);

    for (const stroke of plan.strokes) {
      const times = stroke.points.map((p) => p.t);
      for (let i = 1; i < times.length; i += 1) {
        assert.ok(times[i] >= times[i - 1], "timestamps must not go backwards");
      }
      for (let i = 1; i < stroke.points.length; i += 1) {
        const a = stroke.points[i - 1];
        const b = stroke.points[i];
        assert.ok(Math.hypot(b.x - a.x, b.y - a.y) < 90, "points must be adjacent, not teleporting");
      }
    }
    assert.ok(plan.durationMs > 500, "writing a whole sentence should take real time");
  });

  it("lifts the pen between strokes", () => {
    const plan = handwriting.planWriting("CO = HR × SV", { x: 0, y: 50, size: 24, maxWidth: 500 });
    for (let i = 1; i < plan.strokes.length; i += 1) {
      const previous = plan.strokes[i - 1].points.at(-1);
      const current = plan.strokes[i].points[0];
      assert.ok(current.t > previous.t, "the next stroke must start after the pen lift");
    }
  });

  it("wraps long text inside maxWidth instead of overflowing", () => {
    const text = "Plasma is filtered across the fenestrated endothelium and the glomerular basement membrane.";
    const plan = handwriting.planWriting(text, { x: 44, y: 200, size: 17, maxWidth: 560 });
    assert.ok(plan.lines >= 2, "long text should wrap");
    for (const stroke of plan.strokes) {
      for (const point of stroke.points) {
        assert.ok(point.x <= 44 + 560 + 12, `ink escaped the column: x=${point.x}`);
        assert.ok(point.x >= 44 - 12);
      }
    }
  });

  it("is deterministic for a given seed", () => {
    const a = handwriting.planWriting("Nephrons filter plasma", { x: 10, y: 40, size: 20, seed: 42 });
    const b = handwriting.planWriting("Nephrons filter plasma", { x: 10, y: 40, size: 20, seed: 42 });
    assert.equal(a.strokes.length, b.strokes.length);
    assert.deepEqual(
      a.strokes.map((s) => s.points.map((p) => [Math.round(p.x), Math.round(p.y)])),
      b.strokes.map((s) => s.points.map((p) => [Math.round(p.x), Math.round(p.y)])),
    );
  });

  it("writes the Latin part of a mixed line and typesets only the Telugu run", () => {
    const telugu = "కార్డియాక్ అవుట్పుట్";
    const plan = handwriting.planWriting(`CO = ${telugu}`, { x: 0, y: 0, size: 20 });

    assert.equal(plan.canStroke, true, "the Latin part must still be written");
    assert.ok(plan.strokes.length > 0);
    assert.deepEqual(
      plan.fallbacks.map((run) => run.text),
      telugu.split(" "),
      "each Telugu word is kept whole as a typeset run",
    );
    for (const char of telugu.replace(/\s/g, "")) {
      assert.ok(plan.unsupported.includes(char), `missing ${char}`);
    }
    assert.ok(!plan.unsupported.includes("C"), "written characters are not unsupported");
  });

  it("keeps the writing after one unknown character in the same line", () => {
    const plan = handwriting.planWriting("HR € SV", { x: 100, y: 50, size: 20 });
    assert.equal(plan.canStroke, true);
    assert.deepEqual(plan.unsupported, ["€"]);
    assert.deepEqual(plan.fallbacks.map((run) => run.text), ["€"]);

    const [fallback] = plan.fallbacks;
    assert.ok(fallback.x > 100, "the fallback sits after the first word, not at the margin");
    assert.equal(fallback.y, 50, "the fallback sits on the writing baseline");
    // Strokes before and after the fallback both exist.
    assert.ok(plan.strokes.some((s) => s.points.at(-1).x < fallback.x));
    assert.ok(plan.strokes.some((s) => s.points[0].x > fallback.x));
  });

  it("draws nothing for Telugu-only text but still reports the run", () => {
    const plan = handwriting.planWriting("కార్డియాక్ అవుట్పుట్", { x: 0, y: 0, size: 20 });
    assert.equal(plan.canStroke, false);
    assert.equal(plan.strokes.length, 0);
    assert.ok(plan.unsupported.length > 0);
    assert.equal(plan.fallbacks.length, 2, "one run per Telugu word");
  });

  it("writes mixed English medical text with Telugu symbols kept in English", () => {
    const plan = handwriting.planWriting("CO = HR x SV (mL/min)", { x: 0, y: 0, size: 22 });
    assert.equal(plan.canStroke, true);
    assert.ok(plan.strokes.length > 5);
  });

  it("speeds up when asked", () => {
    const slow = handwriting.planWriting("Cardiac output", { x: 0, y: 0, size: 20, speed: 120 });
    const fast = handwriting.planWriting("Cardiac output", { x: 0, y: 0, size: 20, speed: 900 });
    assert.ok(fast.durationMs < slow.durationMs, "higher pen speed must finish sooner");
  });
});

describe("replay helpers", () => {
  it("reveals more points as time passes and finishes with the full stroke", () => {
    const plan = handwriting.planWriting("SV", { x: 0, y: 0, size: 20 });
    const stroke = plan.strokes[0];
    const last = stroke.points.at(-1);

    assert.equal(handwriting.visiblePoints(stroke, 0).length, 0);
    const middle = handwriting.visiblePoints(stroke, last.t / 2);
    assert.ok(middle.length > 0 && middle.length < stroke.points.length);
    assert.equal(handwriting.visiblePoints(stroke, last.t + 1).length, stroke.points.length);
  });

  it("draws a valid SVG path and a pen tip that tracks the last point", () => {
    const plan = handwriting.planWriting("HR", { x: 20, y: 80, size: 22 });
    const d = handwriting.strokePath(plan.strokes[0].points);
    assert.match(d, /^M [\d.]+ [\d.]+/);

    // Sample inside a stroke: the pen is lifted between strokes by design.
    const firstStroke = plan.strokes[0];
    const tip = handwriting.penTipAt(plan.strokes, firstStroke.points.at(-1).t - 1);
    assert.ok(tip && Number.isFinite(tip.x) && Number.isFinite(tip.y));
    assert.equal(handwriting.penTipAt(plan.strokes, plan.durationMs + 50), null);
  });
});
