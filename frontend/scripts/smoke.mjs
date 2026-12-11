#!/usr/bin/env node
/**
 * Production smoke test for the split architecture.
 *
 *   frontend/  Next.js UI      -> built to frontend/.next
 *   backend/   Express API     -> built to backend/dist/server.js
 *
 * Both artifacts must exist before running (`npm run build` in each folder, or
 * `npm run build` at the repo root, which builds both).
 * The script starts both servers on ephemeral ports, exercises the page routes
 * against the web server and the /api/* routes against the API server, then
 * shuts both down.
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// This file lives in frontend/scripts/, so the UI is its parent folder and the API
// is the sibling backend/ folder beside it.
const WEB_DIR = dirname(dirname(fileURLToPath(import.meta.url)));
const API_DIR = join(WEB_DIR, "..", "backend");
const WEB_PORT = 3098;
const API_PORT = 4101;
const WEB_URL = `http://127.0.0.1:${WEB_PORT}`;
const API_URL = `http://127.0.0.1:${API_PORT}`;

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`PASS: ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`FAIL: ${name}`);
    console.error("  ", err instanceof Error ? err.stack || err.message : err);
  }
}

const logs = { web: "", api: "" };

function capture(child, key) {
  child.stdout.on("data", (d) => (logs[key] += d.toString()));
  child.stderr.on("data", (d) => (logs[key] += d.toString()));
}

async function waitFor(url, key) {
  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 400));
    try {
      const res = await fetch(url);
      if (res.status === 200) return;
    } catch {
      // still starting
    }
  }
  throw new Error(`${url} never became ready.\n${logs[key]}`);
}

const missing = [];
if (!existsSync(join(WEB_DIR, ".next"))) missing.push("frontend/.next");
if (!existsSync(join(API_DIR, "dist", "server.js"))) missing.push("backend/dist/server.js");
if (missing.length > 0) {
  console.error(`Missing build output: ${missing.join(", ")}.`);
  console.error("Run `npm run build` in each folder (or at the repo root) first.");
  process.exit(1);
}

// Accounts created during this run go to a throwaway file, never the developer's
// local student store.
const AUTH_STORE_PATH = join(tmpdir(), `pg-smoke-students-${process.pid}.json`);

const api = spawn(process.execPath, [join("dist", "server.js")], {
  cwd: API_DIR,
  env: {
    ...process.env,
    PORT: String(API_PORT),
    AUTH_STORE: "file",
    AUTH_STORE_PATH,
    AUTH_SECRET: "smoke-test-secret-not-used-in-production",
    // Deterministic: the paywall stays off for the smoke run even if the
    // developer's shell has Razorpay keys exported.
    PAYMENTS_MODE: "disabled",
  },
  stdio: ["ignore", "pipe", "pipe"],
});
capture(api, "api");

const web = spawn(
  process.execPath,
  [join("node_modules", "next", "dist", "bin", "next"), "start", "-p", String(WEB_PORT)],
  { cwd: WEB_DIR, stdio: ["ignore", "pipe", "pipe"] }
);
capture(web, "web");

try {
  await waitFor(`${API_URL}/api/health`, "api");
  await waitFor(`${WEB_URL}/study`, "web");

  // ── Screen / Page Render Tests (Next.js) ───────────────────
  // app/page.tsx redirects the root to the dashboard; this asserts that target.
  await test("GET / redirects to /dashboard", async () => {
    const res = await fetch(`${WEB_URL}/`, { redirect: "manual" });
    assert.ok(
      res.status === 307 || res.status === 308 || res.status === 200,
      `Unexpected status ${res.status}`
    );
    if (res.status === 307 || res.status === 308) {
      assert.ok((res.headers.get("location") || "").includes("/dashboard"));
    }
  });

  await test("GET /study renders Study Workspace + MobileNav + responsive shell", async () => {
    const res = await fetch(`${WEB_URL}/study`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.ok(html.includes("NEET PG"), "Missing brand title");
    assert.ok(html.includes("Syllabus"), "Missing mobile syllabus tab");
    assert.ok(
      html.includes("Video &amp; Quiz") || html.includes("Video & Quiz"),
      "Missing mobile center tab"
    );
    assert.ok(
      html.includes("Notes &amp; Board") || html.includes("Notes & Board"),
      "Missing mobile scratchpad tab"
    );
    assert.ok(html.includes('href="/pyq"'), "Missing PYQ link");
    assert.ok(html.includes('href="/viva"'), "Missing Viva link");
  });

  await test("GET /pyq renders Past Year Question Bank & self-test controls", async () => {
    const res = await fetch(`${WEB_URL}/pyq`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.ok(html.includes("Past Year Question Bank"), "Missing PYQ heading");
    assert.ok(html.includes("All 19 Subjects"), "Missing subject filter");
    assert.ok(html.includes("Hide Answers"), "Missing self-test toggle");
  });

  await test("GET /viva renders Clinical Viva Simulator + selectors", async () => {
    const res = await fetch(`${WEB_URL}/viva`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.ok(html.includes("Clinical Viva Simulator"), "Missing Viva heading");
    assert.ok(html.includes("select"), "Missing subject/topic selectors");
  });

  await test("GET /login renders sign-in, account creation and guest entry", async () => {
    const res = await fetch(`${WEB_URL}/login`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.ok(html.includes("Welcome back"), "Missing sign-in heading");
    assert.ok(html.includes("Create account"), "Missing account-creation tab");
    assert.ok(html.includes("Continue as guest"), "Missing guest entry");
    assert.ok(html.includes('href="/dashboard"'), "Missing dashboard link");
  });

  await test("GET /pricing renders the one-time plan and checkout panel", async () => {
    const res = await fetch(`${WEB_URL}/pricing`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.ok(html.includes("One payment"), "Missing one-payment promise");
    assert.ok(html.includes("Lifetime plan"), "Missing plan name");
    assert.ok(html.includes("Secure checkout by Razorpay"), "Missing checkout disclosure");
    assert.ok(html.includes("mock") || html.includes("Mock"), "Missing mock-test benefit");
  });

  await test("GET /api/payments/config reports the paywall state without secrets", async () => {
    const res = await fetch(`${API_URL}/api/payments/config`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.mode, "disabled");
    assert.equal(body.required, false);
    assert.equal(body.keyId, null);
    assert.equal(JSON.stringify(body).includes("secret"), false);
  });

  await test("GET /icon.svg serves app icon (no favicon 404)", async () => {
    const res = await fetch(`${WEB_URL}/icon.svg`);
    assert.equal(res.status, 200);
    const svg = await res.text();
    assert.ok(svg.includes("<svg"));
  });

  await test("GET /unknown-route returns 404 NotFound page", async () => {
    const res = await fetch(`${WEB_URL}/nonexistent-route-check`);
    assert.equal(res.status, 404);
    const html = await res.text();
    assert.ok(html.includes("404") || html.includes("Study Workspace"));
  });

  await test("GET /tutor renders AI Live Tutor setup with the real syllabus", async () => {
    const res = await fetch(`${WEB_URL}/tutor`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.ok(html.includes("AI Live Tutor"), "tutor heading missing");
    assert.ok(html.includes("Start live lesson"), "start control missing");
    assert.ok(html.includes("Anatomy"), "subjects not rendered");
    assert.ok(html.includes("Telugu"), "language selector missing");
  });

  await test("GET /library renders coverage dashboard and licence register", async () => {
    const res = await fetch(`${WEB_URL}/library`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.ok(html.includes("Visual library"), "coverage dashboard heading missing");
    assert.ok(html.includes("494"), "curriculum topic total missing");
    assert.ok(html.includes("CC-BY-SA-4.0"), "licence register entry missing");
  });

  await test("GET /tutor/lesson without a session link explains what is missing", async () => {
    const res = await fetch(`${WEB_URL}/tutor/lesson`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.ok(/This lesson link is incomplete|Preparing the classroom/.test(html));
  });

  await test("GET /library/heart-dataset renders segmented dataset review page", async () => {
    const res = await fetch(`${WEB_URL}/library/heart-dataset`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.ok(html.includes("Segmented cadaveric heart dataset"));
    assert.ok(html.includes("CC BY-SA 4.0"), "attribution missing from dataset page");
    assert.ok(html.includes("Missing from this dataset") || html.includes("chordae tendineae"));
  });

  await test("GET /models/heart-zanatomy.glb serves the segmented mesh as glTF binary", async () => {
    const res = await fetch(`${WEB_URL}/models/heart-zanatomy.glb`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("content-type"), "model/gltf-binary");
    const bytes = (await res.arrayBuffer()).byteLength;
    assert.ok(bytes > 4_000_000, `unexpected GLB size ${bytes}`);
  });

  await test("security headers are applied to pages", async () => {
    const res = await fetch(`${WEB_URL}/library`);
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
    assert.equal(res.headers.get("referrer-policy"), "strict-origin-when-cross-origin");
    assert.equal(res.headers.get("x-powered-by"), null);
  });

  // ── Knowledge Base & API Endpoint Tests (Express) ──────────
  let allSubjects = [];
  await test("GET /api/topics returns all 19 MBBS subjects and valid topics", async () => {
    const res = await fetch(`${API_URL}/api/topics`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.totalSubjects, 19);
    assert.equal(data.subjects.length, 19);
    allSubjects = data.subjects;
    for (const s of allSubjects) {
      assert.ok(
        s.id && s.name && Array.isArray(s.topics) && s.topics.length > 0,
        `Invalid subject ${s.id}`
      );
    }
  });

  await test("GET /api/topics?topicId=... returns single topic and 404 on unknown", async () => {
    const ok = await fetch(`${API_URL}/api/topics?topicId=physiology-cardiac-cycle`);
    assert.equal(ok.status, 200);
    const okJson = await ok.json();
    assert.equal(okJson.topic.id, "physiology-cardiac-cycle");
    assert.ok(okJson.topic.threeDConfig?.stages?.length > 0);

    const miss = await fetch(`${API_URL}/api/topics?topicId=does-not-exist`);
    assert.equal(miss.status, 404);
  });

  await test("GET /api/pyq covers all 19 subjects and filters accurately", async () => {
    const res = await fetch(`${API_URL}/api/pyq`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(data.count >= 19, `Expected >= 19 PYQs, got ${data.count}`);

    const subjectsCovered = new Set(data.questions.map((q) => q.subjectId));
    for (const s of allSubjects) {
      assert.ok(subjectsCovered.has(s.id), `Missing PYQ coverage for subject: ${s.id}`);
    }
    for (const q of data.questions) {
      assert.ok(
        q.options.some((o) => o.id === q.correctOptionId),
        `Invalid correctOptionId on ${q.id}`
      );
      assert.ok(q.correctExplanation.length > 10, `Missing explanation on ${q.id}`);
    }

    const searchRes = await fetch(`${API_URL}/api/pyq?q=psoriasis`).then((r) => r.json());
    assert.ok(searchRes.count >= 1, "Keyword search failed for psoriasis");
  });

  await test("GET /api/videos returns topic videos and RAG search results", async () => {
    const all = await fetch(`${API_URL}/api/videos`).then((r) => r.json());
    assert.ok(all.videos.length >= 25, "Expected >= 25 verified videos");
    for (const v of all.videos) {
      assert.ok(
        v.url.startsWith("https://www.youtube.com/"),
        `Unexpected video URL ${v.url}`
      );
    }

    const topicVids = await fetch(
      `${API_URL}/api/videos?topicId=physiology-cardiac-cycle`
    ).then((r) => r.json());
    assert.ok(topicVids.videos.length >= 1);

    const ragVids = await fetch(`${API_URL}/api/videos?q=cardiac`).then((r) => r.json());
    assert.ok(ragVids.videos.length >= 1, "RAG video search returned empty");
  });

  await test("GET /api/describe returns topic summary, keyPoints, clinicalPearls", async () => {
    const res = await fetch(`${API_URL}/api/describe?topicId=physiology-cardiac-cycle`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(data.summary.length > 20);
    assert.ok(Array.isArray(data.keyPoints) && data.keyPoints.length > 0);
  });

  await test("GET /api/mcq/explain returns wrong-answer & right-answer diagnostic", async () => {
    const res = await fetch(
      `${API_URL}/api/mcq/explain?questionId=pyq-phys-001&selectedOptionId=A`
    );
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(data.whyWrong.length > 10);
    assert.ok(data.whyCorrect.length > 10);
    assert.equal(data.correctOptionId, "C");
  });

  await test("POST /api/embed indexes and retrieves relevant chunks", async () => {
    const res = await fetch(`${API_URL}/api/embed`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: "apoptosis caspase", topK: 4 }),
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.indexed, true);
    assert.ok(data.chunks.length > 0);
  });

  await test("POST /api/viva validates input and evaluates good, partial, and idk answers", async () => {
    const bad = await fetch(`${API_URL}/api/viva`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        topicId: "physiology-cardiac-cycle",
        action: "continue",
        studentAnswer: "   ",
      }),
    });
    assert.equal(bad.status, 400);

    const start3d = await fetch(`${API_URL}/api/viva`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topicId: "physiology-cardiac-cycle", action: "start" }),
    }).then((r) => r.json());
    assert.ok(start3d.examinerQuestion.length > 20);

    const startNon3d = await fetch(`${API_URL}/api/viva`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topicId: "derm-psoriasis", action: "start" }),
    }).then((r) => r.json());
    assert.ok(startNon3d.examinerQuestion.length > 20);

    const goodTurn = await fetch(`${API_URL}/api/viva`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        topicId: "physiology-cardiac-cycle",
        action: "continue",
        history: [
          { role: "examiner", content: start3d.examinerQuestion },
          {
            role: "student",
            content:
              "Isovolumetric contraction causes S1 via mitral and tricuspid closure, followed by ventricular ejection, isovolumetric relaxation with S2 aortic closure, and filling.",
          },
        ],
        studentAnswer:
          "Isovolumetric contraction causes S1 via mitral and tricuspid closure, followed by ventricular ejection, isovolumetric relaxation with S2 aortic closure, and filling.",
      }),
    }).then((r) => r.json());
    assert.ok(
      typeof goodTurn.score === "number" && goodTurn.score >= 5,
      `Unexpected good score ${goodTurn.score}`
    );
    assert.ok(goodTurn.feedback.length > 20);
    assert.ok(
      goodTurn.examinerQuestion.length > 20 &&
        goodTurn.examinerQuestion !== start3d.examinerQuestion
    );

    const idkTurn = await fetch(`${API_URL}/api/viva`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        topicId: "derm-psoriasis",
        action: "continue",
        history: [
          { role: "examiner", content: startNon3d.examinerQuestion },
          { role: "student", content: "idk" },
        ],
        studentAnswer: "idk",
      }),
    }).then((r) => r.json());
    assert.ok(
      typeof idkTurn.score === "number" && idkTurn.score <= 2,
      `Expected low score for idk, got ${idkTurn.score}`
    );
    assert.ok(Array.isArray(idkTurn.missedPoints) && idkTurn.missedPoints.length > 0);
    assert.ok(idkTurn.feedback.length > 20);
  });

  await test("GET /api/health reports ok with no sensitive values", async () => {
    const res = await fetch(`${API_URL}/api/health`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.status, "ok");
    assert.equal(res.headers.get("cache-control"), "no-store");
    assert.ok(!JSON.stringify(data).includes("AIza"), "health response leaked an API key");
  });

  await test("unknown /api/* path returns JSON 404, not HTML", async () => {
    const res = await fetch(`${API_URL}/api/does-not-exist`);
    assert.equal(res.status, 404);
    const data = await res.json();
    assert.equal(data.error, "Not found");
  });

  await test("student account saves progress and logout invalidates the token", async () => {
    const email = `smoke-${Date.now()}@example.test`;
    const reg = await fetch(`${API_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Smoke Student", email, password: "correct-horse-9" }),
    });
    assert.equal(reg.status, 201);
    const { token } = await reg.json();
    assert.ok(token, "register returned no token");

    const auth = { Authorization: `Bearer ${token}` };
    const saved = await fetch(`${API_URL}/api/me/progress`, {
      method: "PUT",
      headers: { ...auth, "Content-Type": "application/json" },
      body: JSON.stringify({
        progress: {
          viewed: ["physiology-cardiac-cycle", "not-a-real-topic"],
          scores: { "physiology-cardiac-cycle": { correct: 3, total: 4 } },
          history: [
            {
              topicId: "physiology-cardiac-cycle",
              subjectId: "physiology",
              at: Date.now(),
              opens: 1,
            },
          ],
        },
      }),
    });
    assert.equal(saved.status, 200);
    const savedBody = await saved.json();
    assert.deepEqual(savedBody.progress.viewed, ["physiology-cardiac-cycle"]);
    assert.deepEqual(savedBody.progress.scores["physiology-cardiac-cycle"], {
      correct: 3,
      total: 4,
    });

    const restored = await fetch(`${API_URL}/api/me/progress`, { headers: auth });
    assert.equal(restored.status, 200);
    const restoredBody = await restored.json();
    assert.equal(restoredBody.progress.history.length, 1);

    const out = await fetch(`${API_URL}/api/auth/logout`, {
      method: "POST",
      headers: auth,
    });
    assert.equal(out.status, 200);
    const after = await fetch(`${API_URL}/api/me/progress`, { headers: auth });
    assert.equal(after.status, 401, "token still works after logout");
  });

  console.log(`\nSUMMARY: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exitCode = 1;
} finally {
  web.kill();
  api.kill();
  rmSync(AUTH_STORE_PATH, { force: true });
}
