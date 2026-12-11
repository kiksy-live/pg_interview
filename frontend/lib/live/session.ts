// ============================================================
// Lesson session state
//
// What the teacher remembers during one lesson: where it is, what it already
// taught, how often the student got lost, and the stack of places to resume.
// Pure functions so the behaviour can be tested without a browser.
// ============================================================

import type { StudentLevel } from "./script";

export interface ResumePoint {
  stepIndex: number;
  /** Word the teacher had reached, for the caption highlight. */
  wordIndex: number;
  timeMs: number;
  /** Snapshot of the board at this point. */
  snapshotId: string;
  /** Why the lesson paused, for the resume bridge line. */
  reason: "doubt" | "barge-in" | "pause";
}

export interface SessionState {
  topicId: string;
  level: StudentLevel;
  currentStep: number;
  currentTimeMs: number;
  taughtConcepts: string[];
  /** How many times the student was confused on each concept. */
  confusionCount: Record<string, number>;
  /** Nested interruptions unwind last-in, first-out. */
  resumeStack: ResumePoint[];
}

export function createSession(topicId: string, level: StudentLevel = "standard"): SessionState {
  return {
    topicId,
    level,
    currentStep: 0,
    currentTimeMs: 0,
    taughtConcepts: [],
    confusionCount: {},
    resumeStack: [],
  };
}

export function markTaught(state: SessionState, conceptId: string): SessionState {
  if (state.taughtConcepts.includes(conceptId)) return state;
  return { ...state, taughtConcepts: [...state.taughtConcepts, conceptId] };
}

export function hasTaught(state: SessionState, conceptId: string): boolean {
  return state.taughtConcepts.includes(conceptId);
}

export interface ConfusionDepth {
  state: SessionState;
  level: StudentLevel;
  /** True once the concept needs a very basic pass and a mini quiz. */
  suggestQuiz: boolean;
}

/**
 * A confused student gets a new analogy on the first miss, a very basic
 * explanation and a mini quiz from the second. The wording is never repeated.
 */
export function noteConfusion(state: SessionState, conceptId: string): ConfusionDepth {
  const count = (state.confusionCount[conceptId] ?? 0) + 1;
  const next: SessionState = {
    ...state,
    confusionCount: { ...state.confusionCount, [conceptId]: count },
    level: count >= 2 ? "basic" : state.level,
  };
  return { state: next, level: next.level, suggestQuiz: count >= 2 };
}

export function pushResume(state: SessionState, point: ResumePoint): SessionState {
  return { ...state, resumeStack: [...state.resumeStack, point], currentStep: point.stepIndex };
}

/** Take the newest point off the stack; nested doubts unwind in order. */
export function popResume(state: SessionState): { state: SessionState; point: ResumePoint | null } {
  if (state.resumeStack.length === 0) return { state, point: null };
  const stack = [...state.resumeStack];
  const point = stack.pop() ?? null;
  return { state: { ...state, resumeStack: stack }, point };
}

export function topResume(state: SessionState): ResumePoint | null {
  return state.resumeStack[state.resumeStack.length - 1] ?? null;
}

/** A resume is accurate only when it lands on the same step and the same word. */
export function sameResumePoint(
  a: { stepIndex: number; wordIndex: number },
  b: { stepIndex: number; wordIndex: number }
): boolean {
  return a.stepIndex === b.stepIndex && a.wordIndex === b.wordIndex;
}
