// ============================================================
// Marker ink geometry
//
// Centerlines are turned into filled variable-width outlines, which is what
// makes the ink look like a real marker: thin at the start and the lift-off,
// thicker in the middle, with a slight wobble on the edge.
//
// Text is laid out from this app's own single-line glyph table (no new font
// file), with per-letter size, baseline, slant and spacing variation.
// ============================================================

import { CAP_HEIGHT, GLYPH_SPACE, glyphFor, type Glyph } from "@/lib/handwriting/glyphs";

export interface Pt {
  x: number;
  y: number;
}

export type Ink = "black" | "red" | "blue" | "green";

export const INK_COLOR: Record<Ink, string> = {
  black: "#16161d",
  red: "#d62d3a",
  blue: "#2447c9",
  green: "#1f8a4c",
};

export interface InkStroke {
  points: Pt[];
  color: string;
  width: number;
  /** 0 = constant width, 1 = very thin at both ends. */
  pressure: number;
  opacity: number;
  /** Extra hesitation after this stroke, in ms (word and punctuation pauses). */
  pauseAfter?: number;
}

/** Small deterministic PRNG so a rebuild looks the same every time. */
export function rng(seed: number): () => number {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

export function polylineLength(points: Pt[]): number {
  let length = 0;
  for (let i = 1; i < points.length; i += 1) {
    length += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }
  return length;
}

/** Point at `ratio` (0-1) along a polyline, for the marker tip. */
export function pointAt(points: Pt[], ratio: number): Pt {
  if (points.length === 0) return { x: 0, y: 0 };
  if (points.length === 1) return points[0];
  const total = polylineLength(points);
  let target = total * Math.min(1, Math.max(0, ratio));
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    const span = Math.hypot(b.x - a.x, b.y - a.y);
    if (target <= span || i === points.length - 1) {
      const t = span > 0 ? target / span : 1;
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    }
    target -= span;
  }
  return points[points.length - 1];
}

/**
 * Filled marker outline for the part of a polyline drawn so far.
 * Produces rounded end caps and miter-safe corner joins so strokes look like
 * smooth felt-tip marker ink without jagged edges or pinched bends.
 */
