// ============================================================
// AI Live Tutor API
//
//   POST   /api/tutor/sessions              create or update a session
//   GET    /api/tutor/sessions/:id          read it back (owner token required)
//   POST   /api/tutor/sessions/:id/events   append validated whiteboard events
//   PATCH  /api/tutor/sessions/:id          step position, status, notes
//   DELETE /api/tutor/sessions/:id          delete (owner token required)
//   POST   /api/tutor/narrate               Telugu narration for the lesson steps
//   POST   /api/tutor/answer                grounded answer to one question
//   GET    /api/tutor/capabilities          what this deployment can actually do
//
// There are no accounts yet, so ownership is an opaque per-session token the
// browser creates and keeps. It is a capability, not an identity.
// ============================================================

import { Router } from "express";
import { getTopicById } from "../../shared/data/kb/subjects";
import { answerQuestion, llmConfigured, translateNarration } from "../llm/tutor";
import { classifyIntentRemote, generateLessonScript, lessonModelConfigured } from "../llm/lesson";
import { validateBatch } from "../tutor/events";
import {
  appendEvents,
  deleteSession,
  getSession,
  patchSession,
  upsertSession,
  type TutorStatus,
} from "../tutor/store";
import { readBodyString, readInt } from "../middleware/validate";

export const tutorRouter = Router();

const TOKEN_HEADER = "x-tutor-token";
const MAX_QUESTION = 500;
const MAX_STEPS = 40;
const MAX_SPEECH = 700;
const STATUSES: TutorStatus[] = ["active", "completed", "abandoned"];

function tokenOf(header: string | string[] | undefined): string | null {
  const value = Array.isArray(header) ? header[0] : header;
  return typeof value === "string" && value.length >= 6 && value.length <= 120 ? value : null;
}

function bodyOf(raw: unknown): Record<string, unknown> | null {
  return typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : null;
}

tutorRouter.get("/tutor/capabilities", (_req, res) => {
  res.json({
    narration: {
      languages: llmConfigured() ? ["en", "te"] : ["en"],
      teluguProvider: llmConfigured() ? "google-gemini" : null,
      configured: llmConfigured(),
    },
    // Whether the model can write a lesson script. The client probes this
    // before asking, so an unconfigured deployment shows the saved lesson
    // instead of a failed request.
    lesson: { configured: lessonModelConfigured() },
    // The browser owns speech output and microphone input; the API never
    // receives audio and stores no recordings.
    audio: { transport: "browser", recordingsStored: false },
    whiteboard: { viewbox: { width: 1000, height: 600 }, maxEventsPerBatch: 200 },
  });
});

tutorRouter.post("/tutor/sessions", (req, res) => {
  const body = bodyOf(req.body);
  const session = bodyOf(body?.session);
  if (!body || !session) {
    res.status(400).json({ error: "session object is required" });
    return;
  }

  const id = readBodyString(session, "id", 80);
  const ownerToken = readBodyString(session, "ownerToken", 120);
  const subjectId = readBodyString(session, "subjectId", 120);
  const topicId = readBodyString(session, "topicId", 120);
  const language = session.language === "te" ? "te" : session.language === "en" ? "en" : null;
  const style = readBodyString(session, "style", 40) ?? "concept";
  const stepIndex = readInt(session.stepIndex, 0, 500);
  const totalSteps = readInt(session.totalSteps, 1, 500);
  const status = typeof session.status === "string" && STATUSES.includes(session.status as TutorStatus)
    ? (session.status as TutorStatus)
    : "active";

  if (!id || !ownerToken || !subjectId || !topicId || !language || stepIndex === null || totalSteps === null) {
    res.status(400).json({ error: "id, ownerToken, subjectId, topicId, language, stepIndex and totalSteps are required" });
    return;
  }
  const hit = getTopicById(topicId);
  if (!hit || hit.subject.id !== subjectId) {
    res.status(400).json({ error: "topic does not belong to that subject in the knowledge base" });
    return;
  }

  const result = upsertSession({
    id,
    ownerToken,
    subjectId,
    topicId,
    language,
    style,
    stepIndex,
    totalSteps,
    status,
  });
  if (!result.ok) {
    res.status(403).json({ error: result.reason });
    return;
  }

  const batch = validateBatch(body.events, id);
  if (!batch.ok) {
    res.status(400).json({ error: batch.reason });
    return;
  }
  let added = 0;
  if (batch.events.length > 0) {
    const appended = appendEvents(id, ownerToken, batch.events);
    if (!appended.ok) {
      res.status(appended.status).json({ error: appended.reason });
      return;
    }
    added = appended.added;
  }

  res.status(201).json({
    session: {
      id: result.session.id,
      topicId: result.session.topicId,
      language: result.session.language,
      stepIndex: result.session.stepIndex,
      totalSteps: result.session.totalSteps,
      status: result.session.status,
      events: result.session.events.length,
      persisted: false,
    },
    added,
  });
});

