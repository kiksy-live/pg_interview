import { Router } from "express";
import {
  continueViva,
  startViva,
  type VivaMessage,
} from "../llm/viva";
import { LIMITS, readBodyString } from "../middleware/validate";

export const vivaRouter = Router();

interface VivaBody {
  topicId?: string;
  action?: "start" | "continue";
  history?: VivaMessage[];
  studentAnswer?: string;
}

vivaRouter.post("/viva", async (req, res) => {
  try {
    const body = (req.body ?? {}) as VivaBody;
    const topicId = readBodyString(body, "topicId", LIMITS.topicId);
    const action = readBodyString(body, "action", 16);

    if (!topicId || !action) {
      res.status(400).json({ error: "Missing topicId or action" });
      return;
    }

    if (action === "start") {
      res.json(await startViva(topicId));
      return;
    }

    if (action === "continue") {
      const studentAnswer = readBodyString(body, "studentAnswer", LIMITS.answer);
      if (!studentAnswer) {
        res.status(400).json({ error: "studentAnswer is required for continue action" });
        return;
      }

      // Only well-formed, length-bounded turns go into the prompt: the history
      // is model input, so unvalidated entries would be a prompt-injection hole.
      const history: VivaMessage[] = (Array.isArray(body.history) ? body.history : [])
        .slice(-LIMITS.historyItems)
        .filter(
          (m): m is VivaMessage =>
            typeof m === "object" &&
            m !== null &&
            ((m as VivaMessage).role === "examiner" || (m as VivaMessage).role === "student") &&
            typeof (m as VivaMessage).content === "string"
        )
        .map((m) => ({ role: m.role, content: m.content.slice(0, LIMITS.answer) }));

      res.json(await continueViva(topicId, history, studentAnswer));
      return;
    }

    res.status(400).json({ error: "Invalid action" });
  } catch (err) {
    console.error("[POST /api/viva]", err);
    res.status(500).json({ error: "Failed to process viva turn" });
  }
});
