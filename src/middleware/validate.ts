// ============================================================
// Small, dependency-free request validators
//
// Every route used `typeof req.query.x === "string" ? ... : null`, which
// accepts unbounded input. These helpers add length caps and enum checks so a
// caller cannot send a 100 kB query string into an LLM prompt.
// ============================================================

import type { Request } from "express";

export const LIMITS = {
  query: 200,
  answer: 2000,
  topicId: 120,
  subjectId: 120,
  optionId: 8,
  historyItems: 20,
} as const;

/** Trimmed string query param, or null when absent, empty or over-long. */
export function readString(
  value: unknown,
  maxLength: number = LIMITS.query
): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > maxLength) return null;
  return trimmed;
}

/** Integer query param within bounds, or null. */
export function readInt(
  value: unknown,
  min: number,
  max: number
): number | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || !Number.isInteger(parsed)) return null;
  if (parsed < min || parsed > max) return null;
  return parsed;
}

export function readBodyString(body: unknown, key: string, maxLength: number): string | null {
  if (typeof body !== "object" || body === null) return null;
  return readString((body as Record<string, unknown>)[key], maxLength);
}

/** Client IP is used only for rate limiting, never for identity. */
export function clientIp(req: Request): string {
  return req.ip ?? req.socket.remoteAddress ?? "unknown";
}
