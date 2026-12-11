// ============================================================
// Scheduled sheet sync
//
// The server must unlock a paid account even when the student never opens the
// app. This suite runs with a ~1.2-second interval and checks the account store
// on disk directly, so a passing test proves the timer did the work — not a
// request, session restore or "check access" click.
// ============================================================

import { spawn } from "node:child_process";
import { generateKeyPairSync } from "node:crypto";
import { createServer } from "node:http";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

const PORT = Number(process.env.SHEET_SCHEDULER_TEST_PORT ?? 4413);
const BASE = `http://127.0.0.1:${PORT}`;
const SERVER = path.join(import.meta.dirname, "..", "dist", "server.js");
const AUTH_DIR = mkdtempSync(path.join(tmpdir(), "pg-sheet-scheduler-"));
const STORE = path.join(AUTH_DIR, "students.json");
const ACCOUNT_EMAIL = "scheduler@example.test";

const { privateKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
});

let child;
let google;
let googlePort = 0;
let serverLog = "";

const rows = [
  ["Name", "Email", "Status", "Amount", "Transaction ID"],
  ["Scheduled Student", ACCOUNT_EMAIL, "Pending", "", ""],
];

async function waitForHealth(timeoutMs = 20_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${BASE}/api/health`);
      if (res.ok || res.status === 503) return;
    } catch {
      // not listening yet
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error(`Server did not start.\n${serverLog}`);
}

async function register(email) {
  const res = await fetch(`${BASE}/api/auth/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      name: "Scheduled Tester",
      email,
      password: "correct-horse-9",
    }),
  });
  assert.equal(res.status, 201);
  const body = await res.json();
  // Register returns the new account; the sheet sync timer must supply access.
  assert.equal(body.student.access.active, false);
  return body;
}

/** Read the JSON store on disk without making an API request. */
function accessInStore(email) {
  try {
    const parsed = JSON.parse(readFileSync(STORE, "utf8"));
    const row = parsed.students?.find((student) => student.email === email);
    return row?.access ?? null;
  } catch {
    return undefined; // file not written yet
  }
}

async function waitFor(predicate, timeoutMs = 12_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const value = predicate();
    if (value) return value;
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  return null;
}

before(async () => {
  google = createServer((req, res) => {
    let raw = "";
    req.on("data", (chunk) => (raw += chunk));
    req.on("end", () => {
      const url = new URL(req.url, "http://stub");
      const pathname = decodeURIComponent(url.pathname);
      res.setHeader("content-type", "application/json");

      if (req.method === "POST" && pathname === "/token") {
        res.end(JSON.stringify({ access_token: "stub-token", expires_in: 3600 }));
        return;
      }
      if (req.method === "GET" && pathname === "/v4/spreadsheets/sheet_test") {
        res.end(
          JSON.stringify({
            sheets: [{ properties: { title: "Subscriptions", index: 0 } }],
          })
        );
        return;
      }
      if (
        req.method === "GET" &&
        pathname === "/v4/spreadsheets/sheet_test/values/'Subscriptions'!A1:Z2000"
      ) {
        res.end(JSON.stringify({ values: rows }));
        return;
      }
      res.statusCode = 404;
      res.end(JSON.stringify({ error: { message: "Unknown stub route" } }));
    });
  });

  await new Promise((resolve) => google.listen(0, "127.0.0.1", resolve));
  googlePort = google.address().port;

  child = spawn(process.execPath, [SERVER], {
    cwd: path.join(import.meta.dirname, ".."),
    env: {
      ...process.env,
      PORT: String(PORT),
      NODE_ENV: "test",
      DATABASE_URL: "",
      AUTH_STORE: "file",
      AUTH_STORE_PATH: STORE,
      AUTH_SECRET: "test-only-secret-value-at-least-16-chars",
      PAYMENTS_MODE: "sheet",
      PAYMENTS_REQUIRED: "true",
      PAYMENT_PRICE_INR: "4999",
      GOOGLE_SHEET_ID: "sheet_test",
      GOOGLE_SHEET_TAB: "Subscriptions",
      GOOGLE_SHEET_CACHE_SECONDS: "1",
      // ~1.2s between runs, first run after 1s: the test stays fast.
      SHEET_SYNC_INTERVAL_MINUTES: "0.02",
      SHEET_SYNC_STARTUP_DELAY_SECONDS: "1",
      GOOGLE_SHEETS_API_BASE: `http://127.0.0.1:${googlePort}/v4`,
      GOOGLE_SERVICE_ACCOUNT_JSON: JSON.stringify({
        client_email: "svc@example.test",
        private_key: privateKey,
        token_uri: `http://127.0.0.1:${googlePort}/token`,
      }),
    },
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });
  child.stdout.on("data", (d) => (serverLog += d.toString()));
  child.stderr.on("data", (d) => (serverLog += d.toString()));
  await waitForHealth();

  // Guard against a stale process on this port: the server we talk to must be
  // the sheet-mode instance we just started.
  const config = await (await fetch(`${BASE}/api/payments/config`)).json();
  if (config.mode !== "sheet") {
    throw new Error(`Expected sheet mode on ${BASE}, got ${config.mode}. ${serverLog}`);
  }
});

after(() => {
  child?.kill();
  google?.close();
  rmSync(AUTH_DIR, { recursive: true, force: true });
});

describe("hourly sheet sync", () => {
  it("leaves a Pending account locked across scheduled runs", async () => {
    await register(ACCOUNT_EMAIL);

    // Give at least one timer run time to complete; access must stay null.
    await new Promise((resolve) => setTimeout(resolve, 2600));
    assert.equal(accessInStore(ACCOUNT_EMAIL), null);
  });

  it("grants access from the timer alone when the row becomes Paid", async () => {
    const row = rows.find((entry) => entry[1] === ACCOUNT_EMAIL);
    assert.ok(row);
    row[2] = "Paid";
    row[3] = "4999";
    row[4] = "UPI-SCHEDULED-1";

    // No API request here: only the background scheduler can unlock the file.
    const access = await waitFor(() => accessInStore(ACCOUNT_EMAIL));
    assert.ok(access, "scheduled sync did not grant access");
    assert.equal(access.plan, "lifetime");
    assert.equal(access.provider, "sheet");
    assert.equal(access.amountPaise, 499900);
    assert.equal(access.reference, "UPI-SCHEDULED-1");
  });

  it("is idempotent: a later run does not replace the receipt", async () => {
    const first = accessInStore(ACCOUNT_EMAIL);
    assert.ok(first);
    await new Promise((resolve) => setTimeout(resolve, 2600));
    const later = accessInStore(ACCOUNT_EMAIL);
    assert.deepEqual(later, first);
  });
});
