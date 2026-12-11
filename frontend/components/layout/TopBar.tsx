"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Sun,
  Moon,
  PanelLeft,
  ChevronRight,
  ChevronDown,
  Search,
  Maximize2,
  Minimize2,
  Video,
  Box,
  Library,
  X,
  LayoutDashboard,
  LogIn,
  LogOut,
  BadgeCheck,
  CreditCard,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useAppStore } from "@/lib/store";
import { useAuth } from "@/lib/auth";
import { SUBJECTS } from "@pg/shared/data/kb/subjects";
import { getVideosForTopic, type VideoLink } from "@pg/shared/data/kb/videos";
import { cn } from "@/lib/utils";

export type NavKey = "study" | "pyq" | "viva" | "exam" | "revision" | "tutor";

const MODES: { key: NavKey; label: string; shortLabel: string; href: string }[] = [
  { key: "study", label: "Study Workspace", shortLabel: "Study", href: "/study" },
  { key: "pyq", label: "PYQ Bank", shortLabel: "PYQs", href: "/pyq" },
  { key: "viva", label: "Viva Interview", shortLabel: "Viva", href: "/viva" },
  { key: "exam", label: "Mock Test", shortLabel: "Test", href: "/exam" },
  { key: "revision", label: "Revision", shortLabel: "Revise", href: "/revision" },
  { key: "tutor", label: "AI Live Tutor", shortLabel: "Tutor", href: "/tutor" },
];

