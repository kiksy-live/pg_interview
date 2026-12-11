"use client";

// ============================================================
// Live classroom layout
//
// Desktop: outline | whiteboard | transcript+notes, with a control bar.
// Mobile: the whiteboard is the page; outline, transcript and notes live in
// tabs, and the control bar stays pinned above the app's bottom navigation.
// ============================================================

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  CircleStop,
  Download,
  Gauge,
  Languages,
  Mic,
  MicOff,
  NotebookPen,
  Pause,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  SquarePen,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import TeachingBoard from "./TeachingBoard";
import { useTutorSession } from "./useTutorSession";
import { SPOKEN_COMMANDS } from "@/lib/tutor/intents";
import { notesPrintableHtml, notesPlainText } from "@/lib/tutor/notes";
import { LANGUAGES, TEACHING_STYLES, type TeachingStyle, type TutorLanguage } from "@/lib/tutor/types";
import { cn } from "@/lib/utils";

interface Props {
  sessionId: string;
  topicId: string;
  language: TutorLanguage;
  style: TeachingStyle;
}

type MobileTab = "outline" | "transcript" | "notes";

const MODE_LABEL: Record<string, string> = {
  idle: "Ready",
  speaking: "Teaching",
  listening: "Listening",
  paused: "Paused",
  ended: "Finished",
};

