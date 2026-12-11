// ============================================================
// Lesson page — the Live Tutor stage
//
// A server component builds the knowledge-base lesson from the query string,
// so the large diagram registry is resolved on the server and never ships in
// this route's browser bundle. The client stage then asks the model for a
// richer script and swaps it in when it arrives. If the model is unavailable,
// the server-built lesson simply stays on the board.
// ============================================================

import Link from "next/link";
import LessonStage from "@/components/live/LessonStage";
import { buildLessonPlan, findTopic } from "@/lib/tutor/plan";
import { planToLesson } from "@/lib/live/fromPlan";
import { TEACHING_STYLES, type TeachingStyle, type TutorLanguage } from "@/lib/tutor/types";

type Query = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function TutorLessonPage({ searchParams }: { searchParams: Promise<Query> }) {
  const params = await searchParams;
  const sessionId = first(params.session) ?? "lesson";
  const topicId = first(params.topic) ?? "";
  const lang = (first(params.lang) === "te" ? "te" : "en") as TutorLanguage;
  const styleParam = first(params.style) ?? "concept";
  const style = (TEACHING_STYLES.some((s) => s.id === styleParam) ? styleParam : "concept") as TeachingStyle;

  const topic = findTopic(topicId);
  const plan = topic ? buildLessonPlan({ sessionId, topicId, language: lang, style }) : null;
  const baseLesson = plan ? planToLesson(plan) : null;

  if (!baseLesson) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
        <p className="text-sm font-semibold">This lesson link is incomplete.</p>
        <Link href="/tutor" className="text-xs font-semibold text-[#1D4ED8] underline">
          Choose a topic and start again
        </Link>
      </div>
    );
  }

  return <LessonStage baseLesson={baseLesson} topicId={topicId} />;
}
