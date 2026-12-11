// ============================================================
// Payment tests
//
// A tiny HTTP stub stands in for Razorpay (orders + payment lookup), so the
// full order → checkout → verify → unlock path runs offline. A webhook test
// covers the second way access can be granted.
// ============================================================

import { spawn } from "node:child_process";
import { createHmac } from "node:crypto";
import { createServer } from "node:http";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

const PORT = Number(process.env.PAYMENT_TEST_PORT ?? 4398);
const BASE = `http://127.0.0.1:${PORT}`;
const SERVER = path.join(import.meta.dirname, "..", "dist", "server.js");
const AUTH_DIR = mkdtempSync(path.join(tmpdir(), "pg-payments-test-"));

const PRICE_PAISE = 499_900;
const KEY_SECRET = "test-key-secret";
const WEBHOOK_SECRET = "test-webhook-secret";

let child;
let gateway;
let serverLog = "";
let gatewayPort = 0;
let lastOrderId = "";
let orderCount = 0;
let buyer;
let buyerOrder;

const sign = (value, secret) => createHmac("sha256", secret).update(value).digest("hex");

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

async function postJson(pathname, body, token) {
  const res = await fetch(`${BASE}${pathname}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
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
    name: "Payment Tester",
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

before(async () => {
  gateway = createServer((req, res) => {
    let raw = "";
    req.on("data", (chunk) => (raw += chunk));
    req.on("end", () => {
      res.setHeader("content-type", "application/json");

      if (req.method === "POST" && req.url === "/v1/orders") {
        const body = raw ? JSON.parse(raw) : {};
        orderCount += 1;
        lastOrderId = `order_test_${orderCount}`;
        res.end(
          JSON.stringify({
            id: lastOrderId,
            amount: body.amount,
            currency: body.currency,
            status: "created",
            receipt: body.receipt,
          })
        );
        return;
      }

      if (req.method === "GET" && req.url?.startsWith("/v1/payments/")) {
        res.end(
          JSON.stringify({
            id: req.url.split("/").pop(),
            order_id: lastOrderId,
            amount: PRICE_PAISE,
            currency: "INR",
            status: "captured",
          })
        );
        return;
      }

      res.statusCode = 404;
      res.end(JSON.stringify({ error: { description: "Unknown stub route" } }));
    });
  });

  await new Promise((resolve) => gateway.listen(0, "127.0.0.1", resolve));
  gatewayPort = gateway.address().port;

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
      PAYMENTS_MODE: "razorpay",
      PAYMENTS_REQUIRED: "true",
      PAYMENT_PRICE_INR: "4999",
      RAZORPAY_KEY_ID: "rzp_test_stub",
      RAZORPAY_KEY_SECRET: KEY_SECRET,
      RAZORPAY_WEBHOOK_SECRET: WEBHOOK_SECRET,
      RAZORPAY_API_BASE: `http://127.0.0.1:${gatewayPort}/v1`,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  child.stdout.on("data", (d) => (serverLog += d.toString()));
  child.stderr.on("data", (d) => (serverLog += d.toString()));
  await waitForHealth();
});

after(() => {
  child?.kill();
  gateway?.close();
  rmSync(AUTH_DIR, { recursive: true, force: true });
});

describe("payment configuration", () => {
  it("advertises the price and public key but never a secret", async () => {
    const res = await fetch(`${BASE}/api/payments/config`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.mode, "razorpay");
    assert.equal(body.configured, true);
    assert.equal(body.required, true);
    assert.equal(body.priceInr, 4999);
    assert.equal(body.currency, "INR");
    assert.equal(body.keyId, "rzp_test_stub");
    const text = JSON.stringify(body);
    assert.equal(text.includes(KEY_SECRET), false);
    assert.equal(text.includes(WEBHOOK_SECRET), false);
  });
});

