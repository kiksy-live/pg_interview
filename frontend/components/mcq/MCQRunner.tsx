"use client";

import { useState, useMemo } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Mic, Filter } from "lucide-react";
import { PYQ_BANK, getPYQsByTopic, type ExamType } from "@pg/shared/data/kb/pyqs";
import { getTopicById } from "@pg/shared/data/kb/subjects";
import { QuestionCard } from "@/components/mcq/QuestionCard";
import { DiagnosticBreakdown } from "@/components/mcq/DiagnosticBreakdown";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";

interface MCQRunnerProps {
  topicId: string;
  onClose: () => void;
}

export function MCQRunner({ topicId, onClose }: MCQRunnerProps) {
  const { startViva } = useAppStore();
  const topicMeta = getTopicById(topicId);

  const [examFilter, setExamFilter] = useState<ExamType | "all">("all");
  const [difficultyFilter, setDifficultyFilter] = useState<
    "all" | "easy" | "medium" | "hard"
  >("all");
  const [yearFilter, setYearFilter] = useState<string>("all");

  const topicQuestions = useMemo(() => {
    const base = getPYQsByTopic(topicId);
    // Fallback: if this specific subtopic has 0 seeded PYQs, surface subject-level PYQs if user wants, or keep exact
    return base;
  }, [topicId]);

  const subjectQuestions = useMemo(() => {
    if (!topicMeta) return [];
    return PYQ_BANK.filter((q) => q.subjectId === topicMeta.subject.id);
  }, [topicMeta]);

  const activePool = topicQuestions.length > 0 ? topicQuestions : subjectQuestions;

  const filteredQuestions = useMemo(() => {
    return activePool.filter((q) => {
      if (examFilter !== "all" && q.exam !== examFilter) return false;
      if (difficultyFilter !== "all" && q.difficulty !== difficultyFilter)
        return false;
      if (yearFilter !== "all" && String(q.year) !== yearFilter) return false;
      return true;
    });
  }, [activePool, examFilter, difficultyFilter, yearFilter]);

  const availableYears = useMemo(
    () => Array.from(new Set(activePool.map((q) => q.year))).sort((a, b) => b - a),
    [activePool]
  );

  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [phase, setPhase] = useState<"quiz" | "review">("quiz");

  const currentQuestion = filteredQuestions[currentIdx];

  const handleSelect = (optionId: string) => {
    if (!currentQuestion || phase === "review") return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optionId }));
  };

  const handleSubmit = () => {
    // Persist latest quiz score to localStorage for SyllabusRail score pill
    if (typeof window !== "undefined" && filteredQuestions.length > 0) {
      const correct = filteredQuestions.filter(
        (q) => answers[q.id] === q.correctOptionId
      ).length;
      localStorage.setItem(
        `quiz_score_${topicId}`,
        `${correct}/${filteredQuestions.length}`
      );
    }
    setPhase("review");
  };

  const handleReset = () => {
    setAnswers({});
    setCurrentIdx(0);
    setPhase("quiz");
  };

  if (activePool.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-card p-8 text-center space-y-4">
        <p className="text-sm font-semibold text-foreground">
          No PYQs seeded for {topicMeta?.topic.title ?? "this topic"} yet.
        </p>
        <p className="text-xs text-muted-foreground max-w-md mx-auto">
          Practice active recall with an examiner-style clinical Viva instead, or switch to another topic with PYQs.
        </p>
        <div className="flex items-center justify-center gap-2.5">
          <button
            onClick={() => startViva(topicId)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF]"
          >
            <Mic className="w-3.5 h-3.5" />
            Practice Viva Instead
          </button>
          <button
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium border border-border hover:bg-muted"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Workspace
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header + Filters */}
      <div className="rounded-xl border border-border bg-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            onClick={onClose}
            className="h-8 w-8 rounded-lg border border-border flex items-center justify-center hover:bg-muted transition-colors"
            title="Back to Study Workspace"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <p className="text-xs text-muted-foreground">
              {topicMeta?.subject.name} ·{" "}
              {topicQuestions.length > 0
                ? "Topic Quiz"
                : "Subject PYQ Fallback"}
            </p>
            <h2 className="text-sm font-bold text-foreground">
              {topicMeta?.topic.title ?? "Topic Quiz"}
            </h2>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
          <Filter className="hidden sm:block w-3.5 h-3.5 text-muted-foreground" />
          <select
            value={examFilter}
            onChange={(e) => {
              setExamFilter(e.target.value as ExamType | "all");
              setCurrentIdx(0);
            }}
            className="h-10 sm:h-8 w-full sm:w-auto rounded-lg border border-border bg-background px-2.5 text-base sm:text-xs"
          >
            <option value="all">All Exams</option>
            <option value="NEET PG">NEET PG</option>
            <option value="INI-CET">INI-CET</option>
          </select>

          <select
            value={difficultyFilter}
            onChange={(e) => {
              setDifficultyFilter(
                e.target.value as "all" | "easy" | "medium" | "hard"
              );
              setCurrentIdx(0);
            }}
            className="h-10 sm:h-8 w-full sm:w-auto rounded-lg border border-border bg-background px-2.5 text-base sm:text-xs"
          >
            <option value="all">All Levels</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>

          <select
            value={yearFilter}
            onChange={(e) => {
              setYearFilter(e.target.value);
              setCurrentIdx(0);
            }}
            className="h-10 sm:h-8 w-full sm:w-auto rounded-lg border border-border bg-background px-2.5 text-base sm:text-xs font-mono"
          >
            <option value="all">All Years</option>
            {availableYears.map((y) => (
              <option key={y} value={String(y)}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filteredQuestions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-8 text-center space-y-3 text-xs text-muted-foreground">
          <p>No questions match the selected filters.</p>
          <button
            type="button"
            onClick={() => {
              setExamFilter("all");
              setDifficultyFilter("all");
              setYearFilter("all");
              setCurrentIdx(0);
            }}
            className="inline-flex items-center px-3 py-1.5 rounded-lg border border-border bg-card text-foreground font-medium hover:bg-muted transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : phase === "review" ? (
        <DiagnosticBreakdown
          questions={filteredQuestions}
          answers={answers}
          onReset={handleReset}
          onClose={onClose}
        />
      ) : (
        <div className="space-y-4">
          {/* Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono text-muted-foreground">
                Question {currentIdx + 1} of {filteredQuestions.length}
              </span>
              <span className="font-mono text-muted-foreground">
                {Object.keys(answers).length}/{filteredQuestions.length} answered
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
              <div
                className="h-full bg-[#1D4ED8] transition-all duration-300"
                style={{
                  width: `${((currentIdx + 1) / filteredQuestions.length) * 100}%`,
                }}
              />
            </div>
          </div>

          {currentQuestion && (
            <QuestionCard
              question={currentQuestion}
              selectedOptionId={answers[currentQuestion.id] ?? null}
              onSelect={handleSelect}
              submitted={false}
            />
          )}

          {/* Navigation Buttons */}
          <div className="flex items-center justify-between">
            <button
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className={cn(
                "inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold border border-border bg-card hover:bg-muted transition-colors",
                "disabled:opacity-40 disabled:cursor-not-allowed"
              )}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Previous
            </button>

            {currentIdx < filteredQuestions.length - 1 ? (
              <button
                onClick={() =>
                  setCurrentIdx((i) =>
                    Math.min(filteredQuestions.length - 1, i + 1)
                  )
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF] transition-colors"
              >
                Next
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg text-xs font-semibold bg-[#059669] text-white hover:bg-emerald-700 transition-colors"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Submit Quiz
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
