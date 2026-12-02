#!/usr/bin/env node
// Thin wrapper around `prisma db push`.
// .env.local is loaded by the npm script through Node's built-in
// --env-file-if-exists (see package.json), so no dotenv preload is needed here.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);

// Resolve the CLI from the installed package's own `bin` field rather than
// hard-coding node_modules/prisma/build/index.js, so a packaging change in the
// Prisma release cannot silently break this script.
export function prismaCliPath() {
  try {
    const pkgPath = require.resolve("prisma/package.json");
    const pkg = require(pkgPath);
    const bin = typeof pkg.bin === "string" ? pkg.bin : pkg.bin?.prisma;
    return bin ? join(dirname(pkgPath), bin) : null;
  } catch {
    return null;
  }
}

// Fail early with a clear message when no database is configured, instead of a
// hard Prisma engine crash.
if (!process.env.DATABASE_URL) {
  console.error("Prisma database is not configured: set DATABASE_URL in .env.local (a PostgreSQL connection string).");
  console.error("Without a database, the app falls back to the JSON file store and does not require this command.");
  process.exit(1);
}

const cli = prismaCliPath();
if (!cli) {
  console.error("Could not locate the Prisma CLI. Run `npm install` and try again.");
  process.exit(1);
}

const child = spawn(process.execPath, [cli, "db", "push", ...process.argv.slice(2)], {
  stdio: "inherit",
});

child.on("exit", (code) => {
  process.exitCode = code ?? 1;
});
child.on("error", () => {
  process.exitCode = 1;
});
