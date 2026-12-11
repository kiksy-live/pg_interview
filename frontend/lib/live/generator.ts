// ============================================================
// Lesson generator client
//
// The model runs on the API, never in the browser. This module:
//   1. reads the cache for (topic, level);
//   2. asks the API for a script;
//   3. validates it with Zod before anything is drawn;
//   4. retries once, sending the validator's own messages back;
//   5. gives up with a short, friendly reason.
//
// The caller keeps the last valid lesson on the board, so a failure never
// leaves the student with an empty screen.
// ============================================================

import { readCachedScript, writeCachedScript, type StorageLike } from "./cache";
import { parseScript, type LessonScript, type StudentLevel } from "./script";

export interface ScriptRequest {
  topicId: string;
  level: StudentLevel;
  title?: string;
  subject?: string;
  language?: "en";
}

export interface GeneratorDeps {
  fetchImpl?: typeof fetch;
  endpoint?: string;
  storage?: StorageLike | null;
  now?: () => number;
  timeoutMs?: number;
}

export type GenerateResult =
  | { ok: true; script: LessonScript; provider: "cache" | "api" }
  | { ok: false; reason: string; issues: string[]; provider: "api" | "none" };

export const GENERATOR_FAILED =
  "The teacher could not prepare this lesson. The last lesson is still on the board.";

type ScriptStage = "first" | "rest";

async function askOnce(
  request: ScriptRequest,
  deps: GeneratorDeps,
  issues: string[],
  stage?: { stage: ScriptStage; sceneTitles?: string[] }
): Promise<{ raw: unknown } | { error: string }> {
  const doFetch = deps.fetchImpl ?? (typeof fetch === "function" ? fetch : null);
  if (!doFetch) return { error: "no network in this environment" };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), deps.timeoutMs ?? 20_000);
  try {
    const response = await doFetch(deps.endpoint ?? "/api/tutor/script", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        topicId: request.topicId,
        level: request.level,
        language: request.language ?? "en",
        ...(request.title ? { title: request.title } : {}),
        ...(request.subject ? { subject: request.subject } : {}),
        // The retry sends the validator's messages, so the model can fix itself.
        ...(issues.length > 0 ? { issues } : {}),
        ...(stage ? { stage: stage.stage } : {}),
        ...(stage?.sceneTitles && stage.sceneTitles.length > 0
          ? { sceneTitles: stage.sceneTitles }
          : {}),
      }),
      signal: controller.signal,
    });
    if (!response.ok) return { error: `API returned ${response.status}` };
    const payload: unknown = await response.json();
    if (typeof payload === "object" && payload !== null && "script" in payload) {
      return { raw: (payload as { script: unknown }).script };
    }
    return { raw: payload };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "request failed" };
  } finally {
    clearTimeout(timer);
  }
}

export type ProgressiveResult = GenerateResult;

/**
 * A validated script already in the local cache, or null. Reading it is cheap
 * and works offline, so the saved model lesson is shown even when the API is
 * unavailable.
 */
export function cachedScriptFor(
  request: ScriptRequest,
  deps: Pick<GeneratorDeps, "storage" | "now"> = {}
): LessonScript | null {
  const cached = readCachedScript(request.topicId, request.level, {
    storage: deps.storage,
    now: deps.now?.(),
  });
  if (!cached) return null;
  const parsed = parseScript(cached);
  return parsed.ok ? parsed.script : null;
}

/**
 * Ask the API whether it can write a lesson script. A deployment without a
 * model key is a normal state, not an error: the knowledge-base lesson is
 * already on the board, so the client can skip the request instead of firing
 * a 503. An unreachable API returns false for the same reason.
 */
