"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Flag,
  Play,
  RotateCcw,
  Timer,
  XCircle,
} from "lucide-react";
import { PYQ_BANK, type PYQ } from "@pg/shared/data/kb/pyqs";
import { SUBJECTS, getSubjectById } from "@pg/shared/data/kb/subjects";
import { QuestionCard } from "@/components/mcq/QuestionCard";
import { cn } from "@/lib/utils";

// Marking is configurable because NEET-PG/INI-CET rules change between
// sessions; the default (0.25) is a UI default, not a claim about the current
// official pattern. The provenance note on the setup screen is not optional.
interface AttemptRecord {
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
  subjects?: { id: string; correct: number; total: number }[];
}

const ATTEMPTS_KEY = "exam_attempts_v1";
const COUNT_CHOICES = [10, 20, 30];
const NEGATIVE_CHOICES = [0, 0.25, 0.33, 1];

const shuffle = <T,>(items: T[]): T[] => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const formatClock = (seconds: number) => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
};

export default function ExamRunner() {
  const [phase, setPhase] = useState<"setup" | "exam" | "result">("setup");
  const [subjectId, setSubjectId] = useState("all");
  const [count, setCount] = useState(20);
  const [minutes, setMinutes] = useState(20);
  const [negative, setNegative] = useState(0.25);

  const [questions, setQuestions] = useState<PYQ[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [marked, setMarked] = useState<Set<string>>(new Set());
  const [current, setCurrent] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  // Wall-clock deadline, so a throttled/frozen tab cannot stretch or collapse
  // the test, and elapsed time is measured from the real start.
  const [deadline, setDeadline] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [attempts, setAttempts] = useState<AttemptRecord[]>([]);
  const [lastAttempt, setLastAttempt] = useState<AttemptRecord | null>(null);

  const pool = useMemo(
    () => (subjectId === "all" ? PYQ_BANK : PYQ_BANK.filter((q) => q.subjectId === subjectId)),
    [subjectId]
  );

  const countChoices = useMemo(() => {
    const sizes = COUNT_CHOICES.filter((n) => n < pool.length);
    if (pool.length > 0) sizes.push(pool.length);
    return Array.from(new Set(sizes)).sort((a, b) => a - b);
  }, [pool.length]);

  useEffect(() => {
    if (!countChoices.includes(count)) {
      setCount(countChoices[countChoices.length - 1] ?? 0);
    }
  }, [countChoices, count]);

  useEffect(() => {
    setMinutes(Math.max(1, count));
  }, [count]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(ATTEMPTS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AttemptRecord[];
        if (Array.isArray(parsed)) setAttempts(parsed.slice(0, 10));
      }
    } catch {
      // Corrupt history is treated as absent; it must not block a new test.
      setAttempts([]);
    }
  }, []);

  // ── Timer ─────────────────────────────────────────────────
  useEffect(() => {
    if (phase !== "exam" || deadline === 0) return;
    const tick = () =>
      setSecondsLeft(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [phase, deadline]);

  const correctCount = useMemo(
    () => questions.filter((q) => answers[q.id] === q.correctOptionId).length,
    [questions, answers]
  );
  const wrongCount = useMemo(
    () =>
      questions.filter((q) => answers[q.id] && answers[q.id] !== q.correctOptionId).length,
    [questions, answers]
  );
  const answeredCount = Object.keys(answers).length;
  const maxScore = questions.length;
  const score = Math.round((correctCount - negative * wrongCount) * 100) / 100;

  const finish = useCallback(() => {
    if (questions.length === 0) return;
    const bySubject = new Map<string, { correct: number; total: number }>();
    for (const q of questions) {
      const row = bySubject.get(q.subjectId) ?? { correct: 0, total: 0 };
      row.total += 1;
      if (answers[q.id] === q.correctOptionId) row.correct += 1;
      bySubject.set(q.subjectId, row);
    }
    const attempt: AttemptRecord = {
      id: `attempt-${Date.now()}`,
      at: Date.now(),
      label: subjectId === "all" ? "Mixed subjects" : getSubjectById(subjectId)?.name ?? subjectId,
      count: questions.length,
      score,
      max: maxScore,
      correct: correctCount,
      wrong: wrongCount,
      unanswered: questions.length - answeredCount,
      seconds: startedAt
        ? Math.min(minutes * 60, Math.max(0, Math.round((Date.now() - startedAt) / 1000)))
        : 0,
      subjects: [...bySubject.entries()].map(([id, row]) => ({ id, ...row })),
    };
    setLastAttempt(attempt);
    setAttempts((prev) => {
      const next = [attempt, ...prev].slice(0, 10);
      try {
        localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(next));
      } catch {
        // Storage full/blocked: the result still renders for this session.
      }
      return next;
    });
    setPhase("result");
    setConfirming(false);
  }, [
    answeredCount,
    answers,
    correctCount,
    maxScore,
    questions,
    minutes,
    startedAt,
    score,
    subjectId,
    wrongCount,
  ]);

  useEffect(() => {
    if (phase === "exam" && deadline > 0 && secondsLeft === 0) finish();
  }, [phase, deadline, secondsLeft, finish]);

  const start = () => {
    const picked = shuffle(pool).slice(0, count);
    setQuestions(picked);
    setAnswers({});
    setMarked(new Set());
    setCurrent(0);
    const startMs = Date.now();
    setStartedAt(startMs);
    setDeadline(startMs + minutes * 60_000);
    setSecondsLeft(minutes * 60);
    setConfirming(false);
    setLastAttempt(null);
    setPhase("exam");
  };

  const goTo = useCallback(
    (index: number) =>
      setCurrent(Math.min(questions.length - 1, Math.max(0, index))),
    [questions.length]
  );

  // Keyboard: 1–4 select an option, arrows navigate. Ignored while confirming.
  useEffect(() => {
    if (phase !== "exam" || confirming) return;
    const onKey = (event: KeyboardEvent) => {
      const question = questions[current];
      if (!question) return;
      if (["1", "2", "3", "4"].includes(event.key)) {
        const option = ["A", "B", "C", "D"][Number(event.key) - 1];
        setAnswers((prev) => ({ ...prev, [question.id]: option }));
      } else if (event.key === "ArrowRight") {
        goTo(current + 1);
      } else if (event.key === "ArrowLeft") {
        goTo(current - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, confirming, questions, current, goTo]);

  const subjectBreakdown = useMemo(() => {
    if (phase !== "result") return [];
    const map = new Map<string, { correct: number; attempted: number; total: number }>();
    for (const q of questions) {
      const entry = map.get(q.subjectId) ?? { correct: 0, attempted: 0, total: 0 };
      entry.total += 1;
      if (answers[q.id]) entry.attempted += 1;
      if (answers[q.id] === q.correctOptionId) entry.correct += 1;
      map.set(q.subjectId, entry);
    }
    return [...map.entries()]
      .map(([id, value]) => ({ id, name: getSubjectById(id)?.name ?? id, ...value }))
      .sort((a, b) => b.total - a.total);
  }, [phase, questions, answers]);

  const difficultyBreakdown = useMemo(() => {
    if (phase !== "result") return [];
    const levels = ["easy", "medium", "hard"] as const;
    return levels
      .map((level) => {
        const rows = questions.filter((q) => (q.difficulty ?? "medium") === level);
        return {
          level,
          total: rows.length,
          correct: rows.filter((q) => answers[q.id] === q.correctOptionId).length,
        };
      })
      .filter((row) => row.total > 0);
  }, [phase, questions, answers]);

  // ── Setup ─────────────────────────────────────────────────
  if (phase === "setup") {
    return (
      <div className="max-w-4xl mx-auto space-y-5 pb-10">
        <header className="space-y-1">
          <h1 className="text-xl font-bold text-foreground">Timed mock test</h1>
          <p className="text-sm text-muted-foreground">
            Exam-style practice over the question bank, with negative marking, a
            question palette and a full result review.
          </p>
        </header>

        <div className="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800 p-4 flex gap-3">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
          <p className="text-xs leading-relaxed text-amber-900 dark:text-amber-200">
            <strong>Provenance:</strong> this is a practice-recall bank. The
            year/exam tags are curator-supplied and have not been verified
            against official papers, so they are not presented as confirmed
            previous-year questions. Marking scheme and duration are yours to
            configure; confirm the current official pattern before relying on a
            score.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-foreground">Subject</span>
              <select
                value={subjectId}
                onChange={(event) => setSubjectId(event.target.value)}
                className="w-full h-10 rounded-lg border border-border bg-background px-3 text-sm"
              >
                <option value="all">All subjects ({PYQ_BANK.length} questions)</option>
                {SUBJECTS.map((subject) => {
                  const n = PYQ_BANK.filter((q) => q.subjectId === subject.id).length;
                  return (
                    <option key={subject.id} value={subject.id} disabled={n === 0}>
                      {subject.name} ({n})
                    </option>
                  );
                })}
              </select>
            </label>

            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-foreground">Questions</span>
              <select
                value={count}
                onChange={(event) => setCount(Number(event.target.value))}
                className="w-full h-10 rounded-lg border border-border bg-background px-3 text-sm"
              >
                {countChoices.map((n) => (
                  <option key={n} value={n}>
                    {n} question{n === 1 ? "" : "s"}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-foreground">
                Duration (minutes)
              </span>
              <input
                type="number"
                min={1}
                max={180}
                value={minutes}
                onChange={(event) =>
                  setMinutes(Math.min(180, Math.max(1, Number(event.target.value) || 1)))
                }
                className="w-full h-10 rounded-lg border border-border bg-background px-3 text-sm font-mono"
              />
            </label>

            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-foreground">
                Negative marking per wrong answer
              </span>
              <select
                value={negative}
                onChange={(event) => setNegative(Number(event.target.value))}
                className="w-full h-10 rounded-lg border border-border bg-background px-3 text-sm"
              >
                {NEGATIVE_CHOICES.map((n) => (
                  <option key={n} value={n}>
                    {n === 0 ? "None (0)" : `−${n.toFixed(2)} marks`}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-xs text-muted-foreground">
              {pool.length === 0
                ? "No questions are seeded for this subject yet."
                : `${pool.length} question${pool.length === 1 ? "" : "s"} available · ${count} will be drawn at random`}
            </p>
            <button
              onClick={start}
              disabled={pool.length === 0 || count === 0}
              className="inline-flex items-center gap-2 h-10 px-5 rounded-lg text-sm font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Play className="w-4 h-4" /> Start test
            </button>
          </div>
        </div>

        {attempts.length > 0 && (
          <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="text-sm font-bold text-foreground mb-3">Recent attempts</h2>
            <ul className="divide-y divide-border text-sm">
              {attempts.map((attempt) => (
                <li key={attempt.id} className="py-2 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-foreground truncate">{attempt.label}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(attempt.at).toLocaleString()} · {attempt.count} questions ·{" "}
                      {formatClock(attempt.seconds)}
                    </p>
                  </div>
                  <span className="font-mono text-sm font-semibold text-foreground shrink-0">
                    {attempt.score} / {attempt.max}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  }

  // ── Result ────────────────────────────────────────────────
  if (phase === "result" && lastAttempt) {
    const attempted = lastAttempt.correct + lastAttempt.wrong;
    const accuracy = attempted ? Math.round((lastAttempt.correct / attempted) * 100) : 0;
    return (
      <div className="max-w-4xl mx-auto space-y-5 pb-10">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-foreground">Test result</h1>
            <p className="text-sm text-muted-foreground">
              {lastAttempt.label} · {formatClock(lastAttempt.seconds)} spent
            </p>
          </div>
          <button
            onClick={() => setPhase("setup")}
            className="inline-flex items-center gap-2 h-9 px-4 rounded-lg text-xs font-semibold border border-border hover:bg-muted"
          >
            <RotateCcw className="w-3.5 h-3.5" /> New test
          </button>
        </header>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">Score</p>
            <p className="text-2xl font-bold text-foreground font-mono">
              {lastAttempt.score}
              <span className="text-sm text-muted-foreground"> / {lastAttempt.max}</span>
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">Accuracy</p>
            <p className="text-2xl font-bold text-foreground font-mono">{accuracy}%</p>
            <p className="text-[11px] text-muted-foreground">of attempted questions</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">Correct</p>
            <p className="text-2xl font-bold text-green-600 font-mono">
              {lastAttempt.correct}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">Wrong / skipped</p>
            <p className="text-2xl font-bold text-foreground font-mono">
              <span className="text-red-600">{lastAttempt.wrong}</span>
              <span className="text-muted-foreground"> / {lastAttempt.unanswered}</span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="text-sm font-bold text-foreground mb-3">By subject</h2>
            {subjectBreakdown.length === 0 ? (
              <p className="text-xs text-muted-foreground">No subject data.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {subjectBreakdown.map((row) => (
                  <li key={row.id} className="flex items-center justify-between gap-3">
                    <span className="text-foreground truncate">{row.name}</span>
                    <span className="font-mono text-xs text-muted-foreground shrink-0">
                      {row.correct}/{row.total} correct
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="text-sm font-bold text-foreground mb-3">By difficulty</h2>
            {difficultyBreakdown.length === 0 ? (
              <p className="text-xs text-muted-foreground">No difficulty data.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {difficultyBreakdown.map((row) => (
                  <li key={row.level} className="flex items-center justify-between gap-3">
                    <span className="capitalize text-foreground">{row.level}</span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {row.correct}/{row.total} correct
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-[11px] text-muted-foreground mt-4 leading-relaxed">
              Weak areas are the rows with the lowest correct ratio. Revision
              scheduling is not implemented yet, so these are not added to a
              queue automatically.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-bold text-foreground">Question review</h2>
          {questions.map((question, index) => {
            const chosen = answers[question.id] ?? null;
            const isCorrect = chosen === question.correctOptionId;
            return (
              <div key={question.id} className="rounded-xl border border-border bg-card p-4 space-y-2">
                <div className="flex items-start gap-2">
                  {isCorrect ? (
                    <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5 shrink-0" />
                  ) : chosen ? (
                    <XCircle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">
                      Q{index + 1} · {getSubjectById(question.subjectId)?.name ?? question.subjectId}
                      {chosen ? "" : " · not answered"}
                    </p>
                    <p className="text-sm font-medium text-foreground">{question.question}</p>
                  </div>
                </div>
                <div className="pl-6 space-y-1 text-xs">
                  <p className="text-green-700 dark:text-green-400">
                    Correct: {question.correctOptionId} —{" "}
                    {question.options.find((o) => o.id === question.correctOptionId)?.text}
                  </p>
                  {chosen && !isCorrect && (
                    <p className="text-red-600">
                      Your answer: {chosen} —{" "}
                      {question.options.find((o) => o.id === chosen)?.text}
                      {question.distractorReasons?.[chosen as "A" | "B" | "C" | "D"]
                        ? ` · ${question.distractorReasons[chosen as "A" | "B" | "C" | "D"]}`
                        : ""}
                    </p>
                  )}
                  <p className="text-muted-foreground leading-relaxed">
                    {question.correctExplanation}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ── Exam ──────────────────────────────────────────────────
  const question = questions[current];
  const palette = questions.map((q, index) => ({
    index,
    answered: Boolean(answers[q.id]),
    marked: marked.has(q.id),
  }));

  return (
    <div className="max-w-6xl mx-auto pb-10 space-y-4">
      <header className="rounded-xl border border-border bg-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <ClipboardCheck className="w-5 h-5 text-[#1D4ED8]" />
          <div>
            <p className="text-xs text-muted-foreground">
              {subjectId === "all" ? "Mixed subjects" : getSubjectById(subjectId)?.name} · question{" "}
              {current + 1} of {questions.length}
            </p>
            <p className="text-sm font-bold text-foreground">
              Answered {answeredCount}/{questions.length} · marked {marked.size}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 h-9 px-3 rounded-lg font-mono text-sm font-semibold border",
              secondsLeft <= 60
                ? "border-red-300 bg-red-50 text-red-700 dark:bg-red-950/40 dark:border-red-800"
                : "border-border bg-background text-foreground"
            )}
            role="timer"
            aria-live="off"
          >
            <Timer className="w-4 h-4" /> {formatClock(secondsLeft)}
          </span>
          <button
            onClick={() => setConfirming(true)}
            className="h-9 px-4 rounded-lg text-xs font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF]"
          >
            Submit test
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_240px] gap-4 items-start">
        <div className="space-y-3">
          {question && (
            <QuestionCard
              question={question}
              selectedOptionId={answers[question.id] ?? null}
              onSelect={(optionId) =>
                setAnswers((prev) => ({ ...prev, [question.id]: optionId }))
              }
              submitted={false}
            />
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                onClick={() => goTo(current - 1)}
                disabled={current === 0}
                className="inline-flex items-center gap-1 h-9 px-3 rounded-lg text-xs font-semibold border border-border disabled:opacity-40"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Previous
              </button>
              <button
                onClick={() => goTo(current + 1)}
                disabled={current === questions.length - 1}
                className="inline-flex items-center gap-1 h-9 px-3 rounded-lg text-xs font-semibold border border-border disabled:opacity-40"
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-2">
              {question && (
                <button
                  onClick={() => {
                    setAnswers((prev) => {
                      const next = { ...prev };
                      delete next[question.id];
                      return next;
                    });
                  }}
                  className="h-9 px-3 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  Clear response
                </button>
              )}
              {question && (
                <button
                  onClick={() =>
                    setMarked((prev) => {
                      const next = new Set(prev);
                      if (next.has(question.id)) next.delete(question.id);
                      else next.add(question.id);
                      return next;
                    })
                  }
                  className={cn(
                    "inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-semibold border",
                    marked.has(question.id)
                      ? "border-amber-400 bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
                      : "border-border hover:bg-muted"
                  )}
                >
                  <Flag className="w-3.5 h-3.5" />
                  {marked.has(question.id) ? "Marked" : "Mark for review"}
                </button>
              )}
            </div>
          </div>
        </div>

        <aside className="rounded-xl border border-border bg-card p-4 space-y-3 lg:sticky lg:top-4">
          <p className="text-xs font-semibold text-foreground">Question palette</p>
          <div className="grid grid-cols-6 lg:grid-cols-5 gap-1.5">
            {palette.map((item) => (
              <button
                key={item.index}
                onClick={() => goTo(item.index)}
                aria-label={`Question ${item.index + 1}${item.answered ? ", answered" : ""}${
                  item.marked ? ", marked" : ""
                }`}
                className={cn(
                  "h-8 rounded-md text-xs font-mono font-semibold border transition-colors",
                  item.index === current
                    ? "border-[#1D4ED8] bg-[#1D4ED8] text-white"
                    : item.marked
                      ? "border-amber-400 bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100"
                      : item.answered
                        ? "border-green-300 bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-100"
                        : "border-border bg-background text-muted-foreground"
                )}
              >
                {item.index + 1}
              </button>
            ))}
          </div>
          <div className="space-y-1 text-[11px] text-muted-foreground">
            <p><span className="inline-block w-2.5 h-2.5 rounded-sm bg-green-300 mr-1.5" />Answered</p>
            <p><span className="inline-block w-2.5 h-2.5 rounded-sm bg-amber-300 mr-1.5" />Marked</p>
            <p><span className="inline-block w-2.5 h-2.5 rounded-sm border border-border mr-1.5" />Unanswered</p>
          </div>
          <p className="text-[11px] text-muted-foreground leading-relaxed pt-1 border-t border-border">
            Keys 1–4 select an option; arrow keys move between questions. The
            test submits automatically when the timer reaches zero.
          </p>
        </aside>
      </div>

      {confirming && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-xl border border-border bg-card p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-[#1D4ED8]" />
              <h2 className="text-sm font-bold text-foreground">Submit this test?</h2>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {questions.length - answeredCount} question
              {questions.length - answeredCount === 1 ? "" : "s"} unanswered.
              Unanswered questions score zero; wrong answers lose{" "}
              {negative === 0 ? "nothing" : `${negative} mark${negative === 1 ? "" : "s"}`}.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setConfirming(false)}
                className="h-9 px-4 rounded-lg text-xs font-semibold border border-border hover:bg-muted"
              >
                Keep working
              </button>
              <button
                onClick={finish}
                className="h-9 px-4 rounded-lg text-xs font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF]"
              >
                Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
