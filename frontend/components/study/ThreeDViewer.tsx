"use client";

import { useState, useEffect, useMemo } from "react";
import dynamic from "next/dynamic";
import {
  Play,
  Pause,
  RotateCcw,
  Pin,
  Box,
  Check,
  Sparkles,
  Activity,
  Bone,
  BookOpen,
  EyeOff,
  Target,
} from "lucide-react";
import { useGLTF } from "@react-three/drei";
import AnatomyErrorBoundary from "@/components/study/AnatomyErrorBoundary";
import { ANATOMY_MODEL_URL } from "@/components/study/AnatomyModel";
import type { ThreeDConfig } from "@pg/shared/data/kb/subjects";
import {
  isVisualizationUnavailable,
  resolveVisualization,
} from "@pg/shared/data/kb/visualizations";
import InteractiveVisuals from "@/components/study/InteractiveVisuals";
import SchematicDiagram, {
  DiagramObjectives,
  DiagramQuiz,
} from "@/components/study/SchematicDiagram";
import { DIAGRAMS, hydrateConfig } from "@pg/shared/data/kb/diagrams";
import VisualizationUnavailable from "@/components/study/VisualizationUnavailable";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import StructureExplorer from "@/components/anatomy/StructureExplorer";
import SpotterQuiz from "@/components/anatomy/SpotterQuiz";
import {
  ATLAS_STRUCTURE_REGISTRY,
  getStructure,
  structuresFor,
} from "@pg/shared/data/kb/structureRegistry";

// Real segmented Z-Anatomy heart: genuine mesh with its own structure list,
// isolate controls and anatomical view presets. Kept dynamic so its loader is
// only pulled in when a heart topic is opened.
const HeartDatasetViewer = dynamic(
  () => import("@/components/anatomy/HeartDatasetViewer"),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full flex items-center justify-center bg-slate-950 text-slate-300 text-xs">
        Loading segmented heart model…
      </div>
    ),
  }
);

// Purpose-built spine: every vertebra is its own mesh with a structure
// registry, search, isolate, guided tour and identify mode. Loaded only for
// the vertebral-column topic.
const SpineLab = dynamic(() => import("@/components/anatomy/SpineLab"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[420px] flex items-center justify-center bg-slate-950 text-slate-300 text-xs">
      Building the vertebral column…
    </div>
  ),
});

const ThreeDScene = dynamic(() => import("@/components/study/ThreeDScene"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-slate-950 text-slate-300 text-xs">
      Initializing 3D WebGL viewport…
    </div>
  ),
});

interface ThreeDViewerProps {
  topicId: string;
  /** Human-readable topic title, used by the unavailable state. */
  topicTitle?: string;
  /** Absent for topics that have no visualization mapped at all. */
  config?: ThreeDConfig;
}

type ViewMode = "anatomy" | "diagram" | "schematic";
/** Study modes for the real-atlas viewer (Phase 4). */
type AtlasMode = "learn" | "practice" | "spotter";

