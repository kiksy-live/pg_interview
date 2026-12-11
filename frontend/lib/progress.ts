// ============================================================
// Local progress readers shared by the dashboard and revision screens.
//
// Everything here is browser-local: viewed topics, per-topic quiz scores and
// mock-test attempts written by the existing study/exam flows. Nothing is
// synced to a server because the app has no accounts yet.
// ============================================================

import { SUBJECTS } from "@pg/shared/data/kb/subjects";
import { PYQ_BANK } from "@pg/shared/data/kb/pyqs";
import { getVideosForTopic } from "@pg/shared/data/kb/videos";
import { resolveVisualization } from "@pg/shared/data/kb/visualizations";
import { buildDeck, dueCount, loadProgress as loadRevisionProgress } from "@/lib/revision";
import {
  getExamAttempts as readExamAttempts,
  getLearningHistory as readLearningHistory,
  getQuizScores as readQuizScores,
  getViewedTopicIds as readViewedTopicIds,
  type ExamAttempt,
  type LearningEvent,
  type ProgressScore,
} from "@/lib/learning-progress";

export type QuizScore = ProgressScore;
export type ExamAttemptSummary = ExamAttempt;
export type { LearningEvent };

export function getViewedTopicIds(): Set<string> {
  return new Set(readViewedTopicIds());
}

export function getQuizScores(): Record<string, QuizScore> {
  return readQuizScores();
}

export function getExamAttempts(): ExamAttemptSummary[] {
  return readExamAttempts();
}

/** Most recent first; used by the dashboard's "recently studied" list. */
export function getLearningHistory(): LearningEvent[] {
  return readLearningHistory();
}

export interface SyllabusStats {
  subjects: number;
  topics: number;
  withVisual: number;
  withVideo: number;
  withMcq: number;
  highYield: number;
  bySubject: {
    id: string;
    name: string;
    topics: number;
    visual: number;
    video: number;
    mcq: number;
  }[];
}

export function getSyllabusStats(): SyllabusStats {
  const bySubject: SyllabusStats["bySubject"] = [];
  let topics = 0;
  let withVisual = 0;
  let withVideo = 0;
  let withMcq = 0;
  let highYield = 0;

  for (const subject of SUBJECTS) {
    let subjectVisual = 0;
    let subjectVideo = 0;
    let subjectMcq = 0;
    for (const topic of subject.topics) {
      topics += 1;
      if (topic.highYield) highYield += 1;
      if (resolveVisualization(topic.id, topic.threeDConfig).available) {
        subjectVisual += 1;
        withVisual += 1;
      }
      if (getVideosForTopic(topic.id).length > 0) {
        subjectVideo += 1;
        withVideo += 1;
      }
      if (PYQ_BANK.some((q) => q.topicId === topic.id)) {
        subjectMcq += 1;
        withMcq += 1;
      }
    }
    bySubject.push({
      id: subject.id,
      name: subject.name,
      topics: subject.topics.length,
      visual: subjectVisual,
      video: subjectVideo,
      mcq: subjectMcq,
    });
  }

  return {
    subjects: SUBJECTS.length,
    topics,
    withVisual,
    withVideo,
    withMcq,
    highYield,
    bySubject,
  };
}

export function getDueRevisionCount(): number {
  const deck = buildDeck();
  return dueCount(deck, loadRevisionProgress());
}

export interface WeakTopic {
  id: string;
  title: string;
  subjectName: string;
  correct: number;
  total: number;
  pct: number;
}

export function getWeakTopics(scores: Record<string, QuizScore>, limit = 6): WeakTopic[] {
  const rows: WeakTopic[] = [];
  for (const subject of SUBJECTS) {
    for (const topic of subject.topics) {
      const score = scores[topic.id];
      if (!score || score.total === 0) continue;
      const pct = Math.round((score.correct / score.total) * 100);
      if (pct < 60) {
        rows.push({
          id: topic.id,
          title: topic.title,
          subjectName: subject.name,
          correct: score.correct,
          total: score.total,
          pct,
        });
      }
    }
  }
  return rows.sort((a, b) => a.pct - b.pct).slice(0, limit);
}

export function getWeakSubjects(attempts: ExamAttemptSummary[], limit = 4) {
  const totals = new Map<string, { correct: number; total: number }>();
  for (const attempt of attempts) {
    for (const subject of attempt.subjects ?? []) {
      const row = totals.get(subject.id) ?? { correct: 0, total: 0 };
      row.correct += subject.correct;
      row.total += subject.total;
      totals.set(subject.id, row);
    }
  }
  return [...totals.entries()]
    .map(([id, row]) => ({
      id,
      correct: row.correct,
      total: row.total,
      pct: row.total ? Math.round((row.correct / row.total) * 100) : 0,
    }))
    .filter((row) => row.total > 0 && row.pct < 60)
    .sort((a, b) => a.pct - b.pct)
    .slice(0, limit);
}
