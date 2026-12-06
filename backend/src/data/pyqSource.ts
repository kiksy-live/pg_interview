// ============================================================
// Where the PYQ routes read questions from
//
// One stored source at a time: the Postgres `Pyq` table when DATABASE_URL is
// configured and reachable, otherwise the bundled bank. Both paths produce the
// same shared `PYQ` shape, so labels and evidence states cannot differ by
// source. Postgres is never required — a missing client, an unseeded table or a
// network failure falls back to the bank with a warning, and the route reports
// which source answered.
// ============================================================

import {
  PYQ_BANK,
  type ExamType,
  type MCQOption,
  type PYQ,
  type PyqCategory,
} from "../../shared/data/kb/pyqs";
import { PYQ_CATEGORIES } from "../../shared/data/kb/pyqProvenance";
import { log } from "../middleware/logger";

type PyqSourceKind = "database" | "bank";

export interface PyqSource {
  questions: PYQ[];
  source: PyqSourceKind;
}

/** The columns the read path needs. `embedding` is deliberately excluded. */
const PYQ_SELECT = {
  id: true,
  topicId: true,
  subjectId: true,
  year: true,
  exam: true,
  question: true,
  options: true,
  correctOptionId: true,
  correctExplanation: true,
  distractorReasons: true,
  difficulty: true,
  tags: true,
  provenanceCategory: true,
  provenanceSourceLabel: true,
  provenanceSourceUrl: true,
  provenanceVerified: true,
  provenanceConfidence: true,
} as const;

export interface PyqRow {
  id: string;
  topicId: string;
  subjectId: string;
  year: number;
  exam: string;
  question: string;
  options: unknown;
  correctOptionId: string;
  correctExplanation: string;
  distractorReasons: unknown;
  difficulty: string;
  tags: string[];
  provenanceCategory: string;
  provenanceSourceLabel: string | null;
  provenanceSourceUrl: string | null;
  provenanceVerified: boolean;
  provenanceConfidence: string;
}

type OptionId = MCQOption["id"];

const OPTION_IDS = new Set<string>(["A", "B", "C", "D"]);
const EXAMS = new Set<string>(["NEET PG", "INI-CET"]);
const DIFFICULTIES = new Set<string>(["easy", "medium", "hard"]);
const CONFIDENCES = new Set<string>(["high", "medium", "low"]);

let client: import("@prisma/client").PrismaClient | null = null;

function databaseClient(): import("@prisma/client").PrismaClient {
  if (!client) {
    // Required lazily: a deployment without the generated client still serves
    // the bundled bank instead of failing to boot.
    const { PrismaClient } =
      require("@prisma/client") as typeof import("@prisma/client");
    client = new PrismaClient();
  }
  return client;
}

async function fetchRowsFromDatabase(): Promise<PyqRow[]> {
  const rows = await databaseClient().pyq.findMany({
    select: PYQ_SELECT,
    orderBy: { id: "asc" },
  });
  return rows as unknown as PyqRow[];
}

function parseOptions(value: unknown): MCQOption[] | null {
  if (!Array.isArray(value)) return null;
  const options: MCQOption[] = [];
  for (const entry of value) {
    if (typeof entry !== "object" || entry === null) return null;
    const { id, text } = entry as { id?: unknown; text?: unknown };
    if (typeof id !== "string" || !OPTION_IDS.has(id)) return null;
    if (typeof text !== "string" || text.trim() === "") return null;
    options.push({ id: id as OptionId, text });
  }
  return options.length >= 2 ? options : null;
}

function parseDistractors(
  value: unknown
): Partial<Record<OptionId, string>> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
  const out: Partial<Record<OptionId, string>> = {};
  for (const [key, text] of Object.entries(value as Record<string, unknown>)) {
    if (!OPTION_IDS.has(key)) continue;
    if (typeof text === "string" && text.trim() !== "") out[key as OptionId] = text;
  }
  return out;
}

