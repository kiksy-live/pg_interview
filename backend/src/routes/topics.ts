import { Router } from "express";
import {
  SUBJECTS,
  getSubjectById,
  getTopicById,
} from "../../shared/data/kb/subjects";
import { LIMITS, readString } from "../middleware/validate";

export const topicsRouter = Router();

topicsRouter.get("/topics", (req, res) => {
  try {
    const subjectId = readString(req.query.subjectId, LIMITS.subjectId);
    const topicId = readString(req.query.topicId, LIMITS.topicId);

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
