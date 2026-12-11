// ============================================================
// Lesson JSON -> pen timeline
//
// Layout happens first: every text block is measured and wrapped inside its
// column, then each stroke gets a start and end time. Nothing is drawn until
// the whole timeline exists, so nothing can overflow or arrive out of order.
//
// Pace follows a person writing: 6-9 characters per second with ±15% per
// letter, 25 ms pen lifts, 70 ms between words, 150 ms after punctuation and
// 140 ms when returning to a new line.
// ============================================================

import {
  INK_COLOR,
  circle,
  layoutText,
  measureLine,
  polylineLength,
  rng,
  wavyLine,
  wrapLines,
  zigzag,
  type InkStroke,
  type Pt,
} from "@/lib/pen/ink";
import { blockRect, createGrid, placeBlockRight } from "@/lib/live/planner";
import type { InkName, Lesson, LessonAction } from "./alcoholLesson";

export interface TimedStroke extends InkStroke {
  key: string;
  t0: number;
  t1: number;
  /** Which clear_board scene the stroke belongs to; the board shows one scene. */
  scene: number;
  /** Rules and underlines hide the pen, so the marker never covers the title. */
  noPen?: boolean;
  /** The script's element id, so a later action can point at this drawing. */
  elementId?: string;
  /** Time at which an erase_region rubs this stroke out. */
  eraseAt?: number;
  /** A light rub mark, shown only while the eraser moves. */
  eraser?: boolean;
  /** Text stays sharp: the rough-edge filter is only for drawings. */
  rough?: boolean;
}

/** Layout changes that are not ink: split view, rewind, wipe. */
export interface TimelineEvent {
  t: number;
  kind: "split" | "restore" | "wipe";
  ratio?: number;
  id?: string;
}

export interface PopWord {
  id?: string;
  text: string;
  x: number;
  y: number;
  size: number;
  rotation: number;
  t0: number;
  t1: number;
}

export interface CaptionSpan {
  text: string;
  words: string[];
  t0: number;
  t1: number;
}

export interface Timeline {
  strokes: TimedStroke[];
  pops: PopWord[];
  captions: CaptionSpan[];
  events: TimelineEvent[];
  /** Times at which the board was cleared; only the latest scene is visible. */
  clears: number[];
  durationMs: number;
}

export interface EngineOptions {
  /** Letters per second, 6-9 for a natural hand. */
  charsPerSecond?: number;
  /** Baseline drift and per-point wobble, in board units. */
  jitter?: number;
  /** Forward lean, in degrees. */
  slant?: number;
  /** 0 = constant width, 1 = strong pressure taper. */
  pressure?: number;
  seed?: number;
}

const BOARD_W = 800;

const DEFAULT_OPTIONS: Required<EngineOptions> = {
  charsPerSecond: 11,
  jitter: 0.18,
  slant: 5,
  pressure: 0.28,
  seed: 13,
};

export function inkColor(name: InkName | undefined): string {
  return INK_COLOR[name ?? "black"];
}

