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
import { buildDeck, dueCount, loadProgress } from "@/lib/revision";

export interface QuizScore {
  correct: number;
  total: number;
}

export interface AttemptSubjectScore {
  id: string;
  correct: number;
  total: number;
}

export interface ExamAttemptSummary {
  id: string;
  at: number;
  label: string;
  count: number;
  score: number;
  max: number;
  correct: number;
  wrong: number;
  unanswered: number;
  seconds: number;
  subjects?: AttemptSubjectScore[];
}

export function getViewedTopicIds(): Set<string> {
  const viewed = new Set<string>();
  if (typeof window === "undefined") return viewed;
  for (const subject of SUBJECTS) {
    for (const topic of subject.topics) {
      try {
        if (window.localStorage.getItem(`viewed_${topic.id}`) === "true") {
          viewed.add(topic.id);
        }
      } catch {
        return viewed;
      }
    }
  }
  return viewed;
}

export function getQuizScores(): Record<string, QuizScore> {
  const scores: Record<string, QuizScore> = {};
  if (typeof window === "undefined") return scores;
  for (const subject of SUBJECTS) {
    for (const topic of subject.topics) {
      try {
        const raw = window.localStorage.getItem(`quiz_score_${topic.id}`);
        if (!raw) continue;
        const [correct, total] = raw.split("/").map(Number);
        if (Number.isFinite(correct) && Number.isFinite(total) && total > 0) {
          scores[topic.id] = { correct, total };
        }
      } catch {
        return scores;
      }
    }
  }
  return scores;
}

export function getExamAttempts(): ExamAttemptSummary[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem("exam_attempts_v1");
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ExamAttemptSummary[]) : [];
  } catch {
    return [];
  }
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
  return dueCount(deck, loadProgress());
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
