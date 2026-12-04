"use client";

import { PYQ } from "@pg/shared/data/kb/pyqs";
import { cn } from "@/lib/utils";

interface QuestionCardProps {
  question: PYQ;
  selectedOptionId: string | null;
  onSelect: (id: string) => void;
  submitted: boolean;
}

function getOptionClasses(
  optionId: string,
  selectedOptionId: string | null,
  correctOptionId: string,
  submitted: boolean
): string {
  const base =
    "flex items-start gap-3 w-full rounded-lg border p-3 text-left transition-all duration-150 cursor-pointer select-none";

  if (!submitted) {
    if (selectedOptionId === optionId) {
      return cn(base, "ring-2 ring-blue-600 border-blue-600 bg-blue-50 dark:bg-blue-950/40");
    }
    return cn(base, "border-border hover:bg-muted/60");
  }

  // Submitted state
  if (optionId === correctOptionId) {
    return cn(base, "border-green-500 bg-green-50 dark:bg-green-950/40 ring-2 ring-green-500");
  }
  if (optionId === selectedOptionId && optionId !== correctOptionId) {
    return cn(base, "border-red-500 bg-red-50 dark:bg-red-950/40 ring-2 ring-red-500");
  }
  // Other wrong options — dimmed
  return cn(base, "border-border opacity-40 cursor-default");
}

function DifficultyBadge({ difficulty }: { difficulty?: "easy" | "medium" | "hard" }) {
  if (!difficulty) return null;
  const cls = {
    easy: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
    medium: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
    hard: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  }[difficulty];
  return (
    <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium", cls)}>
      {difficulty.charAt(0).toUpperCase() + difficulty.slice(1)}
    </span>
  );
}

export function QuestionCard({ question, selectedOptionId, onSelect, submitted }: QuestionCardProps) {
  return (
    <div className="rounded-xl border border-border bg-background shadow-sm p-5 space-y-4">
      {/* Header: badges */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          <DifficultyBadge difficulty={question.difficulty} />
          {question.tags?.slice(0, 2).map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"
            >
              {tag}
            </span>
          ))}
        </div>
        {/* Year + Exam badge */}
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="font-mono text-xs rounded bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 px-2 py-0.5">
            {question.year}
          </span>
          <span className="font-mono text-xs rounded bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 px-2 py-0.5">
            {question.exam}
          </span>
        </div>
      </div>

      {/* Question text */}
      <p className="text-base font-medium leading-relaxed text-foreground">{question.question}</p>

      {/* Options */}
      <div className="space-y-2.5">
        {question.options.map((option) => {
          const isCorrect = submitted && option.id === question.correctOptionId;
          const isWrongSelected = submitted && option.id === selectedOptionId && option.id !== question.correctOptionId;

          return (
            <button
              key={option.id}
              className={getOptionClasses(option.id, selectedOptionId, question.correctOptionId, submitted)}
              onClick={() => !submitted && onSelect(option.id)}
              disabled={submitted}
              aria-pressed={selectedOptionId === option.id}
            >
              {/* Label pill */}
              <span
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold border",
                  !submitted && selectedOptionId === option.id
                    ? "border-blue-600 bg-blue-600 text-white"
                    : isCorrect
                      ? "border-green-500 bg-green-500 text-white"
                      : isWrongSelected
                        ? "border-red-500 bg-red-500 text-white"
                        : "border-border bg-muted text-muted-foreground"
                )}
              >
                {option.id}
              </span>
              <span className="flex-1 text-sm leading-snug">{option.text}</span>
              {/* Inline correct indicator */}
              {isCorrect && (
                <span className="shrink-0 text-green-600 text-sm font-semibold">✓ Correct</span>
              )}
              {isWrongSelected && (
                <span className="shrink-0 text-red-600 text-sm font-semibold">✗ Wrong</span>
              )}
            </button>
          );
        })}
      </div>

      {/* After submit: show correct answer callout if user got it wrong */}
      {submitted && selectedOptionId && selectedOptionId !== question.correctOptionId && (
        <div className="rounded-lg bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 p-3">
          <p className="text-xs font-semibold text-green-700 dark:text-green-400 mb-1">
            ✓ Correct Answer: Option {question.correctOptionId}
          </p>
          <p className="text-xs text-green-800 dark:text-green-300 leading-relaxed line-clamp-3">
            {question.correctExplanation}
          </p>
        </div>
      )}
    </div>
  );
}
