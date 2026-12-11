// ============================================================
// Google Sheets access tests
//
// A local stub stands in for the OAuth token endpoint and the Sheets REST API,
// so the whole "admin marks the row paid → account unlocks" path runs offline.
// The service account is a throwaway RSA key generated for this test.
// ============================================================

import { spawn } from "node:child_process";
import { generateKeyPairSync } from "node:crypto";
import { createServer } from "node:http";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

const PORT = Number(process.env.SHEET_TEST_PORT ?? 4397);
const BASE = `http://127.0.0.1:${PORT}`;
const SERVER = path.join(import.meta.dirname, "..", "dist", "server.js");
const AUTH_DIR = mkdtempSync(path.join(tmpdir(), "pg-sheet-test-"));
const ADMIN_SECRET = "sheet-admin-test-secret";

const { privateKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
});

let child;
let google;
let googlePort = 0;
let serverLog = "";

const initialRows = [
  ["Name", "Email", "Status", "Amount", "Paid On", "Transaction ID"],
  ["Paid Student", "paid@example.test", "Paid", "4999", "2026-12-01", "UPI123"],
  ["Pending Student", "pending@example.test", "Pending", "", "", ""],
  ["Unknown Student", "nobody@example.test", "Paid", "4999", "2026-12-02", "UPI999"],
];

const rows = initialRows.map((row) => [...row]);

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

async function postJson(pathname, body, token, headers = {}) {
  const res = await fetch(`${BASE}${pathname}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let json = null;
  try {
    json = await res.json();
  } catch {
    // empty body
  }
  return { res, json };
}

async function register(email) {
  const { res, json } = await postJson("/api/auth/register", {
    name: "Sheet Tester",
    email,
    password: "correct-horse-9",
  });
  assert.equal(res.status, 201);
  return json;
}

async function me(token) {
  const res = await fetch(`${BASE}/api/auth/me`, {
    headers: { authorization: `Bearer ${token}` },
  });
  assert.equal(res.status, 200);
  return (await res.json()).student;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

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

      if (
        req.method === "GET" &&
        pathname === "/v4/spreadsheets/sheet_test"
      ) {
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
      AUTH_STORE_PATH: path.join(AUTH_DIR, "students.json"),
      AUTH_SECRET: "test-only-secret-value-at-least-16-chars",
      PAYMENTS_MODE: "sheet",
      PAYMENTS_REQUIRED: "true",
      PAYMENT_PRICE_INR: "4999",
      PAYMENT_SUPPORT_CONTACT: "admin@example.test",
      PAYTM_UPI_ID: "neetpg@paytm",
      GOOGLE_SHEET_ID: "sheet_test",
      GOOGLE_SHEET_TAB: "Subscriptions",
      GOOGLE_SHEET_CACHE_SECONDS: "1",
      GOOGLE_SHEET_REVOKE_ON_UNPAID: "true",
      GOOGLE_SHEETS_API_BASE: `http://127.0.0.1:${googlePort}/v4`,
      GOOGLE_SERVICE_ACCOUNT_JSON: JSON.stringify({
        client_email: "svc@example.test",
        private_key: privateKey,
        token_uri: `http://127.0.0.1:${googlePort}/token`,
      }),
      SHEET_ADMIN_SECRET: ADMIN_SECRET,
    },
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });
  child.stdout.on("data", (d) => (serverLog += d.toString()));
  child.stderr.on("data", (d) => (serverLog += d.toString()));
  await waitForHealth();
});

after(() => {
  child?.kill();
  google?.close();
  rmSync(AUTH_DIR, { recursive: true, force: true });
});

describe("sheet payment configuration", () => {
  it("reports manual sheet mode with no secrets", async () => {
    const res = await fetch(`${BASE}/api/payments/config`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.mode, "sheet");
    assert.equal(body.manual, true);
    assert.equal(body.configured, true);
    assert.equal(body.required, true);
    assert.equal(body.priceInr, 4999);
    assert.equal(body.upiId, "neetpg@paytm");
    assert.equal(body.supportContact, "admin@example.test");
    assert.equal(body.syncMinutes, 60);
    assert.equal(body.keyId, null);
    const text = JSON.stringify(body);
    assert.equal(text.includes(ADMIN_SECRET), false);
    assert.equal(text.includes("BEGIN PRIVATE KEY"), false);
  });
});

