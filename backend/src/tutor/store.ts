// ============================================================
// Tutor session store (process memory)
//
// The platform has no database in this environment (DATABASE_URL is unset and
// Prisma is only reached when it is), so sessions live in memory while the
// browser keeps the authoritative copy in localStorage. The Prisma model
// (TutorSession / TutorWhiteboardEvent) is in prisma/schema.prisma for the
// deployment that has a database; this store is the fallback that keeps the
// API honest rather than pretending to persist.
// ============================================================

import type { BoardEvent } from "./events";

export type TutorStatus = "active" | "completed" | "abandoned";

export interface StoredTranscriptLine {
  role: "tutor" | "student" | "system";
  text: string;
  at: number;
  stepId: string;
}

export interface StoredSession {
  id: string;
  ownerToken: string;
  subjectId: string;
  topicId: string;
  language: "en" | "te";
  style: string;
  stepIndex: number;
  totalSteps: number;
  status: TutorStatus;
  createdAt: number;
  updatedAt: number;
  events: BoardEvent[];
  transcript: StoredTranscriptLine[];
  notes?: { title: string; personal: string; updatedAt: number };
}

const MAX_SESSIONS = 500;
const MAX_EVENTS_PER_SESSION = 1500;
const TTL_MS = 12 * 60 * 60 * 1000;
const sessions = new Map<string, StoredSession>();

function prune(): void {
  const now = Date.now();
  for (const [id, session] of sessions) {
    if (now - session.updatedAt > TTL_MS) sessions.delete(id);
  }
  while (sessions.size > MAX_SESSIONS) {
    const oldest = [...sessions.values()].sort((a, b) => a.updatedAt - b.updatedAt)[0];
    if (!oldest) break;
    sessions.delete(oldest.id);
  }
}

export function getSession(id: string): StoredSession | undefined {
  return sessions.get(id);
}

export interface UpsertInput {
  id: string;
  ownerToken: string;
  subjectId: string;
  topicId: string;
  language: "en" | "te";
  style: string;
  stepIndex: number;
  totalSteps: number;
  status: TutorStatus;
}

export function upsertSession(input: UpsertInput): { ok: true; session: StoredSession } | { ok: false; reason: string } {
  prune();
  const existing = sessions.get(input.id);
  if (existing) {
    if (existing.ownerToken !== input.ownerToken) return { ok: false, reason: "session belongs to another client" };
    existing.stepIndex = input.stepIndex;
    existing.status = input.status;
    existing.updatedAt = Date.now();
    return { ok: true, session: existing };
  }
  const session: StoredSession = {
    ...input,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    events: [],
    transcript: [],
  };
  sessions.set(session.id, session);
  return { ok: true, session };
}

export function appendEvents(
  id: string,
  token: string,
  events: BoardEvent[]
): { ok: true; added: number; session: StoredSession } | { ok: false; status: number; reason: string } {
  const session = sessions.get(id);
  if (!session) return { ok: false, status: 404, reason: "session not found" };
  if (session.ownerToken !== token) return { ok: false, status: 403, reason: "session belongs to another client" };

  const known = new Map(session.events.map((e) => [e.eventId, e]));
  let added = 0;
  for (const event of events) {
    const duplicate = known.get(event.eventId);
    if (duplicate) {
      // Same id must mean the same payload; a conflicting reuse is an attack
      // or a bug, never something to merge silently. Compare the whole action,
      // not just its type and sequence number.
      const before = JSON.stringify({ ...duplicate, at: 0 });
      const after = JSON.stringify({ ...event, at: 0 });
      if (before !== after) {
        return { ok: false, status: 409, reason: `eventId ${event.eventId} reused with different content` };
      }
      continue;
    }
    known.set(event.eventId, event);
    added += 1;
  }
  session.events = [...known.values()]
    .sort((a, b) => a.sequence - b.sequence)
    .slice(-MAX_EVENTS_PER_SESSION);
  session.updatedAt = Date.now();
  return { ok: true, added, session };
}

export function patchSession(
  id: string,
  token: string,
  patch: { stepIndex?: number; status?: TutorStatus; notes?: { title: string; personal: string }; transcript?: StoredTranscriptLine[] }
): { ok: true; session: StoredSession } | { ok: false; status: number; reason: string } {
  const session = sessions.get(id);
  if (!session) return { ok: false, status: 404, reason: "session not found" };
  if (session.ownerToken !== token) return { ok: false, status: 403, reason: "session belongs to another client" };

  if (patch.stepIndex !== undefined) session.stepIndex = patch.stepIndex;
  if (patch.status !== undefined) session.status = patch.status;
  if (patch.notes) {
    session.notes = { ...patch.notes, updatedAt: Date.now() };
  }
  if (patch.transcript) {
    for (const line of patch.transcript.slice(-100)) {
      session.transcript.push(line);
    }
    session.transcript = session.transcript.slice(-400);
  }
  session.updatedAt = Date.now();
  return { ok: true, session };
}

export function deleteSession(id: string, token: string): { ok: boolean; status: number; reason?: string } {
  const session = sessions.get(id);
  if (!session) return { ok: false, status: 404, reason: "session not found" };
  if (session.ownerToken !== token) return { ok: false, status: 403, reason: "session belongs to another client" };
  sessions.delete(id);
  return { ok: true, status: 200 };
}

/** Test-only: drop all sessions so tests start from a clean store. */
export function resetStore(): void {
  sessions.clear();
}
