import { Router } from "express";
import { retrieve } from "../rag/retrieve";
import { LIMITS, readInt, readString } from "../middleware/validate";

export const embedRouter = Router();

embedRouter.post("/embed", async (req, res) => {
  try {
    const raw = (req.body ?? {}) as Record<string, unknown>;
    const bodyQuery = readString(raw.query, LIMITS.query);
    const subjectId = readString(raw.subjectId, LIMITS.subjectId) ?? undefined;
    const topicId = readString(raw.topicId, LIMITS.topicId) ?? undefined;
    // Clamp topK: an unbounded value would let a caller force a huge scan.
    const topK = readInt(raw.topK, 1, 20) ?? 5;

    const chunks = await retrieve(bodyQuery ?? "NEET PG MBBS high yield", {
      subjectId,
      topicId,
      topK,
    });

    res.json({
      indexed: true,
      returned: chunks.length,
      chunks: chunks.map((c) => ({
        id: c.id,
        type: c.type,
        subjectId: c.subjectId,
        topicId: c.topicId,
        text: c.text,
      })),
    });
  } catch (err) {
    console.error("[POST /api/embed]", err);
    res.status(500).json({ error: "Failed to run RAG indexing" });
  }
});
