#!/usr/bin/env node
/**
 * Fails when the two copies of the knowledge base drift apart.
 *
 * frontend/shared/data/kb and backend/shared/data/kb hold the same files
 * (subjects, videos, PYQs and their provenance rules). The duplication is deliberate: it lets each
 * folder build without reading anything outside itself. This check is what keeps
 * the copies honest. It touches nothing and is safe to run any time.
 *
 *   node scripts/check-kb-sync.mjs      (from frontend/, or: npm run check:kb)
 *
 * Exit codes: 0 = identical, 1 = different or missing.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const FRONTEND_DIR = dirname(dirname(fileURLToPath(import.meta.url)));
const SOURCE = join(FRONTEND_DIR, "shared", "data", "kb");
const MIRROR = join(FRONTEND_DIR, "..", "backend", "shared", "data", "kb");
const RESYNC = "cp frontend/shared/data/kb/*.ts backend/shared/data/kb/";

/** Relative paths of every file under dir, sorted, so both listings are comparable. */
function listFiles(dir) {
  const out = [];
  const walk = (current) => {
    for (const entry of readdirSync(current).sort()) {
      const full = join(current, entry);
      if (statSync(full).isDirectory()) walk(full);
      else out.push(relative(dir, full).replace(/\\/g, "/"));
    }
  };
  walk(dir);
  return out.sort();
}

function fail(lines) {
  console.error("KB SYNC FAILED");
  for (const line of lines) console.error(`  ${line}`);
  console.error(`\nKeep the copies identical: ${RESYNC}`);
  process.exit(1);
}

for (const dir of [SOURCE, MIRROR]) {
  try {
    if (!statSync(dir).isDirectory()) fail([`${dir} is not a directory`]);
  } catch {
    fail([`missing folder: ${dir}`]);
  }
}

const sourceFiles = listFiles(SOURCE);
const mirrorFiles = listFiles(MIRROR);
const onlySource = sourceFiles.filter((f) => !mirrorFiles.includes(f));
const onlyMirror = mirrorFiles.filter((f) => !sourceFiles.includes(f));
const differing = sourceFiles.filter(
  (f) =>
    mirrorFiles.includes(f) &&
    !readFileSync(join(SOURCE, f)).equals(readFileSync(join(MIRROR, f)))
);

if (onlySource.length || onlyMirror.length || differing.length) {
  fail([
    ...onlySource.map((f) => `only in frontend/shared/data/kb: ${f}`),
    ...onlyMirror.map((f) => `only in backend/shared/data/kb: ${f}`),
    ...differing.map((f) => `content differs: ${f}`),
  ]);
}

console.log(
  `KB in sync: ${sourceFiles.length} file(s) identical in frontend/shared/data/kb and ` +
    `backend/shared/data/kb (${sourceFiles.join(", ")}).`
);
