"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Video, Box, ListTree, PlayCircle, PenTool } from "lucide-react";
import TopBar from "@/components/layout/TopBar";
import SyllabusRail from "@/components/layout/SyllabusRail";
import RightDrawer from "@/components/layout/RightDrawer";
import VideoPlayer from "@/components/study/VideoPlayer";
import VideoList from "@/components/study/VideoList";
import TopicCard from "@/components/study/TopicCard";
import ActionBar from "@/components/study/ActionBar";
import { useAppStore } from "@/lib/store";
import { markTopicStudied } from "@/lib/learning-progress";
import { SUBJECTS } from "@pg/shared/data/kb/subjects";
import { getVideosForTopic } from "@pg/shared/data/kb/videos";
import { cn } from "@/lib/utils";

const ThreeDViewer = dynamic(() => import("@/components/study/ThreeDViewer"), {
  ssr: false,
  loading: () => (
    <div className="w-full aspect-video rounded-xl border border-border bg-slate-950/90 flex items-center justify-center text-xs text-slate-300">
      Loading interactive visual…
    </div>
  ),
});

const MCQRunner = dynamic(
  () => import("@/components/mcq/MCQRunner").then((m) => m.MCQRunner),
  {
    loading: () => (
      <div className="rounded-xl border border-border bg-card p-8 text-center text-xs text-muted-foreground animate-pulse">
        Loading Topic MCQ Quiz…
      </div>
    ),
  }
);

const VivaChat = dynamic(
  () => import("@/components/viva/VivaChat").then((m) => m.VivaChat),
  {
    loading: () => (
      <div className="rounded-xl border border-border bg-card p-8 text-center text-xs text-muted-foreground animate-pulse">
        Loading Viva Examiner…
      </div>
    ),
  }
);

type MobileTab = "syllabus" | "center" | "scratchpad";

