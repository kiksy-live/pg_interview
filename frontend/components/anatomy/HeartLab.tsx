"use client";

// ============================================================
// HeartLab — the interactive cardiac anatomy laboratory
// Structure tree + 3D viewer + teaching panel, guided tour,
// blood-flow animation, pathology comparison, cross-sections,
// identification quiz and linked revision resources.
// ============================================================

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  HeartPulse,
  Layers,
  ListChecks,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Scissors,
  Search,
  Tags,
  X,
  XCircle,
  BookOpen,
} from "lucide-react";
import {
  DEFAULT_VISIBLE_LAYERS,
  HEART_BY_ID,
  HEART_COMPARISONS,
  HEART_STRUCTURES,
  HEART_STRUCTURES_BY_LAYER,
  HEART_TOUR,
  HEART_VIEWS,
  buildHeartQuiz,
} from "@/lib/anatomy/heart";
import type { HeartLayerId, HeartStructure } from "@/lib/anatomy/heart-types";
import { PHASES } from "./heartModel";
import HeartInfoPanel from "./HeartInfoPanel";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const HeartViewport = dynamic(() => import("./HeartCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center bg-[#070b14] text-xs text-slate-400">
      Loading anatomical heart model…
    </div>
  ),
});

type LabMode = "explore" | "tour" | "flow" | "compare" | "section" | "quiz";
type Pathology = "normal" | "lvh" | "dcm";

const POSTERIOR = new Set([
  "left-atrium",
  "pulmonary-veins",
  "coronary-sinus",
  "inferior-vena-cava",
  "fossa-ovalis",
  "interatrial-septum",
]);

const STORAGE_KEY = "heart-lab-prefs-v1";

interface Prefs {
  bookmarks: string[];
  tourDone: boolean;
  quizBest: number;
  weak: Record<string, number>;
  beginner: boolean;
}

const EMPTY_PREFS: Prefs = {
  bookmarks: [],
  tourDone: false,
  quizBest: 0,
  weak: {},
  beginner: false,
};

function loadPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...EMPTY_PREFS, ...(JSON.parse(raw) as Partial<Prefs>) } : EMPTY_PREFS;
  } catch {
    return EMPTY_PREFS;
  }
}

