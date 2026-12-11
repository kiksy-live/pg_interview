"use client";

// ============================================================
// useTutorSession — the classroom state machine
//
// One teaching step at a time:
//   pick step -> emit its board events -> speak its sentence -> listen.
// A student utterance interrupts playback (barge-in), is classified by the
// deterministic intent parser, and either controls the lesson or becomes a
// question answered by the grounded backend endpoint.
// ============================================================

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { buildLessonPlan, nextQuizItem, quizActions, quizAnswerActions } from "@/lib/tutor/plan";
import { intentResponse, parseIntent } from "@/lib/tutor/intents";
import {
  appendEvents,
  appendTranscript,
  createSession,
  getSession,
  saveSession,
  syncSession,
} from "@/lib/tutor/sessions";
import { buildNotes } from "@/lib/tutor/notes";
import { toEvent, validateAction } from "@/lib/tutor/whiteboardEvents";
import {
  asrSupported,
  createListener,
  speak,
  stopSpeaking,
  ttsSupported,
  voicesFor,
  whenVoicesReady,
  type Listener,
  type VoiceOption,
} from "@/lib/tutor/voice";
import type {
  BoardAction,
  LessonPlan,
  TeachingStyle,
  TutorLanguage,
  TutorSession,
  WhiteboardEvent,
} from "@/lib/tutor/types";

export type TutorMode = "idle" | "speaking" | "listening" | "paused" | "ended";

export interface TutorError {
  message: string;
  kind: "mic" | "voice" | "network";
}

export interface TutorQuiz {
  question: string;
  answer: string;
}

export interface TutorCaption {
  /** The sentence the tutor is saying. */
  text: string;
  /** Characters already voiced, so the caption can highlight the word. */
  spoken: number;
}

export interface UseTutorSessionResult {
  plan: LessonPlan | null;
  session: TutorSession | null;
  stepIndex: number;
  mode: TutorMode;
  error: TutorError | null;
  notice: string | null;
  interim: string;
  /** Live captions: the sentence being spoken and how far it has got. */
  caption: TutorCaption | null;
  events: WhiteboardEvent[];
  language: TutorLanguage;
  style: TeachingStyle;
  rate: number;
  muted: boolean;
  voiceOptions: VoiceOption[];
  voiceName: string;
  setVoiceName: (name: string) => void;
  ttsAvailable: boolean;
  asrAvailable: boolean;
  asrSupported: boolean;
  start: () => void;
  pause: () => void;
  resume: () => void;
  end: () => void;
  next: () => void;
  previous: () => void;
  repeat: () => void;
  ask: (question: string) => Promise<void>;
  askQuiz: () => void;
  revealQuizAnswer: () => void;
  changeLanguage: (language: TutorLanguage) => void;
  changeStyle: (style: TeachingStyle) => void;
  setRate: (rate: number) => void;
  toggleMute: () => void;
  updatePersonalNotes: (text: string) => void;
  clearBoard: () => void;
  dismissError: () => void;
  quiz: TutorQuiz | null;
  quizAnswered: boolean;
  autoAdvance: boolean;
  setAutoAdvance: (value: boolean) => void;
}

interface Options {
  sessionId: string;
  topicId: string;
  language: TutorLanguage;
  style: TeachingStyle;
}

function normalise(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9\u0c00-\u0c7f\s]/g, " ").replace(/\s+/g, " ").trim();
}

function answerMatches(given: string, expected: string): boolean {
  const g = normalise(given);
  const e = normalise(expected);
  if (!g || !e) return false;
  if (g.includes(e) || e.includes(g)) return true;
  const words = e.split(" ").filter((w) => w.length > 3);
  if (words.length === 0) return false;
  const hit = words.filter((w) => g.includes(w)).length;
  return hit / words.length >= 0.6;
}

