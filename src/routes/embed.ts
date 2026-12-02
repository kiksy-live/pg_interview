import { Router } from "express";
import { retrieve } from "../rag/retrieve";

export const embedRouter = Router();

embedRouter.post("/embed", async (req, res) => {
  try {
    const body = (req.body ?? {}) as {
      query?: string;
      subjectId?: string;
      topicId?: string;
      topK?: number;
    };
    const query =
      typeof body.query === "string" && body.query.trim()
        ? body.query.trim()
        : "NEET PG MBBS high yield";

    const chunks = await retrieve(query, {
      subjectId: body.subjectId,
      topicId: body.topicId,
      topK: typeof body.topK === "number" ? body.topK : 5,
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
