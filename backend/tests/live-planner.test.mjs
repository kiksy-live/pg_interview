// ============================================================
// Board planner tests — the 12x8 grid
//
// Goals: a point always lands on a cell, the title row and the caption row stay
// free, and blocks placed in sequence never overlap.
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
let planner;

before(async () => {
  dir = mkdtempSync(path.join(tmpdir(), "pg-grid-"));
  const entry = path.join(dir, "entry.ts");
  writeFileSync(
    entry,
    `export * from ${JSON.stringify(toPosix(path.join(FRONTEND, "lib/live/planner.ts")))};`
  );
  const outfile = path.join(dir, "planner.mjs");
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
  planner = await import(pathToFileURL(outfile).href);
});

after(() => {
  if (dir) rmSync(dir, { recursive: true, force: true });
});

describe("board planner", () => {
  it("has a 12 x 8 grid over 800x600", () => {
    assert.equal(planner.GRID.cols, 12);
    assert.equal(planner.GRID.rows, 8);
    assert.equal(planner.CELL.width, 800 / 12);
    assert.equal(planner.CELL.height, 75);
  });

  it("maps a board point to a cell and back", () => {
    assert.deepEqual(planner.cellOf(10, 10), { col: 0, row: 0 });
    assert.deepEqual(planner.cellOf(790, 590), { col: 11, row: 7 });
    const snapped = planner.snapPoint(40, 40);
    assert.deepEqual(snapped.cell, { col: 0, row: 0 });
    assert.equal(snapped.x, 33);
    assert.equal(snapped.y, 38);
  });

  it("keeps the title row and the caption row clear", () => {
    const grid = planner.createGrid();
    assert.equal(planner.isFree(grid, { col: 0, row: 0, cols: 12, rows: 1 }), false);
    assert.equal(planner.isFree(grid, { col: 0, row: 7, cols: 12, rows: 1 }), false);
    assert.equal(planner.isFree(grid, { col: 0, row: 1, cols: 4, rows: 2 }), true);
  });

  it("places blocks without overlap", () => {
    const grid = planner.createGrid();
    const placed = [];
    for (let i = 0; i < 8; i += 1) {
      const block = planner.placeBlock(grid, 3, 2);
      assert.ok(block, `block ${i} did not fit`);
      for (const other of placed) {
        assert.equal(planner.blockOverlaps(block, other), false, `block ${i} overlaps a placed block`);
      }
      planner.markUsed(grid, block);
      placed.push(block);
    }
    assert.equal(planner.placeBlock(grid, 12, 6), null, "a full board must report no room");
  });

  it("puts a corner note at the top right", () => {
    const grid = planner.createGrid();
    const spot = planner.placeBlockRight(grid, 4, 1);
    assert.deepEqual(spot, { col: 8, row: 1, cols: 4, rows: 1 });
    const rect = planner.blockRect(spot);
    assert.equal(rect.x, Math.round((800 / 12) * 8));
    assert.equal(rect.w, Math.round((800 / 12) * 4));
  });

  it("clamps cells that fall outside the board", () => {
    assert.deepEqual(planner.cellOf(-20, 900), { col: 0, row: 7 });
    assert.deepEqual(planner.cellCenter({ col: 99, row: -3 }), planner.cellCenter({ col: 11, row: 0 }));
  });
});
