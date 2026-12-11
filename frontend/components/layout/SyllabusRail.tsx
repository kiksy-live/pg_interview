"use client";

import { useState, useEffect, useCallback } from "react";
import { Search, Video, ChevronDown, Box } from "lucide-react";
import * as Accordion from "@radix-ui/react-accordion";
import { SUBJECTS, Phase } from "@pg/shared/data/kb/subjects";
import type { Subject, Topic } from "@pg/shared/data/kb/subjects";
import { getVideosForTopic } from "@pg/shared/data/kb/videos";
import { getPYQsByTopic } from "@pg/shared/data/kb/pyqs";
import {
  getQuizScores as readQuizScores,
  getViewedTopicIds,
  markTopicStudied,
  PROGRESS_EVENT,
} from "@/lib/learning-progress";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const PHASES: { key: Phase | "all"; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pre-clinical", label: "Pre-Clinical" },
  { key: "para-clinical", label: "Para-Clinical" },
  { key: "clinical", label: "Clinical" },
];

const matchesSearch = (subject: Subject, query: string) =>
  subject.name.toLowerCase().includes(query) ||
  subject.topics.some((t) => t.title.toLowerCase().includes(query));

interface SyllabusRailProps {
  onTopicSelect?: () => void;
}

export default function SyllabusRail({ onTopicSelect }: SyllabusRailProps = {}) {
  const {
    syllabusCollapsed,
    selectedTopic,
    mcqTopicId,
    setSelectedSubject,
    setSelectedTopic,
    setSelectedVideo,
  } = useAppStore();

  const [phaseFilter, setPhaseFilter] = useState<Phase | "all">("all");
  const [search, setSearch] = useState("");
  const [viewedTopics, setViewedTopics] = useState<Set<string>>(new Set());
  const [quizScores, setQuizScores] = useState<Record<string, string>>({});
  const [openSubjects, setOpenSubjects] = useState<string[]>([]);

  // Load viewed state and quiz scores from the active student's document.
  useEffect(() => {
    const refresh = () => {
      const viewed = new Set(getViewedTopicIds());
      const scores: Record<string, string> = {};
      for (const [topicId, score] of Object.entries(readQuizScores())) {
        scores[topicId] = `${score.correct}/${score.total}`;
      }
      setViewedTopics(viewed);
      setQuizScores(scores);
    };
    refresh();
    window.addEventListener(PROGRESS_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(PROGRESS_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [selectedTopic, mcqTopicId]);

  const handleTopicClick = useCallback(
    (subject: Subject, topic: Topic) => {
      setSelectedSubject(subject);
      setSelectedTopic(topic);

      // Auto-select first video for this topic
      const videos = getVideosForTopic(topic.id);
      setSelectedVideo(videos.length > 0 ? videos[0] : null);

      // Mark as viewed and remember it in the student's recent list.
      markTopicStudied(topic.id, subject.id);
      setViewedTopics((prev) => new Set(prev).add(topic.id));

      // On phone/tablet, auto-switch to center stage
      onTopicSelect?.();
    },
    [setSelectedSubject, setSelectedTopic, setSelectedVideo, onTopicSelect]
  );

  const filteredSubjects = SUBJECTS.filter((s) => {
    if (phaseFilter !== "all" && s.phase !== phaseFilter) return false;
    if (search.trim()) return matchesSearch(s, search.toLowerCase());
    return true;
  });

  // Auto-expand matching subjects while searching so results are actually visible
  useEffect(() => {
    const q = search.trim().toLowerCase();
    if (!q) return;
    setOpenSubjects(
      SUBJECTS.filter((s) => matchesSearch(s, q)).map((s) => s.id)
    );
  }, [search]);

  return (
    <aside
      className={cn(
        "flex flex-col h-full bg-background lg:border-r border-border transition-all duration-300 overflow-hidden shrink-0",
        "w-full",
        syllabusCollapsed ? "lg:w-0" : "lg:w-72 xl:w-80"
      )}
    >
      <div className={cn("flex flex-col h-full overflow-hidden", syllabusCollapsed && "lg:hidden")}>
          {/* Phase Filter Tabs */}
          <div className="flex gap-0.5 p-2 border-b border-border shrink-0 bg-muted/30">
            {PHASES.map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setPhaseFilter(key)}
                className={cn(
                  "flex-1 text-[10px] font-medium py-1 px-1.5 rounded transition-colors",
                  phaseFilter === key
                    ? "bg-[#1D4ED8] text-white"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                )}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="px-3 py-2 shrink-0 border-b border-border">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search subjects & topics…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-9 lg:h-8 pl-8 pr-3 text-base sm:text-xs rounded-md border border-border bg-background focus:outline-none focus:ring-1 focus:ring-[#1D4ED8] placeholder:text-muted-foreground"
              />
            </div>
          </div>

          {/* Subject Accordion */}
          <div className="flex-1 overflow-y-auto">
            <Accordion.Root
              type="multiple"
              className="w-full"
              value={openSubjects}
              onValueChange={setOpenSubjects}
            >
              {filteredSubjects.map((subject) => {
                const filteredTopics =
                  search.trim()
                    ? subject.topics.filter((t) =>
                        t.title.toLowerCase().includes(search.toLowerCase())
                      )
                    : subject.topics;

                return (
                  <Accordion.Item key={subject.id} value={subject.id}>
                    <Accordion.Header>
                      <Accordion.Trigger
                        className={cn(
                          "group flex w-full items-center gap-2 px-3 py-2.5 text-left",
                          "hover:bg-muted/50 transition-colors",
                          "border-b border-border/50"
                        )}
                      >
                        {/* Color Badge Dot */}
                        <span
                          className={cn(
                            "h-2.5 w-2.5 rounded-full shrink-0",
                            subject.color
                          )}
                        />
                        <span className="flex-1 text-sm font-medium text-foreground truncate">
                          {subject.name}
                        </span>
                        <span className="text-[10px] text-muted-foreground shrink-0">
                          {filteredTopics.length}
                        </span>
                        <ChevronDown className="h-3.5 w-3.5 text-muted-foreground shrink-0 transition-transform duration-200 group-data-[state=open]:rotate-180" />
                      </Accordion.Trigger>
                    </Accordion.Header>
                    <Accordion.Content className="overflow-hidden data-[state=open]:animate-accordion-down data-[state=closed]:animate-accordion-up">
                      <div className="py-1 bg-muted/20">
                        {filteredTopics.map((topic) => {
                          const videos = getVideosForTopic(topic.id);
                          const hasVideos = videos.length > 0;
                          const pyqCount = getPYQsByTopic(topic.id).length;
                          const isViewed = viewedTopics.has(topic.id);
                          const isSelected = selectedTopic?.id === topic.id;

                          return (
                            <button
                              key={topic.id}
                              onClick={() => handleTopicClick(subject, topic)}
                              className={cn(
                                "w-full flex items-center gap-2 px-4 py-2 text-left",
                                "hover:bg-muted/60 transition-colors",
                                isSelected &&
                                  "bg-[#1D4ED8]/10 border-l-2 border-[#1D4ED8]",
                                !isSelected && "border-l-2 border-transparent"
                              )}
                            >
                              {/* Completion dot */}
                              <span
                                className={cn(
                                  "h-1.5 w-1.5 rounded-full shrink-0 mt-0.5",
                                  isViewed
                                    ? "bg-green-500"
                                    : "bg-muted-foreground/30"
                                )}
                              />

                              <span
                                className={cn(
                                  "flex-1 text-xs leading-tight",
                                  isSelected
                                    ? "text-[#1D4ED8] font-semibold"
                                    : "text-foreground/80"
                                )}
                              >
                                {topic.title}
                              </span>

                              <div className="flex items-center gap-1 shrink-0">
                                {/* 3D Interactive badge */}
                                {topic.threeDConfig && (
                                  <span
                                    title="3D Interactive Model Available"
                                    className="text-blue-600 dark:text-blue-400"
                                  >
                                    <Box className="h-3 w-3 shrink-0" />
                                  </span>
                                )}

                                {/* HY Badge */}
                                {topic.highYield && (
                                  <span className="text-[9px] font-bold px-1 py-0.5 rounded bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400">
                                    HY
                                  </span>
                                )}

                                {/* Video icon */}
                                {hasVideos && (
                                  <Video className="h-3 w-3 text-blue-500 shrink-0" />
                                )}

                                {/* Latest quiz score pill */}
                                {quizScores[topic.id] && (
                                  <span className="text-[9px] font-mono font-semibold px-1 py-0.5 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                                    {quizScores[topic.id]}
                                  </span>
                                )}

                                {/* PYQ count chip */}
                                {pyqCount > 0 && (
                                  <span className="text-[9px] font-mono font-medium px-1 py-0.5 rounded bg-muted text-muted-foreground">
                                    {pyqCount}Q
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </Accordion.Content>
                  </Accordion.Item>
                );
              })}
            </Accordion.Root>

            {filteredSubjects.length === 0 && (
              <div className="p-6 text-center text-sm text-muted-foreground">
                No subjects match your search.
              </div>
            )}
          </div>
        </div>
    </aside>
  );
}