describe("checkout flow", () => {
  it("creates an order for a signed-in student", async () => {
    const account = await register("buyer@example.test");
    assert.equal((await me(account.token)).access.active, false);

    const { res, json } = await postJson(
      "/api/payments/order",
      {},
      account.token
    );
    assert.equal(res.status, 200);
    assert.ok(json.orderId.startsWith("order_"));
    assert.equal(json.amount, PRICE_PAISE);
    assert.equal(json.currency, "INR");
    assert.equal(json.keyId, "rzp_test_stub");
    assert.equal(JSON.stringify(json).includes(KEY_SECRET), false);

    // Keep the student for the next tests in this describe.
    buyer = account;
    buyerOrder = json;
  });

  it("rejects a forged signature without unlocking the account", async () => {
    const account = buyer;
    const order = buyerOrder;
    const { res } = await postJson(
      "/api/payments/verify",
      {
        razorpay_order_id: order.orderId,
        razorpay_payment_id: "pay_test_forged",
        razorpay_signature: "0".repeat(64),
      },
      account.token
    );
    assert.equal(res.status, 400);
    assert.equal((await me(account.token)).access.active, false);
  });

  it("verifies a real checkout and grants lifetime access", async () => {
    const account = buyer;
    const order = buyerOrder;
    const paymentId = "pay_test_good";
    const signature = sign(`${order.orderId}|${paymentId}`, KEY_SECRET);

    const { res, json } = await postJson(
      "/api/payments/verify",
      {
        razorpay_order_id: order.orderId,
        razorpay_payment_id: paymentId,
        razorpay_signature: signature,
      },
      account.token
    );
    assert.equal(res.status, 200);
    assert.equal(json.access.active, true);
    assert.equal(json.access.amountInr, 4999);
    assert.equal(json.access.provider, "razorpay");
    assert.equal(json.access.reference, paymentId);

    const student = await me(account.token);
    assert.equal(student.access.active, true);
    assert.equal(student.access.plan, "lifetime");
  });

  it("does not sell the plan twice", async () => {
    const account = buyer;
    const { res, json } = await postJson("/api/payments/order", {}, account.token);
    assert.equal(res.status, 409);
    assert.equal(json.access.active, true);
  });

  it("refuses the demo endpoint when a gateway is configured", async () => {
    const account = await register("demo-attempt@example.test");
    const { res } = await postJson("/api/payments/demo-unlock", {}, account.token);
    assert.equal(res.status, 404);
  });
});

describe("webhook", () => {
  it("rejects an unsigned webhook", async () => {
    const body = JSON.stringify({ event: "payment.captured" });
    const res = await fetch(`${BASE}/api/payments/webhook`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-razorpay-signature": "0".repeat(64),
      },
      body,
    });
    assert.equal(res.status, 400);
  });

  it("unlocks the account named in notes.studentId", async () => {
    const account = await register("webhook-buyer@example.test");
    const body = JSON.stringify({
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: "pay_webhook_1",
            order_id: "order_webhook_1",
            status: "captured",
            amount: PRICE_PAISE,
            currency: "INR",
            notes: { studentId: account.student.id },
          },
        },
      },
    });
    const signature = sign(body, WEBHOOK_SECRET);
    const res = await fetch(`${BASE}/api/payments/webhook`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-razorpay-signature": signature,
      },
      body,
    });
    assert.equal(res.status, 200);

    const student = await me(account.token);
    assert.equal(student.access.active, true);
    assert.equal(student.access.reference, "pay_webhook_1");

    // A retried webhook must not change the receipt or fail.
    const retry = await fetch(`${BASE}/api/payments/webhook`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-razorpay-signature": signature,
      },
      body,
    });
    assert.equal(retry.status, 200);
    assert.equal((await me(account.token)).access.reference, "pay_webhook_1");
  });

  it("ignores a webhook whose amount is below the plan price", async () => {
    const account = await register("underpaid@example.test");
    const body = JSON.stringify({
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: "pay_underpaid",
            order_id: "order_underpaid",
            status: "captured",
            amount: 100,
            currency: "INR",
            notes: { studentId: account.student.id },
          },
        },
      },
    });
    const res = await fetch(`${BASE}/api/payments/webhook`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-razorpay-signature": sign(body, WEBHOOK_SECRET),
      },
      body,
    });
    assert.equal(res.status, 200);
    assert.equal((await me(account.token)).access.active, false);
  });
});