export default function TopBar() {
  const { theme, setTheme } = useTheme();
  const pathname = usePathname();
  const router = useRouter();
  const {
    selectedSubject,
    selectedTopic,
    setSelectedSubject,
    setSelectedTopic,
    setSelectedVideo,
    setMode,
    clearMCQ,
    clearViva,
    toggleSyllabus,
    focusMode,
    toggleFocusMode,
  } = useAppStore();
  const { student, status, paymentRequired, signOut } = useAuth();

  const [mounted, setMounted] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [ragVideos, setRagVideos] = useState<VideoLink[]>([]);
  const [searchingVideos, setSearchingVideos] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!accountOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!accountRef.current?.contains(event.target as Node)) {
        setAccountOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setAccountOpen(false);
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [accountOpen]);

  const firstName = student?.name.trim().split(/\s+/)[0] ?? "";
  const initials =
    student?.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0] ?? "")
      .join("")
      .toUpperCase() ?? "";

  const activeNav: NavKey | null = pathname.startsWith("/dashboard")
    ? null
    : pathname.startsWith("/tutor")
      ? "tutor"
      : pathname.startsWith("/pyq")
      ? "pyq"
      : pathname.startsWith("/viva")
      ? "viva"
      : pathname.startsWith("/exam")
      ? "exam"
      : pathname.startsWith("/revision")
      ? "revision"
      : "study";

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!cmdOpen || query.trim().length < 2) {
      setRagVideos([]);
      return;
    }
    const timer = setTimeout(() => {
      setSearchingVideos(true);
      fetch(`/api/videos?q=${encodeURIComponent(query.trim())}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.videos) setRagVideos(data.videos);
        })
        .catch(() => {})
        .finally(() => setSearchingVideos(false));
    }, 250);
    return () => clearTimeout(timer);
  }, [cmdOpen, query]);

  const handleModeClick = (key: NavKey) => {
    clearMCQ();
    clearViva();
    // Exam and revision routes have no study/viva mode of their own; only
    // switch modes for the three workspace tabs.
    if (key === "study" || key === "pyq" || key === "viva") setMode(key);
  };

  const topicResults = query.trim()
    ? SUBJECTS.flatMap((s) =>
        s.topics
          .filter(
            (t) =>
              t.title.toLowerCase().includes(query.toLowerCase()) ||
              s.name.toLowerCase().includes(query.toLowerCase())
          )
          .map((t) => ({ subject: s, topic: t }))
      ).slice(0, 8)
    : [];

  return (
    <>
      <header className="h-14 w-full flex items-center justify-between gap-2 sm:gap-3 px-2.5 sm:px-4 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 shrink-0 z-30">
        {/* Left — Brand + Breadcrumb */}
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 lg:flex-1">
          <Link
            href="/dashboard"
            className="flex items-center gap-1.5 shrink-0 hover:opacity-80 transition-opacity"
            title="Dashboard"
          >
            <BookOpen className="h-5 w-5 text-[#1D4ED8]" />
            <span className="font-bold text-[#0F172A] dark:text-white text-xs sm:text-sm tracking-tight whitespace-nowrap">
              NEET PG
            </span>
          </Link>

          {(selectedSubject || selectedTopic) && (
            <div className="hidden md:flex items-center gap-1 text-xs text-muted-foreground min-w-0 ml-1">
              {selectedSubject && (
                <>
                  <ChevronRight className="h-3 w-3 shrink-0" />
                  <span className="truncate max-w-[110px] font-medium text-foreground/80">
                    {selectedSubject.name}
                  </span>
                </>
              )}
              {selectedTopic && (
                <>
                  <ChevronRight className="h-3 w-3 shrink-0" />
                  <span className="truncate max-w-[150px] font-medium text-[#0F172A] dark:text-white">
                    {selectedTopic.title}
                  </span>
                </>
              )}
            </div>
          )}
        </div>

        {/* Center — Mode Switcher (tablet/desktop; phones use MobileNav bottom bar) */}
        <div className="hidden lg:flex items-center bg-muted rounded-full p-0.5 gap-0.5 shrink-0">
          {MODES.map(({ key, label, shortLabel, href }) => (
            <Link
              key={key}
              href={href}
              onClick={() => handleModeClick(key)}
              className={cn(
                "px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 whitespace-nowrap",
                activeNav === key
                  ? "bg-[#1D4ED8] text-white shadow-sm"
                  : "text-muted-foreground hover:text-foreground hover:bg-background/60"
              )}
            >
              <span className="md:hidden">{shortLabel}</span>
              <span className="hidden md:inline">{label}</span>
            </Link>
          ))}
        </div>

        {/* Right — Search (⌘K), Focus Mode, Theme Toggle, Collapse */}
        <div className="flex items-center gap-1 lg:flex-1 justify-end shrink-0">
          <button
            onClick={() => setCmdOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 h-8 w-8 md:w-auto md:px-2.5 rounded-md border border-border bg-card text-xs text-muted-foreground hover:text-foreground transition-colors"
            title="Search topics & videos (⌘K)"
            aria-label="Search topics and videos"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Search</span>
            <kbd className="hidden md:inline font-mono text-[10px] px-1 rounded bg-muted">
              ⌘K
            </kbd>
          </button>

          <Link
            href="/library"
            className="hidden sm:flex h-8 w-8 items-center justify-center rounded-md hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
            title="Visual library & asset coverage"
            aria-label="Open visual library and asset coverage"
          >
            <Library className="h-4 w-4" />
          </Link>

          {/* Student account */}
          <div ref={accountRef} className="relative">
            {status === "authenticated" && student ? (
              <>
                <button
                  type="button"
                  onClick={() => setAccountOpen((open) => !open)}
                  className="inline-flex items-center gap-1.5 h-8 rounded-md border border-border bg-card pl-0.5 pr-1 md:pr-2 hover:bg-muted transition-colors"
                  aria-haspopup="menu"
                  aria-expanded={accountOpen}
                  title={`Signed in as ${student.email}`}
                >
                  <span className="h-6 w-6 rounded-full bg-[#1D4ED8] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                    {initials || "S"}
                  </span>
                  <span className="hidden md:inline max-w-[92px] truncate text-xs font-semibold text-foreground">
                    {firstName}
                  </span>
                  <ChevronDown className="hidden md:block h-3 w-3 text-muted-foreground shrink-0" />
                </button>

                {accountOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-10 z-50 w-60 rounded-xl border border-border bg-card shadow-xl p-1.5"
                  >
                    <div className="px-2.5 py-2">
                      <p className="text-xs font-semibold text-foreground truncate">
                        {student.name}
                      </p>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {student.email}
                      </p>
                      <p
                        className={cn(
                          "mt-1.5 inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider",
                          student.access.active
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                            : paymentRequired
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                              : "bg-muted text-muted-foreground"
                        )}
                      >
                        <BadgeCheck className="h-2.5 w-2.5" />
                        {student.access.active
                          ? "Full access"
                          : paymentRequired
                            ? "Plan not active"
                            : "Free access"}
                      </p>
                    </div>
                    <div className="h-px bg-border my-1" />
                    <Link
                      href="/dashboard"
                      role="menuitem"
                      onClick={() => setAccountOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors"
                    >
                      <LayoutDashboard className="h-3.5 w-3.5 text-muted-foreground" />
                      My learning
                    </Link>
                    {paymentRequired && !student.access.active && (
                      <Link
                        href="/pricing"
                        role="menuitem"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors"
                      >
                        <CreditCard className="h-3.5 w-3.5" />
                        Unlock full access
                      </Link>
                    )}
                    {student.access.active && (
                      <Link
                        href="/pricing"
                        role="menuitem"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors"
                      >
                        <CreditCard className="h-3.5 w-3.5 text-muted-foreground" />
                        Plan & receipt
                      </Link>
                    )}
                    <div className="h-px bg-border my-1" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountOpen(false);
                        void signOut();
                      }}
                      className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign out
                    </button>
                  </div>
                )}
              </>
            ) : status === "guest" ? (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 h-8 rounded-md border border-border bg-card px-2 hover:bg-muted transition-colors text-xs font-semibold text-foreground"
                title="Sign in to sync your progress"
              >
                <LogIn className="h-3.5 w-3.5 text-[#1D4ED8]" />
                <span className="hidden sm:inline">Sign in</span>
              </Link>
            ) : null}
          </div>

          <button
            onClick={toggleFocusMode}
            className={cn(
              "hidden lg:flex h-8 w-8 items-center justify-center rounded-md hover:bg-muted transition-colors",
              focusMode
                ? "text-[#1D4ED8] bg-blue-50 dark:bg-blue-950/40"
                : "text-muted-foreground hover:text-foreground"
            )}
            title={focusMode ? "Exit Focus Mode" : "Focus Mode"}
            aria-label="Toggle focus mode"
          >
            {focusMode ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </button>

          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="h-8 w-8 flex items-center justify-center rounded-md hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
            aria-label="Toggle theme"
          >
            {mounted && theme === "dark" ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          <button
            onClick={toggleSyllabus}
            className="hidden lg:flex h-8 w-8 items-center justify-center rounded-md hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
            aria-label="Toggle syllabus panel"
            title="Toggle Syllabus Rail"
          >
            <PanelLeft className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Quick Search & RAG Video Identifier Modal */}
      {cmdOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-start justify-center pt-12 sm:pt-20 px-3 sm:px-4"
          onClick={() => setCmdOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-xl border border-border bg-card shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 px-3.5 py-2.5 border-b border-border">
              <Search className="w-4 h-4 text-muted-foreground shrink-0" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search topics, subjects, or paste YouTube URL…"
                className="flex-1 bg-transparent text-base sm:text-sm focus:outline-none"
              />
              <button
                onClick={() => setCmdOpen(false)}
                className="p-1.5 rounded hover:bg-muted text-muted-foreground"
                aria-label="Close search"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[70dvh] sm:max-h-96 overflow-y-auto p-2 space-y-3">
              {!query.trim() && (
                <p className="p-4 text-center text-xs text-muted-foreground">
                  Type a topic (e.g. &quot;Apoptosis&quot;, &quot;Cardiac Cycle&quot;) to jump straight to verified lectures.
                </p>
              )}

              {topicResults.length > 0 && (
                <div>
                  <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Syllabus Topics
                  </p>
                  {topicResults.map(({ subject, topic }) => (
                    <button
                      key={topic.id}
                      onClick={() => {
                        setSelectedSubject(subject);
                        setSelectedTopic(topic);
                        const vids = getVideosForTopic(topic.id);
                        setSelectedVideo(vids[0] ?? null);
                        setMode("study");
                        if (pathname !== "/study") router.push("/study");
                        setCmdOpen(false);
                        setQuery("");
                      }}
                      className="w-full flex items-center justify-between px-3 py-2.5 sm:py-2 rounded-lg text-left hover:bg-muted transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate">
                          {topic.title}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {subject.name}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {topic.threeDConfig && (
                          <Box className="w-3.5 h-3.5 text-blue-500" />
                        )}
                        {topic.highYield && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                            HY
                          </span>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {(searchingVideos || ragVideos.length > 0) && (
                <div>
                  <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    RAG-Matched Videos
                  </p>
                  {searchingVideos ? (
                    <p className="px-3 py-2 text-xs text-muted-foreground">
                      Searching…
                    </p>
                  ) : (
                    ragVideos.map((v) => (
                      <button
                        key={v.id}
                        onClick={() => {
                          const subj =
                            SUBJECTS.find((s) => s.id === v.subjectId) ?? null;
                          const top =
                            subj?.topics.find((t) => t.id === v.topicId) ?? null;
                          setSelectedSubject(subj);
                          setSelectedTopic(top);
                          setSelectedVideo(v);
                          setMode("study");
                          if (pathname !== "/study") router.push("/study");
                          setCmdOpen(false);
                          setQuery("");
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 sm:py-2 rounded-lg text-left hover:bg-muted transition-colors"
                      >
                        <Video className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-foreground truncate">
                            {v.title}
                          </p>
                          <p className="text-[11px] text-muted-foreground truncate">
                            {v.channel}
                          </p>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
