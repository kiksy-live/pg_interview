"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Brain,
  CheckCircle2,
  Eye,
  RefreshCw,
} from "lucide-react";
import { getTopicById } from "@pg/shared/data/kb/subjects";
import { getVideosForTopic } from "@pg/shared/data/kb/videos";
import { useAppStore } from "@/lib/store";
import {
  buildDeck,
  dueCards,
  loadProgress,
  rateCard,
  saveProgress,
  type CardProgress,
  type Rating,
  type RevisionCard,
} from "@/lib/revision";
import { cn } from "@/lib/utils";

const RATINGS: { key: Rating; label: string; hint: string; className: string }[] = [
  { key: "again", label: "Again", hint: "10 min", className: "border-red-300 text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30" },
  { key: "hard", label: "Hard", hint: "shorter", className: "border-amber-300 text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-950/30" },
  { key: "good", label: "Good", hint: "normal", className: "border-green-300 text-green-700 hover:bg-green-50 dark:hover:bg-green-950/30" },
  { key: "easy", label: "Easy", hint: "longer", className: "border-blue-300 text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-950/30" },
];

const fmtInterval = (days: number) => {
  if (days <= 0) return "10 min";
  if (days < 1) return `${Math.round(days * 24)} h`;
  if (days < 30) return `${Math.round(days)} d`;
  return `${Math.round(days / 30)} mo`;
};

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

