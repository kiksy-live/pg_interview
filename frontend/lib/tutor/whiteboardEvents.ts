// ============================================================
// Whiteboard event helpers — envelope, ordering, validation
//
// The client builds events; the backend re-validates every one of them with
// its own copy of these rules (backend/src/tutor/events.ts). Nothing here
// accepts free-form drawing, HTML or an out-of-canvas coordinate.
// ============================================================

import type { BoardAction, WhiteboardEvent } from "./types";
import { VIEWBOX } from "./plan";

export const MAX_EVENTS_PER_BATCH = 200;
export const MAX_TEXT_LENGTH = 400;

const ALLOWED_TYPES = new Set([
  "clear_canvas",
  "write_heading",
  "write_text",
  "draw_shape",
  "add_label",
  "draw_arrow",
  "draw_table",
  "highlight_region",
  "focus_region",
  "reveal_step",
  "erase_element",
]);

export { ALLOWED_TYPES };

/**
 * Text that tries to become markup or a URL is rejected, not escaped silently.
 *
 * A bare `>` or `<` is medical notation ("S in V1 + R in V5/V6 > 35 mm"), so
 * only tag-like or scheme-like content is refused; the renderer also draws text
 * as SVG text nodes, never as HTML.
 */
export function isSafeText(value: unknown): value is string {
  if (typeof value !== "string") return false;
  if (value.length === 0 || value.length > MAX_TEXT_LENGTH) return false;
  if (/<\s*\/?\s*[a-z!]/i.test(value)) return false; // looks like a tag
  if (/javascript:|vbscript:|data:text\/html/i.test(value)) return false;
  // Control characters (other than newline/tab) are never valid board text.
  return !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value);
}

function isCoord(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= VIEWBOX.width;
}

function isY(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= VIEWBOX.height;
}

export interface ValidationResult {
  ok: boolean;
  reason?: string;
}

/** Structural validation of one board action payload. */
export function validateAction(action: unknown): ValidationResult {
  if (typeof action !== "object" || action === null) return { ok: false, reason: "action must be an object" };
  const a = action as Record<string, unknown>;
  const type = a.type;
  if (typeof type !== "string" || !ALLOWED_TYPES.has(type)) {
    return { ok: false, reason: `unsupported action type: ${String(type)}` };
  }

  switch (type) {
    case "clear_canvas":
      return { ok: true };
    case "write_heading":
    case "add_label":
    case "write_text": {
      if (!isSafeText(a.text)) return { ok: false, reason: `${type}: invalid text` };
      if (!isCoord(a.x) || !isY(a.y)) return { ok: false, reason: `${type}: coordinates out of canvas` };
      if (a.size !== undefined && (typeof a.size !== "number" || a.size < 8 || a.size > 72)) {
        return { ok: false, reason: `${type}: size out of range` };
      }
      return { ok: true };
    }
    case "draw_shape": {
      if (!isSafeText(a.elementId)) return { ok: false, reason: "draw_shape: invalid elementId" };
      if (a.shape !== "box" && a.shape !== "circle" && a.shape !== "pill") {
        return { ok: false, reason: "draw_shape: unsupported shape" };
      }
      const nums = [a.x, a.y, a.w, a.h];
      if (nums.some((n) => typeof n !== "number" || !Number.isFinite(n) || n < 0)) {
        return { ok: false, reason: "draw_shape: invalid geometry" };
      }
      if ((a.x as number) + (a.w as number) > VIEWBOX.width || (a.y as number) + (a.h as number) > VIEWBOX.height) {
        return { ok: false, reason: "draw_shape: shape leaves the canvas" };
      }
      if (a.label !== undefined && !isSafeText(a.label)) return { ok: false, reason: "draw_shape: invalid label" };
      return { ok: true };
    }
    case "draw_arrow": {
      const from = a.from as Record<string, unknown> | undefined;
      const to = a.to as Record<string, unknown> | undefined;
      if (!from || !to) return { ok: false, reason: "draw_arrow: missing endpoints" };
      if (!isCoord(from.x) || !isY(from.y) || !isCoord(to.x) || !isY(to.y)) {
        return { ok: false, reason: "draw_arrow: endpoints out of canvas" };
      }
      if (a.label !== undefined && !isSafeText(a.label)) return { ok: false, reason: "draw_arrow: invalid label" };
      return { ok: true };
    }
    case "draw_table": {
      const headers = a.headers;
      const rows = a.rows;
      if (!Array.isArray(headers) || headers.length === 0 || headers.length > 6) {
        return { ok: false, reason: "draw_table: 1-6 headers required" };
      }
      if (!headers.every(isSafeText)) return { ok: false, reason: "draw_table: invalid header" };
      if (!Array.isArray(rows) || rows.length > 30) return { ok: false, reason: "draw_table: too many rows" };
      for (const row of rows) {
        if (!Array.isArray(row) || row.length !== headers.length) {
          return { ok: false, reason: "draw_table: row does not match header count" };
        }
        if (!row.every(isSafeText)) return { ok: false, reason: "draw_table: invalid cell" };
      }
      if (typeof a.x !== "number" || typeof a.y !== "number") return { ok: false, reason: "draw_table: invalid origin" };
      return { ok: true };
    }
    case "highlight_region":
    case "focus_region": {
      const nums = [a.x, a.y, a.w, a.h];
      if (nums.some((n) => typeof n !== "number" || !Number.isFinite(n) || n < 0)) {
        return { ok: false, reason: `${type}: invalid geometry` };
      }
      if (a.label !== undefined && !isSafeText(a.label)) return { ok: false, reason: `${type}: invalid label` };
      return { ok: true };
    }
    case "reveal_step": {
      const ids = a.elementIds;
      if (!Array.isArray(ids) || ids.length > 40 || !ids.every(isSafeText)) {
        return { ok: false, reason: "reveal_step: invalid elementIds" };
      }
      if (!isSafeText(a.label)) return { ok: false, reason: "reveal_step: invalid label" };
      return { ok: true };
    }
    case "erase_element": {
      if (!isSafeText(a.elementId)) return { ok: false, reason: "erase_element: invalid elementId" };
      return { ok: true };
    }
    default:
      return { ok: false, reason: "unsupported action" };
  }
}

let sequenceFallback = 0;

/**
 * Wrap a board action as a sequenced event. Sequence numbers come from the
 * session counter so a replay after reconnect is idempotent.
 */
export function toEvent(
  action: BoardAction,
  meta: { sessionId: string; stepId: string; sequence: number }
): WhiteboardEvent {
  return {
    ...action,
    eventId: `evt_${meta.sessionId}_${meta.sequence}`,
    sessionId: meta.sessionId,
    sequence: meta.sequence,
    stepId: meta.stepId,
    at: Date.now(),
  };
}

/** Monotonic sequence helper for one session, starting after the saved tail. */
export function nextSequence(events: WhiteboardEvent[]): number {
  const last = events.reduce((max, e) => Math.max(max, e.sequence), 0);
  sequenceFallback = Math.max(sequenceFallback, last);
  sequenceFallback += 1;
  return sequenceFallback;
}

export function resetSequence(events: WhiteboardEvent[]): void {
  sequenceFallback = events.reduce((max, e) => Math.max(max, e.sequence), 0);
}
