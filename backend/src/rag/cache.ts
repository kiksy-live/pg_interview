// ============================================================
// LLM Response Cache — JSON file-based + in-memory fallback
// Caches by (topic_id + prompt_version) or (question_id + option_id)
// Safe on read-only serverless deployments (Vercel/Lambda)
// ============================================================

import fs from "fs";
import os from "os";
import path from "path";

export function getCacheDir(): string {
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return path.join(os.tmpdir(), "pg-interview-cache");
  }
  return path.join(process.cwd(), ".cache");
}

const CACHE_TTL = parseInt(process.env.CACHE_TTL ?? "86400", 10) * 1000;
const MEMORY_CACHE = new Map<string, CacheEntry<unknown>>();

function ensureCacheDir(): string {
  const dir = getCacheDir();
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function cacheFilePath(key: string): string {
  const safe = key.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 200);
  return path.join(getCacheDir(), `${safe}.json`);
}

export interface CacheEntry<T> {
  value: T;
  createdAt: number;
}

export function getCached<T>(key: string): T | null {
  const mem = MEMORY_CACHE.get(key) as CacheEntry<T> | undefined;
  if (mem) {
    if (Date.now() - mem.createdAt <= CACHE_TTL) return mem.value;
    MEMORY_CACHE.delete(key);
  }

  try {
    const fp = cacheFilePath(key);
    if (!fs.existsSync(fp)) return null;
    const raw = fs.readFileSync(fp, "utf-8");
    const entry: CacheEntry<T> = JSON.parse(raw);
    if (Date.now() - entry.createdAt > CACHE_TTL) {
      fs.unlinkSync(fp);
      return null;
    }
    MEMORY_CACHE.set(key, entry);
    return entry.value;
  } catch {
    return null;
  }
}

export function setCached<T>(key: string, value: T): void {
  const entry: CacheEntry<T> = { value, createdAt: Date.now() };
  MEMORY_CACHE.set(key, entry);
  try {
    ensureCacheDir();
    const fp = cacheFilePath(key);
    fs.writeFileSync(fp, JSON.stringify(entry));
  } catch {
    // non-fatal on read-only filesystems
  }
}

/**
 * `fingerprint` is a hash of the topic's knowledge-base record. Including it
 * means an edited topic (new 3D summary, new notes, new title) cannot be
 * served from a description cached before the edit, even inside the TTL.
 */
export function buildTopicDescKey(
  topicId: string,
  promptVersion = "v1",
  fingerprint = ""
) {
  const suffix = fingerprint ? `__${fingerprint.slice(0, 12)}` : "";
  return `topic_desc__${topicId}__${promptVersion}${suffix}`;
}

export function buildMCQExplainKey(questionId: string, selectedOptionId: string) {
  return `mcq_explain__${questionId}__${selectedOptionId}`;
}

export function buildVivaKey(sessionId: string, turn: number) {
  return `viva__${sessionId}__turn_${turn}`;
}
