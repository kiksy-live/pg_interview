"use client";

// ============================================================
// VideoPlayer — YouTube iframe embed with IFrame Player API
// Supports real playback speed, timestamp pinning & seek,
// strict referrerPolicy (fixes Error 153), and embed fallback.
// The iframe is mounted into an unmanaged host <div> so that
// YT.Player.destroy() DOM mutations can never conflict with
// React reconciliation (prevents removeChild NotFoundError).
// ============================================================

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { Clock, Play, ExternalLink, RefreshCw, AlertCircle, Shield } from "lucide-react";
import { cn } from "@/lib/utils";
import type { VideoLink } from "@pg/shared/data/kb/videos";
import { extractYouTubeId, getYouTubeSearchUrl } from "@pg/shared/data/kb/videos";
import { useAppStore } from "@/lib/store";

const SPEEDS = [1, 1.25, 1.5, 2] as const;

interface YTPlayerInstance {
  setPlaybackRate?: (rate: number) => void;
  getCurrentTime?: () => number;
  seekTo?: (seconds: number, allowSeekAhead?: boolean) => void;
  destroy?: () => void;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        options: {
          events?: {
            onReady?: (e: { target: YTPlayerInstance }) => void;
            onError?: (e: { data: number }) => void;
          };
        }
      ) => YTPlayerInstance;
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface VideoPlayerProps {
  video: VideoLink | null;
  topicTitle?: string | null;
  onTimestampPin: (ts: string) => void;
}

let ytApiPromise: Promise<NonNullable<Window["YT"]> | null> | null = null;

function loadYouTubeIframeAPI(): Promise<NonNullable<Window["YT"]> | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve) => {
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      try {
        prevReady?.();
      } catch {
        // ignore previous callback errors
      }
      resolve(window.YT ?? null);
    };

    const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!existing) {
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      tag.async = true;
      tag.onerror = () => {
        ytApiPromise = null;
        resolve(null);
      };
      document.head.appendChild(tag);
    }

    // Never hang indefinitely if offline / blocked
    setTimeout(() => {
      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        ytApiPromise = null;
        resolve(null);
      }
    }, 8000);
  });

  return ytApiPromise;
}

function buildEmbedUrl(
  url: string,
  type: VideoLink["type"],
  startSeconds: number | null,
  origin: string,
  useNoCookie: boolean
): string {
  const host = useNoCookie ? "https://www.youtube-nocookie.com" : "https://www.youtube.com";
  const params = new URLSearchParams({
    rel: "0",
    playsinline: "1",
    modestbranding: "1",
    enablejsapi: "1",
  });
  if (origin) {
    params.set("origin", origin);
  }

  if (type === "playlist") {
    const listId = extractYouTubeId(url) ?? "";
    params.set("list", listId);
    params.set("autoplay", "0");
    return `${host}/embed/videoseries?${params.toString()}`;
  }

  const videoId = extractYouTubeId(url) ?? "";
  if (startSeconds !== null && startSeconds > 0) {
    params.set("start", String(Math.floor(startSeconds)));
    params.set("autoplay", "1");
  } else {
    params.set("autoplay", "0");
  }
  return `${host}/embed/${videoId}?${params.toString()}`;
}

