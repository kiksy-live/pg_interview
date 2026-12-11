// ============================================================
// Student progress payload
//
// One compact document per student: which topics were opened, the last quiz
// score per topic, mock-test attempts, the recently-studied list and the
// spaced-revision schedule. The browser owns the live copy and PUTs the whole
// merged document here, so a login on another device can restore it.
//
// Everything is validated and rebuilt from known fields. Nothing from the
// client is stored verbatim: a hostile or corrupt payload cannot bloat the
// store, inject prototype keys, or reference topics the knowledge base does
// not contain.
// ============================================================

import { getSubjectById, getTopicById } from "../../shared/data/kb/subjects";

export interface ProgressScore {
  correct: number;
  total: number;
}

export interface ProgressAttemptSubject {
  id: string;
  correct: number;
  total: number;
}

export interface ProgressAttempt {
  id: string;
  at: number;
  label: string;
  count: number;
  score: number;
  max: number;
  correct: number;
  wrong: number;
  unanswered: number;
  seconds: number;
  subjects?: ProgressAttemptSubject[];
}

export interface LearningEvent {
  topicId: string;
  subjectId: string;
  at: number;
  opens: number;
}

export interface RevisionEntry {
  due: number;
  intervalDays: number;
  ease: number;
  reps: number;
  lapses: number;
  last: number;
}

export interface ProgressData {
  viewed: string[];
  scores: Record<string, ProgressScore>;
  attempts: ProgressAttempt[];
  history: LearningEvent[];
  revision: Record<string, RevisionEntry>;
  /** Client clock at the last local edit; used only to merge copies. */
  updatedAt: number;
}

export const MAX_PROGRESS_BYTES = 64 * 1024;

const MAX_VIEWED = 5000;
const MAX_SCORES = 5000;
const MAX_ATTEMPTS = 50;
const MAX_HISTORY = 200;
const MAX_REVISION = 2000;
const MAX_ATTEMPT_SUBJECTS = 40;

export function emptyProgress(now = Date.now()): ProgressData {
  return {
    viewed: [],
    scores: {},
    attempts: [],
    history: [],
    revision: {},
    updatedAt: now,
  };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function finiteNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function boundedInt(value: unknown, min: number, max: number): number | null {
  const parsed = finiteNumber(value);
  if (parsed === null || !Number.isInteger(parsed)) return null;
  if (parsed < min || parsed > max) return null;
  return parsed;
}

function cleanString(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > maxLength) return null;
  return trimmed;
}

function knownTopic(topicId: string): { topicId: string; subjectId: string } | null {
  const hit = getTopicById(topicId);
  if (!hit) return null;
  return { topicId: hit.topic.id, subjectId: hit.subject.id };
}

