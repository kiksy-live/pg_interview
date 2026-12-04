"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  XCircle,
  Pin,
  Check,
  RotateCcw,
  ArrowLeft,
  Award,
} from "lucide-react";
import type { PYQ } from "@pg/shared/data/kb/pyqs";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";

interface MCQExplanation {
  questionId: string;
  selectedOptionId: string;
  whyWrong: string;
  correctOptionId: string;
  whyCorrect: string;
  pinnable: string;
}

interface DiagnosticBreakdownProps {
  questions: PYQ[];
  answers: Record<string, string>;
  onReset: () => void;
  onClose: () => void;
}

export function DiagnosticBreakdown({
  questions,
  answers,
  onReset,
  onClose,
}: DiagnosticBreakdownProps) {
  const { addImportantPoint } = useAppStore();
  const [explanations, setExplanations] = useState<Record<string, MCQExplanation>>({});
  const [loadingMap, setLoadingMap] = useState<Record<string, boolean>>({});
  const [pinnedIds, setPinnedIds] = useState<Set<string>>(new Set());

  const total = questions.length;
  const correctCount = questions.filter(
    (q) => answers[q.id] === q.correctOptionId
  ).length;
  const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;

  const masteryLabel =
    accuracy >= 80 ? "Mastered" : accuracy >= 60 ? "Progressing" : "Needs Review";
  const masteryColor =
    accuracy >= 80
      ? "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-900/40 dark:text-emerald-300"
      : accuracy >= 60
      ? "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-900/40 dark:text-amber-300"
      : "bg-red-100 text-red-800 border-red-300 dark:bg-red-900/40 dark:text-red-300";

  // Fetch wrong-answer diagnostic explanations
  useEffect(() => {
    const wrongQuestions = questions.filter(
      (q) => answers[q.id] && answers[q.id] !== q.correctOptionId
    );
    if (wrongQuestions.length === 0) return;

    wrongQuestions.forEach((q) => {
      const selected = answers[q.id];
      setLoadingMap((prev) => ({ ...prev, [q.id]: true }));
      fetch(
        `/api/mcq/explain?questionId=${encodeURIComponent(
          q.id
        )}&selectedOptionId=${encodeURIComponent(selected)}`
      )
        .then((res) => (res.ok ? res.json() : null))
        .then((data: MCQExplanation | null) => {
          if (data) {
            setExplanations((prev) => ({ ...prev, [q.id]: data }));
          }
        })
        .catch(() => {})
        .finally(() => {
          setLoadingMap((prev) => ({ ...prev, [q.id]: false }));
        });
    });
  }, [questions, answers]);

  const handlePin = (q: PYQ, expl?: MCQExplanation) => {
    const correctOpt = q.options.find((o) => o.id === q.correctOptionId);
    const text =
      expl?.pinnable ??
      `[${q.exam} '${String(q.year).slice(-2)}] ${correctOpt?.text ?? q.correctOptionId}: ${q.correctExplanation.slice(0, 140)}`;
    addImportantPoint({
      topicId: q.topicId,
      text,
    });
    setPinnedIds((prev) => new Set(prev).add(q.id));
  };

  return (
    <div className="space-y-5">
      {/* Summary Banner */}
      <div className="rounded-xl border border-border bg-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="h-12 w-12 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 flex items-center justify-center">
            <Award className="w-6 h-6 text-[#1D4ED8]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-bold text-foreground">
                Diagnostic Breakdown
              </h3>
              <span
                className={cn(
                  "text-xs font-semibold px-2.5 py-0.5 rounded-full border",
                  masteryColor
                )}
              >
                {masteryLabel}
              </span>
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Score:{" "}
              <span className="font-mono font-bold text-foreground">
                {correctCount}/{total}
              </span>{" "}
              · Accuracy:{" "}
              <span className="font-mono font-bold text-foreground">
                {accuracy}%
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-border bg-background hover:bg-muted transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Retry Quiz
          </button>
          <button
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Topic
          </button>
        </div>
      </div>

      {/* Per-Question Diagnostic Cards */}
      <div className="space-y-4">
        {questions.map((q, idx) => {
          const selected = answers[q.id];
          const isCorrect = selected === q.correctOptionId;
          const isLoading = loadingMap[q.id];
          const expl = explanations[q.id];
          const isPinned = pinnedIds.has(q.id);
          const selectedOptText =
            q.options.find((o) => o.id === selected)?.text ?? "Unanswered";
          const correctOptText =
            q.options.find((o) => o.id === q.correctOptionId)?.text ?? "";

          return (
            <div
              key={q.id}
              className="rounded-xl border border-border bg-card p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-muted-foreground">
                      Q{idx + 1}
                    </span>
                    {isCorrect ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Correct
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]">
                        <XCircle className="w-3.5 h-3.5" />
                        Wrong · Selected {selected || "None"}
                      </span>
                    )}
                    <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]">
                      {q.exam} &apos;{String(q.year).slice(-2)}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-foreground leading-snug">
                    {q.question}
                  </p>
                </div>
              </div>

              {isCorrect ? (
                <div className="rounded-lg bg-[#ECFDF5] dark:bg-emerald-950/30 border border-[#A7F3D0] dark:border-emerald-800 p-3.5 text-xs text-emerald-900 dark:text-emerald-200 leading-relaxed">
                  <p className="font-semibold mb-1">
                    Option {q.correctOptionId}: {correctOptText}
                  </p>
                  <p>{q.correctExplanation}</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {isLoading ? (
                    <div className="space-y-2 animate-pulse p-3 rounded-lg bg-muted/40">
                      <div className="h-3 w-1/3 bg-muted rounded" />
                      <div className="h-3 w-full bg-muted rounded" />
                      <div className="h-3 w-5/6 bg-muted rounded" />
                    </div>
                  ) : (
                    <>
                      {/* Red Callout: Why Your Choice Is Wrong */}
                      <div className="rounded-lg bg-[#FEF2F2] dark:bg-red-950/30 border border-[#FECACA] dark:border-red-800 p-3.5 space-y-1">
                        <p className="text-xs font-bold text-[#DC2626] dark:text-red-400">
                          Why Your Choice ({selected || "None"}: {selectedOptText}) Is Wrong
                        </p>
                        <p className="text-xs text-red-900 dark:text-red-200 leading-relaxed">
                          {expl?.whyWrong ??
                            q.distractorReasons[selected as "A" | "B" | "C" | "D"] ??
                            "This option does not fit the core mechanism or clinical picture asked."}
                        </p>
                      </div>

                      {/* Green Callout: Correct Option & Why */}
                      <div className="rounded-lg bg-[#ECFDF5] dark:bg-emerald-950/30 border border-[#A7F3D0] dark:border-emerald-800 p-3.5 space-y-1">
                        <p className="text-xs font-bold text-[#059669] dark:text-emerald-400">
                          Correct Option ({q.correctOptionId}: {correctOptText}) &amp; Why It&apos;s Right
                        </p>
                        <p className="text-xs text-emerald-900 dark:text-emerald-200 leading-relaxed">
                          {expl?.whyCorrect ?? q.correctExplanation}
                        </p>
                      </div>
                    </>
                  )}

                  <div className="flex justify-end">
                    <button
                      onClick={() => handlePin(q, expl)}
                      className={cn(
                        "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors",
                        isPinned
                          ? "bg-emerald-600 text-white border-emerald-600"
                          : "bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200 hover:bg-amber-100"
                      )}
                    >
                      {isPinned ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Pinned to Important Points
                        </>
                      ) : (
                        <>
                          <Pin className="w-3.5 h-3.5" />
                          Pin to Important Points
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
