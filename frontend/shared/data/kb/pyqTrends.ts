// ============================================================
// PYQ trend analysis and high-yield ranking
//
// Both are computed ONLY from questions whose provenance can support the
// claim: a previous-year category, verified against a recorded source. A topic
// without such a question gets no repetition count and no priority tier — the
// report says why instead of inventing a ranking.
//
// Grouping is by the recorded `topicId`. Free-text tags are deliberately not
// used for counts: two questions sharing a word are not evidence that a concept
// repeated across examinations.
// ============================================================

import type { ExamType, PYQ } from "./pyqs";
import { PYQ_BANK } from "./pyqs";
import { isVerifiedPyq } from "./pyqProvenance";
import type { Subject } from "./subjects";
import { SUBJECTS } from "./subjects";

/**
 * Every number below is a rule, not a tuning knob hidden in a component. They
 * are exported so the API, the UI and the tests describe evidence identically.
 */
export const TREND_RULES = {
  /** Distinct examination years before a topic may be called repeated. */
  repeatedYears: 2,
  /** Distinct examination years for the top priority tier. */
  veryHighYears: 3,
  /** Printed under every ranking. Repetition history is not a forecast. */
  caveat:
    "Historical frequency guides revision. It does not predict that a question will repeat.",
} as const;

/** Why a question cannot be used as trend evidence. */
export type ExclusionKey =
  | "noProvenance"
  | "noSource"
  | "notVerified"
  | "notPyqCategory";

/**
 * The single exclusion bucket for a question, or null when it is evidence.
 * Evaluated in order, so every question lands in exactly one bucket and
 * `sum(buckets) + eligible === bankQuestions`.
 */
function exclusionReason(question: PYQ): ExclusionKey | null {
  const provenance = question.provenance;
  if (!provenance) return "noProvenance";
  if (!provenance.source) return "noSource";
  if (!provenance.verified) return "notVerified";
  if (provenance.category !== "official" && provenance.category !== "verified-source") {
    return "notPyqCategory";
  }
  return null;
}

export type TopicEvidenceState =
  | "no-questions" // nothing recorded for the topic at all
  | "no-verified-source" // questions exist, but none has a recorded source
  | "single-year" // sourced questions from one examination year only
  | "repeated"; // sourced questions from repeatedYears+ distinct years

export interface TopicTrend {
  subjectId: string;
  subjectName: string;
  topicId: string;
  topicTitle: string;
  /** Questions the bank holds for this topic, eligible or not. */
  bankQuestions: number;
  /** Of those, the ones with a verified recorded source. */
  eligibleQuestions: number;
  /** Distinct examination years among the eligible questions, newest first. */
  years: number[];
  exams: ExamType[];
  state: TopicEvidenceState;
  /** What the numbers do and do not support, in one sentence. */
  note: string;
}

export type HighYieldTier = "very-high" | "high" | "unranked";

export interface HighYieldEntry {
  subjectId: string;
  subjectName: string;
  topicId: string;
  topicTitle: string;
  tier: HighYieldTier;
  /** 1 = very high, 2 = high, null = no evidence to rank. */
  priority: 1 | 2 | null;
  eligibleQuestions: number;
  years: number[];
  exams: ExamType[];
  /** Evidence shown to the student, not a marketing label. */
  reasons: string[];
}

export interface TrendReport {
  bankQuestions: number;
  /** Questions usable as evidence (verified + recorded source). */
  eligibleQuestions: number;
  excluded: Record<ExclusionKey, number>;
  /** Every syllabus topic, with its evidence state. The only place counts live. */
  topics: TopicTrend[];
  highYield: {
    ranked: HighYieldEntry[];
    unranked: HighYieldEntry[];
    caveat: string;
  };
  /** Topic ids in the bank that the syllabus does not define. */
  unmappedTopicIds: string[];
  /** True when the bank cannot support any trend claim at all. */
  insufficientEvidence: boolean;
  /** One sentence stating what this run of the report can honestly claim. */
  headline: string;
}

function sortedYears(questions: PYQ[]): number[] {
  return Array.from(new Set(questions.map((q) => q.year))).sort((a, b) => b - a);
}

function sortedExams(questions: PYQ[]): ExamType[] {
  return Array.from(new Set(questions.map((q) => q.exam))).sort();
}

function topicState(eligible: PYQ[], bankQuestions: number): TopicEvidenceState {
  if (bankQuestions === 0) return "no-questions";
  if (eligible.length === 0) return "no-verified-source";
  const years = sortedYears(eligible);
  return years.length >= TREND_RULES.repeatedYears ? "repeated" : "single-year";
}

function topicNote(state: TopicEvidenceState, eligible: PYQ[], bankQuestions: number): string {
  const years = sortedYears(eligible);
  switch (state) {
    case "no-questions":
      return "No question is recorded for this topic, so there is nothing to measure.";
    case "no-verified-source":
      return `${bankQuestions} question${
        bankQuestions === 1 ? "" : "s"
      } in the bank, but none has a verified source. No trend can be measured.`;
    case "single-year":
      return `Recorded in ${years.join(", ")} only. A single examination year cannot show repetition.`;
    case "repeated":
      return `Recorded in ${years.length} different examination years (${years.join(
        ", "
      )}). This is historical frequency, not a prediction.`;
  }
}

