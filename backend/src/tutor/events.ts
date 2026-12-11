// ============================================================
// Whiteboard event validation (server side)
//
// The client validates before sending; the server never trusts that. A
// rejected batch changes nothing and names the offending index, so a bad
// client cannot inject markup, move content off the canvas or reorder a
// session's history.
// ============================================================

export const VIEWBOX = { width: 1000, height: 600 } as const;
export const MAX_EVENTS_PER_BATCH = 200;
export const MAX_TEXT = 400;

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

export function isSafeText(value: unknown): value is string {
  if (typeof value !== "string") return false;
  if (value.length === 0 || value.length > MAX_TEXT) return false;
  // Bare < and > are medical notation ("R in V5 > 35 mm"), so only tag-like
  // content is refused. Board text is drawn as SVG text nodes, not HTML.
  if (/<\s*\/?\s*[a-z!]/i.test(value)) return false;
  if (/javascript:|vbscript:|data:text\/html/i.test(value)) return false;
  return !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value);
}

function num(value: unknown, max: number): boolean {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= max;
}

export interface BoardEvent {
  eventId: string;
  sessionId: string;
  sequence: number;
  stepId: string;
  at: number;
  type: string;
  [key: string]: unknown;
}

export interface ValidationOutcome {
  ok: boolean;
  reason?: string;
  event?: BoardEvent;
}

/** Validate identity + ordering + payload for one event. */
export function validateEvent(raw: unknown, sessionId: string): ValidationOutcome {
  if (typeof raw !== "object" || raw === null) return { ok: false, reason: "event must be an object" };
  const e = raw as Record<string, unknown>;

  if (!isSafeText(e.eventId) || !/^evt_[A-Za-z0-9_-]{3,120}$/.test(e.eventId)) {
    return { ok: false, reason: "invalid eventId" };
  }
  if (e.sessionId !== sessionId) return { ok: false, reason: "event belongs to another session" };
  if (typeof e.sequence !== "number" || !Number.isInteger(e.sequence) || e.sequence < 1 || e.sequence > 100000) {
    return { ok: false, reason: "invalid sequence" };
  }
  if (!isSafeText(e.stepId)) return { ok: false, reason: "invalid stepId" };
  if (typeof e.at !== "number" || !Number.isFinite(e.at) || e.at < 0) return { ok: false, reason: "invalid timestamp" };
  if (typeof e.type !== "string" || !ALLOWED_TYPES.has(e.type)) {
    return { ok: false, reason: `unsupported action type: ${String(e.type)}` };
  }

  switch (e.type) {
    case "clear_canvas":
      break;
    case "write_heading":
    case "write_text":
    case "add_label": {
      if (!isSafeText(e.text)) return { ok: false, reason: `${e.type}: invalid text` };
      if (!num(e.x, VIEWBOX.width) || !num(e.y, VIEWBOX.height)) {
        return { ok: false, reason: `${e.type}: coordinates outside the canvas` };
      }
      if (e.size !== undefined && (typeof e.size !== "number" || e.size < 8 || e.size > 72)) {
        return { ok: false, reason: `${e.type}: size out of range` };
      }
      break;
    }
    case "draw_shape": {
      if (!isSafeText(e.elementId)) return { ok: false, reason: "draw_shape: invalid elementId" };
      if (e.shape !== "box" && e.shape !== "circle" && e.shape !== "pill") {
        return { ok: false, reason: "draw_shape: unsupported shape" };
      }
      if (!num(e.x, VIEWBOX.width) || !num(e.y, VIEWBOX.height) || !num(e.w, VIEWBOX.width) || !num(e.h, VIEWBOX.height)) {
        return { ok: false, reason: "draw_shape: invalid geometry" };
      }
      if ((e.x as number) + (e.w as number) > VIEWBOX.width || (e.y as number) + (e.h as number) > VIEWBOX.height) {
        return { ok: false, reason: "draw_shape: shape leaves the canvas" };
      }
      if (e.label !== undefined && !isSafeText(e.label)) return { ok: false, reason: "draw_shape: invalid label" };
      break;
    }
    case "draw_arrow": {
      const from = e.from as Record<string, unknown> | undefined;
      const to = e.to as Record<string, unknown> | undefined;
      if (!from || !to) return { ok: false, reason: "draw_arrow: missing endpoints" };
      if (!num(from.x, VIEWBOX.width) || !num(from.y, VIEWBOX.height)) return { ok: false, reason: "draw_arrow: invalid start" };
      if (!num(to.x, VIEWBOX.width) || !num(to.y, VIEWBOX.height)) return { ok: false, reason: "draw_arrow: invalid end" };
      if (e.label !== undefined && !isSafeText(e.label)) return { ok: false, reason: "draw_arrow: invalid label" };
      break;
    }
    case "draw_table": {
      const headers = e.headers;
      const rows = e.rows;
      if (!Array.isArray(headers) || headers.length === 0 || headers.length > 6) {
        return { ok: false, reason: "draw_table: 1-6 headers required" };
      }
      if (!headers.every(isSafeText)) return { ok: false, reason: "draw_table: invalid header" };
      if (!Array.isArray(rows) || rows.length > 30) return { ok: false, reason: "draw_table: too many rows" };
      for (const row of rows) {
        if (!Array.isArray(row) || row.length !== headers.length) {
          return { ok: false, reason: "draw_table: row/header mismatch" };
        }
        if (!row.every(isSafeText)) return { ok: false, reason: "draw_table: invalid cell" };
      }
      if (typeof e.x !== "number" || typeof e.y !== "number") return { ok: false, reason: "draw_table: invalid origin" };
      break;
    }
    case "highlight_region":
    case "focus_region": {
      if (!num(e.x, VIEWBOX.width) || !num(e.y, VIEWBOX.height) || !num(e.w, VIEWBOX.width) || !num(e.h, VIEWBOX.height)) {
        return { ok: false, reason: `${e.type}: invalid geometry` };
      }
      if (e.label !== undefined && !isSafeText(e.label)) return { ok: false, reason: `${e.type}: invalid label` };
      break;
    }
    case "reveal_step": {
      const ids = e.elementIds;
      if (!Array.isArray(ids) || ids.length > 40 || !ids.every(isSafeText)) {
        return { ok: false, reason: "reveal_step: invalid elementIds" };
      }
      if (!isSafeText(e.label)) return { ok: false, reason: "reveal_step: invalid label" };
      break;
    }
    case "erase_element": {
      if (!isSafeText(e.elementId)) return { ok: false, reason: "erase_element: invalid elementId" };
      break;
    }
    default:
      return { ok: false, reason: "unsupported action" };
  }

  return { ok: true, event: e as BoardEvent };
}

export interface BatchOutcome {
  ok: boolean;
  reason?: string;
  events: BoardEvent[];
}

export function validateBatch(raw: unknown, sessionId: string): BatchOutcome {
  if (raw === undefined) return { ok: true, events: [] };
  if (!Array.isArray(raw)) return { ok: false, reason: "events must be an array", events: [] };
  if (raw.length > MAX_EVENTS_PER_BATCH) {
    return { ok: false, reason: `at most ${MAX_EVENTS_PER_BATCH} events per batch`, events: [] };
  }
  const events: BoardEvent[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    const result = validateEvent(raw[i], sessionId);
    if (!result.ok || !result.event) {
      return { ok: false, reason: `event[${i}]: ${result.reason ?? "invalid"}`, events: [] };
    }
    events.push(result.event);
  }
  return { ok: true, events };
}
