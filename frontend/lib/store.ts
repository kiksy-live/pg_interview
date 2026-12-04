// ============================================================
// Global State — Zustand store
// ============================================================

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { SUBJECTS, type Subject, type Topic } from "@pg/shared/data/kb/subjects";
import { getVideosForTopic, type VideoLink } from "@pg/shared/data/kb/videos";

export type AppMode = "study" | "pyq" | "viva";
export type RightPanelMode = "notes" | "whiteboard";

export interface ImportantPoint {
  id: string;
  text: string;
  topicId: string;
  timestamp?: string;
  createdAt: number;
}

export interface Note {
  id: string;
  topicId: string;
  content: string;
  updatedAt: number;
}

interface AppState {
  // Navigation
  mode: AppMode;
  selectedSubject: Subject | null;
  selectedTopic: Topic | null;
  selectedVideo: VideoLink | null;
  rightPanel: RightPanelMode;
  centerTab: "video" | "3d";
  syllabusCollapsed: boolean;
  rightPanelCollapsed: boolean;
  focusMode: boolean;

  // Video player
  currentTimestamp: number;
  seekTimestamp: number | null;
  videoSpeed: number;

  // Notes & important points (persisted)
  notes: Note[];
  importantPoints: ImportantPoint[];

  // MCQ / Viva inline session (study page only)
  mcqTopicId: string | null;
  vivaTopicId: string | null;

  // Hydration state (not persisted)
  _hasHydrated: boolean;
  setHasHydrated: (v: boolean) => void;

  // Actions
  setMode: (mode: AppMode) => void;
  setSelectedSubject: (s: Subject | null) => void;
  setSelectedTopic: (t: Topic | null) => void;
  setSelectedVideo: (v: VideoLink | null) => void;
  /**
   * Replace the persisted selection objects with the current knowledge-base
   * instances. Persisted state holds whole Topic/Subject/video objects, so a
   * topic edited in the KB (new 3D config, new summary, new title) would keep
   * rendering its old copy until this runs on rehydrate.
   */
  refreshSelectionFromKb: () => void;
  setRightPanel: (p: RightPanelMode) => void;
  setCenterTab: (tab: "video" | "3d") => void;
  toggleSyllabus: () => void;
  toggleRightPanel: () => void;
  toggleFocusMode: () => void;
  setCurrentTimestamp: (s: number) => void;
  setSeekTimestamp: (s: number | null) => void;
  setVideoSpeed: (s: number) => void;
  addImportantPoint: (p: Omit<ImportantPoint, "id" | "createdAt">) => void;
  removeImportantPoint: (id: string) => void;
  upsertNote: (note: Omit<Note, "id" | "updatedAt">) => void;
  startMCQ: (topicId: string) => void;
  startViva: (topicId: string) => void;
  clearMCQ: () => void;
  clearViva: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      mode: "study",
      selectedSubject: null,
      selectedTopic: null,
      selectedVideo: null,
      rightPanel: "notes",
      centerTab: "video",
      syllabusCollapsed: false,
      rightPanelCollapsed: false,
      focusMode: false,
      currentTimestamp: 0,
      seekTimestamp: null,
      videoSpeed: 1,
      notes: [],
      importantPoints: [],
      mcqTopicId: null,
      vivaTopicId: null,
      _hasHydrated: false,
      setHasHydrated: (_hasHydrated) => set({ _hasHydrated }),