export function markerOutline(
  points: Pt[],
  count: number,
  width: number,
  pressure: number
): string {
  const slice = points.slice(0, Math.max(0, Math.min(points.length, count)));
  if (slice.length < 2) return "";

  const drawn: Pt[] = [slice[0]];
  for (let i = 1; i < slice.length; i += 1) {
    const prev = drawn[drawn.length - 1];
    if (Math.hypot(slice[i].x - prev.x, slice[i].y - prev.y) > 0.05) {
      drawn.push(slice[i]);
    }
  }
  if (drawn.length < 2) {
    const p = slice[0];
    const r = Math.max(0.4, width * 0.45);
    return `M ${(p.x - r).toFixed(1)} ${p.y.toFixed(1)} a ${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(r * 2).toFixed(1)} 0 a ${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-r * 2).toFixed(1)} 0 Z`;
  }

  const total = Math.max(2, points.length);
  const segCount = drawn.length - 1;
  const segNormals: Pt[] = [];
  for (let i = 0; i < segCount; i += 1) {
    const dx = drawn[i + 1].x - drawn[i].x;
    const dy = drawn[i + 1].y - drawn[i].y;
    const len = Math.hypot(dx, dy) || 1;
    segNormals.push({ x: -dy / len, y: dx / len });
  }

  const halfAt = (idx: number) => {
    const t = idx / Math.max(1, total - 1);
    const profile = 1 - pressure * 0.32 * Math.pow(Math.abs(2 * t - 1), 1.8);
    return (width * profile) / 2;
  };

  const left: Pt[] = [];
  const right: Pt[] = [];

  // Start cap (semicircle from right normal -> backward tangent -> left normal)
  const h0 = halfAt(0);
  const n0 = segNormals[0];
  const startAngle = Math.atan2(n0.y, n0.x);
  for (let s = 3; s >= 1; s -= 1) {
    const a = startAngle - (Math.PI * s) / 4;
    left.push({ x: drawn[0].x + Math.cos(a) * h0, y: drawn[0].y + Math.sin(a) * h0 });
  }
  left.push({ x: drawn[0].x + n0.x * h0, y: drawn[0].y + n0.y * h0 });
  right.push({ x: drawn[0].x - n0.x * h0, y: drawn[0].y - n0.y * h0 });

  // Interior vertices: miter-safe normals so sharp turns never collapse or invert
  for (let i = 1; i < drawn.length - 1; i += 1) {
    const h = halfAt(i);
    const a = segNormals[i - 1];
    const b = segNormals[i];
    const dot = a.x * b.x + a.y * b.y;
    if (dot > 0.35) {
      const mx = a.x + b.x;
      const my = a.y + b.y;
      const mlen = Math.hypot(mx, my) || 1;
      const scale = Math.min(1.18, 1 / Math.max(0.6, (mlen / 2)));
      const nx = (mx / mlen) * h * scale;
      const ny = (my / mlen) * h * scale;
      left.push({ x: drawn[i].x + nx, y: drawn[i].y + ny });
      right.push({ x: drawn[i].x - nx, y: drawn[i].y - ny });
    } else {
      const cross = a.x * b.y - a.y * b.x;
      const midx = a.x + b.x;
      const midy = a.y + b.y;
      const midLen = Math.hypot(midx, midy) || 1;
      if (cross >= 0) {
        // Right side is outer, left side is inner
        left.push({ x: drawn[i].x + a.x * h, y: drawn[i].y + a.y * h });
        left.push({ x: drawn[i].x + b.x * h, y: drawn[i].y + b.y * h });
        right.push({ x: drawn[i].x - a.x * h, y: drawn[i].y - a.y * h });
        right.push({ x: drawn[i].x - (midx / midLen) * h, y: drawn[i].y - (midy / midLen) * h });
        right.push({ x: drawn[i].x - b.x * h, y: drawn[i].y - b.y * h });
      } else {
        // Left side is outer, right side is inner
        left.push({ x: drawn[i].x + a.x * h, y: drawn[i].y + a.y * h });
        left.push({ x: drawn[i].x + (midx / midLen) * h, y: drawn[i].y + (midy / midLen) * h });
        left.push({ x: drawn[i].x + b.x * h, y: drawn[i].y + b.y * h });
        right.push({ x: drawn[i].x - a.x * h, y: drawn[i].y - a.y * h });
        right.push({ x: drawn[i].x - b.x * h, y: drawn[i].y - b.y * h });
      }
    }
  }

  // End cap (semicircle from left normal -> forward tangent -> right normal)
  const lastIdx = drawn.length - 1;
  const hLast = halfAt(lastIdx);
  const nLast = segNormals[segCount - 1];
  left.push({ x: drawn[lastIdx].x + nLast.x * hLast, y: drawn[lastIdx].y + nLast.y * hLast });
  const endAngle = Math.atan2(nLast.y, nLast.x);
  for (let s = 1; s <= 3; s += 1) {
    const a = endAngle - (Math.PI * s) / 4;
    left.push({ x: drawn[lastIdx].x + Math.cos(a) * hLast, y: drawn[lastIdx].y + Math.sin(a) * hLast });
  }
  right.push({ x: drawn[lastIdx].x - nLast.x * hLast, y: drawn[lastIdx].y - nLast.y * hLast });

  const shape = [...left, ...right.reverse()];
  return `M ${shape.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" L ")} Z`;
}

// ── Handwriting layout ─────────────────────────────────────

export interface TextOptions {
  text: string;
  /** Left margin and baseline of the first line. */
  x: number;
  y: number;
  /** Cap height in board units. */
  size: number;
  color: string;
  maxWidth: number;
  lineHeight?: number;
  /** Baseline drift and edge wobble in board units. */
  jitter?: number;
  /** Forward lean in degrees. */
  slant?: number;
  seed?: number;
  /** Marker body width; 3-4 for notes, 5 for titles. */
  width?: number;
  pressure?: number;
  opacity?: number;
}

export interface TextLayout {
  strokes: InkStroke[];
  width: number;
  height: number;
  lines: string[];
}

function charAdvance(char: string, scale: number): number {
  if (char === " ") return GLYPH_SPACE * scale;
  const glyph = glyphFor(char);
  return (glyph ? glyph.advance : 60) * scale;
}

/** Measurement only, so wrapping happens before any animating. */
export function measureLine(text: string, size: number): number {
  const scale = size / CAP_HEIGHT;
  return [...text].reduce((sum, char) => sum + charAdvance(char, scale), 0);
}

export function wrapLines(text: string, size: number, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const candidate = line ? `${line} ${word}` : word;
      if (line && measureLine(candidate, size) > maxWidth) {
        lines.push(line);
        line = word;
      } else {
        line = candidate;
      }
    }
    if (line) lines.push(line);
  }
  return lines;
}

/**
 * A character with no stroke data is never swapped for a lookalike. It gets a
 * rough placeholder box, and the console says which character is missing.
 */
const MISSING_GLYPH: Glyph = {
  advance: 52,
  strokes: [
    [
      [4, 2],
      [44, 5],
      [47, 56],
      [6, 54],
      [4, 2],
    ],
    [
      [10, 18],
      [40, 40],
    ],
  ],
};

