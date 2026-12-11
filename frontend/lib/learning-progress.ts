// ============================================================
// Per-student learning progress (browser cache)
//
// Guests and every signed-in student get their own document, so signing out
// and back in as someone else on the same device never mixes viewed topics,
// quiz scores, mock tests or revision schedules.
//
// The legacy per-topic localStorage keys (`viewed_*`, `quiz_score_*`,
// `exam_attempts_v1`, `revision_state_v1`) are read once for the guest and then
// folded into the new document, so existing progress is not lost.
//
// Components read through the helpers below and listen for PROGRESS_EVENT;
// the auth provider registers a sync handler that PUTs the document to the API.
// ============================================================

import { SUBJECTS, getTopicById } from "@pg/shared/data/kb/subjects";

export interface ProgressScore {
  correct: number;
  total: number;
}

export interface ExamAttempt {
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
  subjects?: { id: string; correct: number; total: number }[];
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

export interface LearningProgress {
  viewed: string[];
  scores: Record<string, ProgressScore>;
  attempts: ExamAttempt[];
  history: LearningEvent[];
  revision: Record<string, RevisionEntry>;
  updatedAt: number;
}

export interface RecentTopic {
  topicId: string;
  subjectId: string;
  at: number;
  opens: number;
}

export const PROGRESS_EVENT = "pg-progress-changed";
export const GUEST_LEARNER = "guest";

const LEARNER_KEY = "pg-active-learner";
const PROGRESS_PREFIX = "pg-progress-v2:";
const LEGACY_VIEWED = "viewed_";
const LEGACY_QUIZ = "quiz_score_";
const LEGACY_ATTEMPTS = "exam_attempts_v1";
const LEGACY_REVISION = "revision_state_v1";

const MAX_VIEWED = 5000;
const MAX_SCORES = 5000;
const MAX_ATTEMPTS = 50;
const MAX_HISTORY = 200;
const MAX_REVISION = 2000;
const REOPEN_WINDOW_MS = 30 * 60 * 1000;

let activeLearner: string | null = null;
let syncHandler: ((progress: LearningProgress) => Promise<void>) | null = null;
let syncTimer: ReturnType<typeof setTimeout> | null = null;

export function emptyProgress(now = Date.now()): LearningProgress {
  return {
    viewed: [],
    scores: {},
    attempts: [],
    history: [],
    revision: {},
    updatedAt: now,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function numberOr(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function integerOr(value: unknown, fallback = 0): number {
  return Number.isInteger(value) ? (value as number) : fallback;
}

function stringOr(value: unknown, max = 200): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= max ? trimmed : null;
}

function knownTopic(topicId: string) {
  const hit = getTopicById(topicId);
  return hit ? { topic: hit.topic, subject: hit.subject } : null;
}

function normalizeAttempt(value: unknown): ExamAttempt | null {
  if (!isRecord(value)) return null;
  const id = stringOr(value.id, 80);
  const label = stringOr(value.label, 160);
  const at = numberOr(value.at, -1);
  const count = integerOr(value.count, -1);
  const score = numberOr(value.score, Number.NaN);
  const max = integerOr(value.max, -1);
  if (!id || !label || at < 0 || count < 0 || !Number.isFinite(score) || max < 0) {
    return null;
  }

  let subjects: ExamAttempt["subjects"];
  if (Array.isArray(value.subjects)) {
    const rows: NonNullable<ExamAttempt["subjects"]> = [];
    for (const item of value.subjects) {
      if (rows.length >= 40 || !isRecord(item)) break;
      const subjectId = stringOr(item.id, 120);
      const correct = integerOr(item.correct, -1);
      const total = integerOr(item.total, -1);
      if (!subjectId || correct < 0 || total < 0 || correct > total) continue;
      rows.push({ id: subjectId, correct, total });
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
    correct: integerOr(value.correct, 0),
    wrong: integerOr(value.wrong, 0),
    unanswered: integerOr(value.unanswered, 0),
    seconds: integerOr(value.seconds, 0),
    ...(subjects ? { subjects } : {}),
  };
}

/** Rebuild a safe document from untrusted storage or API data. */
export function normalizeProgress(raw: unknown, now = Date.now()): LearningProgress {
  if (!isRecord(raw)) return emptyProgress(now);

  const viewed: string[] = [];
  const seen = new Set<string>();
  if (Array.isArray(raw.viewed)) {
    for (const value of raw.viewed) {
      if (viewed.length >= MAX_VIEWED) break;
      const id = stringOr(value, 120);
      if (!id || seen.has(id) || !knownTopic(id)) continue;
      seen.add(id);
      viewed.push(id);
    }
  }

  const scores: Record<string, ProgressScore> = {};
  if (isRecord(raw.scores)) {
    let count = 0;
    for (const [topicId, value] of Object.entries(raw.scores)) {
      if (count >= MAX_SCORES || !knownTopic(topicId) || !isRecord(value)) continue;
      const correct = integerOr(value.correct, -1);
      const total = integerOr(value.total, -1);
      if (correct < 0 || total < 1 || correct > total) continue;
      scores[topicId] = { correct, total };
      count += 1;
    }
  }

  const attemptsById = new Map<string, ExamAttempt>();
  if (Array.isArray(raw.attempts)) {
    for (const value of raw.attempts) {
      const attempt = normalizeAttempt(value);
      if (!attempt) continue;
      const existing = attemptsById.get(attempt.id);
      if (!existing || attempt.at > existing.at) attemptsById.set(attempt.id, attempt);
    }
  }

  const historyByTopic = new Map<string, LearningEvent>();
  if (Array.isArray(raw.history)) {
    for (const value of raw.history) {
      if (!isRecord(value)) continue;
      const topicId = stringOr(value.topicId, 120);
      if (!topicId) continue;
      const known = knownTopic(topicId);
      if (!known) continue;
      const at = numberOr(value.at, 0);
      const opens = integerOr(value.opens, 0);
      if (at <= 0 || opens < 1) continue;
      const existing = historyByTopic.get(topicId);
      historyByTopic.set(topicId, {
        topicId,
        subjectId: known.subject.id,
        at: Math.max(existing?.at ?? 0, at),
        opens: Math.max(existing?.opens ?? 0, opens),
      });
    }
  }

  const revision: Record<string, RevisionEntry> = {};
  if (isRecord(raw.revision)) {
    let count = 0;
    for (const [cardId, value] of Object.entries(raw.revision)) {
      if (count >= MAX_REVISION || !isRecord(value)) continue;
      const due = numberOr(value.due, Number.NaN);
      const intervalDays = numberOr(value.intervalDays, Number.NaN);
      const ease = numberOr(value.ease, Number.NaN);
      const last = numberOr(value.last, Number.NaN);
      if (!Number.isFinite(due) || !Number.isFinite(intervalDays) || !Number.isFinite(ease) || !Number.isFinite(last)) {
        continue;
      }
      revision[cardId] = {
        due,
        intervalDays,
        ease,
        reps: integerOr(value.reps, 0),
        lapses: integerOr(value.lapses, 0),
        last,
      };
      count += 1;
    }
  }

  return {
    viewed,
    scores,
    attempts: [...attemptsById.values()].sort((a, b) => b.at - a.at).slice(0, MAX_ATTEMPTS),
    history: [...historyByTopic.values()].sort((a, b) => b.at - a.at).slice(0, MAX_HISTORY),
    revision,
    updatedAt: numberOr(raw.updatedAt, now),
  };
}

function progressKey(learner: string): string {
  return `${PROGRESS_PREFIX}${learner}`;
}

function readStored(learner: string): LearningProgress | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(progressKey(learner));
    if (!raw) return null;
    return normalizeProgress(JSON.parse(raw));
  } catch {
    return null;
  }
}

function legacyGuestProgress(): LearningProgress {
  const progress = emptyProgress(0);
  if (typeof window === "undefined") return progress;

  for (const subject of SUBJECTS) {
    for (const topic of subject.topics) {
      try {
        if (window.localStorage.getItem(`${LEGACY_VIEWED}${topic.id}`) === "true") {
          progress.viewed.push(topic.id);
        }
        const score = window.localStorage.getItem(`${LEGACY_QUIZ}${topic.id}`);
        if (score) {
          const [correct, total] = score.split("/").map(Number);
          if (Number.isFinite(correct) && Number.isFinite(total) && total > 0 && correct <= total) {
            progress.scores[topic.id] = { correct, total };
          }
        }
      } catch {
        return progress;
      }
    }
  }

  try {
    const rawAttempts = window.localStorage.getItem(LEGACY_ATTEMPTS);
    if (rawAttempts) {
      const parsed = JSON.parse(rawAttempts);
      if (Array.isArray(parsed)) progress.attempts = parsed as ExamAttempt[];
    }
  } catch {
    // Corrupt legacy attempts are treated as absent.
  }

  try {
    const rawRevision = window.localStorage.getItem(LEGACY_REVISION);
    if (rawRevision) {
      const parsed = JSON.parse(rawRevision);
      if (isRecord(parsed)) progress.revision = parsed as Record<string, RevisionEntry>;
    }
  } catch {
    // Corrupt legacy scheduling is treated as absent.
  }

  return normalizeProgress(progress);
}

export function getActiveLearner(): string {
  if (typeof window === "undefined") return GUEST_LEARNER;
  if (activeLearner) return activeLearner;
  try {
    const stored = window.localStorage.getItem(LEARNER_KEY);
    activeLearner = stored && stored !== GUEST_LEARNER ? stored : GUEST_LEARNER;
  } catch {
    activeLearner = GUEST_LEARNER;
  }
  return activeLearner;
}

export function setActiveLearner(learnerId: string | null): void {
  activeLearner = learnerId ?? GUEST_LEARNER;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LEARNER_KEY, activeLearner);
  } catch {
    // Storage blocked: the in-memory learner still isolates this session.
  }
}