      setMode: (mode) => set({ mode }),
      setSelectedSubject: (selectedSubject) => set({ selectedSubject }),
      // Switching topic closes any running quiz/viva, but re-selecting the same
      // topic must not: the study page re-derives the saved selection from the
      // knowledge base on mount, which would otherwise cancel a quiz started
      // from another route (e.g. "Practice Topic Quiz" on the PYQ page).
      setSelectedTopic: (selectedTopic) =>
        set((s) => ({
          selectedTopic,
          centerTab: "video",
          seekTimestamp: null,
          ...(s.selectedTopic?.id === (selectedTopic?.id ?? null)
            ? {}
            : { mcqTopicId: null, vivaTopicId: null }),
        })),
      setSelectedVideo: (selectedVideo) =>
        set({ selectedVideo, seekTimestamp: null }),
      refreshSelectionFromKb: () =>
        set((s) => {
          const subject = s.selectedSubject
            ? SUBJECTS.find((x) => x.id === s.selectedSubject!.id) ?? null
            : null;
          const topic = s.selectedTopic
            ? SUBJECTS.flatMap((x) => x.topics).find(
                (t) => t.id === s.selectedTopic!.id
              ) ?? null
            : null;
          // Keep the video only if it still belongs to the current topic and
          // still exists in the videos dataset; otherwise let the study page
          // pick the topic's first lecture.
          const video = s.selectedVideo
            ? getVideosForTopic(s.selectedVideo.topicId).find(
                (v) => v.id === s.selectedVideo!.id
              ) ?? null
            : null;
          if (
            subject === s.selectedSubject &&
            topic === s.selectedTopic &&
            video === s.selectedVideo
          ) {
            return {};
          }
          return { selectedSubject: subject, selectedTopic: topic, selectedVideo: video };
        }),
      setRightPanel: (rightPanel) => set({ rightPanel }),
      setCenterTab: (centerTab) => set({ centerTab }),
      toggleSyllabus: () =>
        set((s) => ({ syllabusCollapsed: !s.syllabusCollapsed })),
      toggleRightPanel: () =>
        set((s) => ({ rightPanelCollapsed: !s.rightPanelCollapsed })),
      toggleFocusMode: () =>
        set((s) => {
          const next = !s.focusMode;
          return { focusMode: next, syllabusCollapsed: next, rightPanelCollapsed: next };
        }),
      setCurrentTimestamp: (currentTimestamp) => set({ currentTimestamp }),
      setSeekTimestamp: (seekTimestamp) => set({ seekTimestamp }),
      setVideoSpeed: (videoSpeed) => set({ videoSpeed }),

      addImportantPoint: (p) =>
        set((s) => ({
          importantPoints: [
            {
              ...p,
              id: `ip_${Date.now()}_${Math.random().toString(36).slice(2)}`,
              createdAt: Date.now(),
            },
            ...s.importantPoints,
          ],
        })),

      removeImportantPoint: (id) =>
        set((s) => ({
          importantPoints: s.importantPoints.filter((p) => p.id !== id),
        })),

      upsertNote: (note) =>
        set((s) => {
          const existing = s.notes.find((n) => n.topicId === note.topicId);
          if (existing) {
            return {
              notes: s.notes.map((n) =>
                n.topicId === note.topicId
                  ? { ...n, content: note.content, updatedAt: Date.now() }
                  : n
              ),
            };
          }
          return {
            notes: [
              ...s.notes,
              { ...note, id: `note_${Date.now()}`, updatedAt: Date.now() },
            ],
          };
        }),

      // startMCQ: sets topic but does NOT set mode — route to /study and
      // the study page reads mcqTopicId to decide what to render.
      startMCQ: (topicId) => set({ mcqTopicId: topicId, vivaTopicId: null }),
      startViva: (topicId) => set({ vivaTopicId: topicId, mcqTopicId: null }),
      clearMCQ: () => set({ mcqTopicId: null }),
      clearViva: () => set({ vivaTopicId: null }),
    }),
    {
      name: "pg-interview-store-v2",
      skipHydration: true,
      onRehydrateStorage: () => (state) => {
        // Resolve the stored ids against the KB before the app renders the
        // restored selection, so no stale topic copy is ever displayed.
        state?.refreshSelectionFromKb();
        state?.setHasHydrated(true);
      },
      partialize: (s) => ({
        notes: s.notes,
        importantPoints: s.importantPoints,
        selectedSubject: s.selectedSubject,
        selectedTopic: s.selectedTopic,
        selectedVideo: s.selectedVideo,
        videoSpeed: s.videoSpeed,
      }),
    }
  )
);
