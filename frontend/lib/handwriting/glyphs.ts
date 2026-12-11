// ============================================================
// Single-stroke teaching glyphs
//
// Each glyph is real pen stroke data, not a font: polylines in a 100-unit
// em box (baseline y=0, cap height y=100, y up). Curved letters are sampled
// from smooth quadratic/cubic Beziers and arcs so the marker draws fluid
// handwriting instead of angular polygons.
//
// Coverage: Latin letters, digits and the punctuation/symbols used in medical
// teaching. Telugu has no stroke data here and is reported as such, never drawn
// as broken shapes.
// ============================================================

export interface Glyph {
  /** Horizontal advance in em units. */
  advance: number;
  /** Each stroke is a polyline of [x, y] points. */
  strokes: [number, number][][];
}

/** Arc as a polyline, angles in degrees (0 = +x, 90 = up). */
function arc(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  from: number,
  to: number,
  steps = 16
): [number, number][] {
  const points: [number, number][] = [];
  const sweep = to - from;
  for (let i = 0; i <= steps; i += 1) {
    const angle = ((from + (sweep * i) / steps) * Math.PI) / 180;
    points.push([cx + rx * Math.cos(angle), cy + ry * Math.sin(angle)]);
  }
  return points;
}

/** Smooth cubic Bezier polyline for natural handwritten curves. */
function bezier(
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  p3: [number, number],
  steps = 14
): [number, number][] {
  const points: [number, number][] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const u = 1 - t;
    const x =
      u * u * u * p0[0] +
      3 * u * u * t * p1[0] +
      3 * u * t * t * p2[0] +
      t * t * t * p3[0];
    const y =
      u * u * u * p0[1] +
      3 * u * u * t * p1[1] +
      3 * u * t * t * p2[1] +
      t * t * t * p3[1];
    points.push([x, y]);
  }
  return points;
}

/** Smooth quadratic Bezier polyline. */
function qbezier(
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  steps = 10
): [number, number][] {
  const points: [number, number][] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const u = 1 - t;
    const x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0];
    const y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1];
    points.push([x, y]);
  }
  return points;
}

const line = (...points: [number, number][]): [number, number][] => points;

function glyph(advance: number, ...strokes: [number, number][][]): Glyph {
  return { advance, strokes };
}