tutorRouter.get("/tutor/sessions/:id", (req, res) => {
  const token = tokenOf(req.headers[TOKEN_HEADER]);
  if (!token) {
    res.status(401).json({ error: "x-tutor-token header is required" });
    return;
  }
  const session = getSession(req.params.id);
  if (!session) {
    res.status(404).json({ error: "session not found" });
    return;
  }
  if (session.ownerToken !== token) {
    res.status(403).json({ error: "session belongs to another client" });
    return;
  }
  res.json({ session });
});

tutorRouter.post("/tutor/sessions/:id/events", (req, res) => {
  const body = bodyOf(req.body);
  const token = readBodyString(body, "token", 120) ?? tokenOf(req.headers[TOKEN_HEADER]);
  if (!body || !token) {
    res.status(401).json({ error: "token is required" });
    return;
  }
  const batch = validateBatch(body.events, req.params.id);
  if (!batch.ok) {
    res.status(400).json({ error: batch.reason });
    return;
  }
  const result = appendEvents(req.params.id, token, batch.events);
  if (!result.ok) {
    res.status(result.status).json({ error: result.reason });
    return;
  }
  res.json({ added: result.added, total: result.session.events.length, lastSequence: result.session.events.at(-1)?.sequence ?? 0 });
});

tutorRouter.patch("/tutor/sessions/:id", (req, res) => {
  const body = bodyOf(req.body);
  const token = readBodyString(body, "token", 120) ?? tokenOf(req.headers[TOKEN_HEADER]);
  if (!body || !token) {
    res.status(401).json({ error: "token is required" });
    return;
  }
  const stepIndex = body.stepIndex === undefined ? undefined : readInt(body.stepIndex, 0, 500);
  const status =
    typeof body.status === "string" && STATUSES.includes(body.status as TutorStatus)
      ? (body.status as TutorStatus)
      : undefined;
  const notesRaw = bodyOf(body.notes);
  const notes =
    notesRaw && typeof notesRaw.title === "string" && typeof notesRaw.personal === "string"
      ? { title: notesRaw.title.slice(0, 200), personal: notesRaw.personal.slice(0, 20_000) }
      : undefined;

  const result = patchSession(req.params.id, token, {
    ...(stepIndex === null || stepIndex === undefined ? {} : { stepIndex }),
    ...(status ? { status } : {}),
    ...(notes ? { notes } : {}),
  });
  if (!result.ok) {
    res.status(result.status).json({ error: result.reason });
    return;
  }
  res.json({ session: { id: result.session.id, stepIndex: result.session.stepIndex, status: result.session.status } });
});

tutorRouter.delete("/tutor/sessions/:id", (req, res) => {
  const token = tokenOf(req.headers[TOKEN_HEADER]);
  if (!token) {
    res.status(401).json({ error: "x-tutor-token header is required" });
    return;
  }
  const result = deleteSession(req.params.id, token);
  if (!result.ok) {
    res.status(result.status).json({ error: result.reason });
    return;
  }
  res.json({ deleted: true });
});

