"use client";

// ============================================================
// Live Tutor — interactive whiteboard classroom
//
// Desktop: clickable lesson outline + study links | 800x600 whiteboard & full
// spoken caption | collapsible lesson notes & doubt split board.
// Mobile: compact controls, full unwrapped caption, quick-ask chips and
// slide-over outline/notes sheets above the app's bottom navigation.
//
// One requestAnimationFrame loop paints the board through refs. React renders
// the empty paths once and is never re-rendered by a frame.
// ============================================================

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Check,
  Copy,
  Eye,
  ListOrdered,
  Mic,
  MicOff,
  NotebookText,
  Pause,
  Play,
  RotateCcw,
  Send,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { ALCOHOL_LESSON, type Lesson } from "./alcoholLesson";
import { buildTimeline, type EngineOptions } from "./engine";
import { markerOutline, pointAt } from "@/lib/pen/ink";
import { getSTT, getTTS } from "@/lib/voice/registry";
import { NO_STT_NOTICE } from "@/lib/voice/types";
import { estimateSpeechMs } from "@/lib/voice/words";
import { finishStepFit, planStepFit, speedAt, type StepFit } from "@/lib/live/timing";
import { classifyLocally } from "@/lib/live/intents";
import { planDoubt, RESUME_LINE, type DoubtContent, type DoubtPlan } from "@/lib/live/doubt";
import { doubtContentFor } from "@/lib/live/doubtContent";
import DoubtPanel from "./DoubtPanel";
import {
  createSession,
  markTaught,
  noteConfusion,
  popResume,
  pushResume,
  type SessionState,
} from "@/lib/live/session";
import { takeSnapshot } from "@/lib/live/snapshots";
import { cn } from "@/lib/utils";

const W = 800;
const H = 600;

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 2] as const;

const QUICK_PROMPTS = [
  { label: "Explain simpler", text: "I am confused, explain this more simply" },
  { label: "Clinical example", text: "Give me an example" },
  { label: "Repeat step", text: "Can you repeat that?" },
  { label: "Earlier point", text: "What did we see earlier?" },
] as const;