describe("student unlock", () => {
  it("unlocks an account whose row says Paid", async () => {
    const account = await register("paid@example.test");

    const { res, json } = await postJson(
      "/api/payments/refresh",
      undefined,
      account.token
    );
    assert.equal(res.status, 200);
    assert.equal(json.checked, true);
    assert.equal(json.granted, true);
    assert.equal(json.access.active, true);
    assert.equal(json.access.provider, "sheet");
    assert.equal(json.access.amountInr, 4999);
    assert.equal(json.access.reference, "UPI123");

    const student = await me(account.token);
    assert.equal(student.access.active, true);
    assert.equal(student.access.plan, "lifetime");
  });

  it("leaves a Pending account locked", async () => {
    const account = await register("pending@example.test");
    const { res, json } = await postJson(
      "/api/payments/refresh",
      undefined,
      account.token
    );
    assert.equal(res.status, 200);
    assert.equal(json.access.active, false);
  });

  it("treats a paid amount as paid when the status cell is empty", async () => {
    rows.push(["Amount Only", "amountonly@example.test", "", "4999", "", ""]);
    const account = await register("amountonly@example.test");
    const { res, json } = await postJson(
      "/api/payments/refresh",
      undefined,
      account.token
    );
    assert.equal(res.status, 200);
    assert.equal(json.access.active, true);
  });

  it("picks up a new paid row on the next session restore", async () => {
    const account = await register("late@example.test");
    assert.equal((await me(account.token)).access.active, false);

    rows.push(["Late Payer", "late@example.test", "Paid", "4999", "2026-12-10", "UPI777"]);
    await sleep(1200); // past the 1-second test cache window
    const student = await me(account.token);
    assert.equal(student.access.active, true);
    assert.equal(student.access.reference, "UPI777");
  });
});

describe("admin sync", () => {
  it("requires the admin secret", async () => {
    const missing = await postJson("/api/payments/sheet/sync", undefined);
    assert.equal(missing.res.status, 401);
    const wrong = await postJson("/api/payments/sheet/sync", undefined, null, {
      "x-admin-secret": "not-the-secret",
    });
    assert.equal(wrong.res.status, 401);
  });

  it("grants every paid row that has an account and reports unmatched emails", async () => {
    const { res, json } = await postJson("/api/payments/sheet/sync", undefined, null, {
      "x-admin-secret": ADMIN_SECRET,
    });
    assert.equal(res.status, 200);
    assert.equal(json.ok, true);
    assert.equal(json.paidEmails, 4);
    assert.equal(json.accountsMatched, 3);
    assert.equal(json.accountsGranted, 0);
    assert.equal(json.alreadyActive, 3);
    assert.equal(json.paidWithoutAccount, 1);
    assert.deepEqual(json.unmatchedEmails, ["nobody@example.test"]);
  });
});

describe("revocation from the sheet", () => {
  it("removes a sheet-granted plan when the row is explicitly Unpaid", async () => {
    const paidRow = rows.find((row) => row[1] === "paid@example.test");
    assert.ok(paidRow);
    paidRow[2] = "Unpaid";

    const account = await postJson("/api/auth/login", {
      email: "paid@example.test",
      password: "correct-horse-9",
    });
    assert.equal(account.res.status, 200);
    await sleep(1200);

    const { res, json } = await postJson(
      "/api/payments/refresh",
      undefined,
      account.json.token
    );
    assert.equal(res.status, 200);
    assert.equal(json.revoked, true);
    assert.equal(json.access.active, false);
  });
});

describe("sheet shape errors", () => {
  it("returns an actionable error when the header has no Email column", async () => {
    rows.length = 0;
    rows.push(["Name", "Status"], ["Broken", "Paid"]);
    const { res, json } = await postJson("/api/payments/sheet/sync", undefined, null, {
      "x-admin-secret": ADMIN_SECRET,
    });
    assert.equal(res.status, 503);
    assert.match(json.error, /Email column/i);
  });
});