export default function VideoPlayer({ video, topicTitle, onTimestampPin }: VideoPlayerProps) {
  const { seekTimestamp, setCurrentTimestamp, videoSpeed, setVideoSpeed } = useAppStore();
  const [speed, setSpeed] = useState<number>(videoSpeed || 1);

  useEffect(() => {
    if (videoSpeed) setSpeed(videoSpeed);
  }, [videoSpeed]);
  const [useNoCookie, setUseNoCookie] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [embedError, setEmbedError] = useState<{ key: string; code: number } | null>(null);

  const sessionStartRef = useRef<number>(Date.now());
  const playerHostRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const speedRef = useRef<number>(speed);
  speedRef.current = speed;

  const videoId = video?.id ?? "";
  const videoUrl = video?.url ?? "";
  const videoTitle = video?.title ?? "";
  const videoType = video?.type ?? "video";
  const playerKey = `${videoId}-${useNoCookie ? "nc" : "yt"}-${reloadNonce}`;
  const activeError =
    embedError && embedError.key === playerKey ? embedError.code : null;

  // Mount YouTube iframe imperatively inside an empty React host div so
  // YT.Player.destroy() DOM replacements/removals never collide with React's DOM tree.
  useEffect(() => {
    const host = playerHostRef.current;
    if (!host || !videoId || !videoUrl || activeError !== null) return;

    let cancelled = false;
    sessionStartRef.current = Date.now();
    host.innerHTML = "";

    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const iframe = document.createElement("iframe");
    iframe.src = buildEmbedUrl(
      videoUrl,
      videoType,
      seekTimestamp,
      origin,
      useNoCookie
    );
    iframe.title = videoTitle;
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    iframe.allow =
      "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    iframe.allowFullscreen = true;
    iframe.className = "w-full h-full border-0";

    const initYT = async () => {
      const YT = await loadYouTubeIframeAPI();
      if (cancelled || !YT?.Player || !iframe.isConnected) return;

      try {
        ytPlayerRef.current?.destroy?.();
      } catch {
        // ignore destroy errors
      }
      ytPlayerRef.current = null;

      try {
        ytPlayerRef.current = new YT.Player(iframe, {
          events: {
            onReady: (event) => {
              if (cancelled) return;
              try {
                event.target.setPlaybackRate?.(speedRef.current);
              } catch {
                // ignore
              }
            },
            onError: (event) => {
              if (!cancelled) {
                setEmbedError({ key: playerKey, code: event.data ?? 150 });
              }
            },
          },
        });
      } catch {
        // ignore YT init error — raw iframe still functions
      }
    };

    const handleLoad = () => {
      sessionStartRef.current = Date.now();
      void initYT();
    };

    iframe.addEventListener("load", handleLoad, { once: true });
    host.appendChild(iframe);

    return () => {
      cancelled = true;
      iframe.removeEventListener("load", handleLoad);
      try {
        ytPlayerRef.current?.destroy?.();
      } catch {
        // ignore
      }
      ytPlayerRef.current = null;
      host.innerHTML = "";
    };
  }, [videoId, videoUrl, videoTitle, videoType, seekTimestamp, useNoCookie, reloadNonce, playerKey, activeError]);

  // Apply playback speed to active YT Player immediately
  const handleSpeedChange = (nextSpeed: number) => {
    setSpeed(nextSpeed);
    setVideoSpeed(nextSpeed);
    try {
      ytPlayerRef.current?.setPlaybackRate?.(nextSpeed);
    } catch {
      // ignore if player not ready yet
    }
  };

  // Track current playback timestamp (prefer real YT player time)
  useEffect(() => {
    const timer = setInterval(() => {
      let currentSec: number | null = null;
      try {
        const t = ytPlayerRef.current?.getCurrentTime?.();
        if (typeof t === "number" && !Number.isNaN(t) && t >= 0) {
          currentSec = Math.floor(t);
        }
      } catch {
        // ignore
      }
      if (currentSec === null) {
        currentSec =
          Math.floor((Date.now() - sessionStartRef.current) / 1000) +
          (seekTimestamp ?? 0);
      }
      setCurrentTimestamp(currentSec);
    }, 1000);
    return () => clearInterval(timer);
  }, [seekTimestamp, setCurrentTimestamp]);

  const handlePinTimestamp = () => {
    let elapsedSeconds: number | null = null;
    try {
      const t = ytPlayerRef.current?.getCurrentTime?.();
      if (typeof t === "number" && !Number.isNaN(t) && t >= 0) {
        elapsedSeconds = Math.floor(t);
      }
    } catch {
      // ignore
    }
    if (elapsedSeconds === null) {
      elapsedSeconds =
        Math.floor((Date.now() - sessionStartRef.current) / 1000) +
        (seekTimestamp ?? 0);
    }
    const minutes = Math.floor(elapsedSeconds / 60);
    const seconds = elapsedSeconds % 60;
    const ts = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    setCurrentTimestamp(elapsedSeconds);
    onTimestampPin(ts);
  };

  if (!video) {
    return (
      <div className="w-full bg-slate-900 rounded-xl flex flex-col items-center justify-center gap-3 py-14 px-6 select-none">
        <div className="rounded-full bg-slate-800 p-5">
          <Play className="w-8 h-8 text-slate-400" />
        </div>
        <p className="text-slate-300 text-sm font-medium text-center">
          {topicTitle
            ? `No direct lecture mapped for "${topicTitle}"`
            : "Select a topic to begin"}
        </p>
        <p className="text-slate-500 text-xs text-center max-w-sm">
          {topicTitle
            ? "Pick another lecture from this subject below, or search YouTube for this subtopic."
            : "Choose a subject and topic from the syllabus to load verified lecture videos."}
        </p>
        {topicTitle && (
          <a
            href={getYouTubeSearchUrl(`${topicTitle} lecture`)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#DC2626] hover:bg-red-700 text-white"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Search YouTube
          </a>
        )}
      </div>
    );
  }

  const ytId = extractYouTubeId(video.url);
  const thumbUrl =
    ytId && video.type === "video"
      ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`
      : null;

  return (
    <div className="w-full flex flex-col gap-3">
      {/* 16:9 responsive wrapper */}
      <div className="relative w-full overflow-hidden rounded-xl bg-black aspect-video">
        {activeError !== null ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950 text-slate-100 p-4 text-center gap-3">
            {thumbUrl && (
              <Image
                src={thumbUrl}
                alt={video.title}
                fill
                sizes="(max-width: 768px) 100vw, 800px"
                className="object-cover opacity-20 pointer-events-none"
              />
            )}
            <div className="relative z-10 flex flex-col items-center gap-2.5 max-w-md">
              <AlertCircle className="w-7 h-7 text-amber-400" />
              <p className="text-xs sm:text-sm font-semibold">
                Embedded playback was blocked by YouTube or your browser (
                {activeError === 101 || activeError === 150
                  ? "Owner disabled third-party embed"
                  : `Error ${activeError}`}
                )
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEmbedError(null);
                    setReloadNonce((n) => n + 1);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmbedError(null);
                    setUseNoCookie((v) => !v);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white"
                >
                  <Shield className="w-3.5 h-3.5" />
                  Try {useNoCookie ? "Standard" : "Privacy"} Player
                </button>
                <a
                  href={video.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#DC2626] hover:bg-red-700 text-white"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Watch on YouTube
                </a>
              </div>
            </div>
          </div>
        ) : (
          <div ref={playerHostRef} className="absolute inset-0 w-full h-full" />
        )}
      </div>

      {/* Controls row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Speed selector */}
        <div className="flex items-center gap-1 flex-wrap">
          <span className="text-xs text-muted-foreground mr-0.5">Speed:</span>
          {SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => handleSpeedChange(s)}
              className={cn(
                "px-2.5 py-1.5 sm:py-1 text-xs rounded-md border font-medium transition-colors font-mono",
                speed === s
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-background text-foreground border-border hover:border-primary hover:text-primary"
              )}
              aria-pressed={speed === s}
            >
              {s}x
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              setEmbedError(null);
              setUseNoCookie((v) => !v);
            }}
            className={cn(
              "inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-md border transition-colors",
              useNoCookie
                ? "border-blue-400 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            )}
            title="Switch between YouTube Standard and Privacy-Enhanced (nocookie) embed if video fails to play inline"
          >
            <Shield className="w-3 h-3" />
            <span className="hidden sm:inline">{useNoCookie ? "Privacy Embed" : "Alt Player"}</span>
            <span className="sm:hidden">{useNoCookie ? "Privacy" : "Switch"}</span>
          </button>

          <a
            href={video.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-md border border-border bg-card text-muted-foreground hover:text-foreground transition-colors"
          >
            <ExternalLink className="w-3 h-3" />
            YouTube
          </a>

          {/* Pin Timestamp */}
          <button
            type="button"
            onClick={handlePinTimestamp}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md border border-amber-400 text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950 font-medium transition-colors"
            title="Pin timestamp to Notes & Important Points"
          >
            <Clock className="w-3.5 h-3.5" />
            Pin Time
          </button>
        </div>
      </div>

      {/* Video meta */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground leading-snug">{video.title}</p>
          <p className="text-xs text-muted-foreground mt-0.5">{video.channel}</p>
        </div>
        {video.durationApprox && (
          <span className="shrink-0 text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
            {video.durationApprox}
          </span>
        )}
      </div>
    </div>
  );
}