function readViewer(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const entry of raw) {
    if (out.length >= MAX_VIEWED) break;
    const id = cleanString(entry, 120);
    if (!id || seen.has(id) || !knownTopic(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

function readScores(raw: unknown): Record<string, ProgressScore> {
  const source = asRecord(raw);
  if (!source) return {};
  const out: Record<string, ProgressScore> = {};
  let count = 0;
  for (const [topicId, value] of Object.entries(source)) {
    if (count >= MAX_SCORES) break;
    const key = cleanString(topicId, 120);
    if (!key || !knownTopic(key)) continue;
    const score = asRecord(value);
    if (!score) continue;
    const correct = boundedInt(score.correct, 0, 100_000);
    const total = boundedInt(score.total, 1, 100_000);
    if (correct === null || total === null || correct > total) continue;
    out[key] = { correct, total };
    count += 1;
  }
  return out;
}

function readAttempt(raw: unknown): ProgressAttempt | null {
  const entry = asRecord(raw);
  if (!entry) return null;

  const id = cleanString(entry.id, 80);
  const label = cleanString(entry.label, 160);
  const at = finiteNumber(entry.at);
  const count = boundedInt(entry.count, 0, 1000);
  const score = finiteNumber(entry.score);
  const max = boundedInt(entry.max, 0, 100_000);
  const correct = boundedInt(entry.correct, 0, 1000);
  const wrong = boundedInt(entry.wrong, 0, 1000);
  const unanswered = boundedInt(entry.unanswered, 0, 1000);
  const seconds = boundedInt(entry.seconds, 0, 7 * 24 * 60 * 60);

  if (
    !id ||
    !label ||
    at === null ||
    at < 0 ||
    count === null ||
    score === null ||
    max === null ||
    correct === null ||
    wrong === null ||
    unanswered === null ||
    seconds === null
  ) {
    return null;
  }

  let subjects: ProgressAttemptSubject[] | undefined;
  if (Array.isArray(entry.subjects)) {
    const rows: ProgressAttemptSubject[] = [];
    for (const value of entry.subjects) {
      if (rows.length >= MAX_ATTEMPT_SUBJECTS) break;
      const row = asRecord(value);
      if (!row) continue;
      const subjectId = cleanString(row.id, 120);
      if (!subjectId || !getSubjectById(subjectId)) continue;
      const rowCorrect = boundedInt(row.correct, 0, 1000);
      const rowTotal = boundedInt(row.total, 0, 1000);
      if (rowCorrect === null || rowTotal === null || rowCorrect > rowTotal) continue;
      rows.push({ id: subjectId, correct: rowCorrect, total: rowTotal });
    }
    if (rows.length > 0) subjects = rows;
  }

  return {
    id,
    at,
    label,
    count,
    score,
    max,
    correct,
    wrong,
    unanswered,
    seconds,
    ...(subjects ? { subjects } : {}),
  };
}

function readAttempts(raw: unknown): ProgressAttempt[] {
  if (!Array.isArray(raw)) return [];
  const byId = new Map<string, ProgressAttempt>();
  for (const value of raw) {
    const attempt = readAttempt(value);
    if (!attempt) continue;
    const existing = byId.get(attempt.id);
    if (!existing || attempt.at > existing.at) byId.set(attempt.id, attempt);
  }
  return [...byId.values()]
    .sort((a, b) => b.at - a.at)
    .slice(0, MAX_ATTEMPTS);
}

function readHistory(raw: unknown): LearningEvent[] {
  if (!Array.isArray(raw)) return [];
  const byTopic = new Map<string, LearningEvent>();
  for (const value of raw) {
    const entry = asRecord(value);
    if (!entry) continue;
    const topicId = cleanString(entry.topicId, 120);
    if (!topicId) continue;
    const known = knownTopic(topicId);
    if (!known) continue;
    const at = finiteNumber(entry.at);
    const opens = boundedInt(entry.opens, 1, 100_000);
    if (at === null || at <= 0 || opens === null) continue;
    const existing = byTopic.get(known.topicId);
    byTopic.set(known.topicId, {
      topicId: known.topicId,
      subjectId: known.subjectId,
      at: Math.max(existing?.at ?? 0, at),
      opens: Math.max(existing?.opens ?? 0, opens),
    });
  }
  return [...byTopic.values()]
    .sort((a, b) => b.at - a.at)
    .slice(0, MAX_HISTORY);
}

function readRevision(raw: unknown): Record<string, RevisionEntry> {
  const source = asRecord(raw);
  if (!source) return {};
  const out: Record<string, RevisionEntry> = {};
  let count = 0;
  for (const [cardId, value] of Object.entries(source)) {
    if (count >= MAX_REVISION) break;
    const key = cleanString(cardId, 120);
    const entry = asRecord(value);
    if (!key || !entry) continue;

    const due = finiteNumber(entry.due);
    const intervalDays = finiteNumber(entry.intervalDays);
    const ease = finiteNumber(entry.ease);
    const reps = boundedInt(entry.reps, 0, 100_000);
    const lapses = boundedInt(entry.lapses, 0, 100_000);
    const last = finiteNumber(entry.last);
    if (
      due === null ||
      due < 0 ||
      intervalDays === null ||
      intervalDays < 0 ||
      ease === null ||
      reps === null ||
      lapses === null ||
      last === null ||
      last < 0
    ) {
      continue;
    }

    out[key] = {
      due,
      intervalDays: Math.min(intervalDays, 3650),
      ease: Math.min(Math.max(ease, 1), 5),
      reps,
      lapses,
      last,
    };
    count += 1;
  }
  return out;
}

export type ProgressResult =
  | { ok: true; value: ProgressData }
  | { ok: false; reason: string };

/**
 * Rebuild a progress document from untrusted input. Unknown topics are
 * dropped rather than rejected so a syllabus rename does not make a whole
 * student's history unsavable.
 */
export function sanitizeProgress(raw: unknown, now = Date.now()): ProgressResult {
  const source = asRecord(raw);
  if (!source) return { ok: false, reason: "progress object is required" };

  const updatedAt = finiteNumber(source.updatedAt);
  const value: ProgressData = {
    viewed: readViewer(source.viewed),
    scores: readScores(source.scores),
    attempts: readAttempts(source.attempts),
    history: readHistory(source.history),
    revision: readRevision(source.revision),
    updatedAt:
      updatedAt !== null && updatedAt > 0 && updatedAt <= now + 60 * 60 * 1000
        ? Math.round(updatedAt)
        : now,
  };

  if (JSON.stringify(value).length > MAX_PROGRESS_BYTES) {
    return { ok: false, reason: "progress is too large" };
  }
  return { ok: true, value };
}
