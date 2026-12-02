import { Router } from "express";
import { explainWrongAnswer } from "../llm/mcqExplain";

export const mcqRouter = Router();

mcqRouter.get("/mcq/explain", async (req, res) => {
  try {
    const questionId = typeof req.query.questionId === "string" ? req.query.questionId : null;
    const selectedOptionId =
      typeof req.query.selectedOptionId === "string" ? req.query.selectedOptionId : null;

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
