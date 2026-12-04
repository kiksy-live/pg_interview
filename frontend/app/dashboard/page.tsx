"use client";

import TopBar from "@/components/layout/TopBar";
import Dashboard from "@/components/dashboard/Dashboard";

export default function DashboardPage() {
  return (
    <div className="flex flex-col h-full w-full overflow-hidden bg-[#F8FAFC] dark:bg-[#0B1120]">
      <TopBar />
      <main className="flex-1 overflow-y-auto p-3 sm:p-4 lg:p-8">
        <Dashboard />
      </main>
    </div>
  );
}
