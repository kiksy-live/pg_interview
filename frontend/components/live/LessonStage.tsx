"use client";

// ============================================================
// Lesson stage — the client half of /tutor/lesson
//
// The server builds the knowledge-base lesson from the topic id, which keeps
// the large diagram registry out of this route's browser bundle. This component
// only asks the model for a richer script and swaps it in when it arrives:
//   cache first, then a capabilities probe, then the API.
// On any failure the server-built lesson stays on the board.
// ============================================================

import { useEffect, useState } from "react";
import LiveTutorDemo from "./LiveTutorDemo";
import type { Lesson } from "./alcoholLesson";
import { cachedScriptFor, generateScriptInSteps, lessonModelAvailable } from "@/lib/live/generator";
import { scriptToLesson } from "@/lib/live/script";

const LEVEL = "standard" as const;
const SAVED_NOTE = "Saved lesson";

export default function LessonStage({ baseLesson, topicId }: { baseLesson: Lesson; topicId: string }) {
  const [generated, setGenerated] = useState<Lesson | null>(null);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    let sceneShown = false;
    setGenerated(null);

    const cached = cachedScriptFor({ topicId, level: LEVEL, title: baseLesson.title, subject: baseLesson.subject });
    if (cached) {
      setGenerated(scriptToLesson(cached));
      setNote(null);
      return;
    }

    setNote("Preparing the lesson…");

    void (async () => {
      if (!(await lessonModelAvailable())) {
        if (live) setNote(SAVED_NOTE);
        return;
      }

      const result = await generateScriptInSteps(
        { topicId, level: LEVEL, title: baseLesson.title, subject: baseLesson.subject },
        {},
        (script) => {
          if (!live) return;
          sceneShown = true;
          setGenerated(scriptToLesson(script));
          setNote(null);
        }
      );

      if (!live) return;
      if (!result.ok) {
        // Keep the knowledge-base lesson: it is already on the board.
        setNote(SAVED_NOTE);
      } else if (!sceneShown) {
        setNote(null);
      }
    })();

    return () => {
      live = false;
    };
  }, [baseLesson, topicId]);

  return <LiveTutorDemo lesson={generated ?? baseLesson} topicId={topicId} note={note} />;
}
