"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Filter,
  ChevronDown,
  ChevronUp,
  Pin,
  Check,
  Play,
  Search,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";
import TopBar from "@/components/layout/TopBar";
import { SUBJECTS, getTopicById, getSubjectById } from "@pg/shared/data/kb/subjects";
import { getVideosForTopic } from "@pg/shared/data/kb/videos";
import { PYQ_BANK, type ExamType } from "@pg/shared/data/kb/pyqs";
import {
  categoryMeta,
  examYearLabel,
  isVerifiedPyq,
} from "@pg/shared/data/kb/pyqProvenance";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export default function PYQPage() {
  const router = useRouter();
  const {
    addImportantPoint,
    startMCQ,
    setSelectedSubject,
    setSelectedTopic,
    setSelectedVideo,
  } = useAppStore();

  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState<string>("all");
  const [examFilter, setExamFilter] = useState<ExamType | "all">("all");
  const [yearFilter, setYearFilter] = useState<string>("all");
  const [difficultyFilter, setDifficultyFilter] = useState<string>("all");
  const [showAllAnswers, setShowAllAnswers] = useState(true);
  // Per-question override of the default reveal state ("Show All Answers"/guess).
  const [revealOverrides, setRevealOverrides] = useState<Record<string, boolean>>({});
  const [pinnedIds, setPinnedIds] = useState<Set<string>>(new Set());
  const [userGuesses, setUserGuesses] = useState<Record<string, string>>({});

  useEffect(() => {
    router.prefetch("/study");
  }, [router]);

  // What may be called a previous-year question is decided by the data, not by
  // this page, so the counts below cannot drift from the badges.
  const verifiedCount = useMemo(() => PYQ_BANK.filter(isVerifiedPyq).length, []);

  const years = useMemo(
    () => Array.from(new Set(PYQ_BANK.map((q) => q.year))).sort((a, b) => b - a),
    []
  );

  const filtered = useMemo(() => {
    const qText = search.trim().toLowerCase();
    return PYQ_BANK.filter((q) => {
      if (subjectFilter !== "all" && q.subjectId !== subjectFilter) return false;
      if (examFilter !== "all" && q.exam !== examFilter) return false;
      if (yearFilter !== "all" && String(q.year) !== yearFilter) return false;
      if (difficultyFilter !== "all" && q.difficulty !== difficultyFilter)
        return false;
      if (qText) {
        const subj = getSubjectById(q.subjectId)?.name.toLowerCase() ?? "";
        const hit =
          q.question.toLowerCase().includes(qText) ||
          q.correctExplanation.toLowerCase().includes(qText) ||
          subj.includes(qText) ||
          q.options.some((o) => o.text.toLowerCase().includes(qText)) ||
          (q.tags ?? []).some((t) => t.toLowerCase().includes(qText));
        if (!hit) return false;
      }
      return true;
    });
  }, [search, subjectFilter, examFilter, yearFilter, difficultyFilter]);

  const toggleReveal = (id: string, isRevealed: boolean) =>
    setRevealOverrides((prev) => ({ ...prev, [id]: !isRevealed }));

  const hasActiveFilters =
    search.trim() !== "" ||
    subjectFilter !== "all" ||
    examFilter !== "all" ||
    yearFilter !== "all" ||
    difficultyFilter !== "all";

  const resetFilters = () => {
    setSearch("");
    setSubjectFilter("all");
    setExamFilter("all");
    setYearFilter("all");
    setDifficultyFilter("all");
  };

  return (
    <div className="flex flex-col h-full w-full overflow-hidden bg-[#F8FAFC] dark:bg-[#0B1120]">
      <TopBar />

      <main className="flex-1 overflow-y-auto p-3 sm:p-4 lg:p-8">
        <div className="max-w-5xl mx-auto space-y-4 sm:space-y-6 pb-10">
          {/* Header, Search & Filters */}
          <div className="rounded-xl border border-border bg-card p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="text-base sm:text-lg font-bold text-foreground">
                  NEET PG / INI-CET Past Year Question Bank &amp; Answers
                </h1>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Showing{" "}
                  <span className="font-mono font-semibold text-foreground">
                    {filtered.length}
                  </span>{" "}
                  of {PYQ_BANK.length} PYQs across all 19 MBBS subjects — search, test yourself, or inspect distractor explanations.
                </p>
                <p className="text-[11px] text-amber-700 dark:text-amber-400 mt-1.5 leading-snug">
                  {verifiedCount === 0
                    ? "No question in this bank has a recorded source yet, so none is labelled a confirmed previous-year question. Each card says what it actually is."
                    : `${verifiedCount} of ${PYQ_BANK.length} questions are verified against a recorded source. The rest are marked with what they actually are.`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Link
                href="/pyq/trends"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-border bg-background hover:bg-muted transition-colors"
              >
                <TrendingUp className="w-3.5 h-3.5" />
                Trends &amp; High-Yield
              </Link>
              <button
                onClick={() => {
                  setShowAllAnswers((v) => !v);
                  setRevealOverrides({});
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-border bg-background hover:bg-muted transition-colors shrink-0"
              >
                {showAllAnswers ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5" />
                    Hide Answers (Self-Test)
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" />
                    Show All Answers
                  </>
                )}
              </button>
              </div>
            </div>

            {/* Search + Dropdown Filters */}
            <div className="space-y-2.5">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search PYQs by keyword, clinical sign, drug, organism, or answer…"
                  className="w-full h-10 pl-9 pr-3 rounded-lg border border-border bg-background text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap items-center gap-2">
                <div className="hidden lg:flex items-center gap-1 text-xs text-muted-foreground mr-1">
                  <Filter className="w-3.5 h-3.5" />
                  Filters:
                </div>
                <select
                  value={subjectFilter}
                  onChange={(e) => setSubjectFilter(e.target.value)}
                  className="h-10 sm:h-9 w-full lg:w-auto rounded-lg border border-border bg-background px-3 text-base sm:text-xs"
                >
                  <option value="all">All 19 Subjects</option>
                  {SUBJECTS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>

                <select
                  value={examFilter}
                  onChange={(e) =>
                    setExamFilter(e.target.value as ExamType | "all")
                  }
                  className="h-10 sm:h-9 w-full lg:w-auto rounded-lg border border-border bg-background px-3 text-base sm:text-xs"
                >
                  <option value="all">All Exams</option>
                  <option value="NEET PG">NEET PG</option>
                  <option value="INI-CET">INI-CET</option>
                </select>

                <select
                  value={yearFilter}
                  onChange={(e) => setYearFilter(e.target.value)}
                  className="h-10 sm:h-9 w-full lg:w-auto rounded-lg border border-border bg-background px-3 text-base sm:text-xs font-mono"
                >
                  <option value="all">All Years</option>
                  {years.map((y) => (
                    <option key={y} value={String(y)}>
                      {y}
                    </option>
                  ))}
                </select>

                <select
                  value={difficultyFilter}
                  onChange={(e) => setDifficultyFilter(e.target.value)}
                  className="h-10 sm:h-9 w-full lg:w-auto rounded-lg border border-border bg-background px-3 text-base sm:text-xs"
                >
                  <option value="all">All Difficulties</option>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="h-10 sm:h-9 px-3 rounded-lg border border-border bg-muted/60 hover:bg-muted text-xs font-medium text-foreground transition-colors"
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Question List */}
          <div className="space-y-3">
            {filtered.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                No PYQs match your search or filters.
              </div>
            ) : (
              filtered.map((q, idx) => {
                const guessed = userGuesses[q.id];
                const isRevealed =
                  revealOverrides[q.id] ?? (showAllAnswers || Boolean(guessed));
                const meta = getTopicById(q.topicId);
                const subj = getSubjectById(q.subjectId);
                const isPinned = pinnedIds.has(q.id);
                const badge = categoryMeta(q.provenance);
                const verified = isVerifiedPyq(q);

                return (
                  <div
                    key={q.id}
                    className="rounded-xl border border-border bg-card overflow-hidden"
                  >
                    <div className="p-4 sm:p-5 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1.5 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-[11px] font-semibold text-muted-foreground">
                              #{idx + 1}
                            </span>
                            <span
                              className={cn(
                                "font-mono text-[11px] px-2 py-0.5 rounded border",
                                verified
                                  ? "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]"
                                  : "bg-muted/60 text-muted-foreground border-border"
                              )}
                              title={
                                verified
                                  ? "Exam and year verified against a recorded source"
                                  : "Exam and year supplied by a curator; not verified"
                              }
                            >
                              {examYearLabel(q)}
                            </span>
                            <span
                              className={cn(
                                "text-[10.5px] font-semibold px-2 py-0.5 rounded border",
                                badge.className
                              )}
                              title={badge.description}
                            >
                              {badge.short}
                            </span>
                            <span className="text-xs font-medium text-muted-foreground">
                              {subj?.name ?? q.subjectId}
                              {meta ? ` · ${meta.topic.title}` : ""}
                            </span>
                          </div>
                          <p className="text-sm font-semibold text-foreground leading-relaxed">
                            {q.question}
                          </p>
                        </div>

                        <button
                          onClick={() => toggleReveal(q.id, isRevealed)}
                          className="p-1.5 rounded-lg border border-border hover:bg-muted text-muted-foreground shrink-0"
                          title={isRevealed ? "Collapse" : "Show Answer"}
                        >
                          {isRevealed ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>
                      </div>

                      {/* Interactive Options (clickable in Self-Test mode!) */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt) => {
                          const isCorrect = opt.id === q.correctOptionId;
                          const isWrongGuess =
                            guessed === opt.id && !isCorrect;

                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                setUserGuesses((prev) => ({
                                  ...prev,
                                  [q.id]: opt.id,
                                }))
                              }
                              className={cn(
                                "rounded-lg border px-3 py-2 text-xs text-left flex items-center justify-between gap-2 transition-colors",
                                isRevealed && isCorrect
                                  ? "bg-[#ECFDF5] border-[#A7F3D0] text-[#059669] dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300 font-semibold"
                                  : isWrongGuess
                                    ? "bg-[#FEF2F2] border-[#FECACA] text-[#DC2626] dark:bg-red-950/40 dark:border-red-800 dark:text-red-300 font-semibold"
                                    : "bg-background border-border text-foreground/85 hover:bg-muted/50"
                              )}
                            >
                              <span>
                                <span className="font-mono font-bold mr-1.5">
                                  {opt.id}.
                                </span>
                                {opt.text}
                              </span>
                              {isRevealed && isCorrect && (
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#059669] shrink-0" />
                              )}
                              {isWrongGuess && (
                                <XCircle className="w-3.5 h-3.5 text-[#DC2626] shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {/* Answer & Distractor Explanations */}
                      {isRevealed && (
                        <div className="pt-2 space-y-2.5 border-t border-border">
                          <div className="rounded-lg bg-[#ECFDF5] dark:bg-emerald-950/30 border border-[#A7F3D0] dark:border-emerald-800 p-3.5 text-xs text-emerald-900 dark:text-emerald-200 leading-relaxed">
                            <span className="font-bold">
                              Answer ({q.correctOptionId}):{" "}
                            </span>
                            {q.correctExplanation}
                          </div>

                          {/* Distractor Breakdown */}
                          {Object.keys(q.distractorReasons).length > 0 && (
                            <div className="rounded-lg bg-muted/40 border border-border p-3 space-y-1">
                              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                Why Other Options Are Wrong
                              </p>
                              {Object.entries(q.distractorReasons).map(
                                ([optId, reason]) => (
                                  <p
                                    key={optId}
                                    className="text-xs text-muted-foreground leading-relaxed"
                                  >
                                    <span className="font-mono font-bold text-[#DC2626]">
                                      {optId}:
                                    </span>{" "}
                                    {reason}
                                  </p>
                                )
                              )}
                            </div>
                          )}

                          <div className="flex flex-wrap items-center justify-end gap-2">
                            <button
                              onClick={() => {
                                addImportantPoint({
                                  topicId: q.topicId,
                                  text: `[${examYearLabel(q)}] ${q.correctExplanation.slice(0, 150)}`,
                                });
                                setPinnedIds((prev) => new Set(prev).add(q.id));
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                            >
                              {isPinned ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  Pinned
                                </>
                              ) : (
                                <>
                                  <Pin className="w-3.5 h-3.5" />
                                  Pin to Important Points
                                </>
                              )}
                            </button>

                            <button
                              onClick={() => {
                                if (meta) {
                                  setSelectedSubject(meta.subject);
                                  setSelectedTopic(meta.topic);
                                  setSelectedVideo(
                                    getVideosForTopic(meta.topic.id)[0] ?? null
                                  );
                                }
                                startMCQ(q.topicId);
                                router.push("/study");
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF]"
                            >
                              <Play className="w-3.5 h-3.5" />
                              Practice Topic Quiz
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