export function useTutorSession(options: Options): UseTutorSessionResult {
  const [language, setLanguage] = useState<TutorLanguage>(options.language);
  const [style, setStyle] = useState<TeachingStyle>(options.style);
  const [session, setSession] = useState<TutorSession | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [mode, setMode] = useState<TutorMode>("idle");
  const [error, setError] = useState<TutorError | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [interim, setInterim] = useState("");
  const [caption, setCaption] = useState<TutorCaption | null>(null);
  const [events, setEvents] = useState<WhiteboardEvent[]>([]);
  const [rate, setRateState] = useState(1);
  const [muted, setMuted] = useState(false);
  const [voiceName, setVoiceName] = useState("");
  const [voiceOptions, setVoiceOptions] = useState<VoiceOption[]>([]);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [quiz, setQuiz] = useState<TutorQuiz | null>(null);
  const [quizAnswered, setQuizAnswered] = useState(false);
  const [translations, setTranslations] = useState<Record<string, string>>({});
  // Browser speech APIs only exist on the client, so start from a value the
  // server also renders and fill it in after mount. Reading `asrSupported()`
  // during render made the server and the hydrated client disagree.
  const [browserSpeech, setBrowserSpeech] = useState({ asr: false, tts: false });

  const sequence = useRef(0);
  const listener = useRef<Listener | null>(null);
  const sessionRef = useRef<TutorSession | null>(null);
  const stepRef = useRef(0);
  const modeRef = useRef<TutorMode>("idle");
  const rateRef = useRef(1);
  const voiceRef = useRef("");
  const languageRef = useRef<TutorLanguage>(options.language);
  const quizRef = useRef<TutorQuiz | null>(null);
  const quizAnsweredRef = useRef(false);
  const mutedRef = useRef(false);
  const autoRef = useRef(true);
  const translationsRef = useRef<Record<string, string>>({});

  const plan = useMemo(
    () => buildLessonPlan({ sessionId: options.sessionId, topicId: options.topicId, language, style }),
    [options.sessionId, options.topicId, language, style]
  );

  useEffect(() => {
    stepRef.current = stepIndex;
  }, [stepIndex]);
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);
  useEffect(() => {
    rateRef.current = rate;
  }, [rate]);
  useEffect(() => {
    voiceRef.current = voiceName;
  }, [voiceName]);
  useEffect(() => {
    languageRef.current = language;
  }, [language]);
  useEffect(() => {
    quizRef.current = quiz;
  }, [quiz]);
  useEffect(() => {
    quizAnsweredRef.current = quizAnswered;
  }, [quizAnswered]);
  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);
  useEffect(() => {
    autoRef.current = autoAdvance;
  }, [autoAdvance]);
  useEffect(() => {
    translationsRef.current = translations;
  }, [translations]);

  // ── Detect browser speech support after hydration ──
  useEffect(() => {
    setBrowserSpeech({ asr: asrSupported(), tts: ttsSupported() });
  }, []);

  // ── Resume a saved lesson, or start a new one ──
  useEffect(() => {
    const saved = getSession(options.sessionId);
    if (saved) {
      sessionRef.current = saved;
      setSession(saved);
      setStepIndex(saved.stepIndex);
      setEvents(saved.events);
      sequence.current = saved.events.reduce((max, e) => Math.max(max, e.sequence), 0);
      setLanguage(saved.language);
      languageRef.current = saved.language;
      setStyle(saved.style);
      return;
    }
    if (!plan) return;
    const created = createSession({ plan, language: options.language });
    sessionRef.current = created;
    setSession(created);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Installed voices for the current language ──
  useEffect(() => {
    if (!ttsSupported()) return;
    const refresh = () => {
      const list = voicesFor(language);
      setVoiceOptions(list);
      if (!voiceRef.current && list[0]) setVoiceName(list[0].name);
    };
    refresh();
    void whenVoicesReady().then(refresh);
    const synth = window.speechSynthesis;
    const previous = synth.onvoiceschanged;
    synth.onvoiceschanged = refresh;
    return () => {
      synth.onvoiceschanged = previous;
    };
  }, [language]);

  const commit = useCallback((next: TutorSession) => {
    sessionRef.current = next;
    setSession(next);
    saveSession(next);
  }, []);

  const emit = useCallback(
    (actions: BoardAction[], stepId: string) => {
      const produced: WhiteboardEvent[] = [];
      for (const action of actions) {
        const check = validateAction(action);
        if (!check.ok) {
          console.warn("Rejected board action:", check.reason, action);
          continue;
        }
        sequence.current += 1;
        produced.push(
          toEvent(action, { sessionId: options.sessionId, stepId, sequence: sequence.current })
        );
      }
      if (produced.length === 0) return;
      setEvents((prev) => [...prev, ...produced]);
      const current = sessionRef.current;
      if (current) {
        const next = appendEvents(current, produced);
        commit(next);
        void syncSession(next, produced);
      }
    },
    [commit, options.sessionId]
  );

  /**
   * Speak one sentence and report whether the audio actually finished.
   * `false` means the tutor must NOT advance on its own: muted, no speech
   * engine, or the student interrupted. Otherwise a silent browser would race
   * through the whole lesson.
   */
  const say = useCallback(
    async (text: string, stepId: string): Promise<boolean> => {
      const current = sessionRef.current;
      if (current) commit(appendTranscript(current, { role: "tutor", text, stepId }));
      setCaption({ text, spoken: 0 });
      if (!ttsSupported()) {
        setCaption({ text, spoken: text.length });
        setError({
          kind: "voice",
          message:
            "This browser has no speech synthesis. Every sentence the tutor says is written in the transcript, so the lesson still works.",
        });
        setMode("listening");
        return false;
      }
      if (mutedRef.current) {
        setCaption({ text, spoken: text.length });
        setMode("listening");
        return false;
      }
      setMode("speaking");
      const finished = await speak(text, {
        language: languageRef.current,
        rate: rateRef.current,
        voiceName: voiceRef.current || undefined,
        onProgress: (charIndex) => setCaption({ text, spoken: charIndex }),
      });
      setCaption({ text, spoken: text.length });
      if (!finished && modeRef.current === "speaking") setMode("listening");
      return finished;
    },
    [commit]
  );

  // Each teach() run owns a token. A manual Next, a language switch or a
  // student question invalidates the previous run so a stale step chain cannot
  // advance the lesson behind the new one.
  const runId = useRef(0);

  const teach = useCallback(
    async (index: number) => {
      if (!plan || plan.steps.length === 0) return;
      const myRun = runId.current + 1;
      runId.current = myRun;
      stopSpeaking();

      const clamped = Math.max(0, Math.min(plan.steps.length - 1, index));
      setStepIndex(clamped);
      stepRef.current = clamped;
      setQuiz(null);
      setQuizAnswered(false);
      const step = plan.steps[clamped];
      emit(step.actions, step.id);

      const current = sessionRef.current;
      if (current) {
        commit({
          ...current,
          stepIndex: clamped,
          notes: { ...current.notes, blocks: buildNotes(plan, clamped).blocks, updatedAt: Date.now() },
        });
      }

      const speech = languageRef.current === "te" ? translationsRef.current[step.id] ?? step.speech : step.speech;
      const spoken = await say(speech, step.id);

      if (runId.current !== myRun) return;
      if (!spoken) {
        setMode("listening");
        return;
      }
      if (!autoRef.current) {
        setMode("idle");
        return;
      }
      if (clamped < plan.steps.length - 1) {
        void teach(clamped + 1);
      } else {
        setMode("listening");
        setNotice("Lesson finished. Ask a question, or say “next topic” to pick another.");
      }
    },
    [commit, emit, plan, say]
  );

  /**
   * Fetch Telugu narration for the whole plan once, and report whether the
   * backend produced it. Without it the lesson stays in English — reading
   * English text with a Telugu voice would be worse than saying so.
   */
  const ensureNarration = useCallback(
    async (target: TutorLanguage, activePlan: LessonPlan | null): Promise<boolean> => {
      if (target === "en") return true;
      if (!activePlan) return false;
      if (Object.keys(translationsRef.current).length > 0) return true;
      const result = await fetchNarration(options.topicId, target, activePlan);
      if (!result.translated) return false;
      translationsRef.current = result.steps;
      setTranslations(result.steps);
      return true;
    },
    [options.topicId]
  );

  const applyLanguage = useCallback(
    async (next: TutorLanguage): Promise<TutorLanguage> => {
      stopSpeaking();
      listener.current?.setLanguage(next);
      if (next === "te") {
        const ready = await ensureNarration("te", plan);
        if (!ready) {
          setNotice(
            "Telugu narration needs the backend translation model, which is not configured or failed. The lesson stays in English rather than reading English text with a Telugu voice."
          );
          setLanguage("en");
          languageRef.current = "en";
          return "en";
        }
      }
      setLanguage(next);
      languageRef.current = next;
      const current = sessionRef.current;
      if (current) commit({ ...current, language: next, narrationTranslated: next === "te" });
      setNotice(next === "te" ? "Telugu narration is ready." : "Switching to English narration.");
      return next;
    },
    [commit, ensureNarration, plan]
  );

  const answerQuiz = useCallback(
    async (given: string) => {
      const item = quizRef.current;
      if (!item || quizAnsweredRef.current) return;
      const correct = answerMatches(given, item.answer);
      setQuizAnswered(true);
      quizAnsweredRef.current = true;
      const current = sessionRef.current;
      if (current) {
        commit({
          ...current,
          answers: [...current.answers, { question: item.question, answer: given, correct, at: Date.now() }],
        });
      }
      emit(quizAnswerActions(item), "step-quiz");
      const verdict =
        languageRef.current === "te"
          ? correct
            ? "సరైన సమాధానం."
            : "సరిగ్గా లేదు. సరైన సమాధానం ఇది:"
          : correct
            ? "That's correct."
            : "Not quite. The recorded answer is:";
      await say(`${verdict} ${item.answer}`, "step-quiz");
      setMode("listening");
    },
    [commit, emit, say]
  );

  const askQuizNow = useCallback(async () => {
    const answered = sessionRef.current?.answers.length ?? 0;
    const item = nextQuizItem(options.topicId, answered);
    if (!item) {
      setNotice("No self-check question is recorded for this topic in the knowledge base.");
      return;
    }
    setQuiz(item);
    quizRef.current = item;
    setQuizAnswered(false);
    quizAnsweredRef.current = false;
    emit(quizActions(item), "step-quiz");
    await say(
      languageRef.current === "te"
        ? `${item.question} ఆలోచించి చెప్పండి.`
        : `${item.question} Think about it, then say your answer.`,
      "step-quiz"
    );
    setMode("listening");
  }, [emit, options.topicId, say]);

  const finish = useCallback(
    (status: TutorSession["status"]) => {
      stopSpeaking();
      listener.current?.stop();
      setMode("ended");
      const current = sessionRef.current;
      if (!current) return;
      commit({ ...current, status, stepIndex: stepRef.current, updatedAt: Date.now() });
    },
    [commit]
  );

  const ask = useCallback(
    async (question: string) => {
      stopSpeaking();
      const asked = question.trim();
      if (!asked) return;
      const current = sessionRef.current;
      if (current) {
        commit(
          appendTranscript(current, {
            role: "student",
            text: asked,
            stepId: plan?.steps[stepRef.current]?.id ?? "",
          })
        );
      }

      // A pending self-check question takes the next utterance as the answer.
      if (quizRef.current && !quizAnsweredRef.current) {
        await answerQuiz(asked);
        return;
      }

      const intent = parseIntent(asked);
      if (!intent) return;
      const control = intentResponse(intent, languageRef.current);

      if (intent.kind === "question") {
        if (intent.question.match(/show (the )?answer/i)) {
          const item = quizRef.current;
          if (item && !quizAnsweredRef.current) {
            setQuizAnswered(true);
            quizAnsweredRef.current = true;
            emit(quizAnswerActions(item), "step-quiz");
            await say(item.answer, "step-quiz");
            return;
          }
        }
        setMode("speaking");
        const reply = await fetchAnswer({
          topicId: options.topicId,
          question: intent.question,
          language: languageRef.current,
        });
        if (reply) {
          // Invalidate any running step chain: the answer takes over the voice.
          runId.current += 1;
          await say(reply, plan?.steps[stepRef.current]?.id ?? "");
          setMode("listening");
          return;
        }
        setError({
          kind: "network",
          message:
            languageRef.current === "te"
              ? "ప్రశ్నకు జవాబు ఇవ్వడానికి ట్యూటర్ మోడల్ ఇప్పుడు అందుబాటులో లేదు. “మళ్ళీ చెప్పు” అని అడగండి."
              : "The tutor model is not available right now, so I cannot answer that from outside the lesson. Say “explain again” to review the current step.",
        });
        setMode("listening");
        return;
      }

      if (intent.kind === "language") {
        await applyLanguage(intent.language);
        await teach(stepRef.current);
        return;
      }

      if (!control) return;
      switch (control.action) {
        case "repeat":
          await teach(stepRef.current);
          break;
        case "slower":
          setRateState(0.78);
          rateRef.current = 0.78;
          await teach(stepRef.current);
          break;
        case "next":
          await teach(stepRef.current + 1);
          break;
        case "previous":
          await teach(stepRef.current - 1);
          break;
        case "redraw": {
          const step = plan?.steps[stepRef.current];
          if (step) {
            emit(step.actions, step.id);
            await say(control.speech, step.id);
          }
          break;
        }
        case "clinical": {
          const target = plan?.steps.find((s) => s.kind === "clinical" || s.kind === "structure");
          if (target) await teach(target.index);
          else setNotice("No clinical correlation is recorded for this topic in the knowledge base.");
          break;
        }
        case "exam": {
          const target = plan?.steps.find((s) => s.kind === "exam");
          if (target) await teach(target.index);
          else setNotice("No exam points are recorded for this topic in the knowledge base.");
          break;
        }
        case "quiz":
          await askQuizNow();
          break;
        case "summary": {
          const target = plan?.steps.find((s) => s.kind === "recap");
          if (target) await teach(target.index);
          break;
        }
        case "pause":
          stopSpeaking();
          setMode("paused");
          break;
        case "next_topic":
        case "stop":
          finish(control.action === "stop" ? "completed" : "completed");
          break;
        case "answer":
          break;
      }
    },
    [answerQuiz, applyLanguage, askQuizNow, commit, emit, finish, options.topicId, plan, say, teach]
  );

  const revealQuizAnswer = useCallback(() => {
    const item = quizRef.current;
    if (!item) return;
    setQuizAnswered(true);
    quizAnsweredRef.current = true;
    emit(quizAnswerActions(item), "step-quiz");
    void say(item.answer, "step-quiz");
  }, [emit, say]);

  const start = useCallback(async () => {
    if (!plan) return;
    setError(null);

    if (languageRef.current === "te") {
      await applyLanguage("te");
    }

    void teach(stepRef.current);

    if (!asrSupported()) {
      setError({
        kind: "mic",
        message:
          "This browser cannot stream microphone speech (Chrome and Edge can). Use the Ask a question box — the tutor still speaks every step.",
      });
      return;
    }
    if (!listener.current) {
      listener.current = createListener({
        onInterim: (text) => setInterim(text),
        onFinal: (text) => {
          setInterim("");
          void ask(text);
        },
        onSpeechStart: () => {
          // Barge-in: stop the voice immediately, keep the lesson position.
          stopSpeaking();
          setMode("listening");
        },
        onError: (message) => setError({ kind: "mic", message }),
      });
    }
    const active = listener.current;
    active?.setLanguage(languageRef.current);
    active?.start();
  }, [applyLanguage, ask, plan, teach]);

  const pause = useCallback(() => {
    stopSpeaking();
    setMode("paused");
  }, []);

  const resume = useCallback(() => {
    void teach(stepRef.current);
  }, [teach]);

  const next = useCallback(() => {
    void teach(stepRef.current + 1);
  }, [teach]);

  const previous = useCallback(() => {
    void teach(stepRef.current - 1);
  }, [teach]);

  const repeat = useCallback(() => {
    void teach(stepRef.current);
  }, [teach]);

  const updatePersonalNotes = useCallback(
    (text: string) => {
      const current = sessionRef.current;
      if (!current) return;
      commit({ ...current, notes: { ...current.notes, personal: text, updatedAt: Date.now() } });
    },
    [commit]
  );

  const clearBoard = useCallback(() => {
    sequence.current += 1;
    const event = toEvent(
      { type: "clear_canvas" },
      { sessionId: options.sessionId, stepId: `step-${stepRef.current}`, sequence: sequence.current }
    );
    setEvents((prev) => [...prev, event]);
  }, [options.sessionId]);

  const changeStyle = useCallback(
    (nextStyle: TeachingStyle) => {
      setStyle(nextStyle);
      setTranslations({});
      translationsRef.current = {};
      stopSpeaking();
      setMode("idle");
      setNotice("Teaching style changed — the outline was rebuilt from the same source material.");
    },
    []
  );

  useEffect(
    () => () => {
      listener.current?.destroy();
      stopSpeaking();
    },
    []
  );

  return {
    plan,
    session,
    stepIndex,
    mode,
    error,
    notice,
    interim,
    caption,
    events,
    language,
    style,
    rate,
    muted,
    voiceOptions,
    voiceName,
    setVoiceName,
    ttsAvailable: browserSpeech.tts,
    asrAvailable: browserSpeech.asr,
    asrSupported: browserSpeech.asr,
    start,
    pause,
    resume,
    end: () => finish("completed"),
    next,
    previous,
    repeat,
    ask,
    askQuiz: () => void askQuizNow(),
    revealQuizAnswer,
    changeLanguage: (nextLanguage) => {
      void (async () => {
        await applyLanguage(nextLanguage);
        await teach(stepRef.current);
      })();
    },
    changeStyle,
    setRate: (value) => {
      setRateState(value);
      rateRef.current = value;
    },
    toggleMute: () => {
      setMuted((m) => {
        if (!m) stopSpeaking();
        mutedRef.current = !m;
        return !m;
      });
    },
    updatePersonalNotes,
    clearBoard,
    dismissError: () => setError(null),
    quiz,
    quizAnswered,
    autoAdvance,
    setAutoAdvance,
  };
}

async function fetchAnswer(input: {
  topicId: string;
  question: string;
  language: TutorLanguage;
}): Promise<string | null> {
  try {
    const res = await fetch("/api/tutor/answer", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { answer?: string | null };
    return typeof data.answer === "string" && data.answer.trim().length > 0 ? data.answer : null;
  } catch {
    return null;
  }
}

async function fetchNarration(
  topicId: string,
  language: TutorLanguage,
  plan: LessonPlan
): Promise<{ translated: boolean; steps: Record<string, string> }> {
  try {
    const res = await fetch("/api/tutor/narrate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        topicId,
        language,
        steps: plan.steps.map((s) => ({ id: s.id, speech: s.speech })),
      }),
    });
    if (!res.ok) return { translated: false, steps: {} };
    const data = (await res.json()) as {
      translated?: boolean;
      steps?: { id: string; speech: string }[];
    };
    const steps: Record<string, string> = {};
    for (const step of data.steps ?? []) {
      if (typeof step.id === "string" && typeof step.speech === "string" && step.speech.trim()) {
        steps[step.id] = step.speech;
      }
    }
    return { translated: Boolean(data.translated) && Object.keys(steps).length > 0, steps };
  } catch {
    return { translated: false, steps: {} };
  }
}
