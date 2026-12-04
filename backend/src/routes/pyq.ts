import { Router } from "express";
import { PYQ_BANK } from "../../shared/data/kb/pyqs";
import { LIMITS, readString } from "../middleware/validate";

export const pyqRouter = Router();

pyqRouter.get("/pyq", (req, res) => {
  try {
    const subjectId = readString(req.query.subjectId, LIMITS.subjectId);
    const topicId = readString(req.query.topicId, LIMITS.topicId);
    const exam = readString(req.query.exam, 40);
    const year = readString(req.query.year, 8);
    const q = readString(req.query.q, LIMITS.query)?.toLowerCase() ?? null;

    let items = PYQ_BANK;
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

    res.json({ count: items.length, questions: items });
  } catch (err) {
    console.error("[GET /api/pyq]", err);
    res.status(500).json({ error: "Failed to fetch PYQs" });
  }
});
