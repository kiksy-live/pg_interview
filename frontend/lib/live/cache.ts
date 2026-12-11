// ============================================================
// Lesson script cache
//
// A lesson script is expensive to make and cheap to keep, so it is cached per
// (topic, level). The cache is versioned and bounded: a stale or oversized
// entry can never block a new lesson.
// ============================================================

import type { StudentLevel } from "./script";

const VERSION = "v1";
const MAX_ENTRIES = 12;
const TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  /** Optional: needed only for pruning older entries. */
  readonly length?: number;
  key?(index: number): string | null;
}

export interface CachedScript {
  key: string;
  script: unknown;
  savedAt: number;
}

export function cacheKey(topicId: string, level: StudentLevel): string {
  return `live_script_${VERSION}:${topicId}:${level}`;
}

function storageOf(fallback?: StorageLike | null): StorageLike | null {
  if (fallback) return fallback;
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readCachedScript(
  topicId: string,
  level: StudentLevel,
  options: { storage?: StorageLike | null; now?: number } = {}
): unknown | null {
  const storage = storageOf(options.storage);
  if (!storage) return null;
  try {
    const raw = storage.getItem(cacheKey(topicId, level));
    if (!raw) return null;
    const entry = JSON.parse(raw) as CachedScript;
    if (!entry || typeof entry.savedAt !== "number" || typeof entry.key !== "string") return null;
    if ((options.now ?? Date.now()) - entry.savedAt > TTL_MS) {
      storage.removeItem(cacheKey(topicId, level));
      return null;
    }
    return entry.script;
  } catch {
    return null;
  }
}

export function writeCachedScript(
  topicId: string,
  level: StudentLevel,
  script: unknown,
  options: { storage?: StorageLike | null; now?: number } = {}
): void {
  const storage = storageOf(options.storage);
  if (!storage) return;
  const key = cacheKey(topicId, level);
  const entry: CachedScript = { key, script, savedAt: options.now ?? Date.now() };
  try {
    storage.setItem(key, JSON.stringify(entry));
    prune(storage, key);
  } catch {
    // Quota or private mode: the lesson still runs, it is just rebuilt.
  }
}

/** Keep the cache small by dropping the oldest scripts, never the new one. */
function prune(storage: StorageLike, keep: string): void {
  if (typeof storage.length !== "number" || typeof storage.key !== "function") return;
  const entries: { key: string; savedAt: number }[] = [];
  for (let i = 0; i < storage.length; i += 1) {
    const key = storage.key(i);
    if (!key || !key.startsWith(`live_script_${VERSION}:`) || key === keep) continue;
    try {
      const parsed = JSON.parse(storage.getItem(key) ?? "null") as CachedScript | null;
      entries.push({ key, savedAt: parsed?.savedAt ?? 0 });
    } catch {
      entries.push({ key, savedAt: 0 });
    }
  }
  entries.sort((a, b) => a.savedAt - b.savedAt);
  for (const entry of entries.slice(0, Math.max(0, entries.length - (MAX_ENTRIES - 1)))) {
    storage.removeItem(entry.key);
  }
}
