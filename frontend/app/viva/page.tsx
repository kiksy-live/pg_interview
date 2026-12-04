"use client";

import { useState, useEffect, useRef } from "react";
import TopBar from "@/components/layout/TopBar";
import { VivaChat } from "@/components/viva/VivaChat";
import { SUBJECTS } from "@pg/shared/data/kb/subjects";
import { useAppStore } from "@/lib/store";

export default function VivaPage() {
  const { selectedSubject, selectedTopic, _hasHydrated } = useAppStore();
  const [subjectId, setSubjectId] = useState(SUBJECTS[1].id);
  const currentSubject =
    SUBJECTS.find((s) => s.id === subjectId) ?? SUBJECTS[0];
  const [topicId, setTopicId] = useState(currentSubject.topics[0].id);
  const syncedFromStore = useRef(false);

  // Sync initial selection with user's active study topic once hydrated
  useEffect(() => {
    if (!_hasHydrated || syncedFromStore.current) return;
    syncedFromStore.current = true;
    if (selectedSubject && selectedTopic) {
      setSubjectId(selectedSubject.id);
      setTopicId(selectedTopic.id);
    }
  }, [_hasHydrated, selectedSubject, selectedTopic]);

  const handleSubjectChange = (nextSubjectId: string) => {
    setSubjectId(nextSubjectId);
    const subj = SUBJECTS.find((s) => s.id === nextSubjectId);
    if (subj?.topics[0]) setTopicId(subj.topics[0].id);
  };

  return (
    <div className="flex flex-col h-full w-full overflow-hidden bg-[#F8FAFC] dark:bg-[#0B1120]">
      <TopBar />

      <main className="flex-1 min-h-0 flex flex-col overflow-y-auto p-3 sm:p-4 lg:p-6">
        <div className="max-w-4xl w-full mx-auto flex-1 min-h-0 flex flex-col gap-3 sm:gap-4">
          <div className="rounded-xl border border-border bg-card p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shrink-0">
            <div>
              <h1 className="text-sm sm:text-base font-bold text-foreground">
                LLM Clinical Viva Simulator
              </h1>
              <p className="hidden sm:block text-xs text-muted-foreground mt-0.5">
                Select any of the 19 MBBS subjects and topics for RAG-grounded oral examiner follow-ups.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2 w-full lg:w-auto">
              <select
                value={subjectId}
                onChange={(e) => handleSubjectChange(e.target.value)}
                className="h-10 sm:h-9 w-full sm:w-auto rounded-lg border border-border bg-background px-3 text-base sm:text-xs"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>

              <select
                value={topicId}
                onChange={(e) => setTopicId(e.target.value)}
                className="h-10 sm:h-9 w-full sm:w-auto rounded-lg border border-border bg-background px-3 text-base sm:text-xs"
              >
                {currentSubject.topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex-1 min-h-[340px] flex flex-col">
            <VivaChat key={topicId} topicId={topicId} />
          </div>
        </div>
      </main>
    </div>
  );
}