export default function ThreeDViewer({
  topicId,
  topicTitle,
  config: rawConfig,
}: ThreeDViewerProps) {
  const { addImportantPoint } = useAppStore();
  // Diagram topics store only their diagramId; hydrate the stages and part
  // notes from the registry (memoised so the topic-change effect stays stable).
  const config = useMemo(() => hydrateConfig(rawConfig), [rawConfig]);

  // One registry decides the renderer. No renderer is ever inferred here, and
  // an unmapped topic resolves to `unavailable`, not to a default model.
  const viz = resolveVisualization(topicId, config);
  const anatomyKeys = config?.anatomyKeys ?? [];
  // Real Anatomy is available when the topic's structures are genuine nodes of
  // the shipped atlas — including simulation topics that also have an atlas
  // companion view (skull, cardiac cycle, TOF, spine, retina).
  const canAnatomy = viz.anatomyAvailable && anatomyKeys.length > 0;
  const canDiagram = Boolean(config?.proceduralModel || config?.diagramId);
  const diagramSpec = config?.diagramId ? DIAGRAMS[config.diagramId] : undefined;
  // Only a real, topic-declared asset or embed counts as a third 3D mode.
  // `proceduralModel` is a 2D teaching diagram and must never open a WebGL
  // viewport that would have to invent geometry.
  const canSchematic = Boolean(config?.modelUrl || config?.embedUrl);
  const modeCount =
    Number(canAnatomy) + Number(canDiagram) + Number(canSchematic);

  const [viewMode, setViewMode] = useState<ViewMode>(
    canAnatomy ? "anatomy" : canDiagram ? "diagram" : "schematic"
  );
  const [isPlaying, setIsPlaying] = useState(true);
  const [activeStageId, setActiveStageId] = useState<string>(
    config?.stages[0]?.id ?? ""
  );
  const [selectedPartId, setSelectedPartId] = useState<string | null>(
    anatomyKeys[0] ?? config?.partNotes[0]?.partId ?? null
  );
  const [resetSignal, setResetSignal] = useState(0);
  const [pinnedPartId, setPinnedPartId] = useState<string | null>(null);
  const [modelAttempt, setModelAttempt] = useState(0);
  // Atlas explorer state: per-structure visibility, label visibility and search.
  const [hiddenKeys, setHiddenKeys] = useState<string[]>([]);
  const [labelsOn, setLabelsOn] = useState(true);
  const [isolateId, setIsolateId] = useState<string | null>(null);
  // Learn = labels + explorer, Practice = labels off and tap to reveal,
  // Spotter = a highlighted structure the learner has to name.
  const [atlasMode, setAtlasMode] = useState<AtlasMode>("learn");
  const [practiceReveal, setPracticeReveal] = useState<string | null>(null);

  // Reset every piece of per-topic state when the topic changes, so the next
  // topic can never inherit the previous selection or camera mode.
  useEffect(() => {
    const keys = config?.anatomyKeys ?? [];
    const nextRenderer = resolveVisualization(topicId, config).rendererId;
    setActiveStageId(config?.stages[0]?.id ?? "");
    setSelectedPartId(keys[0] ?? config?.partNotes[0]?.partId ?? null);
    setPinnedPartId(null);
    setHiddenKeys([]);
    setLabelsOn(true);
    setIsolateId(null);
    setAtlasMode("learn");
    setPracticeReveal(null);
    setIsPlaying(true);
    setViewMode(
      nextRenderer === "anatomy-atlas" && keys.length > 0
        ? "anatomy"
        : config?.proceduralModel || config?.diagramId
          ? "diagram"
          : "schematic"
    );
  }, [topicId, config]);

  // Isolation is expressed as temporary hiding so the scene keeps one code path.
  const effectiveHidden = isolateId
    ? anatomyKeys.filter((key) => key !== isolateId)
    : hiddenKeys;

  // Registry entries for the structures in this topic's view; Spotter only
  // quizzes structures that are their own mesh node.
  const anatomyKeySignature = anatomyKeys.join("|");
  const atlasEntries = useMemo(
    () => structuresFor(ATLAS_STRUCTURE_REGISTRY, anatomyKeys),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [anatomyKeySignature]
  );
  const practicedEntry = practiceReveal
    ? getStructure(ATLAS_STRUCTURE_REGISTRY, practiceReveal)
    : null;

  const setStudyMode = (mode: AtlasMode) => {
    setAtlasMode(mode);
    setPracticeReveal(null);
    if (mode === "learn") setSelectedPartId(anatomyKeys[0] ?? null);
  };

  // In Practice a tap reveals the teaching panel; in Spotter the pin is
  // controlled by the quiz, so taps must not move it.
  const handleAtlasSelect = (id: string) => {
    if (atlasMode === "spotter") return;
    setSelectedPartId(id);
    if (atlasMode === "practice") setPracticeReveal(id);
  };

  // Unmapped topic: labelled unavailable state, never another topic's model.
  if (!config || isVisualizationUnavailable(viz)) {
    return (
      <VisualizationUnavailable
        topicTitle={topicTitle ?? config?.title ?? topicId}
        reason={viz.reason}
      />
    );
  }

  // /models/heart-zanatomy.glb is a real segmented Z-Anatomy heart, so the heart
  // topic renders it rather than a schematic.
  if (viz.rendererId === "heart-dataset") {
    return (
      <HeartDatasetViewer
        notes={config.partNotes}
        stages={config.stages}
        summary={config.summary}
      />
    );
  }

  // Spine-lab is a complete learning environment of its own (3D viewer +
  // explorer + teaching panel), not a mode of the generic scene.
  if (viz.rendererId === "spine-lab") {
    return <SpineLab title={config.title} summary={config.summary} />;
  }

  const isAnatomy = viewMode === "anatomy" && canAnatomy;
  // The thoracolumbar diagram is rendered from a GLB, so Reset View applies.
  const is3dSpineDiagram =
    viewMode === "diagram" && config.proceduralModel === "thoracolumbar-spine";
  const activeStage = config.stages.find((s) => s.id === activeStageId);
  // Notes apply in every mode: in Real Anatomy a note is keyed by the anatomy
  // catalog key, in the diagram/schematic modes by the model's part id.
  const activePart = config.partNotes.find((p) => p.partId === selectedPartId);

  const handlePinPart = () => {
    if (!activePart) return;
    const text = activePart.highYieldTip
      ? `${activePart.name}: ${activePart.note} (Tip: ${activePart.highYieldTip})`
      : `${activePart.name}: ${activePart.note}`;
    addImportantPoint({
      topicId,
      text,
    });
    setPinnedPartId(activePart.partId);
    setTimeout(() => setPinnedPartId(null), 2000);
  };

  const modeButton = (
    mode: ViewMode,
    label: string,
    Icon: typeof Box,
    show: boolean
  ) =>
    show ? (
      <button
        key={mode}
        onClick={() => {
          setViewMode(mode);
          if (mode === "anatomy") setSelectedPartId(anatomyKeys[0] ?? null);
          else if (mode === "diagram") {
            setSelectedPartId(config.partNotes[0]?.partId ?? null);
          }
        }}
        className={cn(
          "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors",
          viewMode === mode
            ? "bg-[#1D4ED8] text-white"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        <Icon className="w-3.5 h-3.5" />
        {label}
      </button>
    ) : null;

  return (
    <div className="w-full flex flex-col gap-3">
      {/* Sub-mode Switcher: Real Anatomy vs Interactive Diagram vs Schematic */}
      {modeCount > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center rounded-lg border border-border bg-card p-0.5 gap-0.5">
            {modeButton("anatomy", "Real Anatomy", Bone, canAnatomy)}
            {modeButton("diagram", "Interactive Diagram", Activity, canDiagram)}
            {modeButton("schematic", "External Model", Box, canSchematic)}
          </div>
          <span className="text-[11px] text-muted-foreground hidden sm:inline">
            {config.title}
          </span>
        </div>
      )}

      {/* Study mode: Learn / Practice / Spotter (real atlas only) */}
      {isAnatomy && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label="Study mode"
            className="inline-flex items-center rounded-lg border border-border bg-card p-0.5 gap-0.5"
          >
            {(
              [
                { id: "learn", label: "Learn", Icon: BookOpen },
                { id: "practice", label: "Practice", Icon: EyeOff },
                { id: "spotter", label: "Spotter", Icon: Target },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setStudyMode(id)}
                aria-pressed={atlasMode === id}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors",
                  atlasMode === id
                    ? "bg-[#1D4ED8] text-white"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>
          <span className="text-[11px] text-muted-foreground">
            {atlasMode === "learn"
              ? "Labels on · click a structure to read it"
              : atlasMode === "practice"
                ? "Labels hidden · tap a structure to reveal it"
                : "Name the highlighted structure"}
          </span>
        </div>
      )}

      {/* Main Visualization Viewport */}
      <div className="relative w-full min-h-[265px] aspect-[4/3] sm:aspect-video overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
        <div className="absolute inset-0">
          {isAnatomy ? (
            <AnatomyErrorBoundary
              key={`${topicId}-${modelAttempt}`}
              topicTitle={config.title}
              onOpenSchematic={
                canSchematic ? () => setViewMode("schematic") : undefined
              }
              onRetry={() => {
                useGLTF.clear(ANATOMY_MODEL_URL);
                setModelAttempt((n) => n + 1);
              }}
            >
              <ThreeDScene
                config={config}
                rendererId="anatomy-atlas"
                isPlaying={isPlaying}
                activeStageId={activeStageId}
                selectedPartId={selectedPartId}
                onSelectPart={handleAtlasSelect}
                resetSignal={resetSignal}
                anatomyKeys={anatomyKeys}
                hiddenKeys={effectiveHidden}
                showLabels={atlasMode === "learn" && labelsOn}
              />
            </AnatomyErrorBoundary>
          ) : viewMode === "diagram" && canDiagram ? (
            diagramSpec ? (
              <SchematicDiagram
                spec={diagramSpec}
                isPlaying={isPlaying}
                activeStageId={activeStageId}
                selectedPartId={selectedPartId}
                onSelectPart={setSelectedPartId}
                onSelectStage={setActiveStageId}
              />
            ) : (
              <InteractiveVisuals
                modelType={config.proceduralModel!}
                isPlaying={isPlaying}
                activeStageId={activeStageId}
                selectedPartId={selectedPartId}
                onSelectPart={setSelectedPartId}
                onSelectStage={setActiveStageId}
                resetSignal={resetSignal}
              />
            )
          ) : viewMode === "schematic" && viz.rendererId === "embed" ? (
            <iframe
              src={config.embedUrl}
              title={config.title}
              allow="autoplay; fullscreen; xr-spatial-tracking"
              allowFullScreen
              className="w-full h-full border-0"
            />
          ) : canSchematic ? (
            <ThreeDScene
              config={config}
              rendererId={viz.rendererId}
              isPlaying={isPlaying}
              activeStageId={activeStageId}
              selectedPartId={selectedPartId}
              onSelectPart={setSelectedPartId}
              resetSignal={resetSignal}
            />
          ) : (
            <VisualizationUnavailable
              topicTitle={config.title}
              reason="This viewing mode is not available for the topic's mapped resource."
            />
          )}
        </div>
      </div>

      {/* Learning Controls Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {!isAnatomy && (
            <button
              onClick={() => setIsPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF] transition-colors"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  Play
                </>
              )}
            </button>
          )}

          {/* The Denis spine diagram is a real mesh scene, so it needs the same
              camera reset as the atlas view. */}
          {(viewMode !== "diagram" || is3dSpineDiagram) && (
            <button
              onClick={() => setResetSignal((n) => n + 1)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-border bg-card text-foreground hover:bg-muted transition-colors"
              title="Reset camera view"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset View
            </button>
          )}

          <span className="text-[11px] text-muted-foreground">
            {isAnatomy
              ? "Drag to rotate · scroll to zoom · click a structure"
              : viewMode === "diagram"
                ? "Click a structure or phase marker"
                : "Drag to orbit · click a labelled part"}
          </span>
        </div>

        {/* Stage Selector (all modes; in Real Anatomy a stage also selects its structure) */}
        {config.stages.length > 0 && (
          <div className="flex flex-wrap items-center gap-1">
            {config.stages.map((stage) => (
              <button
                key={stage.id}
                onClick={() => {
                  setActiveStageId(stage.id);
                  if (
                    isAnatomy &&
                    atlasMode === "learn" &&
                    stage.presetKey &&
                    anatomyKeys.includes(stage.presetKey)
                  ) {
                    setSelectedPartId(stage.presetKey);
                  }
                }}
                className={cn(
                  "px-2.5 py-1 rounded-md text-xs font-medium border transition-colors",
                  activeStageId === stage.id
                    ? "bg-blue-50 dark:bg-blue-950/60 border-[#1D4ED8] text-[#1D4ED8] dark:text-blue-300"
                    : "bg-card border-border text-muted-foreground hover:text-foreground"
                )}
              >
                {stage.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Real anatomy: Learn shows the explorer, Practice reveals on tap,
          Spotter runs the identification quiz. */}
      {isAnatomy && atlasMode === "practice" && (
        <div className="rounded-xl border border-border bg-card p-3.5 space-y-2">
          {practicedEntry ? (
            <>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-semibold text-foreground">
                  {practicedEntry.label}
                </p>
                <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  {practicedEntry.kind} · {practicedEntry.region}
                </span>
              </div>
              <p className="text-[11.5px] leading-relaxed text-foreground/80">
                {practicedEntry.location} · {practicedEntry.morphology}
              </p>
              {practicedEntry.clinical && (
                <p className="text-[11.5px] leading-relaxed text-foreground/75">
                  <span className="font-semibold">Clinical: </span>
                  {practicedEntry.clinical}
                </p>
              )}
              {practicedEntry.exam && (
                <p className="text-[11.5px] leading-relaxed text-foreground/75">
                  <span className="font-semibold">Exam point: </span>
                  {practicedEntry.exam}
                </p>
              )}
              <button
                type="button"
                onClick={() => {
                  setPracticeReveal(null);
                  setSelectedPartId(null);
                }}
                className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted"
              >
                Practise another structure
              </button>
            </>
          ) : (
            <p className="text-xs leading-relaxed text-muted-foreground">
              Practice: the labels are hidden. Tap any structure in the model to
              reveal its name and teaching note.
            </p>
          )}
        </div>
      )}

      {isAnatomy && atlasMode === "spotter" && (
        <SpotterQuiz
          scope={topicId}
          entries={atlasEntries}
          onTargetChange={setSelectedPartId}
        />
      )}

      {isAnatomy && atlasMode === "learn" && (
        <StructureExplorer
          registry={ATLAS_STRUCTURE_REGISTRY}
          ids={anatomyKeys}
          selectedId={selectedPartId}
          onSelect={setSelectedPartId}
          hiddenIds={effectiveHidden}
          onToggleHidden={(key) =>
            setHiddenKeys((current) =>
              current.includes(key)
                ? current.filter((k) => k !== key)
                : [...current, key]
            )
          }
          isolatedId={isolateId}
          onToggleIsolate={(id) => setIsolateId(id)}
          labelsOn={labelsOn}
          onToggleLabels={() => setLabelsOn((on) => !on)}
          onShowAll={() => {
            setHiddenKeys([]);
            setIsolateId(null);
          }}
          actions={
            activePart ? (
              <div className="space-y-1.5">
                <p className="text-[11.5px] leading-relaxed text-amber-900/90 dark:text-amber-200/90">
                  <span className="font-semibold">Topic note: </span>
                  {activePart.note}
                </p>
                <button
                  onClick={handlePinPart}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors",
                    pinnedPartId === activePart.partId
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : "bg-white dark:bg-slate-900 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200 hover:bg-amber-100"
                  )}
                >
                  {pinnedPartId === activePart.partId ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Pinned
                    </>
                  ) : (
                    <>
                      <Pin className="w-3.5 h-3.5" />
                      Pin to Important Points
                    </>
                  )}
                </button>
              </div>
            ) : undefined
          }
        />
      )}

      {/* Diagram learning objectives and self-assessment */}
      {diagramSpec && viewMode === "diagram" && (
        <>
          <DiagramObjectives spec={diagramSpec} />
          <DiagramQuiz spec={diagramSpec} />
        </>
      )}

      {/* Active Stage Explanation (all modes) */}
      {activeStage && (
        <div className="rounded-lg border border-border bg-muted/30 px-3.5 py-2.5 text-xs text-foreground/85">
          <span className="font-semibold text-foreground">{activeStage.label}: </span>
          {activeStage.description}
        </div>
      )}

      {/* Structure / Part Selector + High-Yield Note + Pin to Important Points */}
      {!isAnatomy && config.partNotes.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-3.5 space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mr-1">
              Structures:
            </span>
            {config.partNotes.map((part) => (
              <button
                key={part.partId}
                onClick={() => setSelectedPartId(part.partId)}
                className={cn(
                  "px-2.5 py-1 rounded-full text-xs font-medium border transition-colors",
                  selectedPartId === part.partId
                    ? "bg-amber-100 dark:bg-amber-900/40 border-amber-400 text-amber-900 dark:text-amber-200"
                    : "bg-background border-border text-muted-foreground hover:text-foreground"
                )}
              >
                {part.name}
              </button>
            ))}
          </div>

          {activePart && (
            <div className="rounded-lg border border-amber-200 dark:border-amber-800/50 bg-amber-50/70 dark:bg-amber-950/20 p-3 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-amber-950 dark:text-amber-100">
                  {activePart.name}
                </p>
                <p className="text-xs text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
                  {activePart.note}
                </p>
                {activePart.clinical && (
                  <p className="text-[11.5px] text-amber-900/80 dark:text-amber-200/80 leading-relaxed">
                    <span className="font-semibold">Clinical: </span>
                    {activePart.clinical}
                  </p>
                )}
                {activePart.exam && (
                  <p className="text-[11.5px] text-amber-900/80 dark:text-amber-200/80 leading-relaxed">
                    <span className="font-semibold">Exam point: </span>
                    {activePart.exam}
                  </p>
                )}
                {activePart.highYieldTip && (
                  <p className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-800 dark:text-amber-300 pt-0.5">
                    <Sparkles className="w-3 h-3 shrink-0" />
                    {activePart.highYieldTip}
                  </p>
                )}
              </div>

              <button
                onClick={handlePinPart}
                className={cn(
                  "shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors",
                  pinnedPartId === activePart.partId
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-white dark:bg-slate-900 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200 hover:bg-amber-100"
                )}
              >
                {pinnedPartId === activePart.partId ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    Pinned
                  </>
                ) : (
                  <>
                    <Pin className="w-3.5 h-3.5" />
                    Pin to Important Points
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