export function buildTimeline(lesson: Lesson, options: EngineOptions = {}): Timeline {
  const { charsPerSecond, jitter, slant, pressure, seed } = { ...DEFAULT_OPTIONS, ...options };
  const random = rng(seed);
  const strokes: TimedStroke[] = [];
  const pops: PopWord[] = [];
  const captions: CaptionSpan[] = [];
  const clears: number[] = [];
  const events: TimelineEvent[] = [];
  let time = 0;
  let key = 0;
  let scene = 0;

  const addStroke = (
    points: Pt[],
    style: Omit<InkStroke, "points">,
    options: { noPen?: boolean; elementId?: string; eraser?: boolean; rough?: boolean } = {}
  ) => {
    const length = polylineLength(points);
    // A real marker is quick on long strokes and slow in tight turns.
    const duration = Math.max(28, (length / (charsPerSecond * 22)) * 1000 * (0.85 + random() * 0.3));
    strokes.push({
      key: `k${key++}`,
      points,
      ...style,
      t0: time,
      t1: time + duration,
      scene,
      ...(options.noPen ? { noPen: true } : {}),
      ...(options.elementId ? { elementId: options.elementId } : {}),
      ...(options.eraser ? { eraser: true } : {}),
      ...(options.rough === false ? { rough: false } : {}),
    });
    // The pen lifts and travels to the next start.
    time += duration + 25 + random() * 15;
  };

  const addText = (
    text: string,
    x: number,
    y: number,
    size: number,
    color: InkName,
    maxWidth: number,
    width: number,
    elementId?: string
  ) => {
    const layout = layoutText({
      text,
      x,
      y,
      size,
      color: inkColor(color),
      maxWidth,
      lineHeight: 1.55,
      // Keep small notes crisp and even when the board scales up.
      jitter: Math.min(jitter, 0.22),
      slant,
      seed: seed + Math.round(size * 7),
      width,
      pressure: Math.min(pressure, 0.3),
    });
    for (const stroke of layout.strokes) {
      const { pauseAfter, ...style } = stroke;
      addStroke(stroke.points, style, { ...(elementId ? { elementId } : {}), rough: false });
      if (pauseAfter) time += pauseAfter;
    }
    return layout;
  };

  /** A name written inside a drawn box, centred like a textbook label. */
  const addCentredLabel = (
    text: string,
    cx: number,
    cy: number,
    width: number,
    elementId?: string
  ) => {
    const size = Math.max(10, Math.min(15, Math.round(width / 12)));
    const lines = wrapLines(text, size, Math.max(40, width - 14)).slice(0, 3);
    if (lines.length === 0) return;
    const gap = size * 1.32;
    const first = cy + size * 0.5 - ((lines.length - 1) * gap) / 2;
    lines.forEach((line, i) => {
      addText(
        line,
        cx - measureLine(line, size) / 2,
        first + i * gap,
        size,
        "black",
        width - 14,
        1.7,
        elementId
      );
    });
  };

  const stickPerson = (cx: number, headY: number, elementId?: string) => {
    const ink = { color: inkColor("black"), width: 2.6, pressure, opacity: 1 };
    const tag = elementId ? { elementId } : {};
    // Crown sits on the top of the head: base at y 112, teeth up to y 90.
    addStroke(zigzag(cx - 20, headY - 20, 40, 22, 3), ink, tag);
    addStroke(circle({ x: cx, y: headY }, 20, 21, 3), ink, tag);
    addStroke([{ x: cx, y: headY + 20 }, { x: cx, y: headY + 76 }], ink, tag);
    addStroke([{ x: cx, y: headY + 38 }, { x: cx - 18, y: headY + 68 }], ink, tag);
    addStroke([{ x: cx, y: headY + 33 }, { x: cx + 22, y: headY + 8 }], ink, tag);
    addStroke([{ x: cx, y: headY + 76 }, { x: cx - 16, y: headY + 112 }], ink, tag);
    addStroke([{ x: cx, y: headY + 76 }, { x: cx + 16, y: headY + 112 }], ink, tag);
    // Open-top cup in the raised hand: left wall, base, right wall, then a rim.
    addStroke(
      [
        { x: cx + 28, y: headY - 20 },
        { x: cx + 28, y: headY + 2 },
        { x: cx + 46, y: headY + 2 },
        { x: cx + 46, y: headY - 20 },
      ],
      { color: inkColor("blue"), width: 2.6, pressure, opacity: 1 },
      tag
    );
    addStroke(
      [
        { x: cx + 26, y: headY - 21 },
        { x: cx + 48, y: headY - 21 },
      ],
      { color: inkColor("blue"), width: 2.2, pressure, opacity: 1 },
      tag
    );
  };

  const vessel = (x: number, y: number, elementId?: string) => {
    const red = { color: inkColor("red"), width: 3, pressure, opacity: 1 };
    const tag = elementId ? { elementId } : {};
    addStroke(wavyLine({ x, y }, { x: x + 240, y: y + 5 }, 2.4, 5), red, tag);
    addStroke(wavyLine({ x, y: y + 45 }, { x: x + 240, y: y + 40 }, 2.4, 9), red, tag);
    for (let i = 0; i < 3; i += 1) {
      addStroke(circle({ x: x + 140 + i * 40, y: y + 25 }, 6, 30 + i, 4), red, tag);
    }
  };

  for (const step of lesson.steps) {
    const stepStart = time;

    for (const action of step.actions) {
      switch (action.type) {
        case "write_title": {
          // Title: 30-34 px in the 800-wide viewBox, at most 70% of the board.
          const column = Math.round(BOARD_W * 0.7);
          let size = Math.min(34, Math.max(30, action.size));
          while (size > 22 && measureLine(action.text, size) > column) size -= 1;
          addText(action.text, action.x, action.y, size, "black", column, 2.6, action.id);
          if (action.underline) {
            // Two red passes, thicker than the text, only after the title ends.
            const width = Math.min(measureLine(action.text, size), column);
            const baseY = action.y + 13;
            const line = (offset: number, amplitude: number, seedOffset: number): Pt[] =>
              Array.from({ length: 13 }, (_, i) => ({
                x: action.x + (width * i) / 12,
                y:
                  baseY +
                  offset +
                  Math.sin(i * 1.1 + seedOffset) * amplitude +
                  (random() - 0.5) * 1.4,
              }));
            time += 200;
            addStroke(
              line(0, 1.1, 0),
              { color: inkColor("red"), width: 3.3, pressure: 0.25, opacity: 1 },
              { noPen: true, elementId: action.id ? `${action.id}-underline` : undefined }
            );
            time += 40;
            addStroke(
              line(4.5, 0.9, 2),
              { color: inkColor("red"), width: 2.7, pressure: 0.25, opacity: 0.9 },
              { noPen: true }
            );
          }
          break;
        }
        case "write_text":
        case "label": {
          const ink: InkName = action.color ?? "black";
          // Body text stays between 20 and 26 px on the 800x600 board; a label
          // may be smaller, but never too small to read.
          const size =
            action.type === "write_text"
              ? Math.min(26, Math.max(20, action.size))
              : Math.min(22, Math.max(13, action.size));
          addText(
            action.text,
            action.x,
            action.y,
            size,
            ink,
            action.type === "write_text" ? action.maxWidth ?? 500 : 300,
            action.type === "label" ? 2.0 : 2.1,
            action.id
          );
          break;
        }
        case "draw_icon":
          if (action.name === "stick_person") stickPerson(action.x, action.y, action.id);
          else vessel(action.x, action.y, action.id);
          break;
        case "draw_shape": {
          const style = {
            color: inkColor(action.color ?? "black"),
            width: 2.6,
            pressure,
            opacity: 1,
          };
          if (action.shape === "circle" && action.x !== undefined && action.y !== undefined) {
            addStroke(
              circle({ x: action.x, y: action.y }, action.r ?? 8, 44, 4),
              { ...style, color: inkColor(action.color ?? "red") },
              action.id ? { elementId: action.id } : {}
            );
            if (action.label) {
              addCentredLabel(
                action.label,
                action.x,
                action.y,
                Math.max(40, (action.r ?? 8) * 1.7),
                action.id
              );
            }
          } else if (action.points?.length) {
            addStroke(action.points, style, action.id ? { elementId: action.id } : {});
            if (action.label) {
              const xs = action.points.map((point) => point.x);
              const ys = action.points.map((point) => point.y);
              const minX = Math.min(...xs);
              const maxX = Math.max(...xs);
              const minY = Math.min(...ys);
              const maxY = Math.max(...ys);
              addCentredLabel(
                action.label,
                (minX + maxX) / 2,
                (minY + maxY) / 2,
                Math.max(40, maxX - minX - 6),
                action.id
              );
            }
            if (action.shape === "arrow" && action.points.length >= 2) {
              // A hand-drawn head, so arrows are never perfectly geometric.
              const from = action.points[action.points.length - 2];
              const to = action.points[action.points.length - 1];
              const angle = Math.atan2(to.y - from.y, to.x - from.x);
              for (const side of [-0.45, 0.45]) {
                addStroke(
                  [
                    {
                      x: to.x + Math.cos(angle + Math.PI + side) * 10,
                      y: to.y + Math.sin(angle + Math.PI + side) * 10,
                    },
                    to,
                  ],
                  style
                );
              }
            }
          }
          break;
        }
        case "pop_word":
          time += 120;
          pops.push({
            id: action.id,
            text: action.text,
            x: action.x,
            y: action.y,
            size: action.size,
            rotation: -3,
            t0: time,
            t1: time + 260,
          });
          time += 320;
          break;
        case "point_to": {
          // A short blue arrow from open board to the point, then a ring round it.
          const from = { x: Math.max(40, action.x + 54), y: Math.max(20, action.y - 62) };
          const to = { x: action.x, y: action.y };
          addStroke(wavyLine(from, to, 1.4, 17), {
            color: inkColor("blue"),
            width: 2.6,
            pressure,
            opacity: 1,
          });
          const angle = Math.atan2(to.y - from.y, to.x - from.x);
          for (const side of [-0.5, 0.5]) {
            addStroke(
              [
                { x: to.x + Math.cos(angle + Math.PI + side) * 11, y: to.y + Math.sin(angle + Math.PI + side) * 11 },
                to,
              ],
              { color: inkColor("blue"), width: 2.6, pressure, opacity: 1 }
            );
          }
          addStroke(circle(to, 9, 23, 6), {
            color: inkColor("blue"),
            width: 2,
            pressure: 0.3,
            opacity: 0.9,
          });
          if (action.label) addText(action.label, from.x - 6, from.y - 10, 13, "blue", 220, 1.8);
          break;
        }
        case "annotate": {
          // A note in a second colour, with a wobbly ring round the words.
          const size = Math.min(26, Math.max(12, action.size ?? 16));
          const color = action.color ?? "blue";
          addText(action.text, action.x, action.y, size, color, 520, 1.9, action.id);
          const wide = Math.max(34, measureLine(action.text, size) + 18);
          time += 80;
          addStroke(circle({ x: action.x + wide / 2, y: action.y - size * 0.3 }, Math.max(wide / 2, size), 61, 5), {
            color: inkColor(color),
            width: 2.2,
            pressure: 0.25,
            opacity: 0.9,
          });
          break;
        }
        case "erase_region": {
          // Rub across the region, then the covered strokes disappear.
          time += 60;
          const rub: Pt[] = [];
          for (let i = 0; i < 6; i += 1) {
            rub.push({
              x: action.x + 8 + (i % 2) * (action.w - 16),
              y: action.y + (action.h * (i + 0.5)) / 6,
            });
          }
          addStroke(
            rub,
            { color: "#e4e5ec", width: 26, pressure: 0.1, opacity: 0.6 },
            { eraser: true, noPen: true }
          );
          for (const stroke of strokes) {
            if (stroke.scene !== scene || stroke.eraseAt !== undefined || stroke.eraser) continue;
            const covered = stroke.points.some(
              (point) =>
                point.x >= action.x &&
                point.x <= action.x + action.w &&
                point.y >= action.y &&
                point.y <= action.y + action.h
            );
            if (covered) stroke.eraseAt = time;
          }
          break;
        }
        case "wipe_board":
          scene += 1;
          time += 200;
          clears.push(time);
          events.push({ t: time, kind: "wipe" });
          break;
        case "split_board":
          events.push({ t: time, kind: "split", ratio: action.ratio ?? 0.6 });
          time += 240;
          break;
        case "restore_snapshot":
          events.push({ t: time, kind: "restore", id: action.id });
          time += 120;
          break;
        case "parking_lot_note": {
          // A corner note, placed on the first free top-right grid cells.
          const spot = placeBlockRight(createGrid(), 4, 1);
          const rect = blockRect(spot ?? { col: 8, row: 1, cols: 4, rows: 1 });
          addStroke(
            [
              { x: rect.x + 6, y: rect.y + 16 },
              { x: rect.x + rect.w - 8, y: rect.y + 18 },
              { x: rect.x + rect.w - 10, y: rect.y + rect.h - 14 },
              { x: rect.x + 4, y: rect.y + rect.h - 16 },
              { x: rect.x + 6, y: rect.y + 16 },
            ],
            { color: inkColor("blue"), width: 1.8, pressure: 0.2, opacity: 0.85 },
            action.id ? { elementId: action.id } : {}
          );
          addText(action.text, rect.x + 12, rect.y + rect.h - 30, 13, "blue", rect.w - 24, 1.8, action.id);
          break;
        }
        case "pause":
          time += action.ms;
          break;
        case "clear_board":
          // The board keeps only the latest scene, so steps never stack up.
          scene += 1;
          time += 120;
          clears.push(time);
          break;
        default:
          break;
      }
    }

    // The step's narration fills its own span, so the caption follows the pen.
    const words = step.narration.split(/\s+/).filter(Boolean);
    captions.push({ text: step.narration, words, t0: stepStart, t1: time });
    time += 140; // a breath between steps
  }

  return { strokes, pops, captions, clears, events, durationMs: time + 300 };
}

/** The word the teacher is writing at time `t`, for the caption highlight. */
export function captionAt(timeline: Timeline, t: number): { text: string; index: number } | null {
  const span =
    timeline.captions.find((caption) => t >= caption.t0 && t < caption.t1) ??
    [...timeline.captions].reverse().find((caption) => t >= caption.t0);
  if (!span) return null;
  const ratio = (t - span.t0) / Math.max(1, span.t1 - span.t0);
  return {
    text: span.text,
    index: Math.min(span.words.length - 1, Math.floor(ratio * span.words.length)),
  };
}

export type { LessonAction };
