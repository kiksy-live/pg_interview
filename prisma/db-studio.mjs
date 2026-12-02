#!/usr/bin/env node
// Thin wrapper around `prisma studio`.
// .env.local is loaded by the npm script through Node's built-in
// --env-file-if-exists (see package.json).
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);

// Resolve the CLI from the installed package's own `bin` field rather than
// hard-coding node_modules/prisma/build/index.js.
function prismaCliPath() {
  try {
    const pkgPath = require.resolve("prisma/package.json");
    const pkg = require(pkgPath);
    const bin = typeof pkg.bin === "string" ? pkg.bin : pkg.bin?.prisma;
    return bin ? join(dirname(pkgPath), bin) : null;
  } catch {
    return null;
  }
}

// Studio needs a reachable database, so fail early with a clear message.
if (!process.env.DATABASE_URL) {
  console.error("Prisma database is not configured: set DATABASE_URL in .env.local to open Prisma Studio.");
  process.exit(1);
}

const cli = prismaCliPath();
if (!cli) {
  console.error("Could not locate the Prisma CLI. Run `npm install` and try again.");
  process.exit(1);
}

const child = spawn(process.execPath, [cli, "studio", ...process.argv.slice(2)], {
  stdio: "inherit",
});

child.on("exit", (code) => {
  process.exitCode = code ?? 1;
});
child.on("error", () => {
  process.exitCode = 1;
});
