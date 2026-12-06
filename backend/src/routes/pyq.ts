import { Router } from "express";
import type { PYQ } from "../../shared/data/kb/pyqs";
import {
  categoryMeta,
  examYearLabel,
  isVerifiedPyq,
} from "../../shared/data/kb/pyqProvenance";
import { buildTrendReport } from "../../shared/data/kb/pyqTrends";
import { loadPyqSource } from "../data/pyqSource";
import { LIMITS, readString } from "../middleware/validate";

export const pyqRouter = Router();

/**
 * Serve a question with the same labels the UI shows. Both come from
 * shared/data/kb/pyqProvenance, so the API cannot describe a question as more
 * confirmed than its provenance says it is. `className` is presentation and
 * stays in the UI.
 */
function toServed(item: PYQ) {
  const meta = categoryMeta(item.provenance);
  return {
    ...item,
    provenance: {
      ...item.provenance,
      label: meta.label,
      shortLabel: meta.short,
      description: meta.description,
    },
    isVerifiedPyq: isVerifiedPyq(item),
    examYearLabel: examYearLabel(item),
  };
}

pyqRouter.get("/pyq", async (req, res) => {
  try {
    const subjectId = readString(req.query.subjectId, LIMITS.subjectId);
    const topicId = readString(req.query.topicId, LIMITS.topicId);
    const exam = readString(req.query.exam, 40);
    const year = readString(req.query.year, 8);
    const q = readString(req.query.q, LIMITS.query)?.toLowerCase() ?? null;

    // Database when configured and reachable, otherwise the bundled bank.
    const { questions: source, source: sourceKind } = await loadPyqSource();

    let items = source;
    if (subjectId && subjectId !== "all") {
      items = items.filter((item) => item.subjectId === subjectId);
    }
    if (topicId && topicId !== "all") {
      items = items.filter((item) => item.topicId === topicId);
    }
    if (exam && exam !== "all") {
      items = items.filter((item) => item.exam === exam);
    }
    if (year && year !== "all") {
      const y = Number(year);
      if (!Number.isNaN(y)) items = items.filter((item) => item.year === y);
    }
    if (q) {
      items = items.filter(
        (item) =>
          item.question.toLowerCase().includes(q) ||
          item.correctExplanation.toLowerCase().includes(q) ||
          item.options.some((o) => o.text.toLowerCase().includes(q)) ||
          (item.tags ?? []).some((t) => t.toLowerCase().includes(q))
      );
    }

    const questions = items.map(toServed);
    res.json({
      count: questions.length,
      // How many of the returned questions may honestly be called PYQs.
      verifiedPyq: questions.filter((item) => item.isVerifiedPyq).length,
      // Which store answered: "database" when Postgres was used, else "bank".
      source: sourceKind,
      questions,
    });
  } catch (err) {
    console.error("[GET /api/pyq]", err);
    res.status(500).json({ error: "Failed to fetch PYQs" });
  }
});

/**
 * Repeated-question trends and high-yield ranking over the same source the list
 * endpoint serves, so labels and evidence states cannot disagree. With no
 * verified sourced questions the report says so instead of ranking anything.
 */
pyqRouter.get("/pyq/trends", async (_req, res) => {
  try {
    const { questions, source } = await loadPyqSource();
    res.json({ ...buildTrendReport(questions), source });
  } catch (err) {
    console.error("[GET /api/pyq/trends]", err);
    res.status(500).json({ error: "Failed to build the trend report" });
  }
});