export default function Classroom({ sessionId, topicId, language, style }: Props) {
  const tutor = useTutorSession({ sessionId, topicId, language, style });
  const {
    plan,
    session,
    stepIndex,
    mode,
    error,
    notice,
    interim,
    caption,
    events,
    language: currentLanguage,
    rate,
    muted,
    voiceOptions,
    voiceName,
    setVoiceName,
    start,
    pause,
    resume,
    end,
    next,
    previous,
    repeat,
    ask,
    askQuiz,
    revealQuizAnswer,
    changeLanguage,
    changeStyle,
    setRate,
    toggleMute,
    updatePersonalNotes,
    clearBoard,
    dismissError,
    quiz,
    quizAnswered,
    autoAdvance,
    setAutoAdvance,
    asrSupported,
  } = tutor;

  const [question, setQuestion] = useState("");
  const [mobileTab, setMobileTab] = useState<MobileTab>("transcript");
  const [editingNotes, setEditingNotes] = useState(false);
  // null means "live"; a number shows that step's finished board.
  const [reviewIndex, setReviewIndex] = useState<number | null>(null);
  const transcriptEnd = useRef<HTMLDivElement>(null);

  useEffect(() => {
    transcriptEnd.current?.scrollIntoView({ block: "end" });
  }, [session?.transcript.length, interim]);

  const step = plan?.steps[stepIndex] ?? null;
  const progress = plan && plan.steps.length > 0 ? ((stepIndex + 1) / plan.steps.length) * 100 : 0;
  const noTeluguVoice =
    currentLanguage === "te" && voiceOptions.length === 0 && Boolean(plan);
  const activeEvents = useMemo(
    () => events.filter((e) => e.sessionId === sessionId),
    [events, sessionId]
  );

  // Moving the lesson on always returns to the live board.
  useEffect(() => {
    setReviewIndex(null);
  }, [stepIndex]);

  const reviewStepId = reviewIndex !== null ? plan?.steps[reviewIndex]?.id : undefined;
  const boardEvents = useMemo(
    () => (reviewStepId ? activeEvents.filter((e) => e.stepId === reviewStepId) : activeEvents),
    [activeEvents, reviewStepId]
  );

  // Browser speech reports no audio length, so the step's speaking time is
  // estimated from its word count and the playback rate. The board uses it so
  // the writing finishes with the sentence.
  const speechMs = useMemo(() => {
    const text = caption?.text ?? step?.speech ?? "";
    const words = text.trim().split(/\s+/).filter(Boolean).length;
    return words > 0 ? Math.round((words / 2.6) * 1000 / Math.max(0.5, rate) + 500) : 0;
  }, [caption?.text, step?.speech, rate]);

  const exportPdf = () => {
    if (!session) return;
    const win = window.open("", "_blank", "noopener,noreferrer");
    if (!win) {
      setEditingNotes(false);
      return;
    }
    win.document.write(notesPrintableHtml(session));
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 300);
  };

  const copyNotes = async () => {
    if (!session) return;
    try {
      await navigator.clipboard.writeText(notesPlainText(session));
    } catch {
      /* clipboard blocked — the notes stay selectable */
    }
  };

  if (!plan) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-sm text-muted-foreground">
        Unknown topic. <Link href="/tutor" className="ml-2 font-semibold text-primary underline">Back to AI Live Tutor</Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full min-h-0 bg-background">
      {/* ── Header ── */}
      <header className="shrink-0 flex items-center gap-2 px-3 sm:px-4 h-12 border-b border-border bg-background/95">
        <Link
          href="/tutor"
          className="p-1.5 -ml-1 rounded-md hover:bg-muted text-muted-foreground"
          aria-label="Back to AI Live Tutor"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="min-w-0">
          <p className="text-sm font-semibold leading-tight truncate">{plan.topicTitle}</p>
          <p className="text-[11px] text-muted-foreground leading-tight truncate">
            {plan.subjectName} · {LANGUAGES.find((l) => l.id === currentLanguage)?.native} ·{" "}
            {TEACHING_STYLES.find((s) => s.id === plan.style)?.label}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[11px] font-semibold",
              mode === "speaking" && "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300",
              mode === "listening" && "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300",
              mode === "paused" && "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
              (mode === "idle" || mode === "ended") && "bg-muted text-muted-foreground"
            )}
          >
            <span
              className={cn(
                "w-1.5 h-1.5 rounded-full",
                mode === "speaking" && "bg-blue-600 animate-pulse",
                mode === "listening" && "bg-emerald-600 animate-pulse",
                mode === "paused" && "bg-amber-500",
                (mode === "idle" || mode === "ended") && "bg-muted-foreground"
              )}
            />
            {MODE_LABEL[mode]}
          </span>
          <button
            type="button"
            onClick={() => changeLanguage(currentLanguage === "te" ? "en" : "te")}
            className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] font-semibold hover:bg-muted"
            title="Switch teaching language"
          >
            <Languages className="w-3.5 h-3.5" />
            {currentLanguage === "te" ? "తెలుగు" : "EN"}
          </button>
        </div>
      </header>

      {(error || notice) && (
        <div className="shrink-0 px-3 sm:px-4 py-2 space-y-1.5">
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[12px] text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100">
              <span className="flex-1">{error.message}</span>
              <button type="button" onClick={dismissError} aria-label="Dismiss message">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          {notice && (
            <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2 text-[12px] text-muted-foreground">
              <Sparkles className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <span className="flex-1">{notice}</span>
              <button
                type="button"
                onClick={() => {
                  window.location.href = "/tutor";
                }}
                className="font-semibold underline shrink-0"
              >
                Change
              </button>
            </div>
          )}
          {noTeluguVoice && (
            <div className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-[11px] text-muted-foreground">
              No Telugu speech voice is installed in this browser, so Telugu text may be read with an
              English voice. Windows: Settings → Time &amp; language → Speech → Add voices → Telugu.
              The transcript and notes are still correct Telugu.
            </div>
          )}
        </div>
      )}

      {/* ── Body ── */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[248px_minmax(0,1fr)_336px]">
        {/* Left: outline */}
        <aside className="hidden lg:flex flex-col min-h-0 border-r border-border">
          <div className="px-3 py-2.5 border-b border-border">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Lesson outline
            </p>
            <div className="mt-2 h-1.5 rounded-full bg-muted overflow-hidden">
              <div className="h-full bg-[#1D4ED8] transition-all" style={{ width: `${progress}%` }} />
            </div>
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              Step {stepIndex + 1} of {plan.steps.length}
              {plan.highYield ? " · high-yield" : ""}
            </p>
          </div>
          <ol className="flex-1 overflow-y-auto py-1">
            {plan.steps.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => {
                    /* jump by re-teaching is handled through next/previous */
                  }}
                  className={cn(
                    "w-full text-left px-3 py-2 text-[12px] leading-snug border-l-2 transition-colors",
                    s.index === stepIndex
                      ? "border-[#1D4ED8] bg-blue-50/70 text-foreground dark:bg-blue-950/30 font-semibold"
                      : s.index < stepIndex
                        ? "border-transparent text-muted-foreground"
                        : "border-transparent text-muted-foreground/70"
                  )}
                  aria-current={s.index === stepIndex ? "step" : undefined}
                >
                  <span className="mr-1.5 text-[10px] font-mono opacity-60">{s.index + 1}</span>
                  {s.label}
                </button>
              </li>
            ))}
          </ol>
          <div className="border-t border-border p-3 space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Source
            </p>
            <p className="text-[11px] text-muted-foreground leading-snug">{step?.source.label}</p>
            {plan.diagramCaption && (
              <p className="text-[10px] text-muted-foreground/80 leading-snug">{plan.diagramCaption}</p>
            )}
            <label className="flex items-center gap-2 text-[11px] text-muted-foreground pt-1">
              <input
                type="checkbox"
                checked={autoAdvance}
                onChange={(e) => setAutoAdvance(e.target.checked)}
                className="accent-[#1D4ED8]"
              />
              Continue automatically
            </label>
          </div>
        </aside>

        {/* Center: whiteboard (+ mobile tabs) */}
        <main className="flex flex-col min-h-0 min-w-0">
          <div className="lg:hidden flex items-center gap-1 px-2 py-1.5 border-b border-border overflow-x-auto">
            {(["outline", "transcript", "notes"] as MobileTab[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setMobileTab(t)}
                className={cn(
                  "px-2.5 py-1 rounded-full text-[11px] font-semibold capitalize whitespace-nowrap",
                  mobileTab === t ? "bg-[#1D4ED8] text-white" : "bg-muted text-muted-foreground"
                )}
              >
                {t === "outline" ? `Outline ${stepIndex + 1}/${plan.steps.length}` : t}
              </button>
            ))}
          </div>

          {mobileTab === "outline" && (
            <div className="lg:hidden flex-1 overflow-y-auto p-3">
              <ol className="space-y-1">
                {plan.steps.map((s) => (
                  <li
                    key={s.id}
                    className={cn(
                      "rounded-md px-2.5 py-2 text-[12px]",
                      s.index === stepIndex ? "bg-blue-50 font-semibold dark:bg-blue-950/40" : "text-muted-foreground"
                    )}
                  >
                    {s.index + 1}. {s.label}
                  </li>
                ))}
              </ol>
              <p className="mt-3 text-[11px] text-muted-foreground">Source: {step?.source.label}</p>
            </div>
          )}

          {plan.steps.length > 1 && (
            <div className="shrink-0 flex items-center gap-1 px-2 py-1 border-b border-border bg-muted/30 overflow-x-auto">
              <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground pr-1">
                Board history
              </span>
              <button
                type="button"
                onClick={() => setReviewIndex(null)}
                className={cn(
                  "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                  reviewIndex === null ? "bg-[#1D4ED8] text-white" : "bg-background text-muted-foreground border border-border"
                )}
              >
                Live
              </button>
              {plan.steps.slice(0, stepIndex + 1).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setReviewIndex(s.index)}
                  title={s.label}
                  aria-label={`Show board of step ${s.index + 1}: ${s.label}`}
                  className={cn(
                    "shrink-0 rounded-full w-6 h-6 text-[11px] font-semibold",
                    reviewIndex === s.index
                      ? "bg-[#1D4ED8] text-white"
                      : "bg-background text-muted-foreground border border-border hover:bg-muted"
                  )}
                >
                  {s.index + 1}
                </button>
              ))}
            </div>
          )}

          <div className={cn("flex-1 min-h-0", mobileTab !== "outline" ? "flex" : "hidden lg:flex")}>
            <TeachingBoard
              events={boardEvents}
              activeStepId={step?.id}
              instant={reviewIndex !== null}
              stepDurationMs={speechMs}
              paused={mode === "paused"}
            >
              {reviewIndex === null && caption ? (
                <Caption text={caption.text} spoken={caption.spoken} />
              ) : null}
            </TeachingBoard>
          </div>

          {mobileTab === "transcript" && (
            <div className="lg:hidden h-[38%] min-h-[160px] border-t border-border overflow-y-auto p-3 space-y-2">
              <Transcript session={session} interim={interim} endRef={transcriptEnd} />
            </div>
          )}

          {mobileTab === "notes" && (
            <div className="lg:hidden h-[44%] min-h-[200px] border-t border-border overflow-y-auto p-3">
              <NotesView
                session={session}
                editing={editingNotes}
                setEditing={setEditingNotes}
                update={updatePersonalNotes}
                onExport={exportPdf}
                onCopy={copyNotes}
                quiz={quiz}
                quizAnswered={quizAnswered}
              />
            </div>
          )}
        </main>

        {/* Right: transcript, ask, notes */}
        <aside className="hidden lg:flex flex-col min-h-0 border-l border-border">
          <div className="px-3 py-2 border-b border-border flex items-center justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Live transcript
            </p>
            <span className="text-[10px] text-muted-foreground">
              {session?.transcript.length ?? 0} lines
            </span>
          </div>
          <div className="flex-1 overflow-y-auto px-3 py-2 space-y-2">
            <Transcript session={session} interim={interim} endRef={transcriptEnd} />
          </div>

          {quiz && (
            <div className="border-t border-border p-3 space-y-2 bg-emerald-50/60 dark:bg-emerald-950/20">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                Self-check
              </p>
              <p className="text-[12px] font-medium leading-snug">{quiz.question}</p>
              {quizAnswered ? (
                <p className="text-[12px] text-emerald-800 dark:text-emerald-200">{quiz.answer}</p>
              ) : (
                <button
                  type="button"
                  onClick={revealQuizAnswer}
                  className="text-[11px] font-semibold underline"
                >
                  Show the recorded answer
                </button>
              )}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const value = question;
              setQuestion("");
              void ask(value);
            }}
            className="border-t border-border p-2.5"
          >
            <div className="flex items-center gap-1.5">
              <input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={currentLanguage === "te" ? "ప్రశ్న అడగండి…" : "Ask a question…"}
                className="flex-1 min-w-0 rounded-md border border-border bg-background px-2.5 py-1.5 text-[13px] focus:outline-none focus:ring-1 focus:ring-[#1D4ED8]"
                aria-label="Ask the tutor a question"
              />
              <button
                type="submit"
                className="p-2 rounded-md bg-[#1D4ED8] text-white disabled:opacity-40"
                disabled={question.trim().length === 0}
                aria-label="Send question"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {["Explain again", "Give an example", "Draw it", "Test me"].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => void ask(c)}
                  className="rounded-full border border-border px-2 py-0.5 text-[10px] text-muted-foreground hover:bg-muted"
                >
                  {c}
                </button>
              ))}
            </div>
          </form>

          <div className="border-t border-border max-h-[38%] min-h-[150px] overflow-y-auto p-3">
            <div className="flex items-center justify-between mb-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Notes
              </p>
              <div className="flex items-center gap-1">
                <button type="button" onClick={copyNotes} className="p-1 rounded hover:bg-muted" aria-label="Copy notes">
                  <NotebookPen className="w-3.5 h-3.5 text-muted-foreground" />
                </button>
                <button type="button" onClick={exportPdf} className="p-1 rounded hover:bg-muted" aria-label="Export notes as PDF">
                  <Download className="w-3.5 h-3.5 text-muted-foreground" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditingNotes((v) => !v)}
                  className={cn("p-1 rounded hover:bg-muted", editingNotes && "bg-muted")}
                  aria-label="Edit personal notes"
                >
                  <SquarePen className="w-3.5 h-3.5 text-muted-foreground" />
                </button>
              </div>
            </div>
            <NotesView
              session={session}
              editing={editingNotes}
              setEditing={setEditingNotes}
              update={updatePersonalNotes}
              onExport={exportPdf}
              onCopy={copyNotes}
              quiz={quiz}
              quizAnswered={quizAnswered}
              compact
            />
          </div>
        </aside>
      </div>

      {/* ── Bottom control bar ── */}
      <div className="shrink-0 border-t border-border bg-background/95 backdrop-blur px-2 sm:px-4 py-2">
        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
          {mode === "idle" && stepIndex === 0 && (session?.transcript.length ?? 0) === 0 ? (
            <button
              type="button"
              onClick={start}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#1e40af]"
            >
              <Play className="w-4 h-4" /> Start teaching
            </button>
          ) : mode === "paused" || mode === "ended" ? (
            <button
              type="button"
              onClick={resume}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3 py-2 text-xs font-bold text-white"
            >
              <Play className="w-4 h-4" /> Resume
            </button>
          ) : (
            <button
              type="button"
              onClick={pause}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:bg-muted"
            >
              <Pause className="w-4 h-4" /> Pause
            </button>
          )}

          <button
            type="button"
            onClick={toggleMute}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold",
              muted ? "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300" : "border border-border hover:bg-muted"
            )}
            aria-pressed={muted}
            title={muted ? "Unmute narration" : "Mute narration"}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            <span className="hidden sm:inline">{muted ? "Muted" : "Voice"}</span>
          </button>

          <button
            type="button"
            onClick={previous}
            className="p-2 rounded-lg border border-border hover:bg-muted"
            aria-label="Previous step"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={repeat}
            className="p-2 rounded-lg border border-border hover:bg-muted"
            aria-label="Repeat this explanation"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={next}
            className="p-2 rounded-lg border border-border hover:bg-muted"
            aria-label="Next step"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1 rounded-lg border border-border px-1.5 py-1">
            <Gauge className="w-3.5 h-3.5 text-muted-foreground" />
            <select
              value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
              className="bg-transparent text-[11px] focus:outline-none"
              aria-label="Speaking speed"
            >
              <option value={0.75}>0.75x</option>
              <option value={1}>1x</option>
              <option value={1.25}>1.25x</option>
            </select>
          </div>

          <select
            value={voiceName}
            onChange={(e) => setVoiceName(e.target.value)}
            className="hidden md:block max-w-[170px] rounded-lg border border-border bg-background px-2 py-2 text-[11px]"
            aria-label="Tutor voice"
          >
            <option value="">Default voice</option>
            {voiceOptions.map((v) => (
              <option key={v.name} value={v.name}>
                {v.name}
              </option>
            ))}
          </select>

          <select
            value={plan.style}
            onChange={(e) => changeStyle(e.target.value as TeachingStyle)}
            className="hidden sm:block rounded-lg border border-border bg-background px-2 py-2 text-[11px]"
            aria-label="Teaching style"
          >
            {TEACHING_STYLES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={askQuiz}
            className="p-2 rounded-lg border border-border hover:bg-muted"
            aria-label="Ask me a question"
            title="Ask me a question"
          >
            <Sparkles className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={clearBoard}
            className="p-2 rounded-lg border border-border hover:bg-muted"
            aria-label="Clear whiteboard"
            title="Clear whiteboard"
          >
            <SquarePen className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={end}
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-red-50 px-2.5 py-2 text-xs font-semibold text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
          >
            <CircleStop className="w-4 h-4" /> End
          </button>
        </div>
        <div className="mt-1 flex items-center gap-1.5 text-[10px] text-muted-foreground">
          {asrSupported ? <Mic className="w-3 h-3 text-emerald-600" /> : <MicOff className="w-3 h-3 text-amber-600" />}
          <span className="truncate">
            {interim
              ? `“${interim}”`
              : asrSupported
                ? "Microphone is live — interrupt any time, or use the box on the right."
                : "Microphone streaming is unavailable in this browser; type your questions instead."}
          </span>
        </div>
      </div>

      {/* Spoken commands are advertised only when speech input is available. */}
      {asrSupported && (
        <details className="shrink-0 border-t border-border px-3 py-1.5 text-[11px] text-muted-foreground">
          <summary className="cursor-pointer select-none">Spoken commands</summary>
          <p className="mt-1 leading-relaxed">{SPOKEN_COMMANDS.join(" · ")}</p>
        </details>
      )}
    </div>
  );
}

