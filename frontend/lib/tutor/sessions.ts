// ============================================================
// Tutor session persistence (browser-local)
//
// The platform has no accounts yet, so a lesson is stored in localStorage and
// optionally mirrored to the API with an opaque owner token. Storage is
// versioned and capped so a long history cannot break the app.
// ============================================================

import type {
  LessonPlan,
  TutorLanguage,
  TutorSession,
  TutorTranscriptLine,
  WhiteboardEvent,
} from "./types";

export type { TutorSession } from "./types";

const KEY = "tutor_sessions_v1";
const MAX_SESSIONS = 30;

function readAll(): TutorSession[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TutorSession[]) : [];
  } catch {
    return [];
  }
}

function writeAll(sessions: TutorSession[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(sessions.slice(0, MAX_SESSIONS)));
  } catch {
    // Quota exceeded: drop the oldest half and retry once.
    try {
      window.localStorage.setItem(KEY, JSON.stringify(sessions.slice(0, Math.ceil(MAX_SESSIONS / 2))));
    } catch {
      /* storage unavailable — the lesson still runs in memory */
    }
  }
}

export function randomId(prefix: string): string {
  const bytes = new Uint8Array(9);
  if (typeof crypto !== "undefined" && "getRandomValues" in crypto) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  return `${prefix}_${Array.from(bytes, (b) => b.toString(36)).join("").slice(0, 14)}`;
}

export function listSessions(): TutorSession[] {
  return readAll().sort((a, b) => b.updatedAt - a.updatedAt);
}

export function getSession(id: string): TutorSession | null {
  return readAll().find((s) => s.id === id) ?? null;
}

export function saveSession(session: TutorSession): void {
  const all = readAll();
  const next = all.filter((s) => s.id !== session.id);
  next.unshift({ ...session, updatedAt: Date.now() });
  writeAll(next);
}

export function deleteSession(id: string): void {
  writeAll(readAll().filter((s) => s.id !== id));
}

export function createSession(input: {
  plan: LessonPlan;
  language: TutorLanguage;
}): TutorSession {
  const now = Date.now();
  const session: TutorSession = {
    id: input.plan.sessionId,
    ownerToken: randomId("own"),
    subjectId: input.plan.subjectId,
    subjectName: input.plan.subjectName,
    topicId: input.plan.topicId,
    topicTitle: input.plan.topicTitle,
    language: input.language,
    style: input.plan.style,
    status: "active",
    createdAt: now,
    updatedAt: now,
    stepIndex: 0,
    totalSteps: input.plan.steps.length,
    transcript: [],
    events: [],
    notes: {
      title: `${input.plan.topicTitle} — ${input.plan.subjectName}`,
      blocks: [],
      updatedAt: now,
      personal: "",
    },
    answers: [],
    narrationTranslated: input.language === "en",
    secondsListened: 0,
  };
  saveSession(session);
  return session;
}

export function appendTranscript(
  session: TutorSession,
  line: Omit<TutorTranscriptLine, "id" | "at">
): TutorSession {
  const next: TutorSession = {
    ...session,
    transcript: [
      ...session.transcript,
      { ...line, id: randomId("line"), at: Date.now() },
    ].slice(-400),
    updatedAt: Date.now(),
  };
  saveSession(next);
  return next;
}

export function appendEvents(session: TutorSession, events: WhiteboardEvent[]): TutorSession {
  if (events.length === 0) return session;
  const known = new Set(session.events.map((e) => e.eventId));
  const merged = [...session.events, ...events.filter((e) => !known.has(e.eventId))].slice(-1500);
  const next: TutorSession = { ...session, events: merged, updatedAt: Date.now() };
  saveSession(next);
  return next;
}

/** Mirror a session to the API. Best effort: the local copy is authoritative. */
export async function syncSession(session: TutorSession, events?: WhiteboardEvent[]): Promise<boolean> {
  try {
    const res = await fetch("/api/tutor/sessions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        session: {
          id: session.id,
          ownerToken: session.ownerToken,
          subjectId: session.subjectId,
          topicId: session.topicId,
          language: session.language,
          style: session.style,
          stepIndex: session.stepIndex,
          totalSteps: session.totalSteps,
          status: session.status,
        },
        events: events ?? [],
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** Completed lessons for the landing page, newest first. */
export function recentSessions(limit = 6): TutorSession[] {
  return listSessions().slice(0, limit);
}

export function resumableSession(): TutorSession | null {
  return listSessions().find((s) => s.status === "active" && s.stepIndex < s.totalSteps) ?? null;
}