const UPPER: Record<string, Glyph> = {
  A: glyph(68, line([10, 0], [46, 100]), line([46, 100], [82, 0]), line([23, 36], [69, 36])),
  B: glyph(
    68,
    line([18, 0], [18, 100]),
    [...line([18, 100], [50, 100]), ...arc(50, 76, 26, 24, 90, -90, 12), ...line([50, 52], [18, 52])],
    [...line([18, 52], [54, 52]), ...arc(54, 26, 28, 26, 90, -90, 12), ...line([54, 0], [18, 0])]
  ),
  C: glyph(68, arc(52, 50, 36, 50, 44, 316, 20)),
  D: glyph(
    70,
    line([18, 0], [18, 100]),
    [...line([18, 100], [44, 100]), ...arc(44, 50, 38, 50, 90, -90, 18), ...line([44, 0], [18, 0])]
  ),
  E: glyph(60, line([18, 100], [18, 0]), line([18, 100], [74, 100]), line([18, 52], [64, 52]), line([18, 0], [76, 0])),
  F: glyph(58, line([18, 100], [18, 0]), line([18, 100], [74, 100]), line([18, 54], [64, 54])),
  G: glyph(74, arc(52, 50, 38, 50, 42, 336, 20), line([56, 46], [88, 46], [88, 6])),
  H: glyph(70, line([18, 100], [18, 0]), line([80, 100], [80, 0]), line([18, 52], [80, 52])),
  I: glyph(32, line([16, 100], [16, 0]), line([4, 100], [28, 100]), line([4, 0], [28, 0])),
  J: glyph(56, [...line([72, 100], [72, 28]), ...arc(44, 28, 28, 28, 0, -160, 12)]),
  K: glyph(66, line([18, 100], [18, 0]), line([78, 100], [18, 44]), line([38, 60], [82, 0])),
  L: glyph(58, line([18, 100], [18, 0]), line([18, 0], [76, 0])),
  M: glyph(82, line([14, 0], [14, 100]), line([14, 100], [52, 34]), line([52, 34], [90, 100]), line([90, 100], [90, 0])),
  N: glyph(74, line([16, 0], [16, 100]), line([16, 100], [82, 0]), line([82, 0], [82, 100])),
  O: glyph(76, arc(48, 50, 36, 50, 90, 450, 24)),
  P: glyph(
    66,
    line([18, 0], [18, 100]),
    [...line([18, 100], [52, 100]), ...arc(52, 74, 28, 26, 90, -90, 14), ...line([52, 48], [18, 48])]
  ),
  Q: glyph(76, arc(48, 50, 36, 50, 90, 450, 24), qbezier([58, 24], [74, 10], [88, -6], 8)),
  R: glyph(
    68,
    line([18, 0], [18, 100]),
    [...line([18, 100], [52, 100]), ...arc(52, 75, 28, 25, 90, -90, 14), ...line([52, 50], [18, 50])],
    line([48, 50], [84, 0])
  ),
  S: glyph(
    66,
    [
      ...bezier([76, 86], [64, 102], [24, 102], [22, 78], 12),
      ...bezier([22, 78], [20, 56], [80, 50], [80, 24], 12),
      ...bezier([80, 24], [80, 0], [32, -2], [18, 14], 10),
    ]
  ),
  T: glyph(64, line([8, 100], [88, 100]), line([48, 100], [48, 0])),
  U: glyph(72, [...line([18, 100], [18, 32]), ...arc(48, 32, 30, 32, 180, 360, 14), ...line([78, 32], [78, 100])]),
  V: glyph(66, line([10, 100], [48, 0]), line([48, 0], [86, 100])),
  W: glyph(86, line([6, 100], [28, 0]), line([28, 0], [50, 62]), line([50, 62], [72, 0]), line([72, 0], [94, 100])),
  X: glyph(64, line([12, 100], [82, 0]), line([82, 100], [12, 0])),
  Y: glyph(64, line([10, 100], [48, 46]), line([86, 100], [48, 46]), line([48, 46], [48, 0])),
  Z: glyph(64, line([14, 100], [82, 100]), line([82, 100], [14, 0]), line([14, 0], [84, 0])),
};

