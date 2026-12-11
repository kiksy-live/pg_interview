// ============================================================
// Step timing — writing and speech finish together
//
// A step has a fixed writing span in the timeline. When narration starts, the
// estimated speech length sets a factor: a slow speech slows the pen, a short
// one speeds it up. When the real `end` event arrives, any writing still left
// is compressed into a short tail, so the pen never ends a sentence alone on
// the board.
//
// Pure functions, no timers: the stage owns the clock and the tests own these.
// ============================================================

export function clamp(value: number, low: number, high: number): number {
  return Math.max(low, Math.min(high, value));
}

/** How fast to play a step, so `writeMs` of ink fits `speechMs` of voice. */
export const MIN_FACTOR = 0.6;
export const MAX_FACTOR = 1.6;

export interface StepFit {
  /** Timeline time where the factor starts. */
  from: number;
  /** Timeline time where it stops. */
  to: number;
  /** Playback multiplier for that window. */
  factor: number;
}

export function planStepFit(span: { t0: number; t1: number }, speechMs: number): StepFit {
  const writeMs = Math.max(1, span.t1 - span.t0);
  const speech = Math.max(200, speechMs);
  return {
    from: span.t0,
    to: span.t1,
    factor: clamp(writeMs / speech, MIN_FACTOR, MAX_FACTOR),
  };
}

/**
 * The speech ended but the pen is still writing: compress what is left into a
 * short tail. Never slows the pen down after the voice has stopped.
 */
export function finishStepFit(fit: StepFit, now: number, tailMs = 420): StepFit {
  const remaining = fit.to - now;
  if (remaining <= 0) return fit;
  return { ...fit, factor: clamp(remaining / Math.max(120, tailMs), 1, 3) };
}

/** Playback multiplier at a timeline time. 1 when no fit is active. */
export function speedAt(fit: StepFit | null, t: number): number {
  if (!fit) return 1;
  return t >= fit.from && t < fit.to ? fit.factor : 1;
}
