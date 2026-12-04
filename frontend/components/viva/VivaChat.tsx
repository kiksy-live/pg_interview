"use client";

import { useState, useEffect, useRef } from "react";
import {
  Mic,
  Send,
  ArrowLeft,
  AlertTriangle,
  Pin,
  Check,
  Loader2,
  RotateCcw,
  HelpCircle,
} from "lucide-react";
import { getTopicById } from "@pg/shared/data/kb/subjects";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";

interface VivaTurn {
  role: "examiner" | "student";
  content: string;
  feedback?: string;
  score?: number;
  missedPoints?: string[];
}

interface VivaChatProps {
  topicId: string;
  onClose?: () => void;
}

export function VivaChat({ topicId, onClose }: VivaChatProps) {
  const { addImportantPoint } = useAppStore();
  const topicMeta = getTopicById(topicId);

  const [turns, setTurns] = useState<VivaTurn[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [ended, setEnded] = useState(false);
  const [pinnedTips, setPinnedTips] = useState<Set<string>>(new Set());
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const startSession = async () => {
    setLoading(true);
    setEnded(false);
    setTurns([]);
    setInput("");
    try {
      const res = await fetch("/api/viva", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topicId, action: "start" }),
      });
      const data = await res.json();
      setTurns([
        {
          role: "examiner",
          content:
            data.examinerQuestion ??
            `Let's begin the viva on ${topicMeta?.topic.title ?? "this topic"}. Define it and state its key mechanism.`,
        },
      ]);
    } catch {
      setTurns([
        {
          role: "examiner",
          content: `Define ${topicMeta?.topic.title ?? "this topic"} and highlight the key NEET PG / INI-CET concepts.`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    startSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topicId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [turns, loading]);

  const submitAnswer = async (overrideAnswer?: string) => {
    const answer = (overrideAnswer ?? input).trim();
    if (!answer || loading || ended) return;

    const studentTurn: VivaTurn = { role: "student", content: answer };
    const nextHistory = [...turns, studentTurn];
    setTurns(nextHistory);
    if (!overrideAnswer) {
      setInput("");
      if (textareaRef.current) {
        textareaRef.current.style.height = "42px";
      }
    }
    setLoading(true);

    try {
      const res = await fetch("/api/viva", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topicId,
          action: "continue",
          history: nextHistory.map((t) => ({ role: t.role, content: t.content })),
          studentAnswer: answer,
        }),
      });
      const data = await res.json();
      setTurns((prev) => [
        ...prev,
        {
          role: "examiner",
          content:
            data.examinerQuestion ??
            "Now explain the clinical presentation, diagnostic hallmark, and first-line management.",
          feedback: data.feedback,
          score: typeof data.score === "number" ? data.score : undefined,
          missedPoints: Array.isArray(data.missedPoints) ? data.missedPoints : [],
        },
      ]);
    } catch {
      setTurns((prev) => [
        ...prev,
        {
          role: "examiner",
          content: "Can you elaborate on the clinical correlation and complications?",
          feedback: "Connection issue — please resubmit or continue with the next question.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const scoredTurns = turns.filter((t) => typeof t.score === "number");
  const avgScore =
    scoredTurns.length > 0
      ? (
          scoredTurns.reduce((acc, t) => acc + (t.score ?? 0), 0) /
          scoredTurns.length
        ).toFixed(1)
      : null;

  const handlePinMissed = (point: string) => {
    addImportantPoint({ topicId, text: point });
    setPinnedTips((prev) => new Set(prev).add(point));
  };

  return (
    <div className="rounded-xl border border-border bg-card flex flex-col flex-1 h-full min-h-[300px] md:min-h-[440px] overflow-hidden">
      {/* Header */}
      <div className="px-3 sm:px-4 py-2.5 border-b border-border flex flex-wrap items-center justify-between gap-2 bg-muted/30 shrink-0">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="h-8 w-8 rounded-lg border border-border bg-background flex items-center justify-center hover:bg-muted shrink-0"
              title="Back"
              aria-label="Back to study workspace"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <div className="h-8 w-8 rounded-lg bg-[#1D4ED8]/10 text-[#1D4ED8] flex items-center justify-center shrink-0">
            <Mic className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-muted-foreground truncate">
              {topicMeta?.subject.name ?? "MBBS"} · Clinical Viva Examiner
            </p>
            <h2 className="text-xs sm:text-sm font-bold text-foreground truncate">
              {topicMeta?.topic.title ?? topicId}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {avgScore && (
            <span className="font-mono text-xs px-2 sm:px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/50 text-[#1D4ED8] dark:text-blue-300 border border-blue-200 dark:border-blue-800">
              Avg: {avgScore}/10
            </span>
          )}
          <button
            type="button"
            onClick={startSession}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-border bg-background hover:bg-muted"
          >
            <RotateCcw className="w-3 h-3" />
            <span className="hidden sm:inline">Restart</span>
          </button>
          {!ended && (
            <button
              type="button"
              onClick={() => setEnded(true)}
              className="px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
            >
              End Viva
            </button>
          )}
        </div>
      </div>

      {/* Chat Stream */}
      <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-3.5 sm:space-y-4">
        {turns.map((turn, idx) => (
          <div
            key={idx}
            className={cn(
              "flex flex-col gap-2 max-w-[94%] sm:max-w-[88%]",
              turn.role === "student" ? "ml-auto items-end" : "mr-auto items-start"
            )}
          >
            {/* Examiner evaluation of previous student answer */}
            {turn.role === "examiner" && (turn.feedback || turn.score !== undefined) && (
              <div className="w-full rounded-lg border border-border bg-muted/40 p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-foreground">
                    Examiner Evaluation &amp; Correction
                  </span>
                  {typeof turn.score === "number" && (
                    <span
                      className={cn(
                        "font-mono font-bold px-2 py-0.5 rounded-full text-[11px]",
                        turn.score >= 7
                          ? "bg-[#ECFDF5] text-[#059669]"
                          : turn.score >= 4
                          ? "bg-[#FFFBEB] text-[#B45309]"
                          : "bg-[#FEF2F2] text-[#DC2626]"
                      )}
                    >
                      {turn.score}/10
                    </span>
                  )}
                </div>
                {turn.feedback && (
                  <p className="text-foreground/85 leading-relaxed">
                    {turn.feedback}
                  </p>
                )}
                {turn.missedPoints && turn.missedPoints.length > 0 && (
                  <div className="space-y-1 pt-1">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Missed High-Yield Points (tap to pin)
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {turn.missedPoints.map((mp, i) => {
                        const pinned = pinnedTips.has(mp);
                        return (
                          <button
                            key={i}
                            type="button"
                            onClick={() => handlePinMissed(mp)}
                            className={cn(
                              "inline-flex items-start gap-1 px-2 py-1 rounded-md text-[11px] border text-left transition-colors",
                              pinned
                                ? "bg-emerald-50 border-emerald-300 text-emerald-700"
                                : "bg-[#FFFBEB] border-[#FDE68A] text-[#B45309] hover:bg-amber-100"
                            )}
                            title="Click to pin missed point to Important Points"
                          >
                            {pinned ? (
                              <Check className="w-3 h-3 shrink-0 mt-0.5" />
                            ) : (
                              <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
                            )}
                            <span className="break-words">{mp}</span>
                            {!pinned && <Pin className="w-2.5 h-2.5 ml-0.5 opacity-70 shrink-0 mt-0.5" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Message bubble */}
            <div
              className={cn(
                "rounded-xl px-3.5 sm:px-4 py-2.5 sm:py-3 text-sm leading-relaxed break-words",
                turn.role === "examiner"
                  ? "bg-[#1D4ED8] text-white"
                  : "bg-background border border-border text-foreground shadow-sm"
              )}
            >
              {turn.content}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8]" />
            Examiner is evaluating your answer…
          </div>
        )}

        {ended && (
          <div className="rounded-xl border border-emerald-200 bg-[#ECFDF5] dark:bg-emerald-950/30 dark:border-emerald-800 p-4 text-xs space-y-1">
            <p className="font-bold text-[#059669] dark:text-emerald-300">
              Viva Session Complete
            </p>
            <p className="text-emerald-900 dark:text-emerald-200">
              Turns answered: <span className="font-mono font-bold">{scoredTurns.length}</span>
              {avgScore && (
                <>
                  {" "}· Average score:{" "}
                  <span className="font-mono font-bold">{avgScore}/10</span>
                </>
              )}
            </p>
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="p-2.5 sm:p-3 border-t border-border bg-background shrink-0 space-y-2">
        <div className="flex items-end gap-2">
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              e.target.style.height = "auto";
              e.target.style.height = `${Math.min(e.target.scrollHeight, 110)}px`;
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submitAnswer();
              }
            }}
            disabled={loading || ended}
            placeholder={
              ended
                ? "Session ended. Click Restart for a new viva."
                : "Type your viva answer… (Enter to submit)"
            }
            className="flex-1 min-h-[42px] max-h-[110px] resize-none rounded-lg border border-border bg-background px-3 py-2 text-base sm:text-sm leading-snug focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] disabled:opacity-50"
          />

          {!ended && (
            <button
              type="button"
              onClick={() => submitAnswer("I don't know — please explain the answer.")}
              disabled={loading || turns.length === 0}
              className="h-[42px] px-2.5 sm:px-3 rounded-lg border border-border bg-muted/50 hover:bg-muted text-xs font-medium text-muted-foreground hover:text-foreground inline-flex items-center gap-1 disabled:opacity-40 transition-colors shrink-0"
              title="Ask examiner for the model answer & move to next question"
            >
              <HelpCircle className="w-4 h-4" />
              <span className="hidden sm:inline">Reveal</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => submitAnswer()}
            disabled={!input.trim() || loading || ended}
            className="h-[42px] px-3 sm:px-4 rounded-lg bg-[#1D4ED8] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-[#1E40AF] disabled:opacity-40 transition-colors shrink-0"
            aria-label="Submit viva answer"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Submit</span>
          </button>
        </div>
      </div>
    </div>
  );
}