export default function LiveTutorDemo({
  lesson,
  topicId,
  defaultTuningOpen = false,
  note = null,
}: {
  lesson?: Lesson;
  /** Knowledge-base topic id, so a doubt can be answered from its record. */
  topicId?: string;
  defaultTuningOpen?: boolean;
  /** Quiet status line beside the topic, e.g. "Preparing the lesson…". */
  note?: string | null;
}) {
  const activeLesson = lesson ?? ALCOHOL_LESSON;
  const [playing, setPlaying] = useState(true);
  const [rate, setRate] = useState(1);
  const [ended, setEnded] = useState(false);
  const [run, setRun] = useState(0);
  const [caption, setCaption] = useState<{ text: string; index: number; stepIndex: number } | null>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [question, setQuestion] = useState("");
  const [typed, setTyped] = useState<string | null>(null);
  const [micOn, setMicOn] = useState(false);
  const [muted, setMuted] = useState(false);
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [lite, setLite] = useState(false);
  const [filterScale, setFilterScale] = useState(0.7);
  const [voiceName, setVoiceName] = useState("");
  const [speechRate, setSpeechRate] = useState(1);
  const [voices, setVoices] = useState<{ name: string; lang: string; natural: boolean }[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [showNotes, setShowNotes] = useState(false);
  const [showMobileOutline, setShowMobileOutline] = useState(false);
  const [copiedNotes, setCopiedNotes] = useState(false);
  const [tuning, setTuning] = useState<Required<EngineOptions>>({
    charsPerSecond: 11,
    jitter: 0.18,
    slant: 5,
    pressure: 0.28,
    seed: 13,
  });

  const timeline = useMemo(() => buildTimeline(activeLesson, tuning), [activeLesson, tuning]);

  const timeRef = useRef(0);
  const playingRef = useRef(true);
  const rateRef = useRef(1);
  const endedRef = useRef(false);
  const strokeRefs = useRef<(SVGPathElement | null)[]>([]);
  const popRefs = useRef<(SVGGElement | null)[]>([]);
  const penRef = useRef<SVGGElement | null>(null);
  const seekRef = useRef<HTMLInputElement | null>(null);
  const paintRef = useRef<(t: number) => void>(() => {});
  const speakStepRef = useRef<(t: number, force?: boolean) => void>(() => {});
  const [progress, setProgress] = useState(0);
  // Speech starts only after a real user gesture: browsers block autoplay.
  const audioReadyRef = useRef(false);
  const spokenStepRef = useRef(-1);
  const mutedRef = useRef(false);
  // Voice providers, step fit and the word the teacher has reached.
  const ttsRef = useRef(getTTS());
  const sttRef = useRef(getSTT());
  const fitRef = useRef<StepFit | null>(null);
  const spokenWordRef = useRef<{ stepIndex: number; wordIndex: number } | null>(null);
  const voiceNameRef = useRef("");
  const speechRateRef = useRef(1);
  const bargeInRef = useRef<() => void>(() => {});
  const submitTextRef = useRef<(text: string) => void>(() => {});
  const lessonIdRef = useRef(activeLesson.id);
  const [doubt, setDoubt] = useState<{ content: DoubtContent; plan: DoubtPlan } | null>(null);
  const sessionRef = useRef<SessionState>(createSession(topicId ?? activeLesson.id));
  const doubtRef = useRef<{ content: DoubtContent; plan: DoubtPlan } | null>(null);
  doubtRef.current = doubt;

  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);
  useEffect(() => {
    rateRef.current = rate;
  }, [rate]);
  useEffect(() => {
    mutedRef.current = muted;
    if (muted) ttsRef.current.cancel();
  }, [muted]);
  useEffect(() => {
    voiceNameRef.current = voiceName;
  }, [voiceName]);
  useEffect(() => {
    speechRateRef.current = speechRate;
  }, [speechRate]);
  useEffect(() => {
    // Chrome fills the voice list after the first render.
    const read = () => {
      const list = ttsRef.current.voices();
      if (list.length > 0) setVoices(list);
    };
    read();
    const timer = setTimeout(read, 700);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    // A small board on a phone does not need the texture filter.
    setLite(window.innerWidth < 640);
  }, []);

  useEffect(() => {
    // A new lesson starts clean so previous words and doubts never leak in.
    if (lessonIdRef.current !== activeLesson.id) {
      lessonIdRef.current = activeLesson.id;
      spokenStepRef.current = -1;
      spokenWordRef.current = null;
      fitRef.current = null;
      setDoubt(null);
      setTyped(null);
      setNotice(null);
      setCurrentStep(0);
      sessionRef.current = createSession(topicId ?? activeLesson.id);
    }
    timeRef.current = 0;
    setCaption(null);
    setProgress(0);
    setCurrentStep(0);
    setEnded(false);
    endedRef.current = false;
    setPlaying(true);
    playingRef.current = true;
    for (const element of strokeRefs.current) element?.setAttribute("d", "");

    const full = timeline.strokes.map((stroke) =>
      markerOutline(stroke.points, stroke.points.length, stroke.width, stroke.pressure)
    );

    const paint = (t: number) => {
      // Only the newest scene is on the board; earlier steps are cleared.
      const scene = timeline.clears.reduce((count, clearAt) => (clearAt <= t ? count + 1 : count), 0);
      for (let i = 0; i < timeline.strokes.length; i += 1) {
        const stroke = timeline.strokes[i];
        const element = strokeRefs.current[i];
        if (!element) continue;
        const erased = stroke.eraseAt !== undefined && t >= stroke.eraseAt;
        const rubGone = stroke.eraser && t > stroke.t1 + 350;
        if (stroke.scene !== scene || erased || rubGone) {
          if (element.dataset.done !== "empty") {
            element.setAttribute("d", "");
            element.dataset.done = "empty";
          }
          continue;
        }
        if (t >= stroke.t1) {
          if (element.dataset.done !== "full") {
            element.setAttribute("d", full[i]);
            element.dataset.done = "full";
          }
        } else if (t >= stroke.t0) {
          const ratio = (t - stroke.t0) / Math.max(1, stroke.t1 - stroke.t0);
          const count = Math.max(2, Math.ceil(stroke.points.length * ratio));
          element.setAttribute("d", markerOutline(stroke.points, count, stroke.width, stroke.pressure));
          element.dataset.done = "part";
        } else if (element.dataset.done !== "empty") {
          element.setAttribute("d", "");
          element.dataset.done = "empty";
        }
      }

      const active = timeline.strokes.find((stroke) => !stroke.noPen && t >= stroke.t0 && t < stroke.t1);
      const pen = penRef.current;
      if (pen) {
        if (active) {
          const point = pointAt(active.points, (t - active.t0) / Math.max(1, active.t1 - active.t0));
          pen.setAttribute("transform", `translate(${point.x.toFixed(1)} ${point.y.toFixed(1)})`);
          pen.style.opacity = "1";
        } else {
          pen.style.opacity = "0";
        }
      }

      timeline.pops.forEach((pop, index) => {
        const element = popRefs.current[index];
        if (!element) return;
        if (t < pop.t0) {
          element.style.opacity = "0";
          return;
        }
        const p = Math.min(1, (t - pop.t0) / Math.max(1, pop.t1 - pop.t0));
        const scale = p < 0.62 ? 0.5 + (1.1 - 0.5) * (p / 0.62) : 1.1 - 0.1 * ((p - 0.62) / 0.38);
        element.style.opacity = "1";
        element.setAttribute(
          "transform",
          `translate(${pop.x} ${pop.y}) rotate(${pop.rotation}) scale(${scale.toFixed(3)})`
        );
      });

      if (seekRef.current && document.activeElement !== seekRef.current) {
        seekRef.current.value = String(Math.round(t));
      }

      // The spoken word wins when the voice reports one; otherwise the pen's
      // own progress through the step moves the highlight.
      const spanIndex = timeline.captions.findIndex((span) => t >= span.t0 && t < span.t1);
      if (spanIndex >= 0) {
        const span = timeline.captions[spanIndex];
        const ratioIndex = Math.min(
          span.words.length - 1,
          Math.floor(((t - span.t0) / Math.max(1, span.t1 - span.t0)) * span.words.length)
        );
        const spoken = spokenWordRef.current;
        const index =
          spoken && spoken.stepIndex === spanIndex
            ? Math.min(span.words.length - 1, spoken.wordIndex)
            : ratioIndex;
        setCurrentStep((prev) => (prev === spanIndex ? prev : spanIndex));
        setCaption((previous) =>
          previous && previous.stepIndex === spanIndex && previous.text === span.text && previous.index === index
            ? previous
            : { text: span.text, index, stepIndex: spanIndex }
        );
      }
    };

    const tts = ttsRef.current;
    const stt = sttRef.current;

    const speakStep = (t: number, force = false) => {
      if (!audioReadyRef.current || mutedRef.current || !playingRef.current) return;
      const index = timeline.captions.findIndex((item) => t >= item.t0 && t < item.t1);
      if (index < 0 || (!force && index === spokenStepRef.current)) return;
      spokenStepRef.current = index;
      tts.cancel();
      const span = timeline.captions[index];
      spokenWordRef.current = null;
      const estimate = estimateSpeechMs(span.text, speechRateRef.current);
      fitRef.current = planStepFit(span, estimate);
      tts.speak(span.text, {
        rate: speechRateRef.current * rateRef.current,
        voiceName: voiceNameRef.current || undefined,
        onWord: (word) => {
          spokenWordRef.current = { stepIndex: index, wordIndex: word.wordIndex };
        },
        onEnd: (finished) => {
          if (!finished) return;
          fitRef.current = finishStepFit(fitRef.current ?? planStepFit(span, estimate), timeRef.current);
          const taught = activeLesson.steps[index]?.concept_id;
          if (taught) sessionRef.current = markTaught(sessionRef.current, taught);
        },
      });
    };
    speakStepRef.current = speakStep;

    // Unlock narration on the first real gesture and immediately speak the
    // step currently on the board.
    const unlock = () => {
      if (!audioReadyRef.current) {
        audioReadyRef.current = true;
        setAudioUnlocked(true);
        speakStep(timeRef.current, true);
      }
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);

    /** Barge-in: speech stops at once and the pen freezes where it is. */
    bargeInRef.current = () => {
      if (!playingRef.current) return;
      tts.cancel();
      playingRef.current = false;
      setPlaying(false);
      fitRef.current = null;
      setNotice("Paused at the same word. Press play to carry on.");
    };

    const paintWithVoice = paint;
    paintRef.current = (t: number) => {
      paintWithVoice(t);
      speakStep(t);
    };

    let previous = performance.now();
    let frame = 0;
    const loop = (now: number) => {
      const delta = Math.min(120, now - previous);
      previous = now;
      if (playingRef.current && !endedRef.current) {
        const factor = speedAt(fitRef.current, timeRef.current);
        timeRef.current = Math.min(timeline.durationMs, timeRef.current + delta * rateRef.current * factor);
        if (timeRef.current >= timeline.durationMs) {
          playingRef.current = false;
          setPlaying(false);
        }
      }
      paint(timeRef.current);
      speakStep(timeRef.current);
      frame = requestAnimationFrame(loop);
    };

    paint(0);
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      tts.cancel();
      stt.abort();
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, [timeline, run, activeLesson.id, activeLesson.steps, topicId]);

  useEffect(() => {
    const id = setInterval(
      () => setProgress(Math.round((timeRef.current / timeline.durationMs) * 100)),
      400
    );
    return () => clearInterval(id);
  }, [timeline]);

  const jumpToStep = (index: number) => {
    const clamped = Math.max(0, Math.min(timeline.captions.length - 1, index));
    const span = timeline.captions[clamped];
    if (!span) return;
    ttsRef.current.cancel();
    timeRef.current = span.t0;
    spokenStepRef.current = -1;
    spokenWordRef.current = null;
    fitRef.current = null;
    endedRef.current = false;
    setEnded(false);
    setPlaying(true);
    playingRef.current = true;
    setCurrentStep(clamped);
    audioReadyRef.current = true;
    setAudioUnlocked(true);
    paintRef.current(span.t0);
    speakStepRef.current(span.t0, true);
    setShowMobileOutline(false);
  };

  const replay = () => {
    timeRef.current = 0;
    spokenStepRef.current = -1;
    spokenWordRef.current = null;
    fitRef.current = null;
    setTyped(null);
    setCurrentStep(0);
    setRun((value) => value + 1);
  };

  const speakLine = (line: string) => {
    if (mutedRef.current) return;
    ttsRef.current.speak(line, { rate: speechRateRef.current });
  };

  /** Typing works like speaking: it stops the teacher at the current word. */
  const submitText = (raw: string) => {
    const text = raw.trim();
    if (!text) return;
    audioReadyRef.current = true;
    setAudioUnlocked(true);
    setQuestion("");
    setTyped(text);
    ttsRef.current.cancel();
    fitRef.current = null;

    const index = timeline.captions.findIndex(
      (span) => timeRef.current >= span.t0 && timeRef.current < span.t1
    );
    const stepIndex = Math.max(0, index);
    const step = activeLesson.steps[stepIndex];
    const conceptId = step?.concept_id ?? "lesson";
    const explanation = step?.narration ?? "";

    // A second question while the panel is open replaces the answer and keeps
    // the one place to come back to.
    if (doubtRef.current) {
      void doubtContentFor({ topicId, question: text, fallbackExplanation: explanation }).then(
        (content) => {
          setDoubt((current) => (current ? { ...current, content } : current));
        }
      );
      return;
    }

    setPlaying(false);
    playingRef.current = false;

    const result = classifyLocally(text, {
      conceptTitle: step?.concept_title,
      conceptTaught: sessionRef.current.taughtConcepts.includes(conceptId),
    });
    const plan = planDoubt(result);

    if (result.clarifying_question) {
      setNotice(result.clarifying_question);
      speakLine(result.clarifying_question);
      setPlaying(true);
      playingRef.current = true;
      return;
    }

    if (!plan.openPanel) {
      setNotice(plan.bridge);
      speakLine(plan.bridge);
      setPlaying(true);
      playingRef.current = true;
      return;
    }

    const snapshot = takeSnapshot(timeline, {
      id: `snap-${stepIndex}-${Math.round(timeRef.current)}`,
      stepIndex,
      timeMs: timeRef.current,
    });
    if (result.intent === "confusion") {
      sessionRef.current = noteConfusion(sessionRef.current, conceptId).state;
    }
    sessionRef.current = pushResume(sessionRef.current, {
      stepIndex,
      wordIndex: 0,
      timeMs: snapshot.timeMs,
      snapshotId: snapshot.id,
      reason: "doubt",
    });

    if (plan.kind === "rewind") {
      const earlier = activeLesson.steps
        .map((item, position) => ({ item, position }))
        .filter(({ item, position }) => position < stepIndex && item.concept_id !== conceptId)
        .pop();
      const start = earlier ? timeline.captions[earlier.position]?.t0 : undefined;
      if (start !== undefined) {
        timeRef.current = start;
        spokenStepRef.current = -1;
        spokenWordRef.current = null;
        paintRef.current(start);
      }
    }

    const first: DoubtContent = { question: text, explanation, analogy: "", check: "" };
    setDoubt({ content: first, plan });
    setNotice(plan.bridge);
    void doubtContentFor({ topicId, question: text, fallbackExplanation: explanation }).then(
      (content) => {
        setDoubt((current) => (current ? { ...current, content } : current));
      }
    );
  };

  const finishDoubtRef = useRef<() => void>(() => {});
  finishDoubtRef.current = () => {
    const { state, point } = popResume(sessionRef.current);
    sessionRef.current = state;
    setDoubt(null);
    if (!point) return;
    timeRef.current = point.timeMs;
    fitRef.current = null;
    spokenStepRef.current = -1;
    spokenWordRef.current = null;
    paintRef.current(point.timeMs);
    setPlaying(true);
    playingRef.current = true;
    speakStepRef.current(point.timeMs, true);
    setNotice(RESUME_LINE);
  };
  submitTextRef.current = submitText;
  const submit = () => submitText(question);

  const toggleMic = () => {
    const stt = sttRef.current;
    if (micOn) {
      stt.stop();
      setMicOn(false);
      return;
    }
    if (!stt.supported()) {
      setNotice(NO_STT_NOTICE);
      return;
    }
    setNotice(null);
    setMicOn(true);
    stt.start({
      lang: "en-US",
      interim: true,
      onInterim: (text) => setQuestion(text),
      onFinal: (text) => submitTextRef.current(text),
      onSpeechStart: () => bargeInRef.current(),
      onError: (message) => {
        setNotice(message);
        setMicOn(false);
      },
      onEnd: () => setMicOn(false),
    });
  };

  const end = () => {
    setPlaying(false);
    playingRef.current = false;
    endedRef.current = true;
    setEnded(true);
    ttsRef.current.cancel();
  };

  const togglePlay = () => {
    audioReadyRef.current = true;
    setAudioUnlocked(true);
    if (playing) {
      ttsRef.current.cancel();
      setPlaying(false);
    } else {
      setNotice(null);
      setPlaying(true);
      playingRef.current = true;
      speakStepRef.current(timeRef.current, true);
    }
  };

  const copyLessonNotes = async () => {
    const text = activeLesson.steps
      .map((s, i) => `${i + 1}. ${s.concept_title}\n   ${s.narration}`)
      .join("\n\n");
    try {
      await navigator.clipboard.writeText(`${activeLesson.title}\n${activeLesson.subject}\n\n${text}`);
      setCopiedNotes(true);
      setTimeout(() => setCopiedNotes(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const stepCount = activeLesson.steps.length;
  const activeStepMeta = activeLesson.steps[currentStep] ?? activeLesson.steps[0];

  const outlineList = (
    <div className="flex h-full flex-col">
      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
        Lesson outline · {stepCount} steps
      </p>
      <nav className="mt-2 flex-1 space-y-1 overflow-y-auto pr-1" aria-label="Lesson steps">
        {activeLesson.steps.map((step, index) => {
          const isActive = index === currentStep;
          const isDone = index < currentStep;
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => jumpToStep(index)}
              className={cn(
                "flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left text-[12px] transition-colors",
                isActive
                  ? "bg-[#e8f0ff] font-semibold text-[#1D4ED8]"
                  : "text-foreground/80 hover:bg-muted"
              )}
            >
              <span
                className={cn(
                  "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                  isActive
                    ? "bg-[#1D4ED8] text-white"
                    : isDone
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-muted text-muted-foreground"
                )}
              >
                {isDone ? <Check className="h-2.5 w-2.5" /> : index + 1}
              </span>
              <span className="min-w-0 flex-1 leading-snug">{step.concept_title}</span>
            </button>
          );
        })}
      </nav>
      {topicId ? (
        <div className="mt-4 border-t border-border pt-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Revise this topic
          </p>
          <div className="mt-1.5 space-y-1 text-[12px]">
            <Link
              href={`/study?topic=${encodeURIComponent(topicId)}`}
              className="flex items-center gap-1.5 rounded-md px-2 py-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <BookOpen className="h-3.5 w-3.5" /> 3D &amp; Study notes
            </Link>
            <Link
              href="/pyq"
              className="block rounded-md px-2 py-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              Practice PYQs
            </Link>
            <Link
              href="/exam"
              className="block rounded-md px-2 py-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              Mock test
            </Link>
            <Link
              href="/viva"
              className="block rounded-md px-2 py-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              AI Viva
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );

  const controls = (
    <BoardControls
      playing={playing}
      togglePlay={togglePlay}
      muted={muted}
      toggleMute={() => setMuted((value) => !value)}
      rate={rate}
      setRate={setRate}
      replay={replay}
      prevStep={() => jumpToStep(currentStep - 1)}
      nextStep={() => jumpToStep(currentStep + 1)}
      canPrev={currentStep > 0}
      canNext={currentStep < stepCount - 1}
      seekRef={seekRef}
      durationMs={timeline.durationMs}
      onSeek={(value) => {
        timeRef.current = value;
        setPlaying(false);
        playingRef.current = false;
        ttsRef.current.cancel();
        spokenWordRef.current = null;
        fitRef.current = null;
        paintRef.current(value);
      }}
    />
  );

  return (
    <div className="flex min-h-screen bg-[#f7f8fb] text-foreground">
      {/* Desktop interactive lesson outline */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-border bg-white p-3.5 md:flex">
        {outlineList}
      </aside>

      <main className="flex min-w-0 flex-1 flex-col">
        {/* Header */}
        <header className="flex min-h-12 shrink-0 flex-wrap items-center gap-2 border-b border-border bg-white px-3 py-1.5">
          <Link
            href="/tutor"
            className="rounded-md p-1.5 text-muted-foreground hover:bg-muted"
            aria-label="Back to AI Live Tutor"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold leading-tight">{activeLesson.title}</p>
            <p className="text-[11px] leading-tight text-muted-foreground">
              {activeLesson.subject} · Step {currentStep + 1} of {stepCount}
              {note ? ` · ${note}` : ""}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowMobileOutline((v) => !v)}
              className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] font-medium hover:bg-muted md:hidden"
            >
              <ListOrdered className="h-3.5 w-3.5" /> Steps
            </button>
            <button
              type="button"
              onClick={() => setShowNotes((v) => !v)}
              className={cn(
                "inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium",
                showNotes
                  ? "border-[#1D4ED8] bg-[#e8f0ff] text-[#1D4ED8]"
                  : "border-border hover:bg-muted"
              )}
            >
              <NotebookText className="h-3.5 w-3.5" /> Notes
            </button>
            <span className="rounded-md bg-muted px-2 py-1 text-[11px] font-semibold text-muted-foreground">
              {progress}%
            </span>
          </div>
        </header>

        {/* Playback & step bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-white px-3 py-1.5">
          {!audioUnlocked && !muted ? (
            <button
              type="button"
              onClick={() => {
                audioReadyRef.current = true;
                setAudioUnlocked(true);
                speakStepRef.current(timeRef.current, true);
              }}
              className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-[#1D4ED8] hover:bg-blue-100"
            >
              <Volume2 className="h-3 w-3" /> Tap to hear voice
            </button>
          ) : (
            <span className="text-[11px] font-medium text-muted-foreground">
              {activeStepMeta?.concept_title}
            </span>
          )}
          <div className="ml-auto">{controls}</div>
        </div>

        {/* Mobile outline drawer */}
        {showMobileOutline ? (
          <div className="border-b border-border bg-white p-3 md:hidden">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold">Jump to step</span>
              <button
                type="button"
                onClick={() => setShowMobileOutline(false)}
                className="rounded p-1 text-muted-foreground hover:bg-muted"
                aria-label="Close outline"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-56 overflow-y-auto">{outlineList}</div>
          </div>
        ) : null}

        {/* Stage: whiteboard + optional notes/doubt split */}
        <div className="relative flex-1 overflow-y-auto bg-[#f7f8fb] p-2 sm:p-3">
          <div
            className={cn(
              "mx-auto flex w-full gap-3",
              doubt || showNotes ? "max-w-[1180px] flex-col items-start lg:flex-row" : "max-w-[900px] flex-col"
            )}
          >
            <div className={cn("w-full min-w-0 space-y-2", doubt || showNotes ? "lg:w-[60%]" : "w-full")}>
              {/* Whiteboard */}
              <div className="relative overflow-hidden rounded-xl border border-[#efe6d4] bg-[#FFFDF7] shadow-sm">
                <svg
                  viewBox={`0 0 ${W} ${H}`}
                  role="img"
                  aria-label="Live tutor whiteboard"
                  className="block w-full"
                  shapeRendering="geometricPrecision"
                >
                  <defs>
                    <filter id="live-rough" x="-3%" y="-3%" width="106%" height="106%">
                      <feTurbulence baseFrequency="1.25" numOctaves="1" seed="7" result="noise" />
                      <feDisplacementMap
                        in="SourceGraphic"
                        in2="noise"
                        scale={filterScale}
                        xChannelSelector="R"
                        yChannelSelector="G"
                      />
                    </filter>
                    <filter id="tip-shadow" x="-200%" y="-200%" width="500%" height="500%">
                      <feGaussianBlur stdDeviation="1.4" />
                    </filter>
                    <pattern id="live-paper" width={W} height="32" patternUnits="userSpaceOnUse">
                      <line x1="0" y1="31" x2={W} y2="31" stroke="#94A3B8" strokeOpacity="0.045" strokeWidth="1" />
                    </pattern>
                  </defs>

                  <rect width={W} height={H} fill="#FFFDF7" />
                  <rect width={W} height={H} fill="url(#live-paper)" />
                  <line x1="30" y1="0" x2="30" y2={H} stroke="#F3B4B4" strokeOpacity="0.5" strokeWidth="1" />

                  <g filter={lite ? undefined : "url(#live-rough)"} style={{ mixBlendMode: "multiply" }}>
                    {timeline.strokes.map((stroke, index) =>
                      stroke.rough === false ? null : (
                        <path
                          key={`${run}-${stroke.key}`}
                          ref={(element) => {
                            strokeRefs.current[index] = element;
                          }}
                          fill={stroke.color}
                          stroke={stroke.color}
                          strokeWidth={0.2}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          opacity={stroke.opacity}
                          shapeRendering="geometricPrecision"
                        />
                      )
                    )}
                  </g>
                  <g style={{ mixBlendMode: "multiply" }}>
                    {timeline.strokes.map((stroke, index) =>
                      stroke.rough === false ? (
                        <path
                          key={`${run}-${stroke.key}`}
                          ref={(element) => {
                            strokeRefs.current[index] = element;
                          }}
                          fill={stroke.color}
                          stroke={stroke.color}
                          strokeWidth={0.2}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          opacity={stroke.opacity}
                          shapeRendering="geometricPrecision"
                        />
                      ) : null
                    )}
                  </g>

                  {timeline.pops.map((pop, index) => (
                    <g
                      key={`pop-${index}`}
                      ref={(element) => {
                        popRefs.current[index] = element;
                      }}
                      style={{ opacity: 0 }}
                    >
                      <text
                        x={0}
                        y={0}
                        fontSize={pop.size}
                        fontWeight={600}
                        fontFamily="ui-rounded, 'Nunito', 'Segoe UI', system-ui, sans-serif"
                        fill="#111111"
                        stroke="#ffffff"
                        strokeWidth={5}
                        paintOrder="stroke"
                      >
                        {pop.text}
                      </text>
                    </g>
                  ))}

                  <g ref={penRef} style={{ opacity: 0 }} pointerEvents="none">
                    <ellipse cx={0} cy={2.5} rx={5.5} ry={2} fill="#000000" opacity={0.18} filter="url(#tip-shadow)" />
                    <g transform="scale(0.7) rotate(-30)">
                      <polygon points="-1.9,0 1.9,0 2.1,-10 -2.1,-10" fill="#cfd3de" />
                      <rect x={-4.6} y={-12} width={9.2} height={4} rx={1} fill="#b9bfcf" />
                      <rect x={-5} y={-46} width={10} height={34} rx={3} fill="#26314f" />
                      <rect x={-5} y={-14.6} width={10} height={3.4} fill="#d62d3a" />
                      <rect x={-5.4} y={-50} width={10.8} height={5} rx={2} fill="#1a2238" />
                    </g>
                  </g>
                </svg>

                {ended && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/90">
                    <p className="text-sm font-semibold">Lesson finished</p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={replay}
                        className="rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Replay lesson
                      </button>
                      {topicId ? (
                        <Link
                          href={`/study?topic=${encodeURIComponent(topicId)}`}
                          className="rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-semibold hover:bg-muted"
                        >
                          Open 3D &amp; Notes
                        </Link>
                      ) : null}
                    </div>
                  </div>
                )}
              </div>

              {/* Dedicated full spoken caption card (never truncated or overlapping ink) */}
              <div className="rounded-xl border border-border bg-white px-3 py-2.5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                  <span className="font-semibold text-[#1D4ED8]">
                    Step {currentStep + 1} / {stepCount} · {activeStepMeta?.concept_title}
                  </span>
                  {typed ? (
                    <span className="rounded-md bg-[#eef4ff] px-2 py-0.5 text-[11px] font-medium text-[#1D4ED8]">
                      You: {typed}
                    </span>
                  ) : null}
                </div>
                {caption ? (
                  <p className="mt-1 text-[13px] leading-relaxed text-[#16161d]">
                    {caption.text.split(/\s+/).map((word, index) => (
                      <span
                        key={`${word}-${index}`}
                        className={cn(
                          "rounded px-0.5 transition-colors",
                          index === caption.index ? "bg-[#d6e6ff] font-semibold text-[#0f296b]" : ""
                        )}
                      >
                        {word}{" "}
                      </span>
                    ))}
                  </p>
                ) : (
                  <p className="mt-1 text-[13px] text-muted-foreground">
                    {activeStepMeta?.narration || "Press Play to start the step."}
                  </p>
                )}
              </div>
            </div>

            {doubt ? (
              <div className="w-full min-w-0 self-stretch rounded-xl border border-border border-l-2 border-l-[#1D4ED8] bg-white shadow-sm lg:w-[40%]">
                <DoubtPanel
                  content={doubt.content}
                  muted={muted}
                  onDone={() => finishDoubtRef.current()}
                />
              </div>
            ) : showNotes ? (
              <div className="flex w-full min-w-0 flex-col rounded-xl border border-border bg-white p-3 shadow-sm lg:w-[40%]">
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Lesson Notes ({stepCount})
                  </p>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={copyLessonNotes}
                      className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] font-medium hover:bg-muted"
                    >
                      {copiedNotes ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                      {copiedNotes ? "Copied" : "Copy"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowNotes(false)}
                      className="rounded p-1 text-muted-foreground hover:bg-muted"
                      aria-label="Close notes"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <ol className="mt-2 max-h-[420px] space-y-2 overflow-y-auto pr-1">
                  {activeLesson.steps.map((s, idx) => (
                    <li
                      key={`note-${s.id}`}
                      className={cn(
                        "rounded-lg border p-2 text-[12px]",
                        idx === currentStep ? "border-[#1D4ED8] bg-blue-50/50" : "border-border/70"
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => jumpToStep(idx)}
                        className="text-left font-semibold text-[#1D4ED8] hover:underline"
                      >
                        {idx + 1}. {s.concept_title}
                      </button>
                      <p className="mt-0.5 leading-snug text-foreground/90">{s.narration}</p>
                    </li>
                  ))}
                </ol>
              </div>
            ) : null}
          </div>
        </div>

        {/* Bottom bar with one-tap learning chips and ask/voice input */}
        <div className="shrink-0 border-t border-border bg-white px-3 pb-20 pt-2 md:pb-2.5">
          <div className="mx-auto max-w-[1180px] space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {QUICK_PROMPTS.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => submitText(chip.text)}
                  className="rounded-full border border-border bg-[#f7f8fb] px-2.5 py-1 text-[11px] font-medium text-foreground/80 hover:border-[#1D4ED8] hover:bg-[#eef4ff] hover:text-[#1D4ED8]"
                >
                  {chip.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <input
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") submit();
                }}
                placeholder="Ask a doubt or type a question…"
                aria-label="Ask a doubt or type a question"
                className="min-w-0 flex-1 rounded-full border border-border bg-[#f7f8fb] px-3.5 py-2 text-[13px] outline-none focus:ring-1 focus:ring-[#1D4ED8]"
              />
              <button
                type="button"
                onClick={submit}
                disabled={question.trim().length === 0}
                className="rounded-full border border-border p-2 text-muted-foreground hover:bg-muted disabled:opacity-40"
                aria-label="Send"
              >
                <Send className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={toggleMic}
                className={cn(
                  "rounded-full border p-2",
                  micOn
                    ? "border-[#1D4ED8] bg-[#e8f0ff] text-[#1D4ED8]"
                    : "border-border text-muted-foreground hover:bg-muted"
                )}
                aria-pressed={micOn}
                aria-label={micOn ? "Stop the microphone" : "Start the microphone"}
              >
                {micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={end}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#d62d3a] px-3 py-2 text-xs font-bold text-white hover:bg-[#b91c1c]"
              >
                End
              </button>
            </div>

            {notice ? (
              <p role="status" className="flex items-center gap-2 text-[11px] text-muted-foreground">
                {notice}
                <button type="button" onClick={() => setNotice(null)} className="underline">
                  Dismiss
                </button>
              </p>
            ) : null}

            {defaultTuningOpen ? (
              <details open className="mt-1 text-[11px] text-muted-foreground">
                <summary className="flex cursor-pointer items-center gap-1">
                  <Eye className="h-3 w-3" /> Tuning (debug)
                </summary>
                <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
                  <Slider
                    label={`Letters/s ${tuning.charsPerSecond}`}
                    min={4}
                    max={18}
                    step={0.5}
                    value={tuning.charsPerSecond}
                    set={(value) => setTuning((t) => ({ ...t, charsPerSecond: value }))}
                  />
                  <Slider
                    label={`Jitter ${tuning.jitter.toFixed(2)}`}
                    min={0}
                    max={1.5}
                    step={0.05}
                    value={tuning.jitter}
                    set={(value) => setTuning((t) => ({ ...t, jitter: value }))}
                  />
                  <Slider
                    label={`Slant ${tuning.slant}°`}
                    min={0}
                    max={12}
                    step={1}
                    value={tuning.slant}
                    set={(value) => setTuning((t) => ({ ...t, slant: value }))}
                  />
                  <Slider
                    label={`Pressure ${tuning.pressure.toFixed(2)}`}
                    min={0}
                    max={1}
                    step={0.05}
                    value={tuning.pressure}
                    set={(value) => setTuning((t) => ({ ...t, pressure: value }))}
                  />
                  <Slider
                    label={`Filter ${filterScale.toFixed(1)}`}
                    min={0}
                    max={3}
                    step={0.1}
                    value={filterScale}
                    set={setFilterScale}
                  />
                  <Slider
                    label={`Speech ${speechRate.toFixed(2)}x`}
                    min={0.6}
                    max={1.6}
                    step={0.05}
                    value={speechRate}
                    set={setSpeechRate}
                  />
                  <label className="col-span-2 flex flex-col gap-1 sm:col-span-2">
                    Voice
                    <select
                      value={voiceName}
                      onChange={(event) => setVoiceName(event.target.value)}
                      className="w-full rounded border border-border bg-white px-1 py-0.5 text-[11px]"
                      aria-label="Teacher voice"
                    >
                      <option value="">Best available</option>
                      {voices.map((voice) => (
                        <option key={voice.name} value={voice.name}>
                          {voice.name} ({voice.lang})
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="col-span-2 flex items-center gap-1.5 sm:col-span-2">
                    <input type="checkbox" checked={lite} onChange={(event) => setLite(event.target.checked)} />
                    Lite mode (no rough-edge filter)
                  </label>
                </div>
              </details>
            ) : null}
          </div>
        </div>
      </main>
    </div>
  );
}

function BoardControls({
  playing,
  togglePlay,
  muted,
  toggleMute,
  rate,
  setRate,
  replay,
  prevStep,
  nextStep,
  canPrev,
  canNext,
  seekRef,
  durationMs,
  onSeek,
}: {
  playing: boolean;
  togglePlay: () => void;
  muted: boolean;
  toggleMute: () => void;
  rate: number;
  setRate: (value: number) => void;
  replay: () => void;
  prevStep: () => void;
  nextStep: () => void;
  canPrev: boolean;
  canNext: boolean;
  seekRef: RefObject<HTMLInputElement | null>;
  durationMs: number;
  onSeek: (value: number) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1">
      <button
        type="button"
        onClick={prevStep}
        disabled={!canPrev}
        className="rounded p-1.5 text-muted-foreground hover:bg-muted disabled:opacity-35"
        aria-label="Previous step"
        title="Previous step"
      >
        <SkipBack className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={togglePlay}
        className="rounded p-1.5 text-muted-foreground hover:bg-muted"
        aria-label={playing ? "Pause" : "Play"}
        title={playing ? "Pause" : "Play"}
      >
        {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
      </button>
      <button
        type="button"
        onClick={nextStep}
        disabled={!canNext}
        className="rounded p-1.5 text-muted-foreground hover:bg-muted disabled:opacity-35"
        aria-label="Next step"
        title="Next step"
      >
        <SkipForward className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={toggleMute}
        className="rounded p-1.5 text-muted-foreground hover:bg-muted"
        aria-label={muted ? "Unmute the teacher" : "Mute the teacher"}
        title={muted ? "Unmute" : "Mute"}
        aria-pressed={muted}
      >
        {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
      </button>
      <div className="flex items-center">
        {SPEED_OPTIONS.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setRate(value)}
            className={cn(
              "rounded px-1.5 py-1 text-[10px] font-semibold",
              rate === value ? "bg-[#1D4ED8] text-white" : "text-muted-foreground hover:bg-muted"
            )}
          >
            {value}x
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={replay}
        className="rounded p-1.5 text-muted-foreground hover:bg-muted"
        aria-label="Replay lesson"
        title="Replay lesson"
      >
        <RotateCcw className="h-3.5 w-3.5" />
      </button>
      <input
        ref={seekRef}
        type="range"
        min={0}
        max={Math.round(durationMs)}
        defaultValue={0}
        onInput={(event) => onSeek(Number(event.currentTarget.value))}
        className="w-16 accent-[#1D4ED8] sm:w-24"
        aria-label="Seek through the lesson"
      />
    </div>
  );
}

function Slider({
  label,
  min,
  max,
  step,
  value,
  set,
}: {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  set: (value: number) => void;
}) {
  return (
    <label className="flex flex-col gap-1">
      {label}
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => set(Number(event.target.value))}
        className="accent-[#1D4ED8]"
      />
    </label>
  );
}
