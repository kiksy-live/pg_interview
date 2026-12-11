"use client";

// ============================================================
// AI Live Tutor — setup screen
//
// Choose a real syllabus topic from the 19 MBBS subjects, the teaching
// language, the teaching style and the voice, then start a live lesson.
// Recent lessons and their saved notes are listed underneath.
// ============================================================

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  Clock,
  GraduationCap,
  Languages,
  Mic,
  NotebookPen,
  Play,
  Search,
  PenTool,
  Sparkles,
  Trash2,
} from "lucide-react";
import { SUBJECTS } from "@pg/shared/data/kb/subjects";
import { LANGUAGES, TEACHING_STYLES, type TeachingStyle, type TutorLanguage } from "@/lib/tutor/types";
import {
  deleteSession,
  listSessions,
  randomId,
  resumableSession,
  type TutorSession,
} from "@/lib/tutor/sessions";
import { asrSupported, ttsSupported, voicesFor, type VoiceOption } from "@/lib/tutor/voice";
import { cn } from "@/lib/utils";

export default function TutorLandingPage() {
  const router = useRouter();
  const [subjectId, setSubjectId] = useState(SUBJECTS[0]?.id ?? "");
  const [topicId, setTopicId] = useState(SUBJECTS[0]?.topics[0]?.id ?? "");
  const [query, setQuery] = useState("");
  const [language, setLanguage] = useState<TutorLanguage>("en");
  const [style, setStyle] = useState<TeachingStyle>("concept");
  const [voiceName, setVoiceName] = useState("");
  const [voices, setVoices] = useState<VoiceOption[]>([]);
  const [sessions, setSessions] = useState<TutorSession[]>([]);
  const [resume, setResume] = useState<TutorSession | null>(null);
  const [showWhere, setShowWhere] = useState(false);

  useEffect(() => {
    setSessions(listSessions());
    setResume(resumableSession());
  }, []);

  useEffect(() => {
    if (!ttsSupported()) return;
    const refresh = () => {
      const list = voicesFor(language);
      setVoices(list);
      setVoiceName((current) => (list.some((v) => v.name === current) ? current : list[0]?.name ?? ""));
    };
    refresh();
    const synth = window.speechSynthesis;
    synth.onvoiceschanged = refresh;
    return () => {
      synth.onvoiceschanged = null;
    };
  }, [language]);

  const subject = useMemo(() => SUBJECTS.find((s) => s.id === subjectId) ?? SUBJECTS[0], [subjectId]);
  const topics = useMemo(() => {
    const q = query.trim().toLowerCase();
    const inSubject = subject?.topics ?? [];
    const withHits = q
      ? inSubject.filter((t) => t.title.toLowerCase().includes(q))
      : inSubject;
    return withHits;
  }, [subject, query]);

  const globalHits = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return SUBJECTS.flatMap((s) =>
      s.topics
        .filter((t) => t.title.toLowerCase().includes(q) && s.id !== subject?.id)
        .map((t) => ({ subject: s, topic: t }))
    ).slice(0, 6);
  }, [query, subject?.id]);

  const topic = topics.find((t) => t.id === topicId) ?? topics[0] ?? null;
  // A diagram id is all the setup screen needs. Importing the full diagram
  // registry here would ship every labelled sketch to this first page.
  const hasDiagram = Boolean(topic?.threeDConfig?.diagramId);

  const startLesson = () => {
    if (!topic) return;
    const sessionId = randomId("tut");
    const params = new URLSearchParams({
      session: sessionId,
      topic: topic.id,
      lang: language,
      style,
      ...(voiceName ? { voice: voiceName } : {}),
    });
    router.push(`/tutor/lesson?${params.toString()}`);
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-6xl px-3 sm:px-6 py-5 sm:py-8 space-y-6">
        {/* Hero */}
        <header className="space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-[#1D4ED8] dark:bg-blue-950/50 dark:text-blue-300">
            <Sparkles className="w-3.5 h-3.5" />
            AI Live Tutor
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            A live medical classroom, topic by topic
          </h1>
          <p className="max-w-2xl text-[13px] sm:text-sm text-muted-foreground leading-relaxed">
            The tutor teaches aloud in English or Telugu while a whiteboard draws the
            lesson&apos;s labelled diagram, step by step. Speak or type to ask a doubt, jump
            between steps, or open full notes anytime. Everything taught comes from this
            platform&apos;s own syllabus, diagram registry and exam material.
          </p>
          {topic ? (
            <p className="flex flex-wrap gap-x-4 gap-y-1 text-[12px]">
              <Link
                href={`/tutor/classic?session=${encodeURIComponent(topic.id)}&topic=${encodeURIComponent(topic.id)}&lang=${language}&style=${style}`}
                className="font-semibold text-[#1D4ED8] underline"
              >
                Open classic classroom ({topic.title})
              </Link>
              <Link href="/tutor/live" className="text-muted-foreground underline hover:text-foreground">
                Demo lesson
              </Link>
              <Link href="/tutor/pen" className="text-muted-foreground underline hover:text-foreground">
                Pen test board
              </Link>
            </p>
          ) : null}
        </header>

        {resume && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-muted/40 p-3">
            <Clock className="w-4 h-4 text-[#1D4ED8]" />
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-semibold">Continue where you stopped</p>
              <p className="text-[11px] text-muted-foreground truncate">
                {resume.topicTitle} · step {resume.stepIndex + 1} of {resume.totalSteps} ·{" "}
                {resume.language === "te" ? "Telugu" : "English"}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                router.push(
                  `/tutor/lesson?session=${resume.id}&topic=${resume.topicId}&lang=${resume.language}&style=${resume.style}`
                )
              }
              className="inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-xs font-semibold text-white"
            >
              <Play className="w-3.5 h-3.5" /> Resume lesson
            </button>
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          {/* Setup */}
          <section className="space-y-4">
            {/* 1. Subject */}
            <div className="rounded-xl border border-border bg-card p-3 sm:p-4">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  1 · Subject
                </h2>
                <span className="text-[11px] text-muted-foreground">{SUBJECTS.length} MBBS subjects</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SUBJECTS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSubjectId(s.id);
                      setTopicId(s.topics[0]?.id ?? "");
                    }}
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                      s.id === subjectId
                        ? "border-[#1D4ED8] bg-[#1D4ED8] text-white"
                        : "border-border hover:bg-muted"
                    )}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Topic */}
            <div className="rounded-xl border border-border bg-card p-3 sm:p-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  2 · Topic
                </h2>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2 top-1/2 w-3.5 h-3.5 -translate-y-1/2 text-muted-foreground" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search all topics"
                    className="w-40 sm:w-56 rounded-md border border-border bg-background py-1 pl-7 pr-2 text-[12px] focus:outline-none focus:ring-1 focus:ring-[#1D4ED8]"
                    aria-label="Search topics"
                  />
                </div>
              </div>
              <div className="max-h-64 overflow-y-auto rounded-lg border border-border/60 divide-y divide-border/60">
                {topics.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTopicId(t.id)}
                    className={cn(
                      "flex w-full items-center gap-2 px-2.5 py-2 text-left text-[12px] transition-colors",
                      t.id === topic?.id ? "bg-blue-50 dark:bg-blue-950/40 font-semibold" : "hover:bg-muted/60"
                    )}
                    aria-pressed={t.id === topic?.id}
                  >
                    <span className="flex-1 min-w-0 truncate">{t.title}</span>
                    {t.highYield && (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-800">
                        HY
                      </span>
                    )}
                    {t.threeDConfig?.diagramId && <PenTool className="w-3.5 h-3.5 text-[#1D4ED8]" />}
                  </button>
                ))}
                {topics.length === 0 && (
                  <p className="px-3 py-3 text-[12px] text-muted-foreground">No topic in this subject matches.</p>
                )}
              </div>

              {globalHits.length > 0 && (
                <div className="mt-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    In other subjects
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {globalHits.map(({ subject: s, topic: t }) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setSubjectId(s.id);
                          setTopicId(t.id);
                        }}
                        className="rounded-md border border-border px-2 py-1 text-[11px] hover:bg-muted"
                      >
                        {t.title} · {s.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {topic && (
                <p className="mt-2 text-[11px] leading-snug text-muted-foreground">
                  {hasDiagram
                    ? `Drawing: ${topic.threeDConfig?.title ?? "a labelled diagram for this topic"}`
                    : topic.threeDConfig
                      ? "No licensed diagram is mapped to this topic; the board shows its recorded stages and structures as text."
                      : "This topic has no diagram or stage content recorded; the lesson covers its summary only."}
                </p>
              )}
            </div>

            {/* 3. Language + style */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-border bg-card p-3 sm:p-4">
                <h2 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  3 · Teaching language
                </h2>
                <div className="flex gap-1.5">
                  {LANGUAGES.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => setLanguage(l.id)}
                      className={cn(
                        "flex-1 rounded-lg border px-2 py-2 text-[12px] font-semibold",
                        l.id === language
                          ? "border-[#1D4ED8] bg-[#1D4ED8] text-white"
                          : "border-border hover:bg-muted"
                      )}
                    >
                      {l.native}
                      <span className="block text-[9px] font-normal opacity-70">{l.label}</span>
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-[10px] leading-snug text-muted-foreground">
                  {language === "te"
                    ? "Telugu narration is produced by the backend language model with medical terms kept in English. If that model is not configured, the lesson runs in English rather than reading English text with a Telugu voice."
                    : "Natural spoken English; technical terms stay in English."}
                </p>
              </div>

              <div className="rounded-xl border border-border bg-card p-3 sm:p-4">
                <h2 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  4 · Teaching style
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {TEACHING_STYLES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setStyle(s.id)}
                      title={s.hint}
                      className={cn(
                        "rounded-full border px-2.5 py-1 text-[11px]",
                        s.id === style ? "border-[#1D4ED8] bg-blue-50 font-semibold dark:bg-blue-950/40" : "border-border hover:bg-muted"
                      )}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 5. Voice + start */}
            <div className="rounded-xl border border-border bg-card p-3 sm:p-4">
              <h2 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                5 · Voice and start
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={voiceName}
                  onChange={(e) => setVoiceName(e.target.value)}
                  className="rounded-lg border border-border bg-background px-2 py-1.5 text-[12px] max-w-full"
                  aria-label="Tutor voice"
                >
                  <option value="">Default voice</option>
                  {voices.map((v) => (
                    <option key={v.name} value={v.name}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={startLesson}
                  disabled={!topic}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#1e40af] disabled:opacity-50"
                >
                  <Play className="w-4 h-4" /> Start live lesson
                </button>
                <button
                  type="button"
                  onClick={() => setShowWhere((v) => !v)}
                  className="text-[11px] font-semibold text-[#1D4ED8] underline dark:text-blue-300"
                >
                  What works in this browser?
                </button>
              </div>
              {voices.length === 0 && (
                <p className="mt-2 text-[10px] text-amber-700 dark:text-amber-300">
                  No {language === "te" ? "Telugu" : "English"} speech voice is installed here. Install one in your
                  OS speech settings, or the browser will fall back to another voice.
                </p>
              )}
              {showWhere && (
                <ul className="mt-3 space-y-1 text-[11px] text-muted-foreground">
                  <li>• Narration: {ttsSupported() ? "browser speech synthesis (installed neural voices)" : "unavailable in this browser"}</li>
                  <li>• Microphone: {asrSupported() ? "browser streaming speech recognition" : "unavailable — type questions instead"}</li>
                  <li>• Raw audio is never uploaded or stored by this app; only the recognised text is saved.</li>
                  <li>• Telugu narration needs the backend model key; without it the lesson stays in English.</li>
                </ul>
              )}
            </div>
          </section>

          {/* History */}
          <aside className="space-y-4">
            <div className="rounded-xl border border-border bg-card p-3">
              <h2 className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                <GraduationCap className="w-3.5 h-3.5" /> Recent lessons
              </h2>
              {sessions.length === 0 ? (
                <p className="text-[11px] text-muted-foreground">
                  No lessons yet. Start one and it will appear here with its notes.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {sessions.slice(0, 8).map((s) => (
                    <li key={s.id} className="rounded-lg border border-border/70 p-2">
                      <div className="flex items-start gap-1.5">
                        <Link
                          href={`/tutor/lesson?session=${s.id}&topic=${s.topicId}&lang=${s.language}&style=${s.style}`}
                          className="min-w-0 flex-1"
                        >
                          <p className="truncate text-[12px] font-semibold">{s.topicTitle}</p>
                          <p className="text-[10px] text-muted-foreground">
                            {s.subjectName} · step {s.stepIndex + 1}/{s.totalSteps} ·{" "}
                            {s.status === "completed" ? "finished" : "in progress"}
                          </p>
                          <p className="text-[10px] text-muted-foreground">
                            {new Date(s.updatedAt).toLocaleDateString()} · {s.notes.blocks.length} note
                            {s.notes.blocks.length === 1 ? "" : "s"}
                          </p>
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            deleteSession(s.id);
                            setSessions(listSessions());
                            setResume(resumableSession());
                          }}
                          className="p-1 rounded hover:bg-muted text-muted-foreground"
                          aria-label={`Delete saved lesson ${s.topicTitle}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-xl border border-border bg-card p-3">
              <h2 className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                <NotebookPen className="w-3.5 h-3.5" /> Saved notes
              </h2>
              {sessions.filter((s) => s.notes.blocks.length > 0).length === 0 ? (
                <p className="text-[11px] text-muted-foreground">
                  Notes are generated as each lesson runs and saved with the session.
                </p>
              ) : (
                <ul className="space-y-1">
                  {sessions
                    .filter((s) => s.notes.blocks.length > 0)
                    .slice(0, 6)
                    .map((s) => (
                      <li key={`notes-${s.id}`}>
                        <Link
                          href={`/tutor/lesson?session=${s.id}&topic=${s.topicId}&lang=${s.language}&style=${s.style}`}
                          className="flex items-center gap-1.5 rounded-md px-1.5 py-1 text-[11px] hover:bg-muted"
                        >
                          <NotebookPen className="w-3 h-3 shrink-0 text-[#1D4ED8]" />
                          <span className="min-w-0 flex-1 truncate">{s.topicTitle}</span>
                          <span className="shrink-0 text-muted-foreground">{s.notes.blocks.length}</span>
                        </Link>
                      </li>
                    ))}
                </ul>
              )}
            </div>

            <div className="rounded-xl border border-border bg-card p-3 space-y-2">
              <h2 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                <BookOpenCheck className="w-3.5 h-3.5" /> How this tutor teaches
              </h2>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Each teaching step is one sentence of speech plus one board action set, drawn from the
                same knowledge-base record — so the board cannot describe something different from
                what is being said.
              </p>
              <ul className="space-y-1 text-[11px] text-muted-foreground">
                <li className="flex items-start gap-1.5">
                  <Languages className="mt-0.5 w-3 h-3 shrink-0" /> Switch language or style mid-lesson.
                </li>
                <li className="flex items-start gap-1.5">
                  <Mic className="mt-0.5 w-3 h-3 shrink-0" /> Interrupt while it speaks; the current
                  sentence stops.
                </li>
                <li className="flex items-start gap-1.5">
                  <ArrowRight className="mt-0.5 w-3 h-3 shrink-0" /> &ldquo;Continue where I stopped&rdquo; restores
                  the step, board and transcript.
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
