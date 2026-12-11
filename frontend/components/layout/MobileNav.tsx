"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Brain, ClipboardCheck, ClipboardList, Library, Mic, Sparkles } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "study", label: "Study", href: "/study", Icon: BookOpen },
  { key: "pyq", label: "PYQs", href: "/pyq", Icon: ClipboardList },
  { key: "exam", label: "Test", href: "/exam", Icon: ClipboardCheck },
  { key: "viva", label: "Viva", href: "/viva", Icon: Mic },
  { key: "tutor", label: "Tutor", href: "/tutor", Icon: Sparkles },
  { key: "revision", label: "Revise", href: "/revision", Icon: Brain },
  { key: "library", label: "Library", href: "/library", Icon: Library },
] as const;

export default function MobileNav() {
  const pathname = usePathname();
  const { clearMCQ, clearViva, setMode } = useAppStore();

  const active = pathname.startsWith("/tutor")
    ? "tutor"
    : pathname.startsWith("/exam")
    ? "exam"
    : pathname.startsWith("/revision")
    ? "revision"
    : pathname.startsWith("/pyq")
    ? "pyq"
    : pathname.startsWith("/viva")
      ? "viva"
      : pathname.startsWith("/library")
        ? "library"
        : "study";

  return (
    <nav
      aria-label="Primary mobile navigation"
      className="lg:hidden shrink-0 z-40 border-t border-border bg-background/95 backdrop-blur flex pb-[env(safe-area-inset-bottom)]"
    >
      {TABS.map(({ key, label, href, Icon }) => {
        const isActive = active === key;
        return (
          <Link
            key={key}
            href={href}
            onClick={() => {
              if (key === "library" || key === "tutor") return;
              clearMCQ();
              clearViva();
              if (key === "study" || key === "pyq" || key === "viva") setMode(key);
            }}
            className={cn(
              "flex-1 flex flex-col items-center justify-center gap-0.5 py-2 min-h-[52px] text-[11px] font-semibold transition-colors touch-manipulation select-none",
              isActive
                ? "text-[#1D4ED8]"
                : "text-muted-foreground active:text-foreground"
            )}
            aria-current={isActive ? "page" : undefined}
          >
            <Icon
              className={cn(
                "w-5 h-5",
                isActive ? "stroke-[2.4]" : "stroke-[1.6]"
              )}
            />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
