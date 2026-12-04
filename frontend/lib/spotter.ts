// ============================================================
// Spotter quiz logic and local score tracking
//
// Pure functions only: question generation, answer grading and a small
// localStorage-backed score record. The UI (SpotterQuiz) owns the React
// state, so this module stays testable and free of side effects.
//
// Scores are stored per study scope (the topic id) so a learner's accuracy
// on the vertebral column is not diluted by attempts on the kidney.
// ============================================================

import type { StructureEntry } from "@pg/shared/data/kb/structureRegistry";

export interface SpotterStats {
  asked: number;
  correct: number;
  streak: number;
  bestStreak: number;
  bestAccuracy: number;
  updatedAt: number;
}

export const EMPTY_SPOTTER_STATS: SpotterStats = {
  asked: 0,
  correct: 0,
  streak: 0,
  bestStreak: 0,
  bestAccuracy: 0,
  updatedAt: 0,
};

const STORAGE_PREFIX = "pg-spotter-v1:";
/** How many recently asked structures to avoid repeating immediately. */
const RECENT_WINDOW = 4;

export interface SpotterQuestion {
  target: StructureEntry;
  options: StructureEntry[];
}

export function normaliseAnswer(value: string): string {
  return value
    .normalize("NFD")
    // Strip combining diacritics so "Foramen ovale" and "Forámen" compare equal.
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/^the /, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Every name a structure may legitimately be answered with. */
function answerKeys(entry: StructureEntry): string[] {
  return [entry.label, entry.short ?? "", ...(entry.aliases ?? [])]
    .map(normaliseAnswer)
    .filter(Boolean);
}

export function matchesStructure(input: string, entry: StructureEntry): boolean {
  const needle = normaliseAnswer(input);
  if (!needle) return false;
  return answerKeys(entry).includes(needle);
}

/** Same-region structures make the most instructive distractors. */
function pickDistractors(
  pool: StructureEntry[],
  target: StructureEntry,
  count: number
): StructureEntry[] {
  const others = pool.filter((entry) => entry.id !== target.id);
  const scoreOf = (entry: StructureEntry) =>
    entry.region === target.region ? 0 : entry.kind === target.kind ? 1 : 2;
  const ranked = [...others].sort((a, b) => scoreOf(a) - scoreOf(b));
  // Shuffle within each relevance band so repeated rounds do not show the
  // same four options in the same order.
  const bands = new Map<number, StructureEntry[]>();
  for (const entry of ranked) {
    const score = scoreOf(entry);
    const band = bands.get(score);
    if (band) band.push(entry);
    else bands.set(score, [entry]);
  }
  const shuffled: StructureEntry[] = [];
  for (const score of [...bands.keys()].sort((a, b) => a - b)) {
    shuffled.push(...shuffle(bands.get(score) ?? []));
  }
  return shuffled.slice(0, count);
}

export function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
}

/**
 * Build one spotter round. `recent` holds the structures asked in the last few
 * rounds so a learner is not shown the same target twice in a row.
 */
export function buildQuestion(
  entries: StructureEntry[],
  recent: string[] = [],
  optionCount = 4
): SpotterQuestion | null {
  const pool = entries.filter((entry) => entry.selectable === "mesh-node");
  if (pool.length < 2) return null;

  const recentSet = new Set(recent.slice(-RECENT_WINDOW));
  const fresh = pool.filter((entry) => !recentSet.has(entry.id));
  const targetPool = fresh.length > 0 ? fresh : pool;
  const target = targetPool[Math.floor(Math.random() * targetPool.length)];

  const options = shuffle([
    target,
    ...pickDistractors(pool, target, Math.max(1, optionCount - 1)),
  ]);
  return { target, options };
}

export function recordAnswer(stats: SpotterStats, correct: boolean): SpotterStats {
  const asked = stats.asked + 1;
  const correctCount = stats.correct + (correct ? 1 : 0);
  const streak = correct ? stats.streak + 1 : 0;
  return {
    asked,
    correct: correctCount,
    streak,
    bestStreak: Math.max(stats.bestStreak, streak),
    bestAccuracy: Math.max(
      stats.bestAccuracy,
      Math.round((correctCount / asked) * 100)
    ),
    updatedAt: Date.now(),
  };
}

export function accuracy(stats: SpotterStats): number {
  return stats.asked === 0 ? 0 : Math.round((stats.correct / stats.asked) * 100);
}

function storage(): Storage | null {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage;
  } catch {
    // Private browsing or blocked storage: the quiz still works, scores just
    // do not persist.
    return null;
  }
}

export function loadSpotterStats(scope: string): SpotterStats {
  const store = storage();
  if (!store) return EMPTY_SPOTTER_STATS;
  try {
    const raw = store.getItem(STORAGE_PREFIX + scope);
    if (!raw) return EMPTY_SPOTTER_STATS;
    const parsed = JSON.parse(raw) as Partial<SpotterStats>;
    return {
      asked: Number(parsed.asked) || 0,
      correct: Number(parsed.correct) || 0,
      streak: Number(parsed.streak) || 0,
      bestStreak: Number(parsed.bestStreak) || 0,
      bestAccuracy: Number(parsed.bestAccuracy) || 0,
      updatedAt: Number(parsed.updatedAt) || 0,
    };
  } catch {
    return EMPTY_SPOTTER_STATS;
  }
}

export function saveSpotterStats(scope: string, stats: SpotterStats): void {
  const store = storage();
  if (!store) return;
  try {
    store.setItem(STORAGE_PREFIX + scope, JSON.stringify(stats));
  } catch {
    // Quota or disabled storage: keep the in-memory session score.
  }
}

export function clearSpotterStats(scope: string): void {
  const store = storage();
  if (!store) return;
  try {
    store.removeItem(STORAGE_PREFIX + scope);
  } catch {
    // Nothing to clear.
  }
}
