"use client";

import Image from "next/image";
import { Play, ListVideo, Check, Search } from "lucide-react";
import {
  getVideosForTopic,
  getVideosForSubject,
  extractYouTubeId,
  getYouTubeSearchUrl,
} from "@pg/shared/data/kb/videos";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";

interface VideoListProps {
  subjectId: string;
  topicId: string;
  topicTitle?: string | null;
}

export default function VideoList({ subjectId, topicId, topicTitle }: VideoListProps) {
  const { selectedVideo, setSelectedVideo } = useAppStore();
  const topicVideos = getVideosForTopic(topicId);
  const hasTopicLectures = topicVideos.length > 0;
  // Most topics have no lecture mapped directly to them — fall back to the
  // rest of the subject so the learner always has something to watch.
  const videos = hasTopicLectures
    ? topicVideos
    : getVideosForSubject(subjectId).filter((v) => v.topicId !== topicId).slice(0, 6);

  const searchHref = getYouTubeSearchUrl(
    `${topicTitle ?? "NEET PG"} lecture`
  );

  return (
    <div className="space-y-2">
      {videos.length > 0 && (
        <>
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {hasTopicLectures
                ? `Verified Lectures (${videos.length})`
                : "Other Lectures In This Subject"}
            </p>
            <a
              href={searchHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
            >
              <Search className="w-3 h-3" />
              More on YouTube
            </a>
          </div>

          {!hasTopicLectures && (
            <p className="text-[11px] text-muted-foreground">
              No lecture is mapped directly to this subtopic yet — these cover the
              same subject.
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {videos.map((video) => {
              const ytId = extractYouTubeId(video.url);
              const isSelected = selectedVideo?.id === video.id;
              const thumb =
                ytId && video.type === "video"
                  ? `https://img.youtube.com/vi/${ytId}/mqdefault.jpg`
                  : null;

              return (
                <button
                  key={video.id}
                  onClick={() => setSelectedVideo(video)}
                  className={cn(
                    "flex items-center gap-3 p-2.5 rounded-xl border text-left transition-all bg-card hover:bg-muted/40",
                    isSelected
                      ? "ring-2 ring-[#1D4ED8] border-[#1D4ED8] bg-blue-50/40 dark:bg-blue-950/20"
                      : "border-border"
                  )}
                >
                  <div className="relative w-24 h-14 rounded-lg overflow-hidden bg-slate-900 shrink-0 flex items-center justify-center">
                    {thumb ? (
                      <Image
                        src={thumb}
                        alt={video.title}
                        fill
                        sizes="96px"
                        className="object-cover"
                      />
                    ) : (
                      <ListVideo className="w-6 h-6 text-slate-400" />
                    )}
                    <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                      {isSelected ? (
                        <span className="h-6 w-6 rounded-full bg-[#1D4ED8] text-white flex items-center justify-center shadow">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      ) : (
                        <span className="h-6 w-6 rounded-full bg-black/60 text-white flex items-center justify-center">
                          <Play className="w-3 h-3 ml-0.5" />
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-foreground line-clamp-2 leading-snug">
                      {video.title}
                    </p>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="text-[11px] text-muted-foreground truncate">
                        {video.channel}
                      </span>
                      {video.type === "playlist" && (
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                          Playlist
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}

      {videos.length === 0 && (
        <div className="rounded-xl border border-dashed border-border bg-card/50 p-4 text-center text-xs text-muted-foreground">
          No lecture has been mapped to this subject yet.{" "}
          <a
            href={searchHref}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-primary hover:underline"
          >
            Search YouTube for this topic
          </a>
          .
        </div>
      )}
    </div>
  );
}
