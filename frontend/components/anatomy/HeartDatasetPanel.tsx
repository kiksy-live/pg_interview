"use client";

import dynamic from "next/dynamic";

const HeartDatasetViewer = dynamic(() => import("./HeartDatasetViewer"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[460px] items-center justify-center rounded-xl border border-slate-800 bg-[#070b14] text-xs text-slate-400">
      Loading segmented heart dataset…
    </div>
  ),
});

export default function HeartDatasetPanel() {
  return <HeartDatasetViewer />;
}
