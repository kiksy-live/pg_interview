import { Router } from "express";
import { explainWrongAnswer } from "../llm/mcqExplain";
import { LIMITS, readString } from "../middleware/validate";

export const mcqRouter = Router();

mcqRouter.get("/mcq/explain", async (req, res) => {
  try {
    const questionId = readString(req.query.questionId, LIMITS.topicId);
    const selectedOptionId = readString(req.query.selectedOptionId, LIMITS.optionId);

    if (!questionId || !selectedOptionId) {
      res.status(400).json({ error: "Missing questionId or selectedOptionId" });
      return;
    }

    const explanation = await explainWrongAnswer(questionId, selectedOptionId);
    if (!explanation) {
      res.status(404).json({ error: "Explanation not available for this question/option" });
      return;
    }

    res.json(explanation);
  } catch (err) {
    console.error("[GET /api/mcq/explain]", err);
    res.status(500).json({ error: "Failed to generate MCQ explanation" });
  }
});
