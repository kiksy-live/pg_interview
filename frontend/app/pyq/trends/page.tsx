"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, TrendingUp } from "lucide-react";
import TopBar from "@/components/layout/TopBar";
import {
  buildTrendReport,
  TREND_RULES,
  type TopicTrend,
  type TrendReport,
} from "@pg/shared/data/kb/pyqTrends";
import { cn } from "@/lib/utils";

const BANK_REPORT = buildTrendReport();

export default function PyqTrendsPage() {
  // The bundled bank renders immediately; the API report replaces it when the
  // server can be reached, so evidence states come from the same store as
  // /api/pyq instead of a second computation of the bank.
  const [report, setReport] = useState<TrendReport>(BANK_REPORT);
  // Honest before the API answers: this render did come from the bundled bank.
  const [source, setSource] = useState<"database" | "bank">("bank");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/pyq/trends")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: (TrendReport & { source?: string }) | null) => {
        if (cancelled || !data || !Array.isArray(data.topics)) return;
        setReport(data);
        setSource(data.source === "database" ? "database" : "bank");
      })
      .catch(() => {
        // Keep the bundled report; it states the same evidence rules.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const evidenced = report.topics.filter((topic) => topic.eligibleQuestions > 0);
  const topicsWithQuestions = report.topics.filter((topic) => topic.bankQuestions > 0);
  const repeated = evidenced.filter(
    (topic) => topic.years.length >= TREND_RULES.repeatedYears
  );
  // Grouped here rather than serialized twice by the report.
  const bySubject = new Map<string, TopicTrend[]>();
  for (const topic of evidenced) {
    const list = bySubject.get(topic.subjectId);
    if (list) list.push(topic);
    else bySubject.set(topic.subjectId, [topic]);
  }
  const evidencedSubjects = [...bySubject.values()].map((topics) => ({
    subjectId: topics[0].subjectId,
    subjectName: topics[0].subjectName,
    topics,
    eligibleQuestions: topics.reduce((total, t) => total + t.eligibleQuestions, 0),
    topicCount: report.topics.filter((t) => t.subjectId === topics[0].subjectId)
      .length,
  }));

  return (
    <div className="flex flex-col h-full w-full overflow-hidden bg-[#F8FAFC] dark:bg-[#0B1120]">
      <TopBar />

      <main className="flex-1 overflow-y-auto p-3 sm:p-4 lg:p-8">
        <div className="max-w-4xl mx-auto space-y-4 sm:space-y-6 pb-10">
          <Link
            href="/pyq"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to the question bank
          </Link>

          {/* Evidence state first: what can this bank actually support? */}
          <section className="rounded-xl border border-border bg-card p-4 sm:p-5 space-y-4">
            <div className="flex items-start gap-2">
              <TrendingUp className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
              <div>
                <h1 className="text-base sm:text-lg font-bold text-foreground">
                  Repeated-question trends &amp; high-yield ranking
                </h1>
                <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                  Counted only from verified previous-year questions with a recorded
                  source, grouped by recorded topic.
                  {source === "database"
                    ? " Read from the database."
                    : " Read from the bundled bank."}
                </p>
              </div>
            </div>

            <p className="text-sm font-semibold text-foreground leading-relaxed">
              {report.headline}
            </p>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
              <Stat label="Questions in bank" value={report.bankQuestions} />
              <Stat
                label="Usable as evidence"
                value={report.eligibleQuestions}
                tone={report.eligibleQuestions === 0 ? "warn" : "ok"}
              />
              <Stat label="Topics with evidence" value={evidenced.length} />
              <Stat label="Repeated topics" value={repeated.length} />
            </div>

            {report.insufficientEvidence ? (
              <div className="rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800 p-3.5 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                <p className="font-semibold">Nothing can be ranked yet</p>
                <p className="mt-1">
                  {report.excluded.noSource} of {report.bankQuestions} questions have no
                  recorded source, so no year, frequency or priority can be established
                  without inventing evidence.{" "}
                  <Link href="/pyq" className="underline font-semibold">
                    Each question still states what it is.
                  </Link>
                </p>
              </div>
            ) : (
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                {evidenced.length} of {report.topics.length} syllabus topics have
                evidence. A topic is called repeated at{" "}
                {TREND_RULES.repeatedYears}+ distinct examination years;{" "}
                {TREND_RULES.veryHighYears}+ is the top tier.
              </p>
            )}
          </section>

          {/* High-yield ranking */}
          <section className="rounded-xl border border-border bg-card p-4 sm:p-5 space-y-3">
            <h2 className="text-sm font-bold text-foreground">High-yield ranking</h2>

            {report.highYield.ranked.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                No topic qualifies. A priority tier requires verified questions from at
                least {TREND_RULES.repeatedYears} different examination years.
              </div>
            ) : (
              <ol className="space-y-2">
                {report.highYield.ranked.map((entry) => (
                  <li
                    key={entry.topicId}
                    className="rounded-lg border border-border p-3 space-y-1"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] px-1.5 py-0.5 rounded border border-border bg-muted/60 text-muted-foreground">
                        P{entry.priority}
                      </span>
                      <span className="text-xs font-semibold text-foreground">
                        {entry.topicTitle}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {entry.subjectName}
                      </span>
                    </div>
                    <ul className="list-disc pl-4 text-[11px] text-muted-foreground space-y-0.5">
                      {entry.reasons.map((reason) => (
                        <li key={reason}>{reason}</li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            )}

            {report.highYield.ranked.length > 0 && (
              <p className="text-[11px] text-amber-700 dark:text-amber-400">
                {report.highYield.caveat}
              </p>
            )}
          </section>

          {/* Coverage: only topics that hold evidence are listed. */}
          <section className="rounded-xl border border-border bg-card p-4 sm:p-5 space-y-3">
            <div>
              <h2 className="text-sm font-bold text-foreground">Topics with evidence</h2>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {evidenced.length} of {report.topics.length} syllabus topics have a
                verified recorded source. The{" "}
                {topicsWithQuestions.length - evidenced.length} topic
                {topicsWithQuestions.length - evidenced.length === 1 ? "" : "s"} holding
                only unverified questions are not listed, because they support no trend.
              </p>
            </div>

            {evidenced.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                No topic can show a trend until a question from a traceable paper is
                recorded for it.
              </div>
            ) : (
              <div className="space-y-2">
                {evidencedSubjects.map((subject) => (
                  <div
                    key={subject.subjectId}
                    className="rounded-lg border border-border overflow-hidden"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-muted/40 px-3 py-2">
                      <span className="text-xs font-semibold text-foreground">
                        {subject.subjectName}
                      </span>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {subject.eligibleQuestions} verified ·{" "}
                        {subject.topics.length}/{subject.topicCount} topics
                      </span>
                    </div>
                    <ul className="divide-y divide-border">
                      {subject.topics.map((topic) => {
                          const isRepeated =
                            topic.years.length >= TREND_RULES.repeatedYears;
                          return (
                            <li
                              key={topic.topicId}
                              className="px-3 py-2 flex flex-wrap items-start justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <p className="text-[11.5px] font-medium text-foreground">
                                  {topic.topicTitle}
                                </p>
                                <p className="text-[11px] text-muted-foreground leading-relaxed">
                                  {topic.note}
                                </p>
                              </div>
                              <span
                                className={cn(
                                  "text-[10.5px] font-semibold px-2 py-0.5 rounded border shrink-0",
                                  isRepeated
                                    ? "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0] dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
                                    : "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A] dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800"
                                )}
                              >
                                {isRepeated ? "Repeated" : "Single year"}
                              </span>
                            </li>
                          );
                        })}
                    </ul>
                  </div>
                ))}
              </div>
            )}

            {report.unmappedTopicIds.length > 0 && (
              <p className="text-[11px] text-red-600 dark:text-red-400">
                Questions reference {report.unmappedTopicIds.length} topic id(s) the
                syllabus does not define: {report.unmappedTopicIds.join(", ")}. They are
                excluded from topic trends until mapped.
              </p>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

function Stat({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: number;
  tone?: "default" | "ok" | "warn";
}) {
  return (
    <div className="rounded-lg border border-border bg-background px-3 py-2">
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p
        className={cn(
          "font-mono text-lg font-bold",
          tone === "warn"
            ? "text-amber-600 dark:text-amber-400"
            : tone === "ok"
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-foreground"
        )}
      >
        {value}
      </p>
    </div>
  );
}