const LOWER: Record<string, Glyph> = {
  // Ascenders keep full cap height; body glyphs sit cleanly on x-height (64).
  b: glyph(60, line([16, 100], [16, 0]), arc(40, 32, 24, 32, 150, -165, 16)),
  d: glyph(60, arc(38, 32, 24, 32, 35, 345, 16), line([62, 100], [62, 0])),
  f: glyph(42, [...line([32, 0], [32, 82]), ...qbezier([32, 82], [32, 100], [52, 96], 8)], line([10, 64], [50, 64])),
  h: glyph(58, line([16, 100], [16, 0]), [...qbezier([16, 42], [28, 66], [46, 62], 8), ...qbezier([46, 62], [58, 58], [58, 38], 6), ...line([58, 38], [58, 0])]),
  k: glyph(54, line([16, 100], [16, 0]), line([54, 64], [16, 32]), line([32, 46], [58, 0])),
  l: glyph(24, [...line([14, 100], [14, 14]), ...qbezier([14, 14], [14, 0], [26, 2], 6)]),
  t: glyph(40, [...line([22, 98], [22, 16]), ...qbezier([22, 16], [22, 0], [38, 4], 6)], line([6, 64], [40, 64])),
  i: glyph(24, line([12, 64], [12, 0]), line([12, 88], [12, 91])),
  j: glyph(26, [...line([16, 64], [16, -10]), ...qbezier([16, -10], [14, -26], [-2, -22], 8)], line([16, 88], [16, 91])),
  a: glyph(58, arc(36, 32, 22, 32, 32, 342, 16), [...line([58, 64], [58, 12]), ...qbezier([58, 12], [58, 2], [64, 0], 4)]),
  c: glyph(52, arc(38, 32, 24, 32, 42, 318, 16)),
  e: glyph(
    54,
    [...line([14, 34], [58, 34]), ...arc(36, 34, 22, 30, 0, 325, 18)]
  ),
  g: glyph(
    58,
    arc(36, 32, 22, 32, 32, 342, 16),
    [...line([58, 64], [58, -6]), ...bezier([58, -6], [58, -26], [30, -28], [16, -18], 10)]
  ),
  m: glyph(
    80,
    line([14, 64], [14, 0]),
    [...qbezier([14, 44], [24, 66], [38, 62], 8), ...qbezier([38, 62], [44, 58], [44, 40], 6), ...line([44, 40], [44, 0])],
    [...qbezier([44, 44], [54, 66], [68, 62], 8), ...qbezier([68, 62], [74, 58], [74, 40], 6), ...line([74, 40], [74, 0])]
  ),
  n: glyph(
    58,
    line([14, 64], [14, 0]),
    [...qbezier([14, 42], [28, 66], [46, 62], 8), ...qbezier([46, 62], [56, 58], [56, 38], 6), ...line([56, 38], [56, 0])]
  ),
  o: glyph(58, arc(36, 32, 24, 32, 90, 450, 18)),
  p: glyph(60, line([16, 64], [16, -26]), arc(38, 32, 24, 32, 150, -165, 16)),
  q: glyph(60, arc(36, 32, 24, 32, 35, 345, 16), line([60, 64], [60, -26])),
  r: glyph(40, line([14, 64], [14, 0]), qbezier([14, 42], [24, 65], [44, 60], 10)),
  s: glyph(
    50,
    [
      ...bezier([54, 54], [44, 66], [16, 64], [16, 48], 10),
      ...bezier([16, 48], [16, 34], [54, 32], [54, 16], 10),
      ...bezier([54, 16], [54, 0], [22, -2], [12, 10], 8),
    ]
  ),
  u: glyph(
    58,
    [...line([14, 64], [14, 24]), ...arc(35, 24, 21, 24, 180, 350, 12)],
    line([56, 64], [56, 0])
  ),
  v: glyph(52, line([10, 64], [32, 0]), line([32, 0], [54, 64])),
  w: glyph(72, line([6, 64], [22, 0]), line([22, 0], [40, 44]), line([40, 44], [58, 0]), line([58, 0], [74, 64])),
  x: glyph(50, line([10, 64], [50, 0]), line([50, 64], [10, 0])),
  y: glyph(54, line([10, 64], [34, 4]), [...line([56, 64], [34, 4]), ...qbezier([34, 4], [24, -22], [8, -24], 8)]),
  z: glyph(50, line([10, 64], [50, 64]), line([50, 64], [10, 0]), line([10, 0], [52, 0])),
  // Accented letters used in drug and eponym names.
  "é": glyph(
    54,
    [...line([14, 34], [58, 34]), ...arc(36, 34, 22, 30, 0, 325, 18)],
    line([30, 76], [46, 92])
  ),
};

const GREEK: Record<string, Glyph> = {
  // Greek letters appear in receptor and subunit names.
  "α": glyph(56, arc(30, 32, 22, 30, 40, 320, 16), line([46, 58], [52, 0])),
  "β": glyph(
    58,
    [...line([16, -24], [16, 82]), ...qbezier([16, 82], [20, 98], [36, 94], 6), ...qbezier([36, 94], [46, 84], [22, 62], 6)],
    [...qbezier([22, 62], [48, 56], [48, 34], 8), ...qbezier([48, 34], [48, 14], [18, 14], 8)]
  ),
};