export default function RevisionSession() {
  const router = useRouter();
  const { setSelectedSubject, setSelectedTopic, setSelectedVideo } = useAppStore();

  const deck = useMemo(() => buildDeck(), []);
  const [progress, setProgress] = useState<Record<string, CardProgress>>({});
  const [queue, setQueue] = useState<RevisionCard[]>([]);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [rating, setRating] = useState<Rating | null>(null);
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [loaded, setLoaded] = useState(false);
  const [sessionRated, setSessionRated] = useState(0);

  const initialised = useRef(false);

  useEffect(() => {
    const stored = loadProgress();
    setProgress(stored);
    setQueue(dueCards(deck, stored));
    setLoaded(true);
    initialised.current = true;
  }, [deck]);

  const subjects = useMemo(() => {
    const map = new Map<string, string>();
    for (const card of deck) map.set(card.subjectId, card.subjectName);
    return [...map.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [deck]);

  const filteredQueue = useMemo(
    () => (subjectFilter === "all" ? queue : queue.filter((c) => c.subjectId === subjectFilter)),
    [queue, subjectFilter]
  );

  const current = filteredQueue[index];
  const reviewedToday = useMemo(
    () => Object.values(progress).filter((p) => p.last >= startOfToday()).length,
    [progress]
  );
  const newCards = useMemo(
    () => deck.filter((c) => !progress[c.id] || progress[c.id].reps === 0).length,
    [deck, progress]
  );
  const dueTotal = useMemo(() => dueCards(deck, progress).length, [deck, progress]);

  const reveal = () => {
    if (current) setRevealed(true);
  };

  const applyRating = (value: Rating) => {
    if (!current || rating) return;
    setRating(value);
    const next = rateCard(progress[current.id], value);
    const updated = { ...progress, [current.id]: next };
    setProgress(updated);
    saveProgress(updated);
    setSessionRated((n) => n + 1);
    window.setTimeout(() => {
      setRevealed(false);
      setRating(null);
      setIndex((i) => i + 1);
    }, 180);
  };

  const openTopic = () => {
    if (!current) return;
    const meta = getTopicById(current.topicId);
    if (!meta) return;
    setSelectedSubject(meta.subject);
    setSelectedTopic(meta.topic);
    setSelectedVideo(getVideosForTopic(current.topicId)[0] ?? null);
    router.push("/study");
  };

  const restart = () => {
    const stored = loadProgress();
    setProgress(stored);
    setQueue(dueCards(deck, stored));
    setIndex(0);
    setRevealed(false);
    setSessionRated(0);
    setSubjectFilter("all");
  };

  // Space reveals; 1–4 rate once revealed.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLElement && /INPUT|SELECT|TEXTAREA/.test(event.target.tagName)) {
        return;
      }
      if (event.code === "Space") {
        event.preventDefault();
        if (!revealed) reveal();
      } else if (revealed && ["1", "2", "3", "4"].includes(event.key)) {
        const key = RATINGS[Number(event.key) - 1]?.key;
        if (key) applyRating(key);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!loaded) {
    return <p className="text-xs text-muted-foreground">Loading revision deck…</p>;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4 pb-10">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground">Spaced revision</h1>
          <p className="text-sm text-muted-foreground">
            {deck.length} cards from the question bank · scheduling saved with your progress.
          </p>
        </div>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-semibold border border-border hover:bg-muted"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Dashboard
        </Link>
      </header>

      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Due now", value: dueTotal },
          { label: "New cards", value: newCards },
          { label: "Reviewed today", value: reviewedToday },
          { label: "Rated this session", value: sessionRated },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-border bg-card p-3">
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{item.label}</p>
            <p className="text-xl font-bold font-mono text-foreground">{item.value}</p>
          </div>
        ))}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="inline-flex items-center gap-2 text-xs text-muted-foreground">
          Deck
          <select
            value={subjectFilter}
            onChange={(event) => {
              setSubjectFilter(event.target.value);
              setIndex(0);
              setRevealed(false);
            }}
            className="h-8 rounded-lg border border-border bg-background px-2 text-xs"
          >
            <option value="all">All subjects</option>
            {subjects.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <button
          onClick={restart}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-medium border border-border hover:bg-muted"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Rebuild queue
        </button>
      </div>

      {!current ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center space-y-3">
          <CheckCircle2 className="w-8 h-8 text-green-600 mx-auto" />
          <p className="text-sm font-semibold text-foreground">
            {queue.length === 0 ? "Nothing is due right now." : "This deck is finished for now."}
          </p>
          <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
            {queue.length === 0
              ? "New cards become due when their interval elapses. You can rebuild the queue after reviewing, or study a topic and quiz yourself."
              : "Switch to All subjects to review cards from other decks."}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              onClick={restart}
              className="h-9 px-4 rounded-lg text-xs font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF]"
            >
              Check again
            </button>
            <Link
              href="/study"
              className="h-9 px-4 rounded-lg text-xs font-semibold border border-border hover:bg-muted inline-flex items-center"
            >
              Back to study
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>
              Card {index + 1} of {filteredQueue.length} in this queue
            </span>
            <span>{current.subjectName} · {current.topicTitle}</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
            <div
              className="h-full bg-[#1D4ED8] transition-all"
              style={{ width: `${filteredQueue.length ? (index / filteredQueue.length) * 100 : 0}%` }}
            />
          </div>

          <div className="rounded-xl border border-border bg-card p-5 space-y-4 min-h-[280px] flex flex-col">
            <div className="flex items-start gap-2">
              <Brain className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
              <p className="text-sm font-medium leading-relaxed text-foreground">{current.front}</p>
            </div>

            {!revealed ? (
              <div className="flex-1 flex items-end">
                <button
                  onClick={reveal}
                  className="inline-flex items-center gap-2 h-10 px-5 rounded-lg text-sm font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF]"
                >
                  <Eye className="w-4 h-4" /> Show answer
                </button>
              </div>
            ) : (
              <div className="space-y-3 border-t border-border pt-3">
                <p className="text-sm font-semibold text-green-700 dark:text-green-400">{current.back}</p>
                <p className="text-xs leading-relaxed text-muted-foreground">{current.detail}</p>
                <button
                  onClick={openTopic}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:underline"
                >
                  Open this topic <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {revealed && (
            <div>
              <p className="text-[11px] text-muted-foreground mb-2">
                How well did you recall it? Rating schedules the next review.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {RATINGS.map((item) => {
                  const next = rateCard(progress[current.id], item.key);
                  return (
                    <button
                      key={item.key}
                      disabled={Boolean(rating)}
                      onClick={() => applyRating(item.key)}
                      className={cn(
                        "rounded-lg border bg-background px-3 py-2 text-left transition-colors disabled:opacity-50",
                        item.className
                      )}
                    >
                      <span className="block text-xs font-semibold">{item.label}</span>
                      <span className="block text-[11px] opacity-80">
                        next in {fmtInterval(next.intervalDays)}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-muted-foreground mt-2">
                Keys: Space reveals, 1–4 rate. No content here is clinically reviewed.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
