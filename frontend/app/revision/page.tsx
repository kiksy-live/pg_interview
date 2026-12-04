"use client";

import TopBar from "@/components/layout/TopBar";
import RevisionSession from "@/components/revision/RevisionSession";

export default function RevisionPage() {
  return (
    <div className="flex flex-col h-full w-full overflow-hidden bg-[#F8FAFC] dark:bg-[#0B1120]">
      <TopBar />
      <main className="flex-1 overflow-y-auto p-3 sm:p-4 lg:p-8">
        <RevisionSession />
      </main>
    </div>
  );
}