export async function lessonModelAvailable(deps: GeneratorDeps = {}): Promise<boolean> {
  const doFetch = deps.fetchImpl ?? (typeof fetch === "function" ? fetch : null);
  if (!doFetch) return false;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), deps.timeoutMs ?? 4_000);
  try {
    const response = await doFetch("/api/tutor/capabilities", {
      method: "GET",
      headers: { accept: "application/json" },
      signal: controller.signal,
    });
    if (!response.ok) return false;
    const payload: unknown = await response.json();
    if (typeof payload !== "object" || payload === null) return false;
    const record = payload as {
      lesson?: { configured?: unknown };
      narration?: { configured?: unknown };
    };
    if (typeof record.lesson?.configured === "boolean") return record.lesson.configured;
    // Older deployments reported only narration configurability.
    return record.narration?.configured === true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Ask for the opening scene alone first and hand it over at once, then fetch
 * the remaining scenes and hand over the full lesson. A slow or failed tail
 * never removes what is already on the board. The full script is cached only
 * once it is complete.
 */
export async function generateScriptInSteps(
  request: ScriptRequest,
  deps: GeneratorDeps = {},
  onScene: (script: LessonScript) => void
): Promise<ProgressiveResult> {
  const cached = readCachedScript(request.topicId, request.level, {
    storage: deps.storage,
    now: deps.now?.(),
  });
  if (cached) {
    const parsed = parseScript(cached);
    if (parsed.ok) {
      onScene(parsed.script);
      return { ok: true, script: parsed.script, provider: "cache" };
    }
  }

  let opening: LessonScript | null = null;
  let issues: string[] = [];
  for (let attempt = 0; attempt < 2 && !opening; attempt += 1) {
    const answer = await askOnce(request, deps, issues, { stage: "first" });
    if ("error" in answer) {
      return { ok: false, reason: GENERATOR_FAILED, issues: [answer.error], provider: "none" };
    }
    const parsed = parseScript(answer.raw);
    if (parsed.ok) {
      // Even a model that ignores the rule only delays the rest, never the start.
      opening = { ...parsed.script, scenes: parsed.script.scenes.slice(0, 1) };
    } else {
      issues = parsed.issues;
    }
  }
  if (!opening) return { ok: false, reason: GENERATOR_FAILED, issues, provider: "api" };

  onScene(opening);

  const sceneTitles = opening.scenes.map((scene) => scene.title);
  let rest: LessonScript | null = null;
  issues = [];
  for (let attempt = 0; attempt < 2 && !rest; attempt += 1) {
    const answer = await askOnce(request, deps, issues, { stage: "rest", sceneTitles });
    // The opening scene is already taught; a failed tail must not erase it.
    if ("error" in answer) return { ok: true, script: opening, provider: "api" };
    const parsed = parseScript(answer.raw);
    if (parsed.ok) rest = parsed.script;
    else issues = parsed.issues;
  }
  if (!rest) return { ok: true, script: opening, provider: "api" };

  const extra = rest.scenes.filter(
    (scene) => !opening.scenes.some((known) => known.id === scene.id || known.title === scene.title)
  );
  const combined = parseScript({
    ...opening,
    scenes: [...opening.scenes, ...extra].slice(0, 8),
  });
  if (!combined.ok) return { ok: true, script: opening, provider: "api" };

  writeCachedScript(request.topicId, request.level, combined.script, {
    storage: deps.storage,
    now: deps.now?.(),
  });
  onScene(combined.script);
  return { ok: true, script: combined.script, provider: "api" };
}

export async function generateScript(
  request: ScriptRequest,
  deps: GeneratorDeps = {}
): Promise<GenerateResult> {
  const cached = readCachedScript(request.topicId, request.level, {
    storage: deps.storage,
    now: deps.now?.(),
  });
  if (cached) {
    const parsed = parseScript(cached);
    if (parsed.ok) return { ok: true, script: parsed.script, provider: "cache" };
  }

  let issues: string[] = [];
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const answer = await askOnce(request, deps, issues);
    if ("error" in answer) {
      return { ok: false, reason: GENERATOR_FAILED, issues: [answer.error], provider: "none" };
    }
    const parsed = parseScript(answer.raw);
    if (parsed.ok) {
      writeCachedScript(request.topicId, request.level, parsed.script, {
        storage: deps.storage,
        now: deps.now?.(),
      });
      return { ok: true, script: parsed.script, provider: "api" };
    }
    issues = parsed.issues;
  }

  return { ok: false, reason: GENERATOR_FAILED, issues, provider: "api" };
}