// Live captions: the sentence being spoken, with the current word highlighted.
function Caption({ text, spoken }: { text: string; spoken: number }) {
  let offset = 0;
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-1 flex justify-end px-4">
      <p className="max-w-[70%] line-clamp-2 text-right text-[12px] leading-snug text-zinc-600 dark:text-zinc-400">
        <span className="sr-only">Caption: </span>
        {text.split(/(\s+)/).map((token, i) => {
          const start = offset;
          offset += token.length;
          if (token.trim().length === 0) return token;
          const current = start <= spoken && spoken < start + token.length;
          return (
            <span
              key={`${i}-${token}`}
              className={cn(
                "rounded-sm transition-colors",
                current ? "bg-amber-200/80 px-0.5 font-semibold text-zinc-900" : ""
              )}
            >
              {token}
            </span>
          );
        })}
      </p>
    </div>
  );
}

function Transcript({
  session,
  interim,
  endRef,
}: {
  session: ReturnType<typeof useTutorSession>["session"];
  interim: string;
  endRef: React.RefObject<HTMLDivElement | null>;
}) {
  if (!session || session.transcript.length === 0) {
    return (
      <p className="text-[12px] text-muted-foreground">
        The lesson transcript appears here as the tutor teaches. Nothing is recorded from your
        microphone — only the recognised text.
      </p>
    );
  }
  return (
    <>
      {session.transcript.map((line) => (
        <div
          key={line.id}
          className={cn(
            "rounded-lg px-2.5 py-1.5 text-[12px] leading-snug",
            line.role === "tutor"
              ? "bg-muted/60 text-foreground"
              : line.role === "student"
                ? "bg-blue-50 text-blue-900 dark:bg-blue-950/40 dark:text-blue-100"
                : "text-muted-foreground"
          )}
        >
          <span className="block text-[9px] font-bold uppercase tracking-wider opacity-60">
            {line.role === "tutor" ? "Tutor" : line.role === "student" ? "You" : "System"}
          </span>
          {line.text}
        </div>
      ))}
      {interim && (
        <div className="rounded-lg border border-dashed border-border px-2.5 py-1.5 text-[12px] italic text-muted-foreground">
          {interim}…
        </div>
      )}
      <div ref={endRef} />
    </>
  );
}

