"use client";

// ============================================================
// SpotterQuiz — Phase 4 practical-identification practice
//
// A random structure from the current view is highlighted in the 3D scene
// (labels off). The learner names it from four options or by typing, then
// reads the explanation and sees the score. Finished rounds persist to
// localStorage through lib/spotter, so accuracy survives a page reload.
//
// The quiz never renders three.js: it only tells the viewer which structure
// to pin via onTargetChange.
// ============================================================

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, RotateCcw, SkipForward, Sparkles, Target, X } from "lucide-react";
import type { StructureEntry } from "@pg/shared/data/kb/structureRegistry";
import { cn } from "@/lib/utils";
import {
  accuracy,
  buildQuestion,
  clearSpotterStats,
  EMPTY_SPOTTER_STATS,
  loadSpotterStats,
  matchesStructure,
  recordAnswer,
  saveSpotterStats,
  type SpotterQuestion,
  type SpotterStats,
} from "@/lib/spotter";

type AnswerMode = "choice" | "type";

interface SpotterQuizProps {
  /** Storage scope, normally the topic id. */
  scope: string;
  /** Structures visible in this view; only mesh-node entries are quizzed. */
  entries: StructureEntry[];
  /** Highlights the target in the 3D scene (labels stay hidden). */
  onTargetChange: (id: string) => void;
  className?: string;
}