const DIGITS: Record<string, Glyph> = {
  "0": glyph(58, arc(32, 50, 22, 50, 90, 450, 22)),
  "1": glyph(40, line([12, 80], [28, 100]), line([28, 100], [28, 0]), line([10, 0], [48, 0])),
  "2": glyph(
    58,
    [...bezier([10, 78], [14, 102], [54, 102], [54, 74], 12), ...qbezier([54, 74], [54, 52], [10, 0], 10)],
    line([10, 0], [56, 0])
  ),
  "3": glyph(
    58,
    [...bezier([12, 84], [22, 102], [52, 98], [52, 76], 10), ...qbezier([52, 76], [52, 56], [28, 54], 8)],
    [...qbezier([28, 54], [56, 52], [56, 26], 8), ...bezier([56, 26], [56, 0], [20, -2], [10, 12], 10)]
  ),
  "4": glyph(60, line([46, 100], [8, 32]), line([8, 32], [60, 32]), line([46, 100], [46, 0])),
  "5": glyph(
    58,
    line([52, 100], [16, 100]),
    line([16, 100], [14, 56]),
    [...qbezier([14, 56], [36, 68], [52, 48], 8), ...bezier([52, 48], [60, 20], [34, -2], [12, 10], 12)]
  ),
  "6": glyph(
    58,
    [...bezier([48, 96], [24, 96], [12, 64], [12, 32], 12), ...arc(34, 28, 22, 28, 180, 520, 18)]
  ),
  "7": glyph(58, line([10, 100], [56, 100]), line([56, 100], [24, 0])),
  "8": glyph(58, arc(32, 76, 18, 24, 90, 450, 16), arc(32, 26, 22, 26, 90, 450, 16)),
  "9": glyph(
    58,
    arc(32, 72, 22, 28, 0, 360, 18),
    [...line([54, 72], [50, 36]), ...qbezier([50, 36], [44, 6], [16, 2], 10)]
  ),
};

