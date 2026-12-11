// ============================================================
// AI Live Tutor API tests
//
// Boots the built server with NO language-model key, so the tests assert the
// honest fallbacks: narration and grounded answers report 503 and the classroom
// is told to stay in English. Validation, ownership and ordering are exercised
// against the real HTTP surface.
// ============================================================

import { spawn } from "node:child_process";
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";

const PORT = Number(process.env.TUTOR_TEST_PORT ?? 4412);
const BASE = `http://127.0.0.1:${PORT}`;
const SERVER = path.join(import.meta.dirname, "..", "dist", "server.js");

let child;
let serverLog = "";
const owner = "own_test_abcdef123456";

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

function event(overrides = {}) {
  return {
    eventId: `evt_${Math.random().toString(36).slice(2, 12)}`,
    sessionId: "sess_test_1",
    sequence: 1,
    stepId: "step-intro",
    at: Date.now(),
    type: "write_text",
    text: "Cardiac output",
    x: 100,
    y: 120,
    size: 18,
    ...overrides,
  };
}

async function createSession(overrides = {}) {
  const session = {
    id: "sess_test_1",
    ownerToken: owner,
    subjectId: "anatomy",
    topicId: "anatomy-heart",
    language: "en",
    style: "concept",
    stepIndex: 0,
    totalSteps: 6,
    status: "active",
    ...overrides,
  };
  return fetch(`${BASE}/api/tutor/sessions`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ session }),
  });
}

before(async () => {
  const env = { ...process.env, PORT: String(PORT), NODE_ENV: "test", DATABASE_URL: "" };
  delete env.GOOGLE_GENERATIVE_AI_API_KEY;
  child = spawn(process.execPath, [SERVER], {
    cwd: path.join(import.meta.dirname, ".."),
    env,
    stdio: ["ignore", "pipe", "pipe"],
  });
  child.stdout.on("data", (d) => (serverLog += d.toString()));
  child.stderr.on("data", (d) => (serverLog += d.toString()));
  await waitForHealth();
});

after(() => {
  child?.kill();
});

describe("tutor capabilities", () => {
  it("reports no Telugu provider and no stored audio when no key is set", async () => {
    const res = await fetch(`${BASE}/api/tutor/capabilities`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(body.narration.languages, ["en"]);
    assert.equal(body.narration.configured, false);
    assert.equal(body.lesson.configured, false);
    assert.equal(body.audio.recordingsStored, false);
    assert.deepEqual(body.whiteboard.viewbox, { width: 1000, height: 600 });
  });
});

describe("session lifecycle", () => {
  it("creates a session for a real topic", async () => {
    const res = await createSession();
    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.session.id, "sess_test_1");
    assert.equal(body.session.persisted, false);
  });

  it("rejects a topic that does not belong to the subject", async () => {
    const res = await createSession({ id: "sess_bad", subjectId: "surgery" });
    assert.equal(res.status, 400);
  });

  it("rejects a different owner token on an existing session", async () => {
    const res = await createSession({ ownerToken: "own_other_abcdef" });
    assert.equal(res.status, 403);
  });

  it("requires the owner token to read a session", async () => {
    const noToken = await fetch(`${BASE}/api/tutor/sessions/sess_test_1`);
    assert.equal(noToken.status, 401);

    const wrong = await fetch(`${BASE}/api/tutor/sessions/sess_test_1`, {
      headers: { "x-tutor-token": "own_wrong_abcdef" },
    });
    assert.equal(wrong.status, 403);

    const ok = await fetch(`${BASE}/api/tutor/sessions/sess_test_1`, {
      headers: { "x-tutor-token": owner },
    });
    assert.equal(ok.status, 200);
    assert.equal((await ok.json()).session.topicId, "anatomy-heart");
  });

  it("reports 404 for an unknown session", async () => {
    const res = await fetch(`${BASE}/api/tutor/sessions/nope`, { headers: { "x-tutor-token": owner } });
    assert.equal(res.status, 404);
  });
});

