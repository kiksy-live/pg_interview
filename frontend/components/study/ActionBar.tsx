"use client";

import Link from "next/link";
import { BookOpen, Mic, Sparkles, Library } from "lucide-react";
import { PYQ_BANK, getPYQsByTopic } from "@pg/shared/data/kb/pyqs";
import { getTopicById } from "@pg/shared/data/kb/subjects";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";

interface ActionBarProps {
  topicId: string | null;
}

export default function ActionBar({ topicId }: ActionBarProps) {
  const { startMCQ, startViva } = useAppStore();
  const topicPyqs = topicId ? getPYQsByTopic(topicId) : [];
  const topicMeta = topicId ? getTopicById(topicId) : null;
  const subjectPyqs = topicMeta
    ? PYQ_BANK.filter((q) => q.subjectId === topicMeta.subject.id)
    : [];
  const availablePyqs = topicPyqs.length > 0 ? topicPyqs : subjectPyqs;
  const isSubjectFallback = topicPyqs.length === 0 && subjectPyqs.length > 0;
  const disabled = !topicId;

  return (
    <div className="rounded-xl border border-border bg-card p-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
        <span>
          {topicId ? (
            <>
              Active recall ready ·{" "}
              <span className="font-mono font-semibold text-foreground">
                {availablePyqs.length} {availablePyqs.length === 1 ? "PYQ" : "PYQs"}
              </span>{" "}
              {isSubjectFallback
                ? `available in ${topicMeta?.subject.name ?? "this subject"}`
                : "available for this topic"}
            </>
          ) : (
            "Select a topic to unlock diagnostic MCQs and Viva mode"
          )}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row w-full sm:w-auto items-stretch sm:items-center gap-2.5">
        <button
          disabled={disabled}
          onClick={() => topicId && startMCQ(topicId)}
          className={cn(
            "inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg text-sm font-semibold transition-all",
            "bg-[#1D4ED8] text-white hover:bg-[#1E40AF] shadow-sm",
            "disabled:opacity-40 disabled:cursor-not-allowed"
          )}
        >
          <BookOpen className="w-4 h-4" />
          Start Topic MCQ Quiz
          {availablePyqs.length > 0 && (
            <span className="ml-1 font-mono text-xs bg-white/20 px-1.5 py-0.5 rounded">
              {availablePyqs.length}
            </span>
          )}
        </button>

        <button
          disabled={disabled}
          onClick={() => topicId && startViva(topicId)}
          className={cn(
            "inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg text-sm font-semibold transition-all",
            "border border-border bg-background text-foreground hover:border-[#1D4ED8] hover:text-[#1D4ED8]",
            "disabled:opacity-40 disabled:cursor-not-allowed"
          )}
        >
          <Mic className="w-4 h-4" />
          Practice Viva
        </button>

        <Link
          href="/pyq"
          className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg text-xs font-semibold border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:bg-amber-950/30 dark:border-amber-800 dark:text-amber-200 transition-colors"
        >
          <Library className="w-3.5 h-3.5" />
          Full PYQ Bank &amp; Answers
        </Link>
      </div>
    </div>
  );
}