export default function HeartLab() {
  const { addImportantPoint, startMCQ, setCenterTab, setRightPanel } = useAppStore();

  const [prefs, setPrefs] = useState<Prefs>(EMPTY_PREFS);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<LabMode>("explore");
  const [visibleLayers, setVisibleLayers] = useState<HeartLayerId[]>(
    DEFAULT_VISIBLE_LAYERS
  );
  const [hidden, setHidden] = useState<string[]>([]);
  const [isolated, setIsolated] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>("left-ventricle");
  const [search, setSearch] = useState("");
  const [labels, setLabels] = useState(true);
  const [opacity, setOpacity] = useState(1);
  const [explode, setExplode] = useState(0);
  const [autoRotate, setAutoRotate] = useState(false);
  const [beginner, setBeginner] = useState(false);
  const [mobilePanel, setMobilePanel] = useState<"tree" | "info" | null>(null);
  const [fullscreen, setFullscreen] = useState(false);

  const [view, setView] = useState<{
    position: [number, number, number];
    target: [number, number, number];
    nonce: number;
  }>({ position: [9, 5.8, 14], target: [0.2, 0.8, 0], nonce: 0 });

  const [tourStep, setTourStep] = useState(0);
  const [tourPlaying, setTourPlaying] = useState(false);

  const [flowPlaying, setFlowPlaying] = useState(true);
  const [flowSpeed, setFlowSpeed] = useState(1);
  const [phaseIndex, setPhaseIndex] = useState(0);

  const [pathology, setPathology] = useState<Pathology>("normal");

  const [clip, setClip] = useState<{
    enabled: boolean;
    axis: "x" | "y" | "z";
    offset: number;
  }>({ enabled: false, axis: "z", offset: 0 });

  const [quiz, setQuiz] = useState<{
    questions: HeartStructure[];
    index: number;
    answered: string | null;
    correct: number;
    done: boolean;
  }>({ questions: [], index: 0, answered: null, correct: 0, done: false });

  const shellRef = useRef<HTMLDivElement>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  // The lab lives inside a workspace column that can be much narrower than the
  // window, so lay it out from its own measured width rather than a viewport
  // breakpoint. Below this width the side panels become overlay drawers.
  const [wide, setWide] = useState(false);

  useEffect(() => {
    const el = shellRef.current;
    if (!el) return;
    const measure = () => setWide(el.getBoundingClientRect().width >= 900);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // ── Persistence ─────────────────────────────────────────
  useEffect(() => {
    const p = loadPrefs();
    setPrefs(p);
    setBeginner(p.beginner);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...prefs, beginner }));
    } catch {
      // storage may be unavailable; the lab still works in-session
    }
  }, [prefs, beginner, ready]);

  // ── Visible structures ──────────────────────────────────
  const visibleIds = useMemo(() => {
    if (isolated) return [isolated];
    return HEART_STRUCTURES.filter(
      (s) => visibleLayers.includes(s.layer) && !hidden.includes(s.id)
    ).map((s) => s.id);
  }, [isolated, visibleLayers, hidden]);

  const selected = selectedId ? HEART_BY_ID[selectedId] : null;

  const ensureVisible = useCallback((s: HeartStructure) => {
    setIsolated(null);
    setVisibleLayers((prev) =>
      prev.includes(s.layer) ? prev : [...prev, s.layer]
    );
    setHidden((prev) => prev.filter((id) => id !== s.id));
  }, []);

  const focusStructure = useCallback((id: string) => {
    const s = HEART_BY_ID[id];
    if (!s) return;
    const dir = POSTERIOR.has(id)
      ? [-0.45, 0.22, -1]
      : [0.55, 0.25, 1];
    const len = Math.hypot(dir[0], dir[1], dir[2]);
    const d = s.distance;
    setView((v) => ({
      position: [
        s.focus[0] + (dir[0] / len) * d,
        s.focus[1] + (dir[1] / len) * d,
        s.focus[2] + (dir[2] / len) * d,
      ],
      target: s.focus,
      nonce: v.nonce + 1,
    }));
  }, []);

  const selectStructure = useCallback(
    (id: string) => {
      setSelectedId(id);
      if (mode !== "quiz" || quiz.done || quiz.answered) return;
      const target = quiz.questions[quiz.index];
      if (!target) return;
      const isCorrect = target.id === id;
      setQuiz((q) => ({
        ...q,
        answered: id,
        correct: q.correct + (isCorrect ? 1 : 0),
      }));
      if (!isCorrect) {
        setPrefs((p) => ({
          ...p,
          weak: { ...p.weak, [target.id]: (p.weak[target.id] ?? 0) + 1 },
        }));
      }
    },
    [mode, quiz.done, quiz.answered, quiz.index, quiz.questions]
  );

  // ── Guided tour ─────────────────────────────────────────
  const applyTourStep = useCallback(
    (index: number) => {
      const step = HEART_TOUR[index];
      if (!step) return;
      const s = HEART_BY_ID[step.structureId];
      if (s) {
        ensureVisible(s);
        setSelectedId(s.id);
      }
      if (step.view) {
        const v = HEART_VIEWS.find((x) => x.id === step.view);
        if (v) setView({ position: v.position, target: v.target, nonce: Date.now() });
      } else {
        focusStructure(step.structureId);
      }
      setExplode(0);
      if (step.animation === "flow") {
        setFlowPlaying(true);
      }
    },
    [ensureVisible, focusStructure]
  );

  useEffect(() => {
    if (mode !== "tour") return;
    applyTourStep(tourStep);
    // Depend only on the step and the active mode: applying a step must not
    // re-fire when unrelated callbacks are recreated.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, tourStep]);

  useEffect(() => {
    if (mode !== "tour" || !tourPlaying) return;
    if (tourStep >= HEART_TOUR.length - 1) {
      setTourPlaying(false);
      setPrefs((p) => ({ ...p, tourDone: true }));
      return;
    }
    const id = setTimeout(() => setTourStep((s) => s + 1), 11000);
    return () => clearTimeout(id);
  }, [mode, tourPlaying, tourStep]);

  // ── Cardiac phase clock ─────────────────────────────────
  useEffect(() => {
    if (mode !== "flow" || !flowPlaying) return;
    const id = setInterval(() => setPhaseIndex((p) => (p + 1) % 4), 900 / flowSpeed);
    return () => clearInterval(id);
  }, [mode, flowPlaying, flowSpeed]);

  // ── Fullscreen + keyboard ───────────────────────────────
  useEffect(() => {
    const handler = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      shellRef.current?.requestFullscreen?.().catch(() => undefined);
    } else {
      document.exitFullscreen?.().catch(() => undefined);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "f") toggleFullscreen();
      if (e.key === "l") setLabels((v) => !v);
      if (e.key === "r") setView({ position: [9, 5.8, 14], target: [0.2, 0.8, 0], nonce: Date.now() });
      if (e.key === " " && mode === "flow") {
        e.preventDefault();
        setFlowPlaying((v) => !v);
      }
      if (e.key === "Escape") setMobilePanel(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode]);

  // ── Actions ─────────────────────────────────────────────
  const toggleLayer = (layer: HeartLayerId) => {
    setIsolated(null);
    setVisibleLayers((prev) =>
      prev.includes(layer) ? prev.filter((l) => l !== layer) : [...prev, layer]
    );
  };

  const toggleHidden = (id: string) => {
    setHidden((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const restoreAll = () => {
    setIsolated(null);
    setHidden([]);
    setVisibleLayers(DEFAULT_VISIBLE_LAYERS);
    setExplode(0);
    setOpacity(1);
  };

  const toggleBookmark = (id: string) =>
    setPrefs((p) => ({
      ...p,
      bookmarks: p.bookmarks.includes(id)
        ? p.bookmarks.filter((x) => x !== id)
        : [...p.bookmarks, id],
    }));

  const pinStructure = (s: HeartStructure) => {
    addImportantPoint({
      topicId: "anatomy-heart",
      text: `${s.label}: ${s.facts.function} High-yield: ${s.facts.highYield[0]}`,
    });
    setPinned(s.id);
    setTimeout(() => setPinned(null), 1800);
  };

  const startQuiz = () => {
    const questions = buildHeartQuiz(visibleIds, 8);
    setQuiz({ questions, index: 0, answered: null, correct: 0, done: questions.length === 0 });
    setMode("quiz");
    if (questions[0]) {
      ensureVisible(questions[0]);
    }
  };

  const nextQuizQuestion = () => {
    const next = quiz.index + 1;
    if (next >= quiz.questions.length) {
      setPrefs((p) =>
        p.quizBest >= quiz.correct ? p : { ...p, quizBest: quiz.correct }
      );
      setQuiz((q) => ({ ...q, done: true }));
      return;
    }
    const target = quiz.questions[next];
    setQuiz((q) => ({ ...q, index: next, answered: null }));
    setSelectedId(null);
    if (target) ensureVisible(target);
  };

  const quizTarget =
    mode === "quiz" && !quiz.done && !quiz.answered
      ? quiz.questions[quiz.index]?.id ?? null
      : null;

  const step = HEART_TOUR[tourStep];
  const phase = PHASES[phaseIndex];
  const comparison = HEART_COMPARISONS.find((c) => c.id === pathology) ?? HEART_COMPARISONS[0];

  const filteredGroups = HEART_STRUCTURES_BY_LAYER.map((group) => ({
    ...group,
    structures: group.structures.filter((s) =>
      s.label.toLowerCase().includes(search.toLowerCase())
    ),
  }));

  const modes: { id: LabMode; label: string; icon: typeof Activity }[] = [
    { id: "explore", label: "Explore", icon: Layers },
    { id: "tour", label: "Guided tour", icon: BookOpen },
    { id: "flow", label: "Blood flow", icon: HeartPulse },
    { id: "compare", label: "Normal vs disease", icon: Activity },
    { id: "section", label: "Cross-section", icon: Scissors },
    { id: "quiz", label: "Quiz", icon: ListChecks },
  ];

  return (
    <div
      ref={shellRef}
      className={cn(
        "relative w-full overflow-hidden rounded-xl border border-slate-800 bg-[#0b1220] text-slate-100",
        fullscreen && "fixed inset-0 z-50 rounded-none border-0"
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950/70 px-3 py-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-500/15">
            <HeartPulse className="h-4 w-4 text-rose-400" />
          </div>
          <div>
            <h2 className="text-[13px] font-bold leading-tight">
              Cardiac Anatomy Laboratory
            </h2>
            <p className="text-[10px] text-slate-400">
              Heart · chambers, valves, septa, coronaries · 25 selectable structures
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <a
            href="/library/heart-dataset"
            className="rounded-md border border-slate-700 px-2 py-1 text-[10px] font-semibold text-slate-400 transition-colors hover:text-slate-100"
            title="Open the 18-structure segmented cadaveric dataset"
          >
            Dataset
          </a>
          <button
            type="button"
            onClick={() => setBeginner((v) => !v)}
            className={cn(
              "rounded-md border px-2 py-1 text-[10px] font-semibold transition-colors",
              beginner
                ? "border-sky-500/60 bg-sky-500/15 text-sky-300"
                : "border-slate-700 text-slate-400 hover:text-slate-200"
            )}
            title="Beginner mode simplifies the teaching panel"
          >
            {beginner ? "Beginner" : "Advanced"}
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="rounded-md border border-slate-700 p-1.5 text-slate-400 hover:text-white"
            title="Full screen (F)"
          >
            {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Mode bar */}
      <div className="flex gap-1 overflow-x-auto border-b border-slate-800 bg-slate-950/40 px-2 py-1.5 scrollbar-thin">
        {modes.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setMode(id);
              if (id === "quiz" && quiz.questions.length === 0) startQuiz();
              if (id === "section") setClip((c) => ({ ...c, enabled: true }));
              if (id !== "section") setClip((c) => ({ ...c, enabled: false }));
            }}
            className={cn(
              "inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[10px] font-semibold transition-colors",
              mode === id
                ? "bg-sky-600 text-white"
                : "text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            )}
          >
            <Icon className="h-3 w-3" />
            {label}
          </button>
        ))}
      </div>

      <div className={cn(wide && "grid grid-cols-[196px_minmax(0,1fr)_268px]")}>
        {/* LEFT — structure tree */}
        <aside
          className={cn(
            "flex-col border-r border-slate-800 bg-[#0b1220]",
            wide
              ? "static flex"
              : cn("absolute inset-y-0 left-0 z-30 w-64 shadow-2xl", mobilePanel === "tree" ? "flex" : "hidden")
          )}
        >
          <div className="flex items-center justify-between border-b border-slate-800 px-2.5 py-2">
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Dissection layers
            </p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={restoreAll}
                className="rounded border border-slate-700 px-1.5 py-0.5 text-[9px] font-semibold text-slate-300 hover:text-white"
              >
                Restore all
              </button>
              <button
                type="button"
                className={cn(wide && "hidden")}
                onClick={() => setMobilePanel(null)}
              >
                <X className="h-3.5 w-3.5 text-slate-400" />
              </button>
            </div>
          </div>

          <div className="border-b border-slate-800 p-2">
            <div className="flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-2 py-1">
              <Search className="h-3 w-3 text-slate-500" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search structures…"
                className="w-full bg-transparent text-[11px] text-slate-200 outline-none placeholder:text-slate-500"
              />
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-1.5 scrollbar-thin">
            {filteredGroups.map(({ layer, structures }) => {
              if (structures.length === 0) return null;
              const allOn =
                visibleLayers.includes(layer.id) &&
                structures.every((s) => !hidden.includes(s.id));
              const someOn =
                !allOn &&
                structures.some(
                  (s) => visibleLayers.includes(layer.id) && !hidden.includes(s.id)
                );
              return (
                <div key={layer.id} className="mb-1.5">
                  <button
                    type="button"
                    onClick={() => toggleLayer(layer.id)}
                    className="flex w-full items-start gap-1.5 rounded px-1 py-1 text-left hover:bg-slate-900"
                    title={layer.description}
                  >
                    <span
                      className={cn(
                        "mt-[1px] flex h-3 w-3 shrink-0 items-center justify-center rounded-[3px] border text-[8px] font-bold",
                        allOn
                          ? "border-sky-500 bg-sky-500 text-white"
                          : someOn
                            ? "border-sky-500 bg-sky-500/30 text-white"
                            : "border-slate-600 text-transparent"
                      )}
                    >
                      {allOn ? "✓" : someOn ? "–" : ""}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[11px] font-semibold leading-tight text-slate-200">
                        {layer.label}
                      </span>
                      <span className="block text-[9px] leading-tight text-slate-500">
                        {structures.length} structures
                      </span>
                    </span>
                  </button>

                  <div className="ml-3 mt-0.5 space-y-0.5 border-l border-slate-800 pl-1.5">
                    {structures.map((s) => {
                      const visible =
                        visibleLayers.includes(s.layer) && !hidden.includes(s.id);
                      return (
                        <div
                          key={s.id}
                          className={cn(
                            "group flex items-center gap-1 rounded px-1 py-[3px]",
                            selectedId === s.id ? "bg-slate-800" : "hover:bg-slate-900"
                          )}
                        >
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: s.color }}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              selectStructure(s.id);
                              setMobilePanel("info");
                            }}
                            className={cn(
                              "flex-1 truncate text-left text-[10px] leading-tight",
                              selectedId === s.id
                                ? "font-semibold text-white"
                                : "text-slate-400 group-hover:text-slate-200"
                            )}
                            title={s.label}
                          >
                            {s.shortLabel} · {s.label}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleHidden(s.id)}
                            title={visible ? "Hide structure" : "Show structure"}
                            className="shrink-0 text-slate-500 hover:text-white"
                          >
                            {visible ? (
                              <Eye className="h-2.5 w-2.5" />
                            ) : (
                              <EyeOff className="h-2.5 w-2.5" />
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="border-t border-slate-800 p-2 text-[9px] leading-relaxed text-slate-500">
            {visibleIds.length} of {HEART_STRUCTURES.length} structures visible.
            {isolated && (
              <button
                type="button"
                onClick={() => setIsolated(null)}
                className="ml-1 text-sky-400 underline"
              >
                clear isolation
              </button>
            )}
          </div>
        </aside>

        {/* CENTRE — viewport */}
        <div className="min-w-0">
          <div className="relative">
            <div className="h-[420px] sm:h-[500px] lg:h-[540px]">
              <HeartViewport
                visibleIds={visibleIds}
                selectedId={selectedId}
                quizTargetId={quizTarget}
                opacity={opacity}
                explode={explode}
                labels={labels}
                autoRotate={autoRotate}
                view={view}
                clipping={clip}
                pathology={pathology}
                showFlow={mode === "flow"}
                flowSpeed={flowSpeed}
                phaseIndex={phaseIndex}
                valveAnimation={mode === "flow"}
                beat={mode === "flow"}
                onSelect={selectStructure}
              />
            </div>

            {/* Panel toggles (narrow layout only) */}
            <div className={cn("absolute left-2 top-2 flex gap-1", wide && "hidden")}>
              <button
                type="button"
                onClick={() => setMobilePanel("tree")}
                className="rounded-md border border-slate-700 bg-slate-900/90 px-2 py-1 text-[10px] font-semibold text-slate-200"
              >
                Structures
              </button>
              <button
                type="button"
                onClick={() => setMobilePanel("info")}
                className="rounded-md border border-slate-700 bg-slate-900/90 px-2 py-1 text-[10px] font-semibold text-slate-200"
              >
                Details
              </button>
            </div>

            {/* Orientation cube label */}
            <div className="pointer-events-none absolute bottom-2 left-2 rounded bg-slate-900/80 px-1.5 py-0.5 text-[9px] text-slate-400">
              +X patient left · +Y superior · +Z anterior
            </div>

            {/* Selected structure chip */}
            {selected && (
              <div className="pointer-events-none absolute right-2 top-2 max-w-[60%] rounded-md border border-amber-500/40 bg-slate-950/85 px-2 py-1">
                <p className="text-[10px] font-semibold text-amber-300">{selected.label}</p>
                <p className="text-[9px] italic text-slate-400">{selected.facts.latin}</p>
              </div>
            )}
          </div>

          {/* Camera + display toolbar */}
          <div className="space-y-1.5 border-t border-slate-800 bg-slate-950/40 p-2">
            <div className="flex flex-wrap items-center gap-1">
              <span className="mr-0.5 text-[9px] font-bold uppercase tracking-wider text-slate-500">
                View
              </span>
              {HEART_VIEWS.filter((v) => v.id !== "reset").map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() =>
                    setView({ position: v.position, target: v.target, nonce: Date.now() })
                  }
                  className="rounded border border-slate-700 px-1.5 py-0.5 text-[9px] font-semibold text-slate-300 hover:border-sky-500 hover:text-sky-300"
                >
                  {v.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() =>
                  setView({ position: [9, 5.8, 14], target: [0.2, 0.8, 0], nonce: Date.now() })
                }
                className="inline-flex items-center gap-1 rounded border border-slate-700 px-1.5 py-0.5 text-[9px] font-semibold text-slate-300 hover:text-white"
                title="Reset camera (R)"
              >
                <RotateCcw className="h-2.5 w-2.5" /> Reset
              </button>
              <button
                type="button"
                onClick={() => setAutoRotate((v) => !v)}
                className={cn(
                  "rounded border px-1.5 py-0.5 text-[9px] font-semibold",
                  autoRotate
                    ? "border-sky-500 bg-sky-500/15 text-sky-300"
                    : "border-slate-700 text-slate-300"
                )}
              >
                Auto-rotate
              </button>
              <button
                type="button"
                onClick={() => setLabels((v) => !v)}
                className={cn(
                  "inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[9px] font-semibold",
                  labels
                    ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                    : "border-slate-700 text-slate-300"
                )}
                title="Toggle labels (L)"
              >
                <Tags className="h-2.5 w-2.5" /> Labels
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center gap-2 text-[9px] text-slate-400">
                <span className="w-12 shrink-0">Explode</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={explode}
                  onChange={(e) => setExplode(Number(e.target.value))}
                  className="h-1 flex-1 accent-sky-500"
                />
              </label>
              <label className="flex items-center gap-2 text-[9px] text-slate-400">
                <span className="w-12 shrink-0">Opacity</span>
                <input
                  type="range"
                  min={0.15}
                  max={1}
                  step={0.05}
                  value={opacity}
                  onChange={(e) => setOpacity(Number(e.target.value))}
                  className="h-1 flex-1 accent-sky-500"
                />
              </label>
            </div>
          </div>

          {/* Mode panels */}
          {mode === "tour" && step && (
            <div className="space-y-2 border-t border-slate-800 bg-slate-950/60 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-bold text-slate-100">{step.title}</p>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setTourStep((s) => Math.max(0, s - 1))}
                    className="rounded border border-slate-700 p-1 text-slate-300 hover:text-white"
                    title="Previous step"
                  >
                    <ChevronLeft className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setTourPlaying((v) => !v)}
                    className="inline-flex items-center gap-1 rounded bg-sky-600 px-2 py-1 text-[10px] font-semibold text-white"
                  >
                    {tourPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                    {tourPlaying ? "Pause" : "Play tour"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setTourStep((s) => Math.min(HEART_TOUR.length - 1, s + 1))
                    }
                    className="rounded border border-slate-700 p-1 text-slate-300 hover:text-white"
                    title="Next step"
                  >
                    <ChevronRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
              <p className="text-[11px] leading-relaxed text-slate-300">{step.body}</p>
              <div className="flex gap-1">
                {HEART_TOUR.map((t, i) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTourStep(i)}
                    className={cn(
                      "h-1 flex-1 rounded-full",
                      i <= tourStep ? "bg-sky-500" : "bg-slate-700"
                    )}
                    title={t.title}
                  />
                ))}
              </div>
              <p className="text-[9px] text-slate-500">
                Step {tourStep + 1} of {HEART_TOUR.length}
                {tourPlaying ? " · auto-advancing every 11 s" : ""}
              </p>
            </div>
          )}

          {mode === "flow" && (
            <div className="space-y-2 border-t border-slate-800 bg-slate-950/60 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold text-emerald-300">{phase.label}</p>
                  <p className="text-[9px] text-slate-400">{phase.valves}</p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setFlowPlaying((v) => !v)}
                    className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2 py-1 text-[10px] font-semibold text-white"
                  >
                    {flowPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                    {flowPlaying ? "Pause" : "Play"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPhaseIndex(0);
                      setFlowPlaying(false);
                    }}
                    className="rounded border border-slate-700 px-2 py-1 text-[10px] font-semibold text-slate-300"
                  >
                    Replay
                  </button>
                  <select
                    value={flowSpeed}
                    onChange={(e) => setFlowSpeed(Number(e.target.value))}
                    className="rounded border border-slate-700 bg-slate-900 px-1.5 py-1 text-[10px] text-slate-200"
                    title="Playback speed"
                  >
                    <option value={0.5}>0.5×</option>
                    <option value={1}>1×</option>
                    <option value={2}>2×</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {PHASES.map((p, i) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setPhaseIndex(i);
                      setFlowPlaying(false);
                    }}
                    className={cn(
                      "rounded border px-1 py-1 text-left text-[9px] font-semibold leading-tight",
                      i === phaseIndex
                        ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                        : "border-slate-800 text-slate-400 hover:text-slate-200"
                    )}
                  >
                    {i + 1}. {p.short}
                  </button>
                ))}
              </div>
              <p className="text-[10px] leading-relaxed text-slate-300">{phase.description}</p>
              <div className="grid grid-cols-2 gap-2 text-[9px] text-slate-400">
                <div className="rounded border border-slate-800 bg-slate-900/60 p-1.5">
                  <span className="block text-slate-500">Pressure / valve state</span>
                  {phase.lv}
                </div>
                <div className="rounded border border-slate-800 bg-slate-900/60 p-1.5">
                  <span className="block text-slate-500">Auscultation</span>
                  {phase.sound}
                </div>
              </div>
              {!flowPlaying && (
                <p className="text-[9px] text-slate-500">
                  Paused on this phase — the valve leaflets are held open or closed
                  to match it.
                </p>
              )}
            </div>
          )}

          {mode === "compare" && (
            <div className="space-y-2 border-t border-slate-800 bg-slate-950/60 p-3">
              <div className="flex flex-wrap items-center gap-1">
                {HEART_COMPARISONS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setPathology(c.id)}
                    className={cn(
                      "rounded border px-2 py-1 text-[10px] font-semibold",
                      pathology === c.id
                        ? "border-rose-500 bg-rose-500/15 text-rose-300"
                        : "border-slate-700 text-slate-300 hover:text-white"
                    )}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
              <p className="text-[10px] leading-relaxed text-slate-300">{comparison.description}</p>
              <table className="w-full border-collapse text-[9px]">
                <thead>
                  <tr className="text-left text-slate-500">
                    <th className="border-b border-slate-800 py-1 font-semibold">Parameter</th>
                    <th className="border-b border-slate-800 py-1 font-semibold">Normal</th>
                    <th className="border-b border-slate-800 py-1 font-semibold">{comparison.label}</th>
                  </tr>
                </thead>
                <tbody>
                  {comparison.metrics.map((m) => (
                    <tr key={m.label} className="text-slate-300">
                      <td className="border-b border-slate-900 py-1">{m.label}</td>
                      <td className="border-b border-slate-900 py-1">{m.normal}</td>
                      <td className="border-b border-slate-900 py-1 text-rose-300">{m.abnormal}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="rounded border border-amber-700/40 bg-amber-950/30 p-1.5 text-[9px] leading-relaxed text-amber-200">
                Illustrative pathological morphology, generated by changing wall
                thickness and cavity radius — not a patient scan. Use it to
                understand remodelling, not to measure a real heart.
              </p>
            </div>
          )}

          {mode === "section" && (
            <div className="space-y-2 border-t border-slate-800 bg-slate-950/60 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-bold text-slate-100">Cross-sectional planes</p>
                <div className="flex gap-1">
                  {(["x", "y", "z"] as const).map((axis) => (
                    <button
                      key={axis}
                      type="button"
                      onClick={() =>
                        setClip({ enabled: true, axis, offset: axis === "y" ? 1 : 0 })
                      }
                      className={cn(
                        "rounded border px-1.5 py-0.5 text-[9px] font-semibold",
                        clip.axis === axis && clip.enabled
                          ? "border-sky-500 bg-sky-500/15 text-sky-300"
                          : "border-slate-700 text-slate-300"
                      )}
                    >
                      {axis === "y" ? "Axial" : axis === "x" ? "Sagittal" : "Coronal"}
                    </button>
                  ))}
                </div>
              </div>
              <label className="flex items-center gap-2 text-[10px] text-slate-400">
                <span className="w-16 shrink-0">Slice depth</span>
                <input
                  type="range"
                  min={-8}
                  max={8}
                  step={0.2}
                  value={clip.offset}
                  onChange={(e) =>
                    setClip((c) => ({ ...c, enabled: true, offset: Number(e.target.value) }))
                  }
                  className="h-1 flex-1 accent-sky-500"
                />
                <span className="w-8 text-right font-mono text-slate-300">
                  {clip.offset.toFixed(1)}
                </span>
              </label>
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => setClip((c) => ({ ...c, enabled: !c.enabled }))}
                  className={cn(
                    "rounded border px-2 py-1 text-[9px] font-semibold",
                    clip.enabled
                      ? "border-sky-500 bg-sky-500/15 text-sky-300"
                      : "border-slate-700 text-slate-300"
                  )}
                >
                  {clip.enabled ? "Section on" : "Section off"}
                </button>
                <button
                  type="button"
                  onClick={() => setOpacity(0.35)}
                  className="rounded border border-slate-700 px-2 py-1 text-[9px] font-semibold text-slate-300"
                >
                  Ghost outer walls
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setClip({ enabled: false, axis: "z", offset: 0 });
                    setOpacity(1);
                  }}
                  className="rounded border border-slate-700 px-2 py-1 text-[9px] font-semibold text-slate-300"
                >
                  Restore
                </button>
              </div>
              <p className="text-[9px] leading-relaxed text-slate-500">
                Axial = superior/inferior plane (Y), coronal = anterior/posterior
                (Z), sagittal = left/right (X). Correct anatomical left is +X.
              </p>
            </div>
          )}

          {mode === "quiz" && (
            <div className="space-y-2 border-t border-slate-800 bg-slate-950/60 p-3">
              {quiz.questions.length === 0 || quiz.done ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-bold text-slate-100">
                      {quiz.questions.length === 0
                        ? "No visible structures to quiz"
                        : `Quiz complete — ${quiz.correct}/${quiz.questions.length}`}
                    </p>
                    <button
                      type="button"
                      onClick={startQuiz}
                      className="rounded bg-sky-600 px-2 py-1 text-[10px] font-semibold text-white"
                    >
                      New quiz
                    </button>
                  </div>
                  {quiz.done && (
                    <>
                      <p className="text-[10px] text-slate-300">
                        Best score: {Math.max(prefs.quizBest, quiz.correct)}/{quiz.questions.length}
                      </p>
                      {Object.keys(prefs.weak).length > 0 && (
                        <div className="rounded border border-rose-800/50 bg-rose-950/20 p-2">
                          <p className="text-[9px] font-bold uppercase tracking-wide text-rose-300">
                            Revise these
                          </p>
                          <div className="mt-1 flex flex-wrap gap-1">
                            {Object.entries(prefs.weak)
                              .sort((a, b) => b[1] - a[1])
                              .slice(0, 6)
                              .map(([id, misses]) => (
                                <button
                                  key={id}
                                  type="button"
                                  onClick={() => {
                                    const s = HEART_BY_ID[id];
                                    if (s) {
                                      ensureVisible(s);
                                      setSelectedId(id);
                                      setMobilePanel("info");
                                    }
                                  }}
                                  className="rounded border border-rose-700/50 px-1.5 py-0.5 text-[9px] text-rose-200"
                                >
                                  {HEART_BY_ID[id]?.label ?? id} ×{misses}
                                </button>
                              ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-bold text-slate-100">
                      Identify the highlighted structure
                    </p>
                    <p className="text-[10px] font-semibold text-slate-400">
                      {quiz.index + 1}/{quiz.questions.length} · score {quiz.correct}
                    </p>
                  </div>
                  <p className="text-[10px] text-slate-400">
                    The amber structure is the target. Click it on the model (or in
                    the structure tree).
                  </p>
                  {quiz.answered && (
                    <div
                      className={cn(
                        "rounded border p-2 text-[10px]",
                        quiz.answered === quiz.questions[quiz.index]?.id
                          ? "border-emerald-700/60 bg-emerald-950/30 text-emerald-200"
                          : "border-rose-700/60 bg-rose-950/30 text-rose-200"
                      )}
                    >
                      <p className="flex items-center gap-1 font-bold">
                        {quiz.answered === quiz.questions[quiz.index]?.id ? (
                          <>
                            <CheckCircle2 className="h-3 w-3" /> Correct
                          </>
                        ) : (
                          <>
                            <XCircle className="h-3 w-3" /> Not quite — it is{" "}
                            {quiz.questions[quiz.index]?.label}
                          </>
                        )}
                      </p>
                      <p className="mt-1 text-slate-200">
                        {quiz.questions[quiz.index]?.facts.highYield[0]}
                      </p>
                      <button
                        type="button"
                        onClick={nextQuizQuestion}
                        className="mt-1.5 inline-flex items-center gap-1 rounded bg-sky-600 px-2 py-1 text-[10px] font-semibold text-white"
                      >
                        Next <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                  {!quiz.answered && (
                    <button
                      type="button"
                      onClick={nextQuizQuestion}
                      className="text-[9px] text-slate-500 underline"
                    >
                      Skip this one
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* RIGHT — info panel */}
        <aside
          className={cn(
            "flex-col border-l border-slate-800 bg-[#0b1220]",
            wide
              ? "static flex"
              : cn("absolute inset-y-0 right-0 z-30 w-72 shadow-2xl", mobilePanel === "info" ? "flex" : "hidden")
          )}
        >
          <div className={cn("flex items-center justify-between border-b border-slate-800 px-2.5 py-2", wide && "hidden")}>
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Structure details
            </p>
            <button type="button" onClick={() => setMobilePanel(null)}>
              <X className="h-3.5 w-3.5 text-slate-400" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-hidden">
            <HeartInfoPanel
              structure={selected}
              beginner={beginner}
              bookmarked={Boolean(selected && prefs.bookmarks.includes(selected.id))}
              onBookmark={toggleBookmark}
              onIsolate={(id) => {
                ensureVisible(HEART_BY_ID[id]);
                setIsolated(id);
                focusStructure(id);
              }}
              onToggleHidden={toggleHidden}
              hidden={Boolean(selected && hidden.includes(selected.id))}
              onFocus={(id) => {
                ensureVisible(HEART_BY_ID[id]);
                focusStructure(id);
              }}
              onPin={pinStructure}
            />
          </div>
          {pinned && (
            <div className="border-t border-slate-800 bg-emerald-950/30 px-2 py-1 text-[9px] text-emerald-300">
              Saved to Important Points
            </div>
          )}
        </aside>
      </div>

      {/* Related learning */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-slate-950/70 px-3 py-2">
        <div className="flex items-center gap-1.5 text-[9px] text-slate-500">
          <span className="rounded bg-slate-800 px-1.5 py-0.5 font-semibold text-slate-300">
            Asset
          </span>
          Educational parametric model · not a clinical scan · content from Gray&apos;s
          Anatomy 42e, Moore 9e, Guyton &amp; Hall 14e
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => startMCQ("anatomy-heart")}
            className="rounded border border-slate-700 px-2 py-1 text-[9px] font-semibold text-slate-300 hover:border-sky-500 hover:text-sky-300"
          >
            Topic MCQs
          </button>
          <button
            type="button"
            onClick={() => setRightPanel("notes")}
            className="rounded border border-slate-700 px-2 py-1 text-[9px] font-semibold text-slate-300 hover:border-sky-500 hover:text-sky-300"
          >
            Notes
          </button>
          <button
            type="button"
            onClick={() => setCenterTab("video")}
            className="rounded border border-slate-700 px-2 py-1 text-[9px] font-semibold text-slate-300 hover:border-sky-500 hover:text-sky-300"
          >
            Lectures
          </button>
        </div>
      </div>
    </div>
  );
}