/**
 * Build the report. Arguments are injectable so the ranking rules can be tested
 * against fixtures; production passes the bank and the syllabus.
 */
export function buildTrendReport(
  questions: PYQ[] = PYQ_BANK,
  subjects: Subject[] = SUBJECTS
): TrendReport {
  const byTopic = new Map<string, PYQ[]>();
  for (const question of questions) {
    const bucket = byTopic.get(question.topicId);
    if (bucket) bucket.push(question);
    else byTopic.set(question.topicId, [question]);
  }

  const knownTopics = new Set(
    subjects.flatMap((subject) => subject.topics.map((topic) => topic.id))
  );
  const unmappedTopicIds = [...byTopic.keys()]
    .filter((topicId) => !knownTopics.has(topicId))
    .sort();

  const excluded: Record<ExclusionKey, number> = {
    noProvenance: 0,
    noSource: 0,
    notVerified: 0,
    notPyqCategory: 0,
  };
  for (const question of questions) {
    const reason = exclusionReason(question);
    if (reason) excluded[reason] += 1;
  }

  // Same gate the UI and /api/pyq use, so a priority cannot outrank the badge.
  const eligible = questions.filter(isVerifiedPyq);

  const topicTrends: TopicTrend[] = [];
  for (const subject of subjects) {
    for (const topic of subject.topics) {
      const bankQuestions = byTopic.get(topic.id) ?? [];
      const topicEligible = bankQuestions.filter(isVerifiedPyq);
      const state = topicState(topicEligible, bankQuestions.length);
      topicTrends.push({
        subjectId: subject.id,
        subjectName: subject.name,
        topicId: topic.id,
        topicTitle: topic.title,
        bankQuestions: bankQuestions.length,
        eligibleQuestions: topicEligible.length,
        years: sortedYears(topicEligible),
        exams: sortedExams(topicEligible),
        state,
        note: topicNote(state, topicEligible, bankQuestions.length),
      });
    }
  }

  const candidates = topicTrends.filter((topic) => topic.eligibleQuestions > 0);

  const ranked: HighYieldEntry[] = [];
  const unranked: HighYieldEntry[] = [];

  for (const topic of candidates) {
    const base = {
      subjectId: topic.subjectId,
      subjectName: topic.subjectName,
      topicId: topic.topicId,
      topicTitle: topic.topicTitle,
      eligibleQuestions: topic.eligibleQuestions,
      years: topic.years,
      exams: topic.exams,
    };

    if (topic.years.length >= TREND_RULES.veryHighYears) {
      ranked.push({
        ...base,
        tier: "very-high",
        priority: 1,
        reasons: [
          `Verified questions recorded in ${topic.years.length} different examination years (${topic.years.join(
            ", "
          )}).`,
          `${topic.eligibleQuestions} eligible question${
            topic.eligibleQuestions === 1 ? "" : "s"
          } across ${topic.exams.join(", ")}.`,
        ],
      });
    } else if (topic.years.length >= TREND_RULES.repeatedYears) {
      ranked.push({
        ...base,
        tier: "high",
        priority: 2,
        reasons: [
          `Verified questions recorded in ${topic.years.length} examination years (${topic.years.join(
            ", "
          )}).`,
          `${topic.eligibleQuestions} eligible question${
            topic.eligibleQuestions === 1 ? "" : "s"
          } across ${topic.exams.join(", ")}.`,
        ],
      });
    } else {
      unranked.push({
        ...base,
        tier: "unranked",
        priority: null,
        reasons: [
          `Recorded in ${topic.years.join(", ")} only, so repetition cannot be inferred.`,
          "More sourced papers from other years are needed before this topic can be ranked.",
        ],
      });
    }
  }

  ranked.sort(
    (a, b) =>
      b.years.length - a.years.length ||
      b.eligibleQuestions - a.eligibleQuestions ||
      a.topicId.localeCompare(b.topicId)
  );
  unranked.sort(
    (a, b) =>
      b.eligibleQuestions - a.eligibleQuestions ||
      a.topicId.localeCompare(b.topicId)
  );

  const insufficientEvidence = eligible.length === 0;
  const topicsWithEvidence = topicTrends.filter(
    (topic) => topic.eligibleQuestions > 0
  ).length;

  return {
    bankQuestions: questions.length,
    eligibleQuestions: eligible.length,
    excluded,
    topics: topicTrends,
    highYield: { ranked, unranked, caveat: TREND_RULES.caveat },
    unmappedTopicIds,
    insufficientEvidence,
    headline: insufficientEvidence
      ? `${eligible.length} of ${questions.length} questions have a verified recorded source, so no repetition trend or high-yield priority can be computed.`
      : `${eligible.length} of ${questions.length} questions have a verified recorded source; trends cover ${topicsWithEvidence} topic${
          topicsWithEvidence === 1 ? "" : "s"
        }.`,
  };
}
