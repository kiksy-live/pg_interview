// ============================================================
// Examination patterns, question eligibility and scoring
//
// One authoritative place for the numbers an exam simulation is allowed to
// claim. Patterns are versioned by session and marked as references until they
// are checked against the conducting body's bulletin — this project must not
// present a remembered pattern as official.
//
// A question is only eligible for a full-length paper when the pattern's count
// can be met by unique questions that pass both provenance and quality rules.
// ============================================================

import { PYQ_BANK, type PYQ, type PyqCategory } from "./pyqs";
import { isVerifiedPyq, PYQ_CATEGORIES } from "./pyqProvenance";

export type ExamId = "NEET_PG_2026" | "INI_CET_JAN_2027";

export interface ExamSection {
  id: string;
  label: string;
  questionCount: number;
  minutes: number;
}

export interface MarkingScheme {
  correct: number;
  /** Negative for a wrong answer, e.g. -1 or -1/3. */
  incorrect: number;
  unanswered: number;
}

export interface ExamPattern {
  id: ExamId;
  name: string;
  shortName: string;
  totalQuestions: number;
  durationMinutes: number;
  maxMarks: number;
  marks: MarkingScheme;
  sections: ExamSection[];
  reference: {
    session: string;
    /** Where the figures came from, and how far they were checked. */
    basis: string;
    verifiedAgainstBulletin: boolean;
  };
}

const NEET_SECTIONS: ExamSection[] = ["A", "B", "C", "D", "E"].map((id) => ({
  id,
  label: `Section ${id}`,
  questionCount: 36,
  minutes: 42,
}));

const INI_SECTIONS: ExamSection[] = ["A", "B", "C", "D"].map((id) => ({
  id,
  label: `Section ${id}`,
  questionCount: 50,
  minutes: 45,
}));

export const NEET_PG_2026: ExamPattern = {
  id: "NEET_PG_2026",
  name: "NEET-PG 2026 (reference pattern)",
  shortName: "NEET-PG",
  totalQuestions: 180,
  durationMinutes: 210,
  maxMarks: 720,
  marks: { correct: 4, incorrect: -1, unanswered: 0 },
  sections: NEET_SECTIONS,
  reference: {
    session: "NEET-PG 2026",
    basis:
      "Project reference pattern. Not yet checked against the current NBEMS information bulletin; verify before relying on it as official.",
    verifiedAgainstBulletin: false,
  },
};

export const INI_CET_JAN_2027: ExamPattern = {
  id: "INI_CET_JAN_2027",
  name: "INI-CET January 2027 (reference pattern)",
  shortName: "INI-CET",
  totalQuestions: 200,
  durationMinutes: 180,
  maxMarks: 200,
  marks: { correct: 1, incorrect: -1 / 3, unanswered: 0 },
  sections: INI_SECTIONS,
  reference: {
    session: "INI-CET January 2027",
    basis:
      "Project reference pattern. Not yet checked against the current AIIMS notification; verify before relying on it as official.",
    verifiedAgainstBulletin: false,
  },
};

export const EXAM_PATTERNS: ExamPattern[] = [NEET_PG_2026, INI_CET_JAN_2027];

export const EXAM_PATTERN_BY_ID: Record<ExamId, ExamPattern> = {
  NEET_PG_2026,
  INI_CET_JAN_2027,
};

/** Structural problems with a pattern. Empty means the numbers agree. */
export function patternProblems(pattern: ExamPattern): string[] {
  const problems: string[] = [];
  const sectionQuestions = pattern.sections.reduce(
    (total, section) => total + section.questionCount,
    0
  );
  const sectionMinutes = pattern.sections.reduce(
    (total, section) => total + section.minutes,
    0
  );
  if (sectionQuestions !== pattern.totalQuestions) {
    problems.push(
      `sections hold ${sectionQuestions} questions, pattern says ${pattern.totalQuestions}`
    );
  }
  if (sectionMinutes !== pattern.durationMinutes) {
    problems.push(
      `sections allow ${sectionMinutes} minutes, pattern says ${pattern.durationMinutes}`
    );
  }
  const maxFromMarks = pattern.totalQuestions * pattern.marks.correct;
  if (Math.abs(maxFromMarks - pattern.maxMarks) > 1e-9) {
    problems.push(`marks imply ${maxFromMarks}, pattern says ${pattern.maxMarks}`);
  }
  if (pattern.sections.length === 0) problems.push("pattern has no sections");
  return problems;
}

// ── Provenance and quality ──────────────────────────────────

export type ExamMode = "pyq-only" | "mixed" | "practice";

/** Minimum explanation length that still teaches why the answer is right. */
export const MIN_EXPLANATION_CHARS = 20;

/**
 * Basic usability check, not a medical review. A question that fails this cannot
 * be counted as available in any mode.
 */
export function passesQualityCheck(question: PYQ): boolean {
  if (!question.id || !question.question.trim()) return false;
  if (question.options.length < 2) return false;
  if (!question.options.some((option) => option.id === question.correctOptionId)) {
    return false;
  }
  if (question.correctExplanation.trim().length < MIN_EXPLANATION_CHARS) return false;
  return true;
}

