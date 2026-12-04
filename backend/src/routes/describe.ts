import { Router } from "express";
import { generateTopicDescription } from "../llm/describe";
import { LIMITS, readString } from "../middleware/validate";

export const describeRouter = Router();

describeRouter.get("/describe", async (req, res) => {
  try {
    const topicId = readString(req.query.topicId, LIMITS.topicId);
    if (!topicId) {
      res.status(400).json({ error: "Missing topicId query parameter" });
      return;
    }

    const description = await generateTopicDescription(topicId);
    if (!description) {
      res.status(404).json({ error: "Topic not found or description unavailable" });
      return;
    }

    res.json(description);
  } catch (err) {
    console.error("[GET /api/describe]", err);
    res.status(500).json({ error: "Failed to generate topic description" });
  }
});