export function loadProgress(learner = getActiveLearner()): LearningProgress {
  if (typeof window === "undefined") return emptyProgress(0);
  const stored = readStored(learner);
  if (stored) return stored;
  if (learner !== GUEST_LEARNER) return emptyProgress(0);

  // Migrate the pre-account guest keys exactly once.
  const legacy = legacyGuestProgress();
  const hasLegacy =
    legacy.viewed.length > 0 ||
    Object.keys(legacy.scores).length > 0 ||
    legacy.attempts.length > 0 ||
    Object.keys(legacy.revision).length > 0;
  if (hasLegacy) {
    try {
      window.localStorage.setItem(progressKey(learner), JSON.stringify(legacy));
    } catch {
      // The in-memory copy is still returned.
    }
  }
  return legacy;
}

export function hasProgressData(progress: LearningProgress): boolean {
  return (
    progress.viewed.length > 0 ||
    Object.keys(progress.scores).length > 0 ||
    progress.attempts.length > 0 ||
    progress.history.length > 0 ||
    Object.keys(progress.revision).length > 0
  );
}

export function mergeProgress(a: unknown, b: unknown, now = Date.now()): LearningProgress {
  const left = normalizeProgress(a, now);
  const right = normalizeProgress(b, now);

  const viewed = Array.from(new Set([...left.viewed, ...right.viewed]));

  const scores: Record<string, ProgressScore> = { ...left.scores };
  for (const [topicId, score] of Object.entries(right.scores)) {
    const existing = scores[topicId];
    if (
      !existing ||
      score.total > existing.total ||
      (score.total === existing.total && score.correct > existing.correct)
    ) {
      scores[topicId] = score;
    }
  }

  const attempts = new Map<string, ExamAttempt>();
  for (const attempt of [...left.attempts, ...right.attempts]) {
    const existing = attempts.get(attempt.id);
    if (!existing || attempt.at > existing.at) attempts.set(attempt.id, attempt);
  }

  const history = new Map<string, LearningEvent>();
  for (const entry of [...left.history, ...right.history]) {
    const existing = history.get(entry.topicId);
    history.set(entry.topicId, {
      topicId: entry.topicId,
      subjectId: entry.subjectId,
      at: Math.max(existing?.at ?? 0, entry.at),
      opens: Math.max(existing?.opens ?? 0, entry.opens),
    });
  }

  const revision: Record<string, RevisionEntry> = { ...left.revision };
  for (const [cardId, entry] of Object.entries(right.revision)) {
    const existing = revision[cardId];
    if (!existing || entry.last > existing.last || (entry.last === existing.last && entry.reps > existing.reps)) {
      revision[cardId] = entry;
    }
  }

  return {
    viewed,
    scores,
    attempts: [...attempts.values()].sort((x, y) => y.at - x.at).slice(0, MAX_ATTEMPTS),
    history: [...history.values()].sort((x, y) => y.at - x.at).slice(0, MAX_HISTORY),
    revision,
    updatedAt: Math.max(left.updatedAt, right.updatedAt, now),
  };
}

