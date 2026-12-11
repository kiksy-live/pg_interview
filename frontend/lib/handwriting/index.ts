// ============================================================
// Stroke writer — layout, timing and replay data for the pen
//
// Turns text into real pen strokes placed on the board: wrapped lines,
// per-glyph jitter, natural pen lifts, and a timestamp per point so the
// renderer can draw the writing as it happens (and replay it exactly).
//
// Characters without stroke data (for example Telugu) are never drawn as
// guessed shapes. They are measured so the layout stays correct, and returned
// as `fallbacks` runs that the renderer shows as typeset text in place.
//
// Pure and deterministic: same text + same seed = same strokes, which the
// backend also validates and stores for session replay.
// ============================================================

import { CAP_HEIGHT, GLYPH_SPACE, LINE_HEIGHT, glyphFor } from "./glyphs";

export interface StrokePoint {
  x: number;
  y: number;
  /** Milliseconds from the start of this writing block. */
  t: number;
}

export interface PenStroke {
  id: string;
  /** The character this stroke belongs to. */
  char: string;
  /** Index of the stroke within its glyph (0-based). */
  strokeIndex: number;
  layer: "ai-handwriting" | "ai-diagram" | "ai-annotation";
  color: string;
  width: number;
  opacity: number;
  points: StrokePoint[];
}

/** A run of characters with no stroke data, shown as typeset text instead. */
export interface WritingFallback {
  text: string;
  /** Left edge and baseline of the run, in board units. */
  x: number;
  y: number;
  /** Cap height of the surrounding writing, so the caller can match it. */
  size: number;
}

export interface WritingPlan {
  strokes: PenStroke[];
  /** False when nothing could be written with strokes (e.g. a Telugu-only line). */
  canStroke: boolean;
  /** Characters that had no stroke data, unique, in order of appearance. */
  unsupported: string[];
  /** Typeset runs that replace the unsupported characters, in reading order. */
  fallbacks: WritingFallback[];
  width: number;
  height: number;
  /** Time at which the last point is reached. */
  durationMs: number;
  lines: number;
}

export interface WriteOptions {
  x: number;
  y: number;
  /** Cap height in board units. */
  size?: number;
  maxWidth?: number;
  color?: string;
  width?: number;
  opacity?: number;
  /** Pen speed in board pixels per second (higher = faster writing). */
  speed?: number;
  /** Writing pace in characters per second. Takes precedence unless `speed` is set. */
  charsPerSecond?: number;
  seed?: number;
  layer?: PenStroke["layer"];
  idPrefix?: string;
}

const DEFAULT_SIZE = 26;
// Board pixels per second. Fast enough that a paragraph is written in about the
// time it takes to say it, slow enough that the ink is visibly drawn.
export const DEFAULT_SPEED = 760;
// Human pen pace. Each letter varies by ±15% around this, so the line does not
// look metronomic.
export const DEFAULT_CHARS_PER_SECOND = 22;
// Rough advance for a character we cannot stroke, in em units (100 = cap
// height). Text is typeset for these, so the exact width is not knowable here;
// this only has to be close enough to keep wrapping sane.
const FALLBACK_ADVANCE = 72;

