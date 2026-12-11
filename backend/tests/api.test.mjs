// ============================================================
// Backend API tests — node:test (no extra dependencies)
//
// Runs the built server (dist/server.js) as a child process on a spare port
// and exercises the real HTTP surface. Run with: npm test
// ============================================================

import { spawn } from "node:child_process";
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const PORT = Number(process.env.TEST_PORT ?? 4399);
const BASE = `http://127.0.0.1:${PORT}`;
const SERVER = path.join(import.meta.dirname, "..", "dist", "server.js");
const AUTH_DIR = mkdtempSync(path.join(tmpdir(), "pg-auth-test-"));

let child;
let serverLog = "";
let authToken = "";

async function waitForHealth(timeoutMs = 20_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${BASE}/api/health`);
      if (res.ok || res.status === 503) return;
    } catch {
      // not listening yet
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`Server did not start.\n${serverLog}`);
}

before(async () => {
  child = spawn(process.execPath, [SERVER], {
    cwd: path.join(import.meta.dirname, ".."),
    env: {
      ...process.env,
      PORT: String(PORT),
      NODE_ENV: "test",
      CORS_ORIGINS: "https://allowed.example",
      // Force the bank path here; the database path is covered by
      // tests/pyq-source.test.mjs with injected rows.
      DATABASE_URL: "",
      // Keep test accounts out of the real local store.
      AUTH_STORE: "file",
      AUTH_STORE_PATH: path.join(AUTH_DIR, "students.json"),
      AUTH_SECRET: "test-only-secret-value-at-least-16-chars",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  child.stdout.on("data", (d) => (serverLog += d.toString()));
  child.stderr.on("data", (d) => (serverLog += d.toString()));
  await waitForHealth();
});

after(() => {
  child?.kill();
  rmSync(AUTH_DIR, { recursive: true, force: true });
});

describe("health", () => {
  it("reports the real knowledge-base state", async () => {
    const res = await fetch(`${BASE}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, "ok");
    assert.equal(body.checks.knowledgeBase.ok, true);
    assert.equal(body.checks.knowledgeBase.subjects, 19);
    assert.ok(body.checks.knowledgeBase.topics > 0);
    // Must not leak configuration values.
    assert.equal(JSON.stringify(body).includes("AIza"), false);
  });

  it("is also served at /health", async () => {
    const res = await fetch(`${BASE}/health`);
    assert.equal(res.status, 200);
  });
});

describe("topics", () => {
  it("lists all 19 subjects", async () => {
    const res = await fetch(`${BASE}/api/topics`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.totalSubjects, 19);
    assert.equal(body.subjects.length, 19);
  });

  it("returns one topic by id", async () => {
    const res = await fetch(`${BASE}/api/topics?topicId=anatomy-heart`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.topic.id, "anatomy-heart");
    assert.equal(body.subject.id, "anatomy");
  });

  it("404s an unknown topic", async () => {
    const res = await fetch(`${BASE}/api/topics?topicId=does-not-exist`);
    assert.equal(res.status, 404);
  });

  it("404s an unknown subject", async () => {
    const res = await fetch(`${BASE}/api/topics?subjectId=nope`);
    assert.equal(res.status, 404);
  });
});

describe("viva", () => {
  it("starts on a real-mesh topic (regression: threw before the null-safety fix)", async () => {
    const res = await fetch(`${BASE}/api/viva`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ topicId: "anatomy-heart", action: "start" }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(body.examinerQuestion.length > 0);
  });

  it("continues and scores an answer deterministically without an API key", async () => {
    const res = await fetch(`${BASE}/api/viva`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        topicId: "obgyn-labour",
        action: "continue",
        history: [{ role: "examiner", content: "Define labour." }],
        studentAnswer: "Labour is the process of expulsion of the fetus from the uterus after viability.",
      }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(body.examinerQuestion.length > 0);
    assert.equal(typeof body.score, "number");
    assert.ok(body.score >= 0 && body.score <= 10);
  });

  it("400s when studentAnswer is missing", async () => {
    const res = await fetch(`${BASE}/api/viva`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ topicId: "anatomy-heart", action: "continue" }),
    });
    assert.equal(res.status, 400);
  });

  it("400s an unknown action", async () => {
    const res = await fetch(`${BASE}/api/viva`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ topicId: "anatomy-heart", action: "explode" }),
    });
    assert.equal(res.status, 400);
  });
});

