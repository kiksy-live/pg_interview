"use client";

// ============================================================
// PenText — real stroke-by-stroke writing on the board
//
// Text is converted to pen strokes (see lib/handwriting) and drawn point by
// point with a moving pen tip. There is no font reveal and no fade.
//
// The animation runs in one requestAnimationFrame loop and writes the `d`
// attribute of each <path> directly through a ref, so a frame never triggers a
// React render. React renders the empty paths once; the loop fills them in.
//
// A character with no stroke data (Telugu) does not stop the line: the rest is
// still written, and only that run is typeset, in its measured place.
// ============================================================

import { memo, useCallback, useEffect, useMemo, useRef } from "react";
import {
  DEFAULT_CHARS_PER_SECOND,
  penTipAt,
  planWriting,
  strokePath,
  visiblePoints,
} from "@/lib/handwriting";

interface Props {
  text: string;
  /** Baseline position of the first line. */
  x: number;
  y: number;
  /** Cap height in board units. */
  size?: number;
  color?: string;
  maxWidth?: number;
  /** 1 = normal lesson speed; the board scales this with playback rate. */
  speed?: number;
  opacity?: number;
  /** Show the moving pen tip cursor. */
  showPen?: boolean;
  /** Draw the finished writing at once, for history replay. */
  instant?: boolean;
  /**
   * Time this block has to finish writing. When the tutor speaks, the board
   * passes its share of the sentence, so the ink lands with the voice.
   */
  durationMs?: number;
  /** Freeze the pen while the lesson is paused. */
  paused?: boolean;
  /** 0-1 position to show instead of animating, for seek and scrubbing. */
  progress?: number;
}

// A typeset fallback is sized in em, while `size` is cap height (~0.7 em).
const FALLBACK_FONT_SCALE = 1.4;
const PEN_COLOR = "#1D4ED8";

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function PenTextImpl({
  text,
  x,
  y,
  size = 26,
  color = "#1b1b3a",
  maxWidth,
  speed = 1,
  opacity = 1,
  showPen = true,
  instant = false,
  durationMs,
  paused = false,
  progress,
}: Props) {
  const rate = Math.max(0.4, speed);
  const plan = useMemo(
    () =>
      planWriting(text, {
        x,
        y,
        size,
        color,
        maxWidth,
        opacity,
        charsPerSecond: DEFAULT_CHARS_PER_SECOND * rate,
      }),
    [text, x, y, size, color, maxWidth, opacity, rate],
  );

  // Precomputed path data for finished strokes, so a completed stroke costs
  // nothing per frame.
  const fullPaths = useMemo(() => plan.strokes.map((stroke) => strokePath(stroke.points)), [plan]);

  const pathRefs = useRef<(SVGPathElement | null)[]>([]);
  const penRef = useRef<SVGGElement | null>(null);
  const elapsed = useRef(0);
  const paintedUpTo = useRef(0);

  /** Draw the ink up to time `t`, touching only the SVG, never React state. */
  const paint = useCallback(
    (t: number) => {
      const strokes = plan.strokes;
      for (let i = paintedUpTo.current; i < strokes.length; i += 1) {
        const stroke = strokes[i];
        const element = pathRefs.current[i];
        const finished = t >= stroke.points[stroke.points.length - 1].t;
        if (finished) {
          if (element) element.setAttribute("d", fullPaths[i]);
          paintedUpTo.current = i + 1;
          continue;
        }
        if (element) {
          element.setAttribute("d", t >= stroke.points[0].t ? strokePath(visiblePoints(stroke, t)) : "");
        }
        break;
      }

      const tip = penRef.current;
      if (!tip) return;
      const point = t > 0 && t < plan.durationMs ? penTipAt(strokes, t) : null;
      if (point) {
        tip.setAttribute("transform", `translate(${point.x.toFixed(2)} ${point.y.toFixed(2)})`);
        tip.style.display = "";
      } else {
        tip.style.display = "none";
      }
    },
    [fullPaths, plan],
  );

  useEffect(() => {
    // A new plan, a replay or a resume starts from a clean board.
    elapsed.current = 0;
    paintedUpTo.current = 0;
    for (const element of pathRefs.current) element?.setAttribute("d", "");

    if (progress !== undefined) {
      elapsed.current = plan.durationMs * Math.min(1, Math.max(0, progress));
      paint(elapsed.current);
      return;
    }

    if (instant || prefersReducedMotion() || plan.durationMs <= 0) {
      elapsed.current = plan.durationMs;
      paint(plan.durationMs);
      return;
    }

    // Fit the sentence: the block finishes inside `durationMs` when the board
    // knows it, otherwise the pen keeps its natural 760 board-px/s pace.
    const fit = durationMs && durationMs > 0 ? plan.durationMs / durationMs : 1;
    const scale = Math.min(8, Math.max(0.3, fit));

    let previous = performance.now();
    let frame = 0;
    const loop = (now: number) => {
      const delta = Math.min(120, now - previous);
      previous = now;
      if (!paused) elapsed.current = Math.min(plan.durationMs, elapsed.current + delta * scale);
      paint(elapsed.current);
      if (elapsed.current < plan.durationMs) frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [plan, paused, durationMs, instant, progress, paint]);

  return (
    <g>
      {plan.fallbacks.map((run, index) => (
        <text
          key={`fallback-${index}-${run.text}`}
          x={run.x}
          y={run.y}
          fontSize={run.size * FALLBACK_FONT_SCALE}
          fill={color}
          opacity={opacity}
          className="font-sans"
        >
          {run.text}
        </text>
      ))}
      {plan.strokes.map((stroke, index) => (
        <path
          key={stroke.id}
          ref={(element) => {
            pathRefs.current[index] = element;
          }}
          fill="none"
          stroke={stroke.color}
          strokeWidth={stroke.width}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={stroke.opacity}
          shapeRendering="geometricPrecision"
        />
      ))}
      {showPen ? (
        <g ref={penRef} pointerEvents="none" style={{ display: "none" }}>
          <circle r={Math.max(2.4, size * 0.085)} fill={PEN_COLOR} opacity={0.18} />
          <circle r={Math.max(1.2, size * 0.036)} fill={PEN_COLOR} />
        </g>
      ) : null}
    </g>
  );
}

export const PenText = memo(PenTextImpl);
export default PenText;