export function saveProgress(
  progress: LearningProgress,
  options: { sync?: boolean; learner?: string } = {}
): LearningProgress {
  const learner = options.learner ?? getActiveLearner();
  // Normalising here keeps every writer honest: no component can store an
  // unknown topic id or a malformed score.
  const next = normalizeProgress({ ...progress, updatedAt: Date.now() });
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(progressKey(learner), JSON.stringify(next));
    } catch {
      // Storage blocked/full: the account copy still syncs when online.
    }
    window.dispatchEvent(new CustomEvent(PROGRESS_EVENT, { detail: { learner } }));
  }
  if (options.sync !== false) scheduleProgressSync();
  return next;
}

function updateProgress(mutator: (progress: LearningProgress) => void): void {
  const progress = loadProgress();
  mutator(progress);
  saveProgress(progress);
}

/** Record an opened topic. Reopening within 30 minutes does not inflate opens. */
export function markTopicStudied(topicId: string, subjectId?: string): void {
  const known = knownTopic(topicId);
  if (!known) return;
  const now = Date.now();
  updateProgress((progress) => {
    if (!progress.viewed.includes(topicId)) progress.viewed.push(topicId);
    const existing = progress.history.find((entry) => entry.topicId === topicId);
    if (existing) {
      const reopened = now - existing.at > REOPEN_WINDOW_MS;
      existing.at = now;
      existing.subjectId = known.subject.id;
      if (reopened) existing.opens += 1;
    } else {
      progress.history.unshift({
        topicId,
        subjectId: subjectId ?? known.subject.id,
        at: now,
        opens: 1,
      });
    }
  });
}