describe("videos and pyq", () => {
  it("returns topic-scoped videos", async () => {
    const res = await fetch(`${BASE}/api/videos?topicId=anatomy-heart`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(Array.isArray(body.videos));
    assert.ok(body.videos.every((v) => String(v.url).includes("http")));
  });

  it("answers a free-text video query without crashing", async () => {
    const res = await fetch(`${BASE}/api/videos?q=coronary%20anatomy`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(Array.isArray(body.videos));
  });

  it("filters PYQs by subject", async () => {
    const res = await fetch(`${BASE}/api/pyq?subjectId=anatomy`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(body.count >= 0);
    assert.ok(body.questions.every((q) => q.subjectId === "anatomy"));
  });

  it("serves the same provenance labels the UI shows", async () => {
    const res = await fetch(`${BASE}/api/pyq?subjectId=anatomy`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(body.questions.length > 0);
    for (const q of body.questions) {
      assert.ok(q.provenance, `${q.id} has no provenance`);
      assert.equal(q.provenance.label, "Unverified — source not recorded");
      assert.equal(q.provenance.shortLabel, "Unverified");
      assert.equal(typeof q.provenance.description, "string");
      assert.equal(q.isVerifiedPyq, false);
      // An unverified question must not present its exam/year as confirmed.
      assert.ok(q.examYearLabel.endsWith("(unconfirmed)"), q.examYearLabel);
    }
    assert.equal(body.verifiedPyq, 0);
    assert.equal(body.source, "bank");
  });

  it("serves a trend report that refuses to rank unverified questions", async () => {
    const [trendRes, pyqRes] = await Promise.all([
      fetch(`${BASE}/api/pyq/trends`),
      fetch(`${BASE}/api/pyq`),
    ]);
    assert.equal(trendRes.status, 200);
    assert.equal(pyqRes.status, 200);

    const report = await trendRes.json();
    const bank = await pyqRes.json();

    assert.equal(report.source, "bank");

    // Rule text and the refused-claims list are internal to the module.
    assert.equal(report.rules, undefined);
    assert.equal(report.forbiddenClaims, undefined);

    // The report must cover the same bank and use the same gate as /api/pyq.
    assert.equal(report.bankQuestions, bank.count);
    assert.equal(report.eligibleQuestions, bank.verifiedPyq);
    assert.equal(
      Object.values(report.excluded).reduce((a, b) => a + b, 0) +
        report.eligibleQuestions,
      report.bankQuestions
    );

    // No verified sourced question exists, so nothing may be presented as a
    // repetition trend or a priority.
    assert.equal(report.eligibleQuestions, 0);
    assert.equal(report.insufficientEvidence, true);
    assert.equal(report.highYield.ranked.length, 0);
    assert.deepEqual(report.highYield.unranked, []);
    assert.equal(report.topics.filter((t) => t.state === "repeated").length, 0);
    assert.ok(report.topics.every((t) => typeof t.note === "string" && t.note.length > 0));
    assert.match(report.highYield.caveat, /does not predict/);
    assert.deepEqual(report.unmappedTopicIds, []);
    assert.match(report.headline, /no repetition trend or high-yield priority/);
  });
});

describe("embed", () => {
  it("runs retrieval and clamps topK", async () => {
    const res = await fetch(`${BASE}/api/embed`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ query: "heart valves", topK: 1000 }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.indexed, true);
    assert.ok(body.returned <= 20);
  });
});

describe("errors and limits", () => {
  it("404s an unknown API path", async () => {
    const res = await fetch(`${BASE}/api/definitely-not-a-route`);
    assert.equal(res.status, 404);
  });

  it("400s malformed JSON instead of 500", async () => {
    const res = await fetch(`${BASE}/api/viva`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{not json",
    });
    assert.equal(res.status, 400);
  });

  it("rejects an over-long query string", async () => {
    const long = "a".repeat(5000);
    const res = await fetch(`${BASE}/api/describe?topicId=${long}`);
    assert.equal(res.status, 400);
  });
});

describe("student accounts", () => {
  const email = "student@example.com";
  const password = "correct-horse-9";

  it("rejects a short password", async () => {
    const res = await fetch(`${BASE}/api/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Test Student", email, password: "short" }),
    });
    assert.equal(res.status, 400);
  });

  it("registers and returns a session", async () => {
    const res = await fetch(`${BASE}/api/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Test Student", email, password }),
    });
    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.student.email, email);
    assert.equal(body.student.name, "Test Student");
    assert.ok(body.token.length > 20);
    // The stored hash must never travel to the client.
    assert.equal(JSON.stringify(body).includes("scrypt$"), false);
    authToken = body.token;
  });

  it("rejects a duplicate email", async () => {
    const res = await fetch(`${BASE}/api/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Someone Else", email, password }),
    });
    assert.equal(res.status, 409);
  });

  it("rejects a wrong password without revealing the account", async () => {
    const res = await fetch(`${BASE}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password: "not-the-password" }),
    });
    assert.equal(res.status, 401);
    const body = await res.json();
    assert.equal(body.error, "Invalid email or password");
  });

  it("signs in with the right password", async () => {
    const res = await fetch(`${BASE}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(body.token.length > 20);
    authToken = body.token;
  });

  it("requires a token for the account endpoint", async () => {
    const res = await fetch(`${BASE}/api/auth/me`);
    assert.equal(res.status, 401);
  });

  it("restores the signed-in student", async () => {
    const res = await fetch(`${BASE}/api/auth/me`, {
      headers: { authorization: `Bearer ${authToken}` },
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.student.email, email);
  });

  it("saves and returns the learning record", async () => {
    const now = Date.now();
    const res = await fetch(`${BASE}/api/me/progress`, {
      method: "PUT",
      headers: {
        authorization: `Bearer ${authToken}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        progress: {
          viewed: ["anatomy-heart", "not-a-real-topic"],
          scores: { "anatomy-heart": { correct: 3, total: 4 } },
          attempts: [],
          history: [
            { topicId: "anatomy-heart", subjectId: "anatomy", at: now, opens: 2 },
          ],
          revision: {},
          updatedAt: now,
        },
      }),
    });
    assert.equal(res.status, 200);
    const saved = await res.json();
    assert.deepEqual(saved.progress.viewed, ["anatomy-heart"]);
    assert.equal(saved.progress.scores["anatomy-heart"].correct, 3);
    assert.equal(saved.progress.history[0].topicId, "anatomy-heart");

    const restored = await fetch(`${BASE}/api/me/progress`, {
      headers: { authorization: `Bearer ${authToken}` },
    });
    assert.equal(restored.status, 200);
    const body = await restored.json();
    assert.deepEqual(body.progress.viewed, ["anatomy-heart"]);
    assert.equal(typeof body.updatedAt, "number");
  });

  it("logout invalidates existing tokens", async () => {
    const out = await fetch(`${BASE}/api/auth/logout`, {
      method: "POST",
      headers: { authorization: `Bearer ${authToken}` },
    });
    assert.equal(out.status, 200);

    const me = await fetch(`${BASE}/api/auth/me`, {
      headers: { authorization: `Bearer ${authToken}` },
    });
    assert.equal(me.status, 401);
  });
});

describe("security", () => {
  it("sends baseline security headers", async () => {
    const res = await fetch(`${BASE}/api/health`);
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
    assert.equal(res.headers.get("x-frame-options"), "DENY");
    assert.equal(res.headers.get("x-powered-by"), null);
    assert.ok(res.headers.get("x-request-id"));
  });

  it("echoes an allowed CORS origin", async () => {
    const res = await fetch(`${BASE}/api/topics`, {
      headers: { origin: "https://allowed.example" },
    });
    assert.equal(res.headers.get("access-control-allow-origin"), "https://allowed.example");
  });

  it("does not allow a foreign origin", async () => {
    const res = await fetch(`${BASE}/api/topics`, {
      headers: { origin: "https://evil.example" },
    });
    assert.equal(res.headers.get("access-control-allow-origin"), null);
  });
});
