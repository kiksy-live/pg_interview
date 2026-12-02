import { Router } from "express";
import {
  continueViva,
  startViva,
  type VivaMessage,
} from "../llm/viva";

export const vivaRouter = Router();

interface VivaBody {
  topicId?: string;
  action?: "start" | "continue";
  history?: VivaMessage[];
  studentAnswer?: string;
}

vivaRouter.post("/viva", async (req, res) => {
  try {
    const { topicId, action, history, studentAnswer } = (req.body ?? {}) as VivaBody;

    if (!topicId || !action) {
      res.status(400).json({ error: "Missing topicId or action" });
      return;
    }

    if (action === "start") {
      res.json(await startViva(topicId));
      return;
    }

    if (action === "continue") {
      if (!studentAnswer?.trim()) {
        res.status(400).json({ error: "studentAnswer is required for continue action" });
        return;
      }
      res.json(await continueViva(topicId, history ?? [], studentAnswer));
      return;
    }

    res.status(400).json({ error: "Invalid action" });
  } catch (err) {
    console.error("[POST /api/viva]", err);
    res.status(500).json({ error: "Failed to process viva turn" });
  }
});