export function recordQuizScore(topicId: string, correct: number, total: number): void {
  if (!knownTopic(topicId)) return;
  if (!Number.isInteger(correct) || !Number.isInteger(total) || total <= 0 || correct < 0 || correct > total) {
    return;
  }
  updateProgress((progress) => {
    const existing = progress.scores[topicId];
    // A later attempt on a larger pool is more informative; never let a
    // filtered two-question quiz erase a full-topic score.
    if (!existing || total > existing.total || (total === existing.total && correct > existing.correct)) {
      progress.scores[topicId] = { correct, total };
    }
  });
}

export function recordExamAttempt(attempt: ExamAttempt): void {
  const clean = normalizeAttempt(attempt);
  if (!clean) return;
  updateProgress((progress) => {
    progress.attempts = [clean, ...progress.attempts.filter((row) => row.id !== clean.id)]
      .sort((a, b) => b.at - a.at)
      .slice(0, MAX_ATTEMPTS);
  });
}

export function getViewedTopicIds(learner = getActiveLearner()): string[] {
  return loadProgress(learner).viewed;
}

export function getQuizScores(learner = getActiveLearner()): Record<string, ProgressScore> {
  return loadProgress(learner).scores;
}

export function getExamAttempts(learner = getActiveLearner()): ExamAttempt[] {
  return loadProgress(learner).attempts;
}

export function getLearningHistory(learner = getActiveLearner()): LearningEvent[] {
  return loadProgress(learner).history;
}

export function getRecentlyStudied(limit = 5, learner = getActiveLearner()): RecentTopic[] {
  return getLearningHistory(learner)
    .slice(0, Math.max(0, limit))
    .map((entry) => ({
      topicId: entry.topicId,
      subjectId: entry.subjectId,
      at: entry.at,
      opens: entry.opens,
    }));
}

export function getRevisionState(learner = getActiveLearner()): Record<string, RevisionEntry> {
  return loadProgress(learner).revision;
}

export function setRevisionState(state: Record<string, RevisionEntry>): void {
  updateProgress((progress) => {
    progress.revision = state;
  });
}

// ── Optional server sync ─────────────────────────────────────

export function setProgressSyncHandler(
  handler: ((progress: LearningProgress) => Promise<void>) | null
): void {
  syncHandler = handler;
  if (!handler && syncTimer) {
    clearTimeout(syncTimer);
    syncTimer = null;
  }
}

export function scheduleProgressSync(delayMs = 1200): void {
  if (!syncHandler || typeof window === "undefined") return;
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    syncTimer = null;
    const handler = syncHandler;
    if (!handler) return;
    void handler(loadProgress()).catch(() => {
      // Offline or API down: the local copy stays authoritative and the next
      // edit retries. No toast for a background sync.
    });
  }, delayMs);
}

export async function flushProgressSync(): Promise<void> {
  if (syncTimer) {
    clearTimeout(syncTimer);
    syncTimer = null;
  }
  if (syncHandler) await syncHandler(loadProgress());
}