tutorRouter.post("/tutor/narrate", async (req, res) => {
  const body = bodyOf(req.body);
  if (!body) {
    res.status(400).json({ error: "body required" });
    return;
  }
  const topicId = readBodyString(body, "topicId", 120);
  const language = body.language;
  const rawSteps = body.steps;

  if (!topicId || !getTopicById(topicId)) {
    res.status(400).json({ error: "unknown topicId" });
    return;
  }
  if (language !== "te" && language !== "en") {
    res.status(400).json({ error: "language must be en or te" });
    return;
  }
  if (language === "en") {
    res.json({ translated: true, steps: [], provider: "source", reason: "English is the source language" });
    return;
  }
  if (!Array.isArray(rawSteps) || rawSteps.length === 0 || rawSteps.length > MAX_STEPS) {
    res.status(400).json({ error: `steps must be 1-${MAX_STEPS} items` });
    return;
  }
  const steps: { id: string; speech: string }[] = [];
  for (const raw of rawSteps) {
    const step = bodyOf(raw);
    const id = step ? readBodyString(step, "id", 120) : null;
    const speech = step ? readBodyString(step, "speech", MAX_SPEECH) : null;
    if (!id || !speech) {
      res.status(400).json({ error: "every step needs a short id and speech" });
      return;
    }
    steps.push({ id, speech });
  }

  const result = await translateNarration(topicId, steps);
  res.status(result.translated ? 200 : 503).json(result);
});

/**
 * The lesson script. The browser validates the shape with Zod and retries once
 * with the validator's messages, so this route only checks the topic and
 * passes the model's answer through untouched.
 */
tutorRouter.post("/tutor/script", async (req, res) => {
  const body = bodyOf(req.body);
  if (!body) {
    res.status(400).json({ error: "body required" });
    return;
  }
  const topicId = readBodyString(body, "topicId", 120);
  if (!topicId || !getTopicById(topicId)) {
    res.status(400).json({ error: "unknown topicId" });
    return;
  }
  const level = body.level === "basic" ? "basic" : "standard";
  const issues = Array.isArray(body.issues)
    ? body.issues.filter((item): item is string => typeof item === "string").slice(0, 8)
    : [];
  // "first" returns the opening scene alone, so drawing can start at once.
  const stage = body.stage === "first" || body.stage === "rest" ? body.stage : undefined;
  const sceneTitles = Array.isArray(body.sceneTitles)
    ? body.sceneTitles
        .filter((item): item is string => typeof item === "string")
        .slice(0, 6)
        .map((title) => title.slice(0, 90))
    : [];
  const result = await generateLessonScript({ topicId, level, issues, stage, sceneTitles });
  res.status(result.script ? 200 : 503).json({
    script: result.script,
    provider: result.provider,
    ...(result.reason ? { reason: result.reason } : {}),
  });
});

/** Sort one student message into a doubt intent. 503 -> client uses its rules. */
tutorRouter.post("/tutor/intent", async (req, res) => {
  const body = bodyOf(req.body);
  if (!body) {
    res.status(400).json({ error: "body required" });
    return;
  }
  const question = readBodyString(body, "question", MAX_QUESTION);
  if (!question) {
    res.status(400).json({ error: `question is required (max ${MAX_QUESTION} characters)` });
    return;
  }
  const conceptTitle = readBodyString(body, "conceptTitle", 120) ?? undefined;
  const result = await classifyIntentRemote({ question, conceptTitle });
  if (!result) {
    res.status(503).json({ reason: "intent model not configured" });
    return;
  }
  res.json(result);
});

tutorRouter.post("/tutor/answer", async (req, res) => {
  const body = bodyOf(req.body);
  if (!body) {
    res.status(400).json({ error: "body required" });
    return;
  }
  const topicId = readBodyString(body, "topicId", 120);
  const question = readBodyString(body, "question", MAX_QUESTION);
  const language = body.language === "te" ? "te" : "en";
  if (!topicId || !getTopicById(topicId)) {
    res.status(400).json({ error: "unknown topicId" });
    return;
  }
  if (!question) {
    res.status(400).json({ error: `question is required (max ${MAX_QUESTION} characters)` });
    return;
  }

  const result = await answerQuestion({ topicId, question, language });
  // 503 means "no grounded answer available" and the classroom says so.
  res.status(result.answer ? 200 : 503).json({
    answer: result.answer,
    provider: result.provider,
    ...(result.reason ? { reason: result.reason } : {}),
    language,
  });
});
