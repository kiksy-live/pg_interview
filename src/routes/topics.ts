import { Router } from "express";
import {
  SUBJECTS,
  getSubjectById,
  getTopicById,
} from "../../shared/data/kb/subjects";

export const topicsRouter = Router();

topicsRouter.get("/topics", (req, res) => {
  try {
    const subjectId = typeof req.query.subjectId === "string" ? req.query.subjectId : null;
    const topicId = typeof req.query.topicId === "string" ? req.query.topicId : null;

    if (topicId) {
      const match = getTopicById(topicId);
      if (!match) {
        res.status(404).json({ error: "Topic not found" });
        return;
      }
      res.json(match);
      return;
    }

    if (subjectId) {
      const subject = getSubjectById(subjectId);
      if (!subject) {
        res.status(404).json({ error: "Subject not found" });
        return;
      }
      res.json(subject);
      return;
    }

    res.json({ totalSubjects: SUBJECTS.length, subjects: SUBJECTS });
  } catch (err) {
    console.error("[GET /api/topics]", err);
    res.status(500).json({ error: "Failed to fetch topics" });
  }
});