export default function StudyPage() {
  const {
    selectedSubject, selectedTopic, selectedVideo,
    setSelectedSubject, setSelectedTopic, setSelectedVideo,
    centerTab, setCenterTab,
    addImportantPoint, setRightPanel,
    mcqTopicId, vivaTopicId,
    clearMCQ, clearViva,
    _hasHydrated,
  } = useAppStore();

  const [mobileTab, setMobileTab] = useState<MobileTab>("center");
  const prevTopicIdRef = useRef<string | null>(selectedTopic?.id ?? null);

  // Switch to center stage on mobile/tablet whenever topic changes (e.g. from Search modal)
  useEffect(() => {
    const nextId = selectedTopic?.id ?? null;
    if (prevTopicIdRef.current && nextId && prevTopicIdRef.current !== nextId) {
      setMobileTab("center");
    }
    prevTopicIdRef.current = nextId;
  }, [selectedTopic?.id]);

  // Re-derive the saved selection from the knowledge base on load. The store
  // persists whole Topic objects, so a topic saved before it gained a 3D config
  // would otherwise keep rendering without its Interactive Visual tab forever.
  const kbSyncedRef = useRef(false);
  useEffect(() => {
    if (!_hasHydrated || kbSyncedRef.current) return;
    kbSyncedRef.current = true;

    const defaultSubject = SUBJECTS.find((s) => s.id === "physiology") ?? SUBJECTS[0];
    const subject =
      SUBJECTS.find((s) => s.id === selectedSubject?.id) ??
      SUBJECTS.find((s) => s.topics.some((t) => t.id === selectedTopic?.id)) ??
      defaultSubject;
    const topic =
      subject.topics.find((t) => t.id === selectedTopic?.id) ??
      (subject.id === defaultSubject.id
        ? subject.topics.find((t) => t.id === "physiology-cardiac-cycle")
        : undefined) ??
      subject.topics[0];

    setSelectedSubject(subject);
    setSelectedTopic(topic);
    if (!selectedVideo || selectedVideo.topicId !== topic.id) {
      const vids = getVideosForTopic(topic.id);
      setSelectedVideo(vids[0] ?? null);
    }
  }, [
    _hasHydrated,
    selectedSubject,
    selectedTopic,
    selectedVideo,
    setSelectedSubject,
    setSelectedTopic,
    setSelectedVideo,
  ]);

  // If MCQ or Viva is active, switch to center tab on mobile
  useEffect(() => {
    if (mcqTopicId || vivaTopicId) setMobileTab("center");
  }, [mcqTopicId, vivaTopicId]);

  // Remember the topic in the active student's recent list, including when it
  // was opened from search, a dashboard card or a deep link.
  useEffect(() => {
    if (!_hasHydrated || !selectedTopic) return;
    markTopicStudied(selectedTopic.id, selectedSubject?.id);
  }, [_hasHydrated, selectedTopic, selectedSubject]);

  const handleTimestampPin = (ts: string) => {
    if (!selectedTopic) return;
    addImportantPoint({
      topicId: selectedTopic.id,
      text: `Pinned moment from ${selectedVideo?.title ?? selectedTopic.title}`,
      timestamp: ts,
    });
    setRightPanel("notes");
  };

  // Every topic gets the Interactive Visual tab: a topic with no verified
  // resource must say so explicitly instead of hiding the gap (or showing an
  // unrelated model). The viewer renders the labelled unavailable state.

  // What to render in center — derived from store flags, not mode
  const showMCQ = Boolean(mcqTopicId);
  const showViva = Boolean(vivaTopicId) && !showMCQ;

  const activeTopicId =
    showMCQ ? mcqTopicId! :
      showViva ? vivaTopicId! :
        selectedTopic?.id ?? null;

  return (
    <div className="flex flex-col h-full w-full overflow-hidden bg-[#F8FAFC] dark:bg-[#0B1120]">
      <TopBar />

      {/* Mobile & Tablet Section Tab Switcher (<1024px) */}
      <div className="flex lg:hidden border-b border-border bg-background px-2 py-1.5 gap-1 shrink-0">
        {(
          [
            { key: "syllabus", label: "Syllabus", Icon: ListTree },
            { key: "center", label: "Video & Quiz", Icon: PlayCircle },
            { key: "scratchpad", label: "Notes & Board", Icon: PenTool },
          ] as { key: MobileTab; label: string; Icon: typeof ListTree }[]
        ).map(({ key, label, Icon }) => (
          <button
            key={key}
            onClick={() => setMobileTab(key)}
            className={cn(
              "flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-1 rounded-lg text-[11px] font-semibold transition-colors",
              mobileTab === key
                ? "bg-[#1D4ED8] text-white"
                : "text-muted-foreground hover:bg-muted"
            )}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{label}</span>
          </button>
        ))}
      </div>

      {/* Main 3-Zone Workspace */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Zone 1: Left Syllabus Rail */}
        <div
          className={cn(
            "h-full shrink-0",
            mobileTab === "syllabus" ? "flex w-full lg:w-auto" : "hidden lg:flex"
          )}
        >
          <SyllabusRail onTopicSelect={() => setMobileTab("center")} />
        </div>

        {/* Zone 2: Center Learning Stage */}
        <main
          className={cn(
            "flex-1 min-w-0 h-full overflow-y-auto scrollbar-thin p-3 sm:p-4 lg:p-6 pb-6",
            mobileTab === "center" ? "block" : "hidden lg:block"
          )}
        >
          <div
            className={cn(
              "max-w-4xl mx-auto",
              showViva && activeTopicId ? "h-full flex flex-col" : "space-y-5"
            )}
          >
            {showMCQ && activeTopicId ? (
              <MCQRunner
                topicId={activeTopicId}
                onClose={() => clearMCQ()}
              />
            ) : showViva && activeTopicId ? (
              <VivaChat
                topicId={activeTopicId}
                onClose={() => clearViva()}
              />
            ) : (
              <>
                {/* Center Stage Media Tabs */}
                {selectedTopic && (
                  <div className="flex items-center gap-2">
                    <div className="inline-flex items-center bg-card border border-border rounded-lg p-1 gap-1">
                      <button
                        onClick={() => setCenterTab("video")}
                        className={cn(
                          "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors",
                          centerTab === "video"
                            ? "bg-[#1D4ED8] text-white"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        <Video className="w-3.5 h-3.5" />
                        Video Lecture
                      </button>
                      <button
                        onClick={() => setCenterTab("3d")}
                        className={cn(
                          "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors",
                          centerTab === "3d"
                            ? "bg-[#1D4ED8] text-white"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        <Box className="w-3.5 h-3.5" />
                        Interactive Visual
                      </button>
                    </div>
                  </div>
                )}

                {centerTab === "3d" && selectedTopic ? (
                  <ThreeDViewer
                    topicId={selectedTopic.id}
                    topicTitle={selectedTopic.title}
                    config={selectedTopic.threeDConfig}
                  />
                ) : (
                  <VideoPlayer
                    video={selectedVideo}
                    topicTitle={selectedTopic?.title ?? null}
                    onTimestampPin={handleTimestampPin}
                  />
                )}

                {selectedSubject && selectedTopic && centerTab === "video" && (
                  <VideoList
                    subjectId={selectedSubject.id}
                    topicId={selectedTopic.id}
                    topicTitle={selectedTopic.title}
                  />
                )}

                <TopicCard topicId={selectedTopic?.id ?? null} />
                <ActionBar topicId={selectedTopic?.id ?? null} />
              </>
            )}
          </div>
        </main>

        {/* Zone 3: Right Dual-Mode Scratchpad */}
        <div
          className={cn(
            "h-full shrink-0",
            mobileTab === "scratchpad" ? "flex w-full lg:w-auto" : "hidden lg:flex"
          )}
        >
          <RightDrawer onTimestampSeek={() => setMobileTab("center")} />
        </div>
      </div>
    </div>
  );
}
