import { Router } from "express";
import { PYQ_BANK } from "../../shared/data/kb/pyqs";

export const pyqRouter = Router();

pyqRouter.get("/pyq", (req, res) => {
  try {
    const read = (key: string) => (typeof req.query[key] === "string" ? (req.query[key] as string) : null);
    const subjectId = read("subjectId");
    const topicId = read("topicId");
    const exam = read("exam");
    const year = read("year");
    const q = read("q")?.trim().toLowerCase();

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
