// ============================================================
// PYQ provenance — how this project is allowed to label a question
//
// A question may only be presented as an actual previous-year question when its
// provenance says so AND it was verified against a recorded source. Everything
// else must say what it really is. This file is shared by the web UI and the
// API so both serve the same labels, and it is the only place they are written.
// ============================================================

import type { PYQ, PyqCategory, PyqProvenance } from "./pyqs";

export interface CategoryMeta {
  /** Full student-facing label. */
  label: string;
  /** Short form for dense rows. */
  short: string;
  /** What the label means, shown on hover / in the legend. */
  description: string;
  /** Tailwind classes for the badge. Presentation only; the API omits it. */
  className: string;
  /** May this be called a previous-year question in the interface? */
  isPyq: boolean;
}

const CATEGORY_META: Record<PyqCategory, CategoryMeta> = {
  official: {
    label: "Official PYQ",
    short: "Official",
    description:
      "Released by the conducting body and checked against the paper and answer key.",
    className:
      "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0] dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800",
    isPyq: true,
  },
  "verified-source": {
    label: "Verified question",
    short: "Verified",
    description:
      "Wording and exam/year checked against a reliable, traceable source that is not the official paper.",
    className:
      "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE] dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800",
    isPyq: true,
  },
  recalled: {
    label: "Recalled PYQ",
    short: "Recalled",
    description:
      "Reconstructed from students' recollection of the exam. The concept is real; the wording may not be.",
    className:
      "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A] dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800",
    isPyq: false,
  },
  reconstructed: {
    label: "Reconstructed",
    short: "Reconstructed",
    description:
      "The tested concept is documented, but the original wording is uncertain.",
    className:
      "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A] dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800",
    isPyq: false,
  },
  "pyq-inspired": {
    label: "PYQ-inspired practice",
    short: "Inspired",
    description:
      "Original practice question modelled on how a real question tested the concept.",
    className:
      "bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE] dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-800",
    isPyq: false,
  },
  "ai-practice": {
    label: "AI-generated practice",
    short: "AI practice",
    description:
      "Generated for practice and not medically reviewed. Never an official question.",
    className:
      "bg-[#F1F5F9] text-[#475569] border-[#CBD5E1] dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-600",
    isPyq: false,
  },
  unverified: {
    label: "Unverified — source not recorded",
    short: "Unverified",
    description:
      "No source is recorded for this question, so its exam, year and wording cannot be confirmed. Treat it as practice, not as a past paper question.",
    className:
      "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA] dark:bg-red-950/40 dark:text-red-300 dark:border-red-800",
    isPyq: false,
  },
};

/** Every category the dictionary can label; used to validate stored rows. */
export const PYQ_CATEGORIES = Object.keys(CATEGORY_META) as PyqCategory[];

export function categoryMeta(provenance: PyqProvenance | undefined): CategoryMeta {
  return (
    (provenance && CATEGORY_META[provenance.category]) ?? CATEGORY_META.unverified
  );
}

/**
 * True only for a question that may be shown as an actual previous-year
 * question: a PYQ category that was verified against a recorded source.
 */
export function isVerifiedPyq(question: PYQ): boolean {
  const provenance = question.provenance;
  if (!provenance) return false;
  return (
    provenance.verified &&
    provenance.source !== null &&
    CATEGORY_META[provenance.category]?.isPyq === true
  );
}

/** The exam/year a question claims, with an honesty suffix when unconfirmed. */
export function examYearLabel(question: PYQ): string {
  const year = `'${String(question.year).slice(-2)}`;
  return isVerifiedPyq(question)
    ? `${question.exam} ${year}`
    : `${question.exam} ${year} (unconfirmed)`;
}
