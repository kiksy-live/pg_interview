"use client";

// ============================================================
// NotesPanel — Important Points + Free-form Notes Editor
// ============================================================

import { useState, useRef, useCallback, useEffect } from "react";
import { X, Clock, Pin, Plus, FileText } from "lucide-react";
import { useAppStore, type ImportantPoint } from "@/lib/store";
import { cn } from "@/lib/utils";

// ── Timestamp chip regex ──────────────────────────────────────
const TIMESTAMP_REGEX = /\[(\d{1,2}:\d{2})\]/g;

// ── Utilities ─────────────────────────────────────────────────
function formatTimestamp(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function parseNoteWithTimestamps(content: string): Array<{ type: "text" | "ts"; value: string }> {
  const parts: Array<{ type: "text" | "ts"; value: string }> = [];
  let last = 0;
  let match: RegExpExecArray | null;
  TIMESTAMP_REGEX.lastIndex = 0;
  while ((match = TIMESTAMP_REGEX.exec(content)) !== null) {
    if (match.index > last) parts.push({ type: "text", value: content.slice(last, match.index) });
    parts.push({ type: "ts", value: match[1] });
    last = match.index + match[0].length;
  }
  if (last < content.length) parts.push({ type: "text", value: content.slice(last) });
  return parts;
}

function parseTimestampToSeconds(ts: string): number {
  const [mStr, sStr] = ts.split(":");
  const m = Number(mStr) || 0;
  const s = Number(sStr) || 0;
  return m * 60 + s;
}

// ── Important Point Card ──────────────────────────────────────
function PointCard({
  point,
  onDelete,
  onSeek,
}: {
  point: ImportantPoint;
  onDelete: () => void;
  onSeek: (ts: string) => void;
}) {
  return (
    <div className="group flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 dark:border-amber-800/50 dark:bg-amber-900/20">
      <Pin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
      <div className="flex-1 min-w-0">
        <p className="text-sm text-amber-900 dark:text-amber-100 leading-snug break-words">
          {point.text}
        </p>
        {point.timestamp && (
          <button
            type="button"
            onClick={() => onSeek(point.timestamp!)}
            className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-200 px-2 py-0.5 text-xs font-mono text-amber-800 dark:bg-amber-800/50 dark:text-amber-200 cursor-pointer hover:bg-amber-300 transition-colors"
            title="Jump video to this timestamp"
          >
            <Clock className="h-3 w-3" />
            {point.timestamp}
          </button>
        )}
      </div>
      <button
        onClick={onDelete}
        className="shrink-0 opacity-75 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity text-amber-500 hover:text-red-500"
        aria-label="Delete point"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────
export function NotesPanel({ onTimestampSeek }: { onTimestampSeek?: () => void } = {}) {
  const {
    importantPoints,
    notes,
    addImportantPoint,
    removeImportantPoint,
    upsertNote,
    selectedTopic,
    currentTimestamp,
    setSeekTimestamp,
    setCenterTab,
    setMode,
    clearMCQ,
    clearViva,
    _hasHydrated,
  } = useAppStore();

  const handleSeekTimestamp = useCallback(
    (ts: string) => {
      const secs = parseTimestampToSeconds(ts);
      clearMCQ();
      clearViva();
      setMode("study");
      setCenterTab("video");
      setSeekTimestamp(secs);
      onTimestampSeek?.();
    },
    [clearMCQ, clearViva, setMode, setCenterTab, setSeekTimestamp, onTimestampSeek]
  );

  const topicId = selectedTopic?.id ?? "__global__";

  // Filter important points for current topic
  const topicPoints = importantPoints.filter((p) => p.topicId === topicId);
  const allPoints = topicId === "__global__" ? importantPoints : topicPoints;

  // Notes content for current topic
  const currentNote = notes.find((n) => n.topicId === topicId);
  const [noteContent, setNoteContent] = useState(currentNote?.content ?? "");
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Sync note content only when topic changes or store rehydrates (never clobber active typing)
  const notesRef = useRef(notes);
  notesRef.current = notes;
  useEffect(() => {
    const n = notesRef.current.find((item) => item.topicId === topicId);
    setNoteContent(n?.content ?? "");
  }, [topicId, _hasHydrated]);

  useEffect(() => {
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, []);

  // Quick-add input state
  const [quickAdd, setQuickAdd] = useState("");

  const handleQuickAdd = useCallback(() => {
    const text = quickAdd.trim();
    if (!text) return;
    addImportantPoint({ text, topicId, timestamp: undefined });
    setQuickAdd("");
  }, [quickAdd, topicId, addImportantPoint]);

  const handleNoteChange = useCallback(
    (val: string) => {
      setNoteContent(val);
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => {
        upsertNote({ topicId, content: val });
      }, 600);
    },
    [topicId, upsertNote]
  );

  const handleAddTimestamp = useCallback(() => {
    const ts = formatTimestamp(currentTimestamp);
    const insertion = `[${ts}] `;
    const ta = textareaRef.current;
    if (!ta) {
      handleNoteChange(noteContent + insertion);
      return;
    }
    const start = ta.selectionStart ?? noteContent.length;
    const newContent = noteContent.slice(0, start) + insertion + noteContent.slice(start);
    handleNoteChange(newContent);
    // restore caret after state update
    setTimeout(() => {
      ta.selectionStart = ta.selectionEnd = start + insertion.length;
      ta.focus();
    }, 0);
  }, [currentTimestamp, noteContent, handleNoteChange]);

  const noteChunks = parseNoteWithTimestamps(noteContent);

  return (
    <div className="flex h-full flex-col overflow-y-auto lg:overflow-hidden">
      {/* ── Important Points ─────────────────────────── */}
      <div className="flex flex-col border-b border-border min-h-[140px] lg:max-h-[46%] lg:flex-1 shrink-0">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-amber-50/50 dark:bg-amber-900/10 border-b border-amber-100 dark:border-amber-800/30">
          <div className="flex items-center gap-2">
            <Pin className="h-4 w-4 text-amber-500" />
            <h3 className="text-sm font-semibold text-amber-800 dark:text-amber-200">
              Important Points
            </h3>
            {allPoints.length > 0 && (
              <span className="rounded-full bg-amber-200 px-1.5 py-0.5 text-xs font-mono text-amber-800 dark:bg-amber-800/50 dark:text-amber-200">
                {allPoints.length}
              </span>
            )}
          </div>
        </div>

        {/* Quick Add */}
        <div className="px-3 py-2 border-b border-amber-100 dark:border-amber-800/20">
          <div className="flex gap-2">
            <input
              type="text"
              value={quickAdd}
              onChange={(e) => setQuickAdd(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleQuickAdd();
                }
              }}
              placeholder="Add a point… press Enter"
              className="flex-1 rounded-md border border-amber-200 bg-white px-3 py-1.5 text-base sm:text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-amber-400 dark:border-amber-700 dark:bg-background dark:focus:ring-amber-500"
            />
            <button
              onClick={handleQuickAdd}
              disabled={!quickAdd.trim()}
              className="rounded-md bg-amber-500 px-2.5 py-1.5 text-white hover:bg-amber-600 disabled:opacity-40 transition-colors"
              aria-label="Add point"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Points list */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {allPoints.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full py-6 text-center">
              <Pin className="h-8 w-8 text-amber-200 dark:text-amber-700 mb-2" />
              <p className="text-xs text-muted-foreground leading-relaxed max-w-[200px]">
                No important points yet. Pin them from MCQ explanations or add manually.
              </p>
            </div>
          ) : (
            allPoints.map((p) => (
              <PointCard
                key={p.id}
                point={p}
                onDelete={() => removeImportantPoint(p.id)}
                onSeek={handleSeekTimestamp}
              />
            ))
          )}
        </div>
      </div>

      {/* ── Notes Editor ─────────────────────────────── */}
      <div className="flex flex-col flex-1 min-h-[240px] lg:min-h-0 lg:overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-border">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-muted-foreground" />
            <h3 className="text-sm font-semibold">Notes</h3>
            {selectedTopic && (
              <span className="text-xs text-muted-foreground truncate max-w-[140px]">
                — {selectedTopic.title}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleAddTimestamp}
              className="flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs hover:bg-accent transition-colors"
              title="Append current video timestamp"
            >
              <Clock className="h-3 w-3" />
              {formatTimestamp(currentTimestamp)}
            </button>
          </div>
        </div>

        {/* Inline clickable timestamp chips */}
        {noteChunks.some((c) => c.type === "ts") && (
          <div className="px-3 pt-2 pb-0 flex flex-wrap gap-1">
            {noteChunks
              .filter((c) => c.type === "ts")
              .map((c, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleSeekTimestamp(c.value)}
                  className="inline-flex items-center gap-0.5 rounded-full bg-blue-100 px-1.5 py-0.5 text-xs font-mono text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 hover:bg-blue-200 transition-colors"
                  title={`Jump video to ${c.value}`}
                >
                  <Clock className="h-2.5 w-2.5" />
                  {c.value}
                </button>
              ))}
          </div>
        )}

        {/* Starter template button when empty */}
        {!noteContent && selectedTopic && (
          <div className="px-3 pt-2">
            <button
              type="button"
              onClick={() =>
                handleNoteChange(
                  `# ${selectedTopic.title}\n[00:00] Definition / Etiology:\n- \n\nKey Mechanism / Pathology:\n- \n\nClinical Features & Investigations:\n- \n\nTreatment & Exam Traps:\n- `
                )
              }
              className="text-[11px] font-medium text-[#1D4ED8] hover:underline"
            >
              + Insert High-Yield Starter Template
            </button>
          </div>
        )}

        {/* Textarea */}
        <div className="flex-1 relative overflow-hidden p-3 pt-2">
          <textarea
            ref={textareaRef}
            value={noteContent}
            onChange={(e) => handleNoteChange(e.target.value)}
            placeholder={
              selectedTopic
                ? `Your notes for "${selectedTopic.title}"… type [MM:SS] or use "Add Timestamp" button`
                : "Select a topic to start taking notes…"
            }
            className="h-full w-full resize-none rounded-md border border-border bg-background p-3 text-base sm:text-sm font-mono leading-relaxed placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            spellCheck
          />
        </div>

        {/* Footer — char count */}
        <div className="flex justify-end px-4 py-1.5 border-t border-border">
          <span
            className={cn(
              "text-xs tabular-nums",
              noteContent.length > 4000 ? "text-red-500" : "text-muted-foreground"
            )}
          >
            {noteContent.length.toLocaleString()} chars
          </span>
        </div>
      </div>
    </div>
  );
}

export default NotesPanel;
