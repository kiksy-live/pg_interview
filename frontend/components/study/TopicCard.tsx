"use client";

// ============================================================
// TopicCard — Fetches topic description from /api/describe
// and renders a rich topic overview card.
// ============================================================

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  ExternalLink,
  Settings,
} from "lucide-react";
import { getVideosForTopic, REFERENCE_DIRECTORIES } from "@pg/shared/data/kb/videos";
import { SUBJECTS } from "@pg/shared/data/kb/subjects";

// ── Types ────────────────────────────────────────────────────

interface TopicDescription {
  subjectName: string;
  topicTitle: string;
  summary: string;
  keyPoints: string[];
  examTraps: string[];
  clinicalPearls: string[];
}

interface TopicCardProps {
  topicId: string | null;
}

// ── Helpers ──────────────────────────────────────────────────

function findBreadcrumb(topicId: string): { subjectName: string; topicTitle: string } | null {
  for (const subject of SUBJECTS) {
    const topic = subject.topics.find((t) => t.id === topicId);
    if (topic) return { subjectName: subject.name, topicTitle: topic.title };
  }
  return null;
}

// ── Skeleton ─────────────────────────────────────────────────

function LoadingSkeleton() {
  return (
    <div className="flex flex-col gap-3 p-5 rounded-xl border border-border bg-card animate-pulse">
      <div className="h-3 w-24 bg-muted rounded" />
      <div className="h-5 w-48 bg-muted rounded" />
      <div className="flex flex-col gap-2 mt-2">
        <div className="h-3 w-full bg-muted rounded" />
        <div className="h-3 w-5/6 bg-muted rounded" />
        <div className="h-3 w-4/6 bg-muted rounded" />
      </div>
    </div>
  );
}

// ── Section Header ───────────────────────────────────────────

function SectionHeader({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mb-1.5">
      {children}
    </p>
  );
}

// ── Main Component ───────────────────────────────────────────

export default function TopicCard({ topicId }: TopicCardProps) {
  const [data, setData] = useState<TopicDescription | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!topicId) {
      setData(null);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setData(null);

    fetch(`/api/describe?topicId=${encodeURIComponent(topicId)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`API returned ${res.status}`);
        const json = await res.json();
        if (!cancelled) setData(json as TopicDescription);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err?.message ?? "Failed to load description");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [topicId]);

  // No topic selected
  if (!topicId) {
    return (
      <div className="rounded-xl border border-dashed border-border p-6 text-center text-muted-foreground text-sm">
        Select a topic from the syllabus to view its overview.
      </div>
    );
  }

  if (loading) return <LoadingSkeleton />;

  // Error / API not configured
  if (error || !data) {
    const breadcrumb = findBreadcrumb(topicId);
    const videos = getVideosForTopic(topicId);

    return (
      <div className="rounded-xl border border-border bg-card p-5 flex flex-col gap-4">
        {breadcrumb && (
          <div className="flex flex-col gap-0.5">
            <p className="text-xs text-muted-foreground">{breadcrumb.subjectName}</p>
            <h2 className="text-base font-semibold text-foreground">{breadcrumb.topicTitle}</h2>
          </div>
        )}

        <div className="rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800 px-4 py-3 flex items-start gap-3">
          <Settings className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
              AI description unavailable
            </p>
            <p className="text-xs text-amber-700 dark:text-amber-400">
              Configure your Gemini API key in <code className="font-mono bg-amber-100 dark:bg-amber-900 px-1 rounded">.env.local</code> to enable AI-generated topic summaries.
            </p>
            <a
              href="https://aistudio.google.com/app/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-amber-800 dark:text-amber-300 hover:underline"
            >
              Get API Key <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {videos.length > 0 && (
          <div>
            <SectionHeader>Verified Sources</SectionHeader>
            <div className="flex flex-wrap gap-2">
              {videos.map((v) => (
                <a
                  key={v.id}
                  href={v.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border bg-background text-xs text-foreground hover:border-primary hover:text-primary transition-colors"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span className="font-medium">{v.title}</span>
                  <span className="text-muted-foreground">· {v.channel}</span>
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  const videos = getVideosForTopic(topicId);

  return (
    <div className="rounded-xl border border-border bg-card p-5 flex flex-col gap-5">
      {/* Breadcrumb + Title */}
      <div>
        <p className="text-xs text-muted-foreground mb-0.5">{data.subjectName}</p>
        <h2 className="text-lg font-bold text-foreground leading-tight">{data.topicTitle}</h2>
      </div>

      {/* Summary */}
      {data.summary && (
        <p className="text-sm text-foreground/80 leading-relaxed">{data.summary}</p>
      )}

      {/* Key Points */}
      {data.keyPoints?.length > 0 && (
        <div>
          <SectionHeader>Key Points</SectionHeader>
          <ul className="flex flex-col gap-1.5">
            {data.keyPoints.map((point, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-foreground">
                <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                {point}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Exam Traps */}
      {data.examTraps?.length > 0 && (
        <div>
          <SectionHeader>Exam Traps</SectionHeader>
          <ul className="flex flex-col gap-1.5">
            {data.examTraps.map((trap, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-foreground">
                <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                {trap}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Clinical Pearls */}
      {data.clinicalPearls?.length > 0 && (
        <div>
          <SectionHeader>Clinical Pearls</SectionHeader>
          <ul className="flex flex-col gap-1.5">
            {data.clinicalPearls.map((pearl, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-foreground">
                <Lightbulb className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                {pearl}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Verified Sources */}
      {videos.length > 0 && (
        <div>
          <SectionHeader>Verified Sources</SectionHeader>
          <div className="flex flex-wrap gap-2">
            {videos.map((v) => (
              <a
                key={v.id}
                href={v.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border bg-background text-xs text-foreground hover:border-primary hover:text-primary transition-colors"
              >
                <ExternalLink className="w-3 h-3" />
                <span className="font-medium">{v.title}</span>
                <span className="text-muted-foreground">· {v.channel}</span>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Reference Directories */}
      <div>
        <SectionHeader>Supplementary Reference Directories</SectionHeader>
        <div className="flex flex-wrap gap-2">
          {REFERENCE_DIRECTORIES.map((ref) => (
            <a
              key={ref.id}
              href={ref.url}
              target="_blank"
              rel="noopener noreferrer"
              title={ref.description}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-muted/40 text-xs text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors"
            >
              <ExternalLink className="w-3 h-3 shrink-0" />
              <span className="font-medium text-foreground/85">{ref.title}</span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