/** Small deterministic PRNG so replays are identical. */
function rng(seed: number): () => number {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function hashText(text: string, seed: number): number {
  let hash = 2166136261 ^ seed;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

interface Word {
  text: string;
  advance: number;
}

function measureWord(word: string): number {
  let advance = 0;
  for (const char of word) {
    const glyph = glyphFor(char);
    advance += glyph ? glyph.advance : FALLBACK_ADVANCE;
  }
  return advance;
}

/**
 * Advance width of one line of writing, in board units. The board uses it to
 * size an underline to the title it sits under.
 */
export function measureTextWidth(text: string, size = DEFAULT_SIZE): number {
  const scale = size / CAP_HEIGHT;
  const words = text.trim().split(/\s+/).filter(Boolean);
  let units = 0;
  words.forEach((word, i) => {
    if (i > 0) units += GLYPH_SPACE;
    units += measureWord(word);
  });
  return units * scale;
}

/** Split one word into pieces that each fit the line width. */
function splitToFit(word: string, maxUnits: number): string[] {
  if (measureWord(word) <= maxUnits) return [word];
  const pieces: string[] = [];
  let piece = "";
  for (const char of word) {
    if (piece && measureWord(piece + char) > maxUnits) {
      pieces.push(piece);
      piece = char;
    } else {
      piece += char;
    }
  }
  if (piece) pieces.push(piece);
  return pieces;
}

/**
 * Break text into lines that fit maxWidth (in em units, from the glyph table).
 * Long tokens (formulas, URLs) are split so nothing can run off the board.
 */
function wrap(text: string, maxUnits: number): Word[][] {
  const lines: Word[][] = [];
  let line: Word[] = [];
  let used = 0;

  const flush = () => {
    if (line.length > 0) lines.push(line);
    line = [];
    used = 0;
  };

  for (const paragraph of text.split(/\n/)) {
    flush(); // an explicit newline always starts a new line
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      for (const piece of splitToFit(word, maxUnits)) {
        const advance = measureWord(piece);
        const gap = line.length > 0 ? GLYPH_SPACE : 0;
        if (used + gap + advance > maxUnits) flush();
        used += (line.length > 0 ? GLYPH_SPACE : 0) + advance;
        line.push({ text: piece, advance });
      }
    }
  }
  flush();
  return lines;
}

/**
 * Build the pen strokes for a block of text.
 * Coordinates are absolute board coordinates (y grows downward, matching SVG),
 * so `y` is the baseline of the first line.
 */
export function planWriting(text: string, options: WriteOptions): WritingPlan {
  const size = options.size ?? DEFAULT_SIZE;
  const scale = size / CAP_HEIGHT;
  const speed = options.speed ?? DEFAULT_SPEED;
  const cps = options.charsPerSecond ?? (options.speed ? null : DEFAULT_CHARS_PER_SECOND);
  const seed = options.seed ?? 7;
  const random = rng(hashText(text, seed));
  const prefix = options.idPrefix ?? "ink";
  const color = options.color ?? "#1b1b3a";
  // Marker weight: slim enough to read cleanly when the board is enlarged.
  const strokeWidth = options.width ?? Math.min(2.6, Math.max(2.1, size * 0.08));
  const opacity = options.opacity ?? 1;
  const layer = options.layer ?? "ai-handwriting";
  const maxUnits = options.maxWidth ? options.maxWidth / scale : Infinity;

  const lines = wrap(text, maxUnits);
  const strokes: PenStroke[] = [];
  const fallbacks: WritingFallback[] = [];
  const unsupported: string[] = [];
  // Slight baseline sway gives the writing a hand-made rhythm.
  const swayPhase = random() * Math.PI * 2;
  let time = 0;
  let maxX = options.x;

  lines.forEach((words, lineIndex) => {
    const baseline = options.y + lineIndex * LINE_HEIGHT * scale;
    const sway = Math.sin(lineIndex * 1.7 + swayPhase) * size * 0.012;
    let penX = 0; // position along the line, in em units
    let run: { start: number; text: string } | null = null;

    const flushRun = () => {
      if (!run) return;
      fallbacks.push({ text: run.text, x: options.x + run.start * scale + sway, y: baseline, size });
      run = null;
    };

    words.forEach((word, wordIndex) => {
      if (wordIndex > 0) {
        flushRun(); // a typeset run never spans two words
        penX += GLYPH_SPACE;
        time += 55 + random() * 35; // brief lift when starting a new word
      }

      for (const char of word.text) {
        const glyph = glyphFor(char);

        if (!glyph) {
          if (!unsupported.includes(char)) unsupported.push(char);
          run ??= { start: penX, text: "" };
          run.text += char;
          penX += FALLBACK_ADVANCE;
          continue;
        }

        flushRun();
        const shear = 0.06 + (random() - 0.5) * 0.025;
        const originX =
          options.x + penX * scale + (random() - 0.5) * size * 0.025 + sway;
        const originY = baseline + (random() - 0.5) * Math.min(0.65, size * 0.02);
        // Characters per second with ±15% variation, so the rhythm is human.
        const charSpeed = cps ? cps * size * 0.55 * (0.85 + random() * 0.3) : speed;

        glyph.strokes.forEach((shape, strokeIndex) => {
          if (shape.length < 2) return;
          let cursor = time + 30 + random() * 20;
          const points: StrokePoint[] = [];
          for (const [ux, uy] of shape) {
            const x = originX + (ux + uy * shear) * scale;
            const y = originY - uy * scale;
            // Pace is in board pixels, so speed does not change with font size.
            if (points.length > 0) {
              const previous = points[points.length - 1];
              cursor += (Math.hypot(x - previous.x, y - previous.y) / charSpeed) * 1000;
            }
            points.push({ x, y, t: cursor });
            maxX = Math.max(maxX, x);
          }
          strokes.push({
            id: `${prefix}-${strokes.length}`,
            char,
            strokeIndex,
            layer,
            color,
            width: strokeWidth * (0.92 + random() * 0.16),
            opacity,
            points,
          });
          time = cursor + 45 + random() * 40; // pen lift after every stroke
        });

        penX += glyph.advance;
        // A longer breath after punctuation, like a teacher reading aloud.
        if (",;:!?.".includes(char)) time += 140 + random() * 80;
      }
    });

    flushRun();
    time += 150; // pause at the end of a line, like a teacher moving down
  });

  return {
    strokes,
    canStroke: strokes.length > 0,
    unsupported,
    fallbacks,
    width: maxX - options.x,
    height: lines.length * LINE_HEIGHT * scale,
    durationMs: strokes.reduce((max, stroke) => Math.max(max, stroke.points[stroke.points.length - 1].t), 0),
    lines: lines.length,
  };
}

/**
 * How much of each stroke has been drawn at `elapsed` ms.
 * Returns the points to render, so the pen tip equals the last returned point.
 */
export function visiblePoints(stroke: PenStroke, elapsed: number): StrokePoint[] {
  if (elapsed <= 0) return [];
  const points = stroke.points;
  if (elapsed >= points[points.length - 1].t) return points;
  const visible: StrokePoint[] = [];
  for (let i = 0; i < points.length; i += 1) {
    if (points[i].t <= elapsed) {
      visible.push(points[i]);
      continue;
    }
    // Interpolate between the last drawn point and the next one so the pen
    // moves smoothly instead of jumping between sample points.
    const previous = points[i - 1];
    if (previous) {
      const span = points[i].t - previous.t;
      const ratio = span > 0 ? (elapsed - previous.t) / span : 1;
      visible.push({
        x: previous.x + (points[i].x - previous.x) * ratio,
        y: previous.y + (points[i].y - previous.y) * ratio,
        t: elapsed,
      });
    }
    break;
  }
  return visible;
}

/** SVG path data for the drawn part of a stroke. */
export function strokePath(points: StrokePoint[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) {
    const p = points[0];
    return `M ${p.x.toFixed(2)} ${p.y.toFixed(2)} l 0.01 0`;
  }
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 1; i < points.length; i += 1) {
    const p = points[i];
    const next = points[i + 1];
    if (next) {
      // Quadratic smoothing through midpoints keeps the ink looking drawn.
      const mx = (p.x + next.x) / 2;
      const my = (p.y + next.y) / 2;
      d += ` Q ${p.x.toFixed(2)} ${p.y.toFixed(2)} ${mx.toFixed(2)} ${my.toFixed(2)}`;
    } else {
      d += ` L ${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
    }
  }
  return d;
}

/** The pen tip at `elapsed`, or null when the pen is lifted. */
export function penTipAt(strokes: PenStroke[], elapsed: number): { x: number; y: number } | null {
  let tip: { x: number; y: number } | null = null;
  for (const stroke of strokes) {
    const first = stroke.points[0];
    const last = stroke.points[stroke.points.length - 1];
    if (!first || !last) continue;
    if (elapsed < first.t) break; // strokes are in drawing order
    if (elapsed > last.t) continue; // stroke finished, pen lifted
    const drawn = visiblePoints(stroke, elapsed);
    const lastDrawn = drawn[drawn.length - 1];
    if (lastDrawn) tip = { x: lastDrawn.x, y: lastDrawn.y };
  }
  return tip;
}