const warned = new Set<string>();

function warnMissing(char: string) {
  if (process.env.NODE_ENV === "production" || warned.has(char)) return;
  warned.add(char);
  console.warn(`[pen] no stroke glyph for ${JSON.stringify(char)}; drew a sketch placeholder`);
}

/** Characters that had to use the placeholder, for tests and diagnostics. */
export function missingGlyphChars(): string[] {
  return [...warned];
}

export function layoutText(options: TextOptions): TextLayout {
  const {
    text,
    x,
    y,
    size,
    color,
    maxWidth,
    lineHeight = 1.35,
    jitter = 0.45,
    slant = 7,
    seed = 11,
    width = 2.7,
    pressure = 0.55,
    opacity = 1,
  } = options;

  const random = rng(seed);
  const scale = size / CAP_HEIGHT;
  const lines = wrapLines(text, size, maxWidth);
  const strokes: InkStroke[] = [];
  const shear = Math.tan((slant * Math.PI) / 180);
  const pointJitter = jitter * Math.min(0.45, size / 28);
  let widest = 0;

  lines.forEach((line, lineIndex) => {
    const baseline = y + lineIndex * size * lineHeight;
    let penX = x + (random() - 0.5) * 0.4;

    for (const char of line) {
      const found = glyphFor(char);
      const glyph = found ?? MISSING_GLYPH;
      if (!found && char.trim()) warnMissing(char);

      // One letter keeps one pen width, so its strokes never look different.
      const penWidth = width * (0.97 + random() * 0.06);
      // Subtle human variation scaled to text size so small labels stay aligned.
      const sizeScale = 0.985 + random() * 0.03;
      const drift = (random() - 0.5) * Math.min(0.65, size * 0.025);
      const charLean = shear + (random() - 0.5) * 0.018;
      const advance = glyph.advance * scale * sizeScale * (0.985 + random() * 0.03);
      const letterScale = scale * sizeScale;

      for (const shape of glyph.strokes) {
        const points = shape.map(([ux, uy]) => {
          // Horizontal italic shear keeps the baseline completely level while
          // leaning every vertical stem evenly without drooping wide letters.
          const lx = ux * letterScale;
          const ly = uy * letterScale;
          const px = penX + lx + ly * charLean;
          const py = ly;
          return {
            x: px + (random() - 0.5) * pointJitter,
            y: baseline - py + drift + (random() - 0.5) * pointJitter,
          };
        });
        strokes.push({ points, color, width: penWidth, pressure, opacity });
      }

      penX += advance;
      widest = Math.max(widest, penX - x);

      // A short breath between words, a longer one after punctuation.
      const last = strokes[strokes.length - 1];
      if (last && char === " ") last.pauseAfter = 55 + random() * 25;
      else if (last && ".,;:!?".includes(char)) last.pauseAfter = 120 + random() * 40;
    }
  });

  return {
    strokes,
    width: widest,
    height: lines.length * size * lineHeight,
    lines,
  };
}

// ── Drawing helpers (all centerlines, drawn with the same marker) ──

export function circle(center: Pt, radius: number, seed = 3, wobble = 2): Pt[] {
  const random = rng(seed);
  const points: Pt[] = [];
  const steps = 22;
  for (let i = 0; i <= steps; i += 1) {
    const angle = (i / steps) * Math.PI * 2;
    const r = radius * (1 + (random() - 0.5) * (wobble / 100));
    points.push({ x: center.x + Math.cos(angle) * r, y: center.y + Math.sin(angle) * r });
  }
  return points;
}

/** Second, slightly offset pass, like a teacher sketching a circle twice. */
export function sketchCircle(center: Pt, radius: number, seed = 3): Pt[][] {
  const random = rng(seed + 5);
  return [
    circle(center, radius, seed),
    circle({ x: center.x + (random() - 0.5) * 3, y: center.y + (random() - 0.5) * 3 }, radius * 1.02, seed + 2),
  ];
}

export function wavyLine(from: Pt, to: Pt, amplitude: number, seed = 7): Pt[] {
  const random = rng(seed);
  const points: Pt[] = [];
  const steps = 28;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const x = from.x + (to.x - from.x) * t;
    const y =
      from.y + (to.y - from.y) * t + Math.sin(t * Math.PI * 3.2) * amplitude + (random() - 0.5) * 0.8;
    points.push({ x, y });
  }
  return points;
}

export function zigzag(x: number, y: number, width: number, height: number, teeth = 4): Pt[] {
  const points: Pt[] = [];
  for (let i = 0; i <= teeth * 2; i += 1) {
    points.push({ x: x + (width * i) / (teeth * 2), y: i % 2 === 0 ? y : y - height });
  }
  return points;
}
