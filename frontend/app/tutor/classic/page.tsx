"use client";

// ============================================================
// Classic classroom — kept while notes, transcript, quiz and session resume
// move to the Live Tutor stage. Same query string as the lesson page.
// ============================================================

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Classroom from "@/components/tutor/Classroom";
import { findTopic } from "@/lib/tutor/plan";
import { TEACHING_STYLES, type TeachingStyle, type TutorLanguage } from "@/lib/tutor/types";

function LessonInner() {
  const params = useSearchParams();
  const sessionId = params.get("session") ?? "";
  const topicId = params.get("topic") ?? "";
  const lang = (params.get("lang") === "te" ? "te" : "en") as TutorLanguage;
  const styleParam = params.get("style") ?? "concept";
  const style = (TEACHING_STYLES.some((s) => s.id === styleParam) ? styleParam : "concept") as TeachingStyle;

  if (!sessionId || !findTopic(topicId)) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
        <p className="text-sm font-semibold">This lesson link is incomplete.</p>
        <Link href="/tutor" className="text-xs font-semibold text-[#1D4ED8] underline">
          Choose a topic and start again
        </Link>
      </div>
    );
  }

  return <Classroom sessionId={sessionId} topicId={topicId} language={lang} style={style} />;
}

export default function ClassicLessonPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full items-center justify-center p-6 text-sm text-muted-foreground">
          Preparing the classroom…
        </div>
      }
    >
      <LessonInner />
    </Suspense>
  );
}
