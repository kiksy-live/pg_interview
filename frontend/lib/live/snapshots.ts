// ============================================================
// Board snapshots
//
// A snapshot is tiny: the lesson time, the step, and which strokes were on the
// board. The board can always be rebuilt from the timeline, so there is no
// image to store and no pixels to lose.
// ============================================================

import type { Timeline } from "@/components/live/engine";

export interface BoardSnapshot {
  id: string;
  stepIndex: number;
  timeMs: number;
  /** Number of strokes painted at this point. */
  strokeCount: number;
  /** Clear-board cuts that have happened by this point. */
  clears: number;
}

/** How many clear-board cuts have happened by this time. */
function clearsAt(timeline: Timeline, timeMs: number): number {
  return timeline.clears.filter((clearAt) => clearAt <= timeMs).length;
}

export function takeSnapshot(
  timeline: Timeline,
  input: { id: string; stepIndex: number; timeMs: number }
): BoardSnapshot {
  const time = Math.max(0, Math.min(timeline.durationMs, input.timeMs));
  return {
    id: input.id,
    stepIndex: input.stepIndex,
    timeMs: time,
    // Only strokes that are still on the board: a cleared scene is gone.
    strokeCount: strokesAt(timeline, time),
    clears: clearsAt(timeline, time),
  };
}

/** Where to seek so the board looks exactly as it did in the snapshot. */
export function restorePoint(snapshot: BoardSnapshot): { timeMs: number; stepIndex: number } {
  return { timeMs: snapshot.timeMs, stepIndex: snapshot.stepIndex };
}

/** Strokes visible at a snapshot's time, for the restore check. */
export function strokesAt(timeline: Timeline, timeMs: number): number {
  const scene = clearsAt(timeline, timeMs);
  return timeline.strokes.filter((stroke) => stroke.t0 <= timeMs && stroke.scene === scene).length;
}

/** Keep a bounded history; the lesson only needs the last few steps. */
export function pushSnapshot(list: BoardSnapshot[], snapshot: BoardSnapshot, max = 24): BoardSnapshot[] {
  return [...list, snapshot].slice(-max);
}

export function snapshotById(list: BoardSnapshot[], id: string): BoardSnapshot | null {
  return list.find((snapshot) => snapshot.id === id) ?? null;
}