describe("whiteboard event validation", () => {
  it("rejects markup instead of escaping it", async () => {
    const res = await fetch(`${BASE}/api/tutor/sessions/sess_test_1/events`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: owner, events: [event({ text: "<script>alert(1)</script>" })] }),
    });
    assert.equal(res.status, 400);
    assert.match((await res.json()).error, /invalid text/);
  });

  it("rejects a frame that leaves the canvas", async () => {
    const res = await fetch(`${BASE}/api/tutor/sessions/sess_test_1/events`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        token: owner,
        events: [
          event({
            type: "draw_shape",
            elementId: "n-test",
            shape: "box",
            x: 900,
            y: 500,
            w: 400,
            h: 200,
            text: undefined,
          }),
        ],
      }),
    });
    assert.equal(res.status, 400);
    assert.match((await res.json()).error, /leaves the canvas/);
  });

  it("rejects an event addressed to a different session", async () => {
    const res = await fetch(`${BASE}/api/tutor/sessions/sess_test_1/events`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: owner, events: [event({ sessionId: "sess_other" })] }),
    });
    assert.equal(res.status, 400);
    assert.match((await res.json()).error, /another session/);
  });

  it("rejects an unknown action type", async () => {
    const res = await fetch(`${BASE}/api/tutor/sessions/sess_test_1/events`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: owner, events: [event({ type: "eval_js", text: "x" })] }),
    });
    assert.equal(res.status, 400);
  });

  it("accepts a valid batch, sorts it and dedupes by eventId", async () => {
    const first = event({ sequence: 2, eventId: "evt_fixed_aaaaaaaa" });
    const second = event({ sequence: 3, type: "write_heading", text: "Filtration", eventId: "evt_fixed_bbbbbbbb" });

    const res = await fetch(`${BASE}/api/tutor/sessions/sess_test_1/events`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: owner, events: [second, first] }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.added, 2);
    assert.equal(body.lastSequence, 3);

    const again = await fetch(`${BASE}/api/tutor/sessions/sess_test_1/events`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: owner, events: [first] }),
    });
    assert.equal((await again.json()).added, 0);
  });

  it("refuses to reuse an eventId with different content", async () => {
    const res = await fetch(`${BASE}/api/tutor/sessions/sess_test_1/events`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        token: owner,
        events: [event({ sequence: 2, eventId: "evt_fixed_aaaaaaaa", text: "Something else" })],
      }),
    });
    assert.equal(res.status, 409);
  });

  it("refuses events from a non-owner token", async () => {
    const res = await fetch(`${BASE}/api/tutor/sessions/sess_test_1/events`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: "own_attacker_1234", events: [event({ sequence: 40 })] }),
    });
    assert.equal(res.status, 403);
  });
});

describe("progress, notes and deletion", () => {
  it("patches the step position", async () => {
    const res = await fetch(`${BASE}/api/tutor/sessions/sess_test_1`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: owner, stepIndex: 3, notes: { title: "Heart", personal: "Revise valves" } }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.session.stepIndex, 3);

    const read = await fetch(`${BASE}/api/tutor/sessions/sess_test_1`, { headers: { "x-tutor-token": owner } });
    const session = (await read.json()).session;
    assert.equal(session.notes.personal, "Revise valves");
  });

  it("rejects a foreign delete and accepts the owner's", async () => {
    const foreign = await fetch(`${BASE}/api/tutor/sessions/sess_test_1`, {
      method: "DELETE",
      headers: { "x-tutor-token": "own_attacker_1234" },
    });
    assert.equal(foreign.status, 403);

    const own = await fetch(`${BASE}/api/tutor/sessions/sess_test_1`, {
      method: "DELETE",
      headers: { "x-tutor-token": owner },
    });
    assert.equal(own.status, 200);

    const gone = await fetch(`${BASE}/api/tutor/sessions/sess_test_1`, { headers: { "x-tutor-token": owner } });
    assert.equal(gone.status, 404);
  });
});

describe("Telugu narration and grounded answers without a model key", () => {
  it("returns 503 instead of inventing a translation", async () => {
    const res = await fetch(`${BASE}/api/tutor/narrate`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        topicId: "anatomy-heart",
        language: "te",
        steps: [{ id: "step-intro", speech: "The heart has four chambers." }],
      }),
    });
    assert.equal(res.status, 503);
    const body = await res.json();
    assert.equal(body.translated, false);
    assert.match(body.reason, /not configured/);
  });

  it("validates narration input", async () => {
    const res = await fetch(`${BASE}/api/tutor/narrate`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ topicId: "anatomy-heart", language: "te", steps: [] }),
    });
    assert.equal(res.status, 400);
  });

  it("returns 503 with no answer rather than a confident guess", async () => {
    const res = await fetch(`${BASE}/api/tutor/answer`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ topicId: "anatomy-heart", question: "What is the mitral valve?", language: "en" }),
    });
    assert.equal(res.status, 503);
    const body = await res.json();
    assert.equal(body.answer, null);
    assert.equal(body.provider, "none");
  });

  it("rejects an empty question and an unknown topic", async () => {
    const empty = await fetch(`${BASE}/api/tutor/answer`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ topicId: "anatomy-heart", question: "   " }),
    });
    assert.equal(empty.status, 400);

    const unknown = await fetch(`${BASE}/api/tutor/answer`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ topicId: "not-a-topic", question: "hello" }),
    });
    assert.equal(unknown.status, 400);
  });
});