const PUNCT: Record<string, Glyph> = {
  " ": glyph(38),
  ".": glyph(20, line([10, 2], [11, 4])),
  ",": glyph(22, qbezier([12, 8], [10, -4], [5, -14], 6)),
  ":": glyph(22, line([10, 52], [11, 54]), line([10, 2], [11, 4])),
  ";": glyph(24, line([12, 52], [13, 54]), qbezier([12, 8], [10, -4], [5, -14], 6)),
  "!": glyph(24, line([12, 100], [12, 26]), line([12, 2], [13, 4])),
  "?": glyph(48, [...bezier([10, 80], [16, 102], [48, 100], [46, 74], 12), ...qbezier([46, 74], [44, 56], [26, 48], 8), ...line([26, 48], [26, 28])], line([26, 2], [27, 4])),
  "-": glyph(34, line([6, 46], [30, 46])),
  "—": glyph(60, line([4, 46], [56, 46])),
  "+": glyph(44, line([22, 28], [22, 72]), line([4, 50], [40, 50])),
  "=": glyph(44, line([4, 62], [40, 62]), line([4, 38], [40, 38])),
  "×": glyph(40, line([8, 28], [32, 72]), line([32, 28], [8, 72])),
  "÷": glyph(40, line([4, 50], [36, 50]), line([20, 72], [21, 74]), line([20, 26], [21, 28])),
  "/": glyph(36, line([32, 96], [6, -4])),
  "(": glyph(30, qbezier([24, 100], [6, 50], [24, 0], 12)),
  ")": glyph(30, qbezier([6, 100], [24, 50], [6, 0], 12)),
  "[": glyph(28, line([22, 100], [10, 100]), line([10, 100], [10, 0]), line([10, 0], [22, 0])),
  "]": glyph(28, line([6, 100], [18, 100]), line([18, 100], [18, 0]), line([18, 0], [6, 0])),
  "%": glyph(52, line([8, 94], [44, 6]), arc(16, 82, 10, 10, 0, 360, 10), arc(38, 18, 10, 10, 0, 360, 10)),
  "<": glyph(40, line([34, 84], [6, 50]), line([6, 50], [34, 16])),
  ">": glyph(40, line([6, 84], [34, 50]), line([34, 50], [6, 16])),
  "'": glyph(20, line([10, 100], [8, 78])),
  '"': glyph(30, line([9, 100], [7, 78]), line([21, 100], [19, 78])),
  "→": glyph(52, line([4, 50], [44, 50]), line([30, 66], [46, 50]), line([46, 50], [30, 34])),
  "←": glyph(52, line([8, 50], [48, 50]), line([22, 66], [6, 50]), line([6, 50], [22, 34])),
  "↑": glyph(36, line([18, 6], [18, 92]), line([6, 78], [18, 94]), line([18, 94], [30, 78])),
  "↓": glyph(36, line([18, 94], [18, 8]), line([6, 22], [18, 6]), line([18, 6], [30, 22])),
  "°": glyph(26, arc(13, 84, 8, 8, 0, 360, 10)),
  "±": glyph(44, line([22, 34], [22, 78]), line([4, 56], [40, 56]), line([4, 8], [40, 8])),
  "≈": glyph(44, qbezier([4, 58], [16, 70], [24, 58], 6), qbezier([24, 58], [32, 46], [42, 58], 6)),
  "_": glyph(52, line([2, -14], [50, -14])),
  "&": glyph(
    64,
    [
      ...bezier([54, 78], [52, 102], [22, 100], [24, 76], 10),
      ...bezier([24, 76], [26, 54], [62, 40], [56, 14], 10),
      ...bezier([56, 14], [50, -4], [14, -2], [14, 24], 10),
      ...qbezier([14, 24], [14, 44], [52, 54], 8),
    ],
    line([48, 44], [64, 4])
  ),
  "·": glyph(24, line([12, 48], [13, 50])),
  "–": glyph(44, line([4, 46], [40, 46])),
  "−": glyph(44, line([4, 46], [40, 46])),
  "’": glyph(20, qbezier([12, 100], [10, 88], [6, 80], 5)),
  "‘": glyph(20, qbezier([8, 100], [10, 88], [14, 80], 5)),
  "“": glyph(32, qbezier([8, 100], [6, 88], [4, 80], 5), qbezier([24, 100], [22, 88], [20, 80], 5)),
  "”": glyph(32, qbezier([8, 100], [10, 88], [12, 80], 5), qbezier([24, 100], [26, 88], [28, 80], 5)),
  "µ": glyph(
    56,
    line([10, -26], [10, 42]),
    [...qbezier([10, 12], [24, -4], [42, 8], 8), ...line([42, 8], [42, 42])]
  ),
  "≤": glyph(44, line([36, 86], [6, 56]), line([6, 56], [36, 30]), line([6, 10], [38, 10])),
  "≥": glyph(44, line([6, 86], [36, 56]), line([36, 56], [6, 30]), line([6, 10], [38, 10])),
  "~": glyph(44, qbezier([4, 46], [14, 60], [22, 46], 6), qbezier([22, 46], [30, 32], [40, 48], 6)),
  "∝": glyph(58, arc(16, 48, 12, 9, 0, 180, 10), arc(42, 48, 12, 9, 0, 180, 10)),
  "…": glyph(40, line([6, 2], [7, 4]), line([19, 2], [20, 4]), line([32, 2], [33, 4])),
  "₹": glyph(58, line([52, 96], [10, 96]), line([52, 82], [10, 82]), line([40, 96], [40, 0]), line([40, 84], [20, 60]), line([20, 60], [52, 0])),
  "³": glyph(34, [...qbezier([8, 88], [22, 100], [30, 86], 6), ...qbezier([30, 86], [28, 76], [18, 74], 5)], [...qbezier([18, 74], [32, 72], [32, 60], 5), ...qbezier([32, 60], [22, 50], [8, 58], 6)]),
  "⁹": glyph(32, arc(17, 82, 9, 12, 0, 360, 12), qbezier([26, 82], [22, 56], [8, 50], 6)),
};

/**
 * Widen an advance so the glyph's ink always fits before the next letter.
 */
function normalize(glyph: Glyph): Glyph {
  if (glyph.strokes.length === 0) return glyph;
  let maxX = 0;
  for (const stroke of glyph.strokes) {
    for (const [x] of stroke) maxX = Math.max(maxX, x);
  }
  return { advance: Math.max(glyph.advance, maxX + 8), strokes: glyph.strokes };
}

const ALL: Record<string, Glyph> = Object.fromEntries(
  Object.entries({ ...UPPER, ...LOWER, ...GREEK, ...DIGITS, ...PUNCT }).map(([char, glyph]) => [char, normalize(glyph)])
);

export function glyphFor(char: string): Glyph | null {
  return ALL[char] ?? null;
}

export const GLYPH_SPACE = 38;
export const CAP_HEIGHT = 100;
export const X_HEIGHT = 64;
export const LINE_HEIGHT = 132;