export default function SpotterQuiz({
  scope,
  entries,
  onTargetChange,
  className,
}: SpotterQuizProps) {
  const [round, setRound] = useState(0);
  const [question, setQuestion] = useState<SpotterQuestion | null>(null);
  const [answerMode, setAnswerMode] = useState<AnswerMode>("choice");
  const [typed, setTyped] = useState("");
  const [verdict, setVerdict] = useState<"correct" | "wrong" | null>(null);
  const [stats, setStats] = useState<SpotterStats>(EMPTY_SPOTTER_STATS);
  const [session, setSession] = useState({ asked: 0, correct: 0 });

  const recentRef = useRef<string[]>([]);
  const targetChangeRef = useRef(onTargetChange);
  useEffect(() => {
    targetChangeRef.current = onTargetChange;
  }, [onTargetChange]);

  const entriesKey = useMemo(
    () => entries.map((entry) => entry.id).join("|"),
    [entries]
  );
  const quizPool = useMemo(
    () => entries.filter((entry) => entry.selectable === "mesh-node"),
    // entries is derived from a stable id list in the viewer
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [entriesKey]
  );

  useEffect(() => {
    setStats(loadSpotterStats(scope));
  }, [scope]);

  // Build a round whenever the scope, pool or round counter changes.
  useEffect(() => {
    const next = buildQuestion(quizPool, recentRef.current);
    setQuestion(next);
    setVerdict(null);
    setTyped("");
    if (next) targetChangeRef.current(next.target.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entriesKey, scope, round]);

  const resolve = useCallback(
    (correct: boolean) => {
      if (!question || verdict) return;
      setVerdict(correct ? "correct" : "wrong");
      setSession((current) => ({
        asked: current.asked + 1,
        correct: current.correct + (correct ? 1 : 0),
      }));
      setStats((current) => {
        const next = recordAnswer(current, correct);
        saveSpotterStats(scope, next);
        return next;
      });
      recentRef.current = [...recentRef.current, question.target.id].slice(-4);
    },
    [question, verdict, scope]
  );

  const nextRound = () => setRound((value) => value + 1);

  const resetScore = () => {
    clearSpotterStats(scope);
    setStats(EMPTY_SPOTTER_STATS);
    setSession({ asked: 0, correct: 0 });
  };

  if (quizPool.length < 2) {
    return (
      <div
        className={cn(
          "rounded-xl border border-border bg-card p-3.5 text-xs text-muted-foreground",
          className
        )}
      >
        Spotter practice needs at least two separately selectable structures in
        this view. Use the Learn mode and the structure explorer to see what this
        model separates.
      </div>
    );
  }

  const target = question?.target;
  const answered = verdict !== null;

  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-card p-3.5 space-y-3",
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          <Target className="w-3.5 h-3.5" /> Spotter · identify the highlighted structure
        </span>
        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <span>
            Session <strong className="text-foreground">{session.correct}/{session.asked}</strong>
          </span>
          <span aria-hidden>·</span>
          <span>
            All time <strong className="text-foreground">{stats.correct}/{stats.asked}</strong>
            {stats.asked > 0 && ` (${accuracy(stats)}%)`}
          </span>
          {stats.bestStreak > 0 && (
            <>
              <span aria-hidden>·</span>
              <span>Best streak <strong className="text-foreground">{stats.bestStreak}</strong></span>
            </>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="group"
          aria-label="Answer as"
          className="inline-flex items-center rounded-lg border border-border bg-background p-0.5"
        >
          {(["choice", "type"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setAnswerMode(mode)}
              aria-pressed={answerMode === mode}
              className={cn(
                "rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors",
                answerMode === mode
                  ? "bg-[#1D4ED8] text-white"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {mode === "choice" ? "Pick one" : "Type the name"}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={resetScore}
          className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[10.5px] text-muted-foreground hover:text-foreground"
        >
          <RotateCcw className="w-3 h-3" /> Reset score
        </button>
      </div>

      {answerMode === "choice" && question && (
        <div className="grid gap-1.5 sm:grid-cols-2">
          {question.options.map((option) => {
            const isTarget = option.id === question.target.id;
            const chosen = verdict !== null && isTarget;
            return (
              <button
                key={option.id}
                type="button"
                disabled={answered}
                onClick={() => resolve(isTarget)}
                className={cn(
                  "flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors",
                  "disabled:cursor-default",
                  !answered && "border-border bg-background hover:border-[#1D4ED8] hover:text-[#1D4ED8]",
                  answered && isTarget &&
                    "border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200",
                  answered && !isTarget && "border-border bg-background text-muted-foreground opacity-60"
                )}
              >
                <span>{option.label}</span>
                {chosen && <Check className="w-3.5 h-3.5 shrink-0" aria-hidden />}
              </button>
            );
          })}
        </div>
      )}

      {answerMode === "type" && question && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!answered && typed.trim()) resolve(matchesStructure(typed, question.target));
          }}
          className="flex flex-wrap items-center gap-1.5"
        >
          <label htmlFor="spotter-answer" className="sr-only">
            Structure name
          </label>
          <input
            id="spotter-answer"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            disabled={answered}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder="Type the anatomical name…"
            className="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-[#1D4ED8] disabled:opacity-70"
          />
          <button
            type="submit"
            disabled={answered || !typed.trim()}
            className="rounded-lg bg-[#1D4ED8] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1E40AF] disabled:opacity-40"
          >
            Check
          </button>
        </form>
      )}

      <div aria-live="polite" className="space-y-2">
        {answered && target && (
          <div
            className={cn(
              "rounded-lg border p-3 space-y-1.5",
              verdict === "correct"
                ? "border-emerald-300 bg-emerald-50/80 dark:border-emerald-800 dark:bg-emerald-950/30"
                : "border-rose-300 bg-rose-50/80 dark:border-rose-900 dark:bg-rose-950/30"
            )}
          >
            <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              {verdict === "correct" ? (
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden />
              ) : (
                <X className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" aria-hidden />
              )}
              {verdict === "correct" ? "Correct" : "Not quite"} — {target.label}
            </p>
            <p className="text-[11.5px] leading-relaxed text-foreground/80">
              {target.location} · {target.morphology}
            </p>
            {target.clinical && (
              <p className="text-[11.5px] leading-relaxed text-foreground/75">
                <span className="font-semibold">Clinical: </span>
                {target.clinical}
              </p>
            )}
            {target.exam && (
              <p className="text-[11.5px] leading-relaxed text-foreground/75">
                <span className="font-semibold">Exam point: </span>
                {target.exam}
              </p>
            )}
            {target.highYield && (
              <p className="inline-flex items-start gap-1 text-[11px] font-medium text-amber-800 dark:text-amber-300">
                <Sparkles className="w-3 h-3 shrink-0 mt-0.5" aria-hidden />
                {target.highYield}
              </p>
            )}
          </div>
        )}

        {!answered && (
          <p className="text-[11px] text-muted-foreground">
            The highlighted structure is not labelled. Answer, then read why.
          </p>
        )}
      </div>

      <div className="flex items-center justify-between gap-2">
        <span className="text-[10.5px] text-muted-foreground">
          {answerMode === "type"
            ? "Abbreviations and accepted synonyms count as correct."
            : "One answer per round. Your score is saved on this device."}
        </span>
        <button
          type="button"
          onClick={nextRound}
          disabled={!answered}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted disabled:opacity-40"
        >
          <SkipForward className="w-3.5 h-3.5" />
          Next structure
        </button>
      </div>
    </div>
  );
}