function NotesView({
  session,
  editing,
  setEditing,
  update,
  onExport,
  onCopy,
  quiz,
  quizAnswered,
  compact,
}: {
  session: ReturnType<typeof useTutorSession>["session"];
  editing: boolean;
  setEditing: (value: boolean) => void;
  update: (text: string) => void;
  onExport: () => void;
  onCopy: () => void;
  quiz: { question: string; answer: string } | null;
  quizAnswered: boolean;
  compact?: boolean;
}) {
  if (!session) return null;
  return (
    <div className={cn("space-y-3", compact && "text-[11px]")}>
      {session.notes.blocks.length === 0 ? (
        <p className="text-[12px] text-muted-foreground">
          Structured notes build up as each teaching step is completed.
        </p>
      ) : (
        session.notes.blocks.map((block) => (
          <section key={block.heading}>
            <h3 className="text-[10px] font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-blue-300">
              {block.heading}
            </h3>
            <ul className="mt-1 space-y-1">
              {block.lines.map((line, i) => (
                <li key={`${block.heading}-${i}`} className="text-[12px] leading-snug text-foreground/90">
                  {line}
                </li>
              ))}
            </ul>
          </section>
        ))
      )}

      {quiz && quizAnswered && (
        <section>
          <h3 className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Self-check</h3>
          <p className="text-[12px] leading-snug">{quiz.question}</p>
          <p className="text-[12px] leading-snug text-emerald-800 dark:text-emerald-200">{quiz.answer}</p>
        </section>
      )}

      <section>
        <h3 className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">My notes</h3>
        {editing ? (
          <div className="space-y-1.5">
            <textarea
              value={session.notes.personal}
              onChange={(e) => update(e.target.value)}
              rows={5}
              placeholder="Add your own points — saved with this lesson."
              className="w-full rounded-md border border-border bg-background p-2 text-[12px] focus:outline-none focus:ring-1 focus:ring-[#1D4ED8]"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded-md bg-[#1D4ED8] px-2.5 py-1 text-[11px] font-semibold text-white"
              >
                Save
              </button>
              <button type="button" onClick={onCopy} className="rounded-md border border-border px-2.5 py-1 text-[11px]">
                Copy all
              </button>
              <button type="button" onClick={onExport} className="rounded-md border border-border px-2.5 py-1 text-[11px]">
                Export PDF
              </button>
            </div>
          </div>
        ) : (
          <p className="text-[12px] text-muted-foreground whitespace-pre-wrap">
            {session.notes.personal.trim() || "No personal notes yet."}
          </p>
        )}
      </section>
    </div>
  );
}
