"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Box,
  Brain,
  ClipboardCheck,
  Clock,
  Layers,
  TrendingDown,
} from "lucide-react";
import { SUBJECTS, getSubjectById, getTopicById } from "@pg/shared/data/kb/subjects";
import { getVideosForTopic } from "@pg/shared/data/kb/videos";
import { useAppStore } from "@/lib/store";
import {
  getDueRevisionCount,
  getExamAttempts,
  getQuizScores,
  getSyllabusStats,
  getViewedTopicIds,
  getWeakSubjects,
  getWeakTopics,
  type ExamAttemptSummary,
  type QuizScore,
} from "@/lib/progress";
import { cn } from "@/lib/utils";

const fmtDate = (ms: number) =>
  new Date(ms).toLocaleDateString(undefined, { day: "numeric", month: "short" });

export default function Dashboard() {
  const router = useRouter();
  const { selectedTopic, setSelectedSubject, setSelectedTopic, setSelectedVideo } = useAppStore();

  const stats = useMemo(() => getSyllabusStats(), []);
  const [viewed, setViewed] = useState<Set<string>>(new Set());
  const [scores, setScores] = useState<Record<string, QuizScore>>({});
  const [attempts, setAttempts] = useState<ExamAttemptSummary[]>([]);
  const [due, setDue] = useState(0);

  useEffect(() => {
    setViewed(getViewedTopicIds());
    setScores(getQuizScores());
    setAttempts(getExamAttempts());
    setDue(getDueRevisionCount());
  }, []);

  const weakTopics = useMemo(() => getWeakTopics(scores), [scores]);
  const weakSubjects = useMemo(() => getWeakSubjects(attempts), [attempts]);

  const recommended = useMemo(() => {
    const fallback = SUBJECTS.flatMap((subject) =>
      subject.topics.map((topic) => ({ subject, topic }))
    );
    const unviewedHighYield = fallback.find((row) => row.topic.highYield && !viewed.has(row.topic.id));
    const unviewed = fallback.find((row) => !viewed.has(row.topic.id));
    return unviewedHighYield ?? unviewed ?? fallback[0];
  }, [viewed]);

  const openTopic = (topicId: string) => {
    const meta = getTopicById(topicId);
    if (!meta) return;
    const videos = getVideosForTopic(topicId);
    setSelectedSubject(meta.subject);
    setSelectedTopic(meta.topic);
    setSelectedVideo(videos[0] ?? null);
    router.push("/study");
  };

  const continueRow = selectedTopic ? getTopicById(selectedTopic.id) : null;

  const statsCards = [
    {
      label: "Syllabus topics",
      value: stats.topics,
      note: `${stats.subjects} subjects`,
      icon: BookOpen,
    },
    {
      label: "Topics opened",
      value: viewed.size,
      note: `${Math.round((viewed.size / stats.topics) * 100)}% of the KB`,
      icon: Clock,
    },
    {
      label: "Visual resources",
      value: `${stats.withVisual}/${stats.topics}`,
      note: `${stats.withVideo} have a lecture`,
      icon: Box,
    },
    {
      label: "Revision due",
      value: due,
      note: `${stats.withMcq} topics have questions`,
      icon: Brain,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-10">
      <header className="space-y-1">
        <h1 className="text-xl font-bold text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Your progress on this device. Nothing is synced to an account, and no
          content here is clinically reviewed.
        </p>
      </header>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {statsCards.map(({ label, value, note, icon: Icon }) => (
          <div key={label} className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                {label}
              </p>
              <Icon className="w-4 h-4 text-muted-foreground/70 shrink-0" />
            </div>
            <p className="mt-1 text-2xl font-bold font-mono text-foreground">{value}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">{note}</p>
          </div>
        ))}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Continue learning */}
        <section className="rounded-xl border border-border bg-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-foreground">Continue learning</h2>
            <BookOpen className="w-4 h-4 text-muted-foreground/70" />
          </div>
          {continueRow ? (
            <>
              <div>
                <p className="text-[11px] text-muted-foreground">{continueRow.subject.name}</p>
                <p className="text-sm font-semibold text-foreground">{continueRow.topic.title}</p>
              </div>
              <button
                onClick={() => openTopic(continueRow.topic.id)}
                className="inline-flex items-center gap-2 h-9 px-4 rounded-lg text-xs font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF]"
              >
                Resume topic <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <>
              <div>
                <p className="text-[11px] text-muted-foreground">{recommended.subject.name}</p>
                <p className="text-sm font-semibold text-foreground">{recommended.topic.title}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {recommended.topic.highYield
                    ? "High-yield topic you have not opened yet."
                    : "First topic you have not opened yet."}
                </p>
              </div>
              <button
                onClick={() => openTopic(recommended.topic.id)}
                className="inline-flex items-center gap-2 h-9 px-4 rounded-lg text-xs font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF]"
              >
                Start topic <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </section>

        {/* Revision due */}
        <section className="rounded-xl border border-border bg-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-foreground">Spaced revision</h2>
            <Brain className="w-4 h-4 text-muted-foreground/70" />
          </div>
          <p className="text-2xl font-bold font-mono text-foreground">
            {due}
            <span className="text-xs font-medium text-muted-foreground ml-1.5">cards due</span>
          </p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Cards come only from questions that exist in the bank. Ratings schedule
            the next review; scheduling is stored in this browser.
          </p>
          <Link
            href="/revision"
            className="inline-flex items-center gap-2 h-9 px-4 rounded-lg text-xs font-semibold border border-border hover:bg-muted"
          >
            Open revision <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </section>

        {/* Weak topics */}
        <section className="rounded-xl border border-border bg-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-foreground">Weak topics</h2>
            <TrendingDown className="w-4 h-4 text-muted-foreground/70" />
          </div>
          {weakTopics.length === 0 ? (
            <p className="text-xs text-muted-foreground leading-relaxed">
              No topic quiz below 60% yet. Topic quizzes are scored in the study
              workspace; taken tests appear in the panel beside this one.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {weakTopics.map((topic) => (
                <li key={topic.id}>
                  <button
                    onClick={() => openTopic(topic.id)}
                    className="w-full flex items-center justify-between gap-2 text-left rounded-lg hover:bg-muted px-2 py-1.5 -mx-2"
                  >
                    <span className="min-w-0">
                      <span className="block text-xs font-medium text-foreground truncate">
                        {topic.title}
                      </span>
                      <span className="block text-[11px] text-muted-foreground">
                        {topic.subjectName}
                      </span>
                    </span>
                    <span className="font-mono text-xs text-red-600 shrink-0">{topic.pct}%</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {weakSubjects.length > 0 && (
            <p className="text-[11px] text-muted-foreground border-t border-border pt-2">
              Mock-test weak subjects:{" "}
              {weakSubjects.map((s) => `${getSubjectById(s.id)?.name ?? s.id} ${s.pct}%`).join(", ")}
            </p>
          )}
        </section>

        {/* Recent tests */}
        <section className="rounded-xl border border-border bg-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-foreground">Recent mock tests</h2>
            <ClipboardCheck className="w-4 h-4 text-muted-foreground/70" />
          </div>
          {attempts.length === 0 ? (
            <p className="text-xs text-muted-foreground leading-relaxed">
              No test attempts yet. A timed test with negative marking can be
              started from the Mock Test tab.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {attempts.slice(0, 3).map((attempt) => (
                <li key={attempt.id} className="flex items-center justify-between gap-2 py-1">
                  <span className="min-w-0">
                    <span className="block text-xs font-medium text-foreground truncate">
                      {attempt.label}
                    </span>
                    <span className="block text-[11px] text-muted-foreground">
                      {fmtDate(attempt.at)} · {attempt.count} questions
                    </span>
                  </span>
                  <span className="font-mono text-xs font-semibold text-foreground shrink-0">
                    {attempt.score}/{attempt.max}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Link
            href="/exam"
            className="inline-flex items-center gap-2 h-9 px-4 rounded-lg text-xs font-semibold border border-border hover:bg-muted"
          >
            {attempts.length === 0 ? "Start a mock test" : "Take another test"}
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </section>
      </div>

      {/* Subject coverage */}
      <section className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="flex items-center justify-between gap-3 p-4 border-b border-border">
          <div>
            <h2 className="text-sm font-bold text-foreground">Subject progress</h2>
            <p className="text-[11px] text-muted-foreground">
              Opened topics and available resources. Availability is not completion.
            </p>
          </div>
          <BarChart3 className="w-4 h-4 text-muted-foreground/70" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[560px]">
            <thead className="bg-muted/60 text-muted-foreground">
              <tr>
                <th className="px-4 py-2 font-medium">Subject</th>
                <th className="px-3 py-2 font-medium text-right">Topics</th>
                <th className="px-3 py-2 font-medium text-right">Opened</th>
                <th className="px-3 py-2 font-medium text-right">Visual</th>
                <th className="px-3 py-2 font-medium text-right">Lecture</th>
                <th className="px-3 py-2 font-medium text-right">MCQ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {stats.bySubject.map((subject) => {
                const opened = SUBJECTS.find((s) => s.id === subject.id)?.topics.filter((t) =>
                  viewed.has(t.id)
                ).length ?? 0;
                return (
                  <tr
                    key={subject.id}
                    className="hover:bg-muted/40 cursor-pointer"
                    onClick={() => {
                      const first = SUBJECTS.find((s) => s.id === subject.id)?.topics[0];
                      if (first) openTopic(first.id);
                    }}
                  >
                    <td className="px-4 py-2 font-medium text-foreground">{subject.name}</td>
                    <td className="px-3 py-2 text-right font-mono text-muted-foreground">
                      {subject.topics}
                    </td>
                    <td className="px-3 py-2 text-right font-mono">
                      <span className={cn(opened > 0 ? "text-foreground" : "text-muted-foreground")}>
                        {opened}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-muted-foreground">
                      {subject.visual}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-muted-foreground">
                      {subject.video}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-muted-foreground">
                      {subject.mcq}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <p className="text-[11px] leading-relaxed text-muted-foreground flex items-start gap-2">
        <Layers className="w-3.5 h-3.5 mt-0.5 shrink-0" />
        Coverage counts resources that exist, not verified learning. 0 topics have
        curated notes with clinical review; the visual library reports a separate
        planning inventory and is not a measure of this progress.
      </p>
    </div>
  );
}