/**
 * Map one stored row onto the shared question shape, or null when the row is
 * structurally unusable. Provenance is normalised so a row can never look more
 * confirmed than its columns support: `verified` without a recorded source is
 * downgraded, and an unknown category becomes `unverified`.
 */
export function rowToQuestion(row: PyqRow): PYQ | null {
  if (typeof row.id !== "string" || row.id === "") return null;
  if (!Number.isInteger(row.year) || row.year < 1990 || row.year > 2100) return null;
  if (!EXAMS.has(row.exam)) return null;
  if (typeof row.question !== "string" || row.question.trim() === "") return null;
  const options = parseOptions(row.options);
  if (!options) return null;
  if (!options.some((option) => option.id === row.correctOptionId)) return null;

  const source =
    typeof row.provenanceSourceLabel === "string" &&
    row.provenanceSourceLabel.trim() !== ""
      ? {
          label: row.provenanceSourceLabel,
          ...(typeof row.provenanceSourceUrl === "string" &&
          row.provenanceSourceUrl.trim() !== ""
            ? { url: row.provenanceSourceUrl }
            : {}),
        }
      : null;

  let category: PyqCategory = PYQ_CATEGORIES.includes(
    row.provenanceCategory as PyqCategory
  )
    ? (row.provenanceCategory as PyqCategory)
    : "unverified";
  let verified = row.provenanceVerified === true;
  if (verified && !source) {
    // No source means the claim cannot be shown as confirmed.
    verified = false;
    if (category === "official" || category === "verified-source") {
      category = "unverified";
    }
  }

  return {
    id: row.id,
    subjectId: row.subjectId,
    topicId: row.topicId,
    year: row.year,
    exam: row.exam as ExamType,
    question: row.question,
    options,
    correctOptionId: row.correctOptionId as OptionId,
    correctExplanation: row.correctExplanation ?? "",
    distractorReasons: parseDistractors(row.distractorReasons),
    provenance: {
      category,
      source,
      verified,
      confidence: CONFIDENCES.has(row.provenanceConfidence)
        ? (row.provenanceConfidence as "high" | "medium" | "low")
        : "low",
    },
    tags: Array.isArray(row.tags)
      ? row.tags.filter((tag): tag is string => typeof tag === "string")
      : [],
    difficulty: DIFFICULTIES.has(row.difficulty)
      ? (row.difficulty as "easy" | "medium" | "hard")
      : "medium",
  };
}

export function mapPyqRows(rows: PyqRow[]): {
  questions: PYQ[];
  skipped: number;
} {
  const questions: PYQ[] = [];
  for (const row of rows) {
    const question = rowToQuestion(row);
    if (question) questions.push(question);
  }
  return { questions, skipped: rows.length - questions.length };
}

/**
 * Resolve the questions the PYQ routes serve. `fetchRows` is injectable so the
 * database path can be tested without a live Postgres.
 */
export async function loadPyqSource(options?: {
  fetchRows?: () => Promise<PyqRow[]>;
}): Promise<PyqSource> {
  if (!process.env.DATABASE_URL) {
    return { questions: PYQ_BANK, source: "bank" };
  }

  const fetchRows = options?.fetchRows ?? fetchRowsFromDatabase;
  try {
    const rows = await fetchRows();
    const { questions, skipped } = mapPyqRows(rows);
    if (questions.length === 0) {
      log.warn("pyq_source_empty", { rows: rows.length });
      return { questions: PYQ_BANK, source: "bank" };
    }
    if (skipped > 0) log.warn("pyq_source_rows_skipped", { rows: rows.length, skipped });
    return { questions, source: "database" };
  } catch (err) {
    // Log only the error class/code: the message can carry the connection string.
    log.warn("pyq_source_unavailable", {
      name: err instanceof Error ? err.name : "unknown",
      code: (err as NodeJS.ErrnoException)?.code ?? null,
    });
    return { questions: PYQ_BANK, source: "bank" };
  }
}