/** Deduplicate by id and by normalised question text, keeping the first. */
export function uniqueQuestions(questions: PYQ[]): PYQ[] {
  const seenIds = new Set<string>();
  const seenText = new Set<string>();
  const out: PYQ[] = [];
  for (const question of questions) {
    const text = question.question.trim().toLowerCase().replace(/\s+/g, " ");
    if (seenIds.has(question.id) || seenText.has(text)) continue;
    seenIds.add(question.id);
    seenText.add(text);
    out.push(question);
  }
  return out;
}

export interface ProvenanceCounts {
  total: number;
  verifiedPyq: number;
  practice: number;
  byCategory: Record<string, number>;
}

export function provenanceCounts(questions: PYQ[]): ProvenanceCounts {
  const byCategory: Record<string, number> = {};
  for (const category of PYQ_CATEGORIES) byCategory[category] = 0;
  let verifiedPyq = 0;
  for (const question of questions) {
    const category: PyqCategory = question.provenance?.category ?? "unverified";
    byCategory[category] = (byCategory[category] ?? 0) + 1;
    if (isVerifiedPyq(question)) verifiedPyq += 1;
  }
  return {
    total: questions.length,
    verifiedPyq,
    practice: questions.length - verifiedPyq,
    byCategory,
  };
}

/** Questions a mode may draw from, after quality and duplicate filtering. */
export function eligibleQuestions(
  mode: ExamMode,
  questions: PYQ[] = PYQ_BANK
): PYQ[] {
  const usable = uniqueQuestions(questions).filter(passesQualityCheck);
  if (mode === "pyq-only") return usable.filter(isVerifiedPyq);
  if (mode === "practice") return usable.filter((q) => !isVerifiedPyq(q));
  // mixed: verified PYQs first, then practice questions.
  return [...usable.filter(isVerifiedPyq), ...usable.filter((q) => !isVerifiedPyq(q))];
}

export interface ModeAvailability {
  mode: ExamMode;
  /** Questions the mode needs for a full paper; null when not full-length. */
  required: number | null;
  available: number;
  shortage: number;
  canStart: boolean;
  counts: ProvenanceCounts;
  /** One sentence stating what the numbers support. */
  note: string;
}

export function modeAvailability(
  mode: ExamMode,
  pattern: ExamPattern,
  questions: PYQ[] = PYQ_BANK
): ModeAvailability {
  const eligible = eligibleQuestions(mode, questions);
  const counts = provenanceCounts(eligible);
  const required = mode === "practice" ? null : pattern.totalQuestions;
  const shortage = required === null ? 0 : Math.max(0, required - eligible.length);
  const canStart = required === null ? eligible.length > 0 : shortage === 0;
  const note =
    required === null
      ? `${eligible.length} practice question${eligible.length === 1 ? "" : "s"} available.`
      : shortage === 0
        ? `${required} eligible unique questions are available for a full-length paper.`
        : `${required} required, ${eligible.length} eligible. ${shortage} more ${
            mode === "pyq-only" ? "verified PYQ" : "eligible"
          } question${shortage === 1 ? "" : "s"} needed; a full-length ${pattern.shortName} paper cannot start.`;
  return { mode, required, available: eligible.length, shortage, canStart, counts, note };
}

// ── Scoring ─────────────────────────────────────────────────

export interface AttemptCounts {
  correct: number;
  incorrect: number;
  unanswered: number;
}

export interface ScoreSummary extends AttemptCounts {
  attempted: number;
  score: number;
  maxMarks: number;
  /** Score as a percentage of maximum; may be negative after penalties. */
  percentage: number;
  /** Correct answers as a percentage of attempted questions. */
  accuracy: number;
}

const round2 = (value: number) => Math.round(value * 100) / 100;

export function scoreAttempt(
  marks: MarkingScheme,
  maxMarks: number,
  counts: AttemptCounts
): ScoreSummary {
  const attempted = counts.correct + counts.incorrect;
  const raw =
    counts.correct * marks.correct +
    counts.incorrect * marks.incorrect +
    counts.unanswered * marks.unanswered;
  const score = round2(raw);
  return {
    ...counts,
    attempted,
    score,
    maxMarks,
    percentage: maxMarks > 0 ? Math.round((score / maxMarks) * 1000) / 10 : 0,
    accuracy: attempted > 0 ? Math.round((counts.correct / attempted) * 1000) / 10 : 0,
  };
}

export type AnswerMap = Record<string, string | undefined>;

export function scoreQuestions(
  marks: MarkingScheme,
  maxMarks: number,
  questions: PYQ[],
  answers: AnswerMap
): ScoreSummary {
  let correct = 0;
  let incorrect = 0;
  for (const question of questions) {
    const chosen = answers[question.id];
    if (!chosen) continue;
    if (chosen === question.correctOptionId) correct += 1;
    else incorrect += 1;
  }
  return scoreAttempt(marks, maxMarks, {
    correct,
    incorrect,
    unanswered: questions.length - correct - incorrect,
  });
}

/** Marking for practice tests, where no official pattern applies. */
export function practiceMarking(negativePerWrong: number): MarkingScheme {
  return { correct: 1, incorrect: -Math.abs(negativePerWrong), unanswered: 0 };
}
