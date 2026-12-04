// ============================================================
// Spaced-repetition deck and scheduler.
//
// The deck is built from the verified question bank only: each card is a
// question (front) and its correct answer plus explanation (back). There is
// no invented content here, and no card is added for a topic without a
// question. Scheduling is a simplified SM-2: a rating changes the interval and
// an ease factor, and the next due date is stored locally.
// ============================================================

import { PYQ_BANK } from "@pg/shared/data/kb/pyqs";
import { getSubjectById, getTopicById } from "@pg/shared/data/kb/subjects";

export type Rating = "again" | "hard" | "good" | "easy";

export interface CardProgress {
  /** Epoch ms when the card is next due. 0 = new, due immediately. */
  due: number;
  intervalDays: number;
  ease: number;
  reps: number;
  lapses: number;
  last: number;
}

export interface RevisionCard {
  id: string;
  questionId: string;
  front: string;
  back: string;
  detail: string;
  subjectId: string;
  subjectName: string;
  topicId: string;
  topicTitle: string;
}

export const REVISION_KEY = "revision_state_v1";
const DAY = 86_400_000;
const MIN_EASE = 1.3;

export const newCardProgress = (): CardProgress => ({
  due: 0,
  intervalDays: 0,
  ease: 2.5,
  reps: 0,
  lapses: 0,
  last: 0,
});

export function buildDeck(): RevisionCard[] {
  return PYQ_BANK.map((q) => {
    const correct = q.options.find((option) => option.id === q.correctOptionId);
    const subject = getSubjectById(q.subjectId);
    const topic = getTopicById(q.topicId);
    return {
      id: `srs-${q.id}`,
      questionId: q.id,
      front: q.question,
      back: `${q.correctOptionId}. ${correct?.text ?? ""}`.trim(),
      detail: q.correctExplanation,
      subjectId: q.subjectId,
      subjectName: subject?.name ?? q.subjectId,
      topicId: q.topicId,
      topicTitle: topic?.topic.title ?? q.topicId,
    };
  });
}

export function loadProgress(): Record<string, CardProgress> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(REVISION_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Partial<CardProgress>>;
    if (!parsed || typeof parsed !== "object") return {};
    const clean: Record<string, CardProgress> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (!value || typeof value !== "object") continue;
      const base = newCardProgress();
      clean[key] = {
        due: Number.isFinite(value.due) ? Number(value.due) : base.due,
        intervalDays: Number.isFinite(value.intervalDays)
          ? Number(value.intervalDays)
          : base.intervalDays,
        ease: Number.isFinite(value.ease) ? Number(value.ease) : base.ease,
        reps: Number.isFinite(value.reps) ? Number(value.reps) : base.reps,
        lapses: Number.isFinite(value.lapses) ? Number(value.lapses) : base.lapses,
        last: Number.isFinite(value.last) ? Number(value.last) : base.last,
      };
    }
    return clean;
  } catch {
    // Corrupt state must not block revision; treat cards as new.
    return {};
  }
}

export function saveProgress(progress: Record<string, CardProgress>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(REVISION_KEY, JSON.stringify(progress));
  } catch {
    // Storage blocked/full: scheduling still works for this session.
  }
}

export function rateCard(
  current: CardProgress | undefined,
  rating: Rating,
  now = Date.now()
): CardProgress {
  const state = current ?? newCardProgress();
  let intervalDays = state.intervalDays;
  let ease = state.ease;

  switch (rating) {
    case "again":
      intervalDays = 0;
      ease = Math.max(MIN_EASE, ease - 0.2);
      return {
        due: now + 10 * 60_000,
        intervalDays,
        ease,
        reps: 0,
        lapses: state.lapses + 1,
        last: now,
      };
    case "hard":
      intervalDays = Math.max(0.5, (intervalDays || 1) * 1.2);
      ease = Math.max(MIN_EASE, ease - 0.15);
      break;
    case "good":
      intervalDays = intervalDays <= 0 ? 1 : Math.max(1, intervalDays * ease);
      break;
    case "easy":
      intervalDays =
        intervalDays <= 0 ? 3 : Math.max(2, intervalDays * ease * 1.3);
      ease = ease + 0.15;
      break;
  }

  return {
    due: now + intervalDays * DAY,
    intervalDays,
    ease,
    reps: state.reps + 1,
    lapses: state.lapses,
    last: now,
  };
}

export function isDue(card: RevisionCard, progress: Record<string, CardProgress>, now: number) {
  const state = progress[card.id];
  return !state || state.due <= now;
}

export function dueCards(
  deck: RevisionCard[],
  progress: Record<string, CardProgress>,
  now = Date.now()
): RevisionCard[] {
  return deck
    .filter((card) => isDue(card, progress, now))
    .sort((a, b) => (progress[a.id]?.due ?? 0) - (progress[b.id]?.due ?? 0));
}

export function dueCount(
  deck: RevisionCard[],
  progress: Record<string, CardProgress>,
  now = Date.now()
) {
  return deck.reduce((n, card) => n + (isDue(card, progress, now) ? 1 : 0), 0);
}
