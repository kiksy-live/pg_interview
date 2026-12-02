// ============================================================
// LLM — MCQ Wrong-Answer Explainer (cached)
// Explains why chosen option is wrong & why correct option is right
// ============================================================

import { GoogleGenerativeAI } from "@google/generative-ai";
import { getCached, setCached, buildMCQExplainKey } from "../rag/cache";
import { PYQ_BANK } from "../../shared/data/kb/pyqs";

function getApiKey(): string {
  const raw = process.env.GOOGLE_GENERATIVE_AI_API_KEY ?? "";
  return raw && !raw.startsWith("your_") ? raw : "";
}
const MAX_TOKENS = 1024;

async function withTimeout<T>(promise: Promise<T>, ms = 8000): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error("LLM request timeout")), ms)
    ),
  ]);
}

function parseLLMJson<T>(raw: string): T | null {
  try {
    return JSON.parse(raw) as T;
  } catch {
    const cleaned = raw.replace(/```json\s*/gi, "").replace(/```\s*/g, "").trim();
    const first = cleaned.indexOf("{");
    const last = cleaned.lastIndexOf("}");
    if (first !== -1 && last > first) {
      try {
        return JSON.parse(cleaned.slice(first, last + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

export interface MCQExplanation {
  questionId: string;
  selectedOptionId: string;
  whyWrong: string;
  correctOptionId: string;
  whyCorrect: string;
  pinnable: string; // one-liner suitable for pinning to Important Points
  fromCache: boolean;
}

export async function explainWrongAnswer(
  questionId: string,
  selectedOptionId: string
): Promise<MCQExplanation | null> {
  const q = PYQ_BANK.find((p) => p.id === questionId);
  if (!q) return null;
  if (selectedOptionId === q.correctOptionId) return null; // not a wrong answer

  const cacheKey = buildMCQExplainKey(questionId, selectedOptionId);
  const cached = getCached<MCQExplanation>(cacheKey);
  if (cached) return { ...cached, fromCache: true };

  // Use pre-stored distractor reasons first (zero tokens)
  const preStored = q.distractorReasons[selectedOptionId as "A" | "B" | "C" | "D"];
  const selectedOptionText = q.options.find((o) => o.id === selectedOptionId)?.text ?? "";
  const correctOptionText = q.options.find((o) => o.id === q.correctOptionId)?.text ?? "";

  if (preStored) {
    const explanation: MCQExplanation = {
      questionId,
      selectedOptionId,
      whyWrong: preStored,
      correctOptionId: q.correctOptionId,
      whyCorrect: q.correctExplanation,
      pinnable: `✓ ${q.topicId.replace(/-/g, " ")}: ${correctOptionText} — ${q.correctExplanation.slice(0, 100)}...`,
      fromCache: false,
    };
    setCached(cacheKey, explanation);
    return explanation;
  }

  // Fallback to LLM if no pre-stored distractor
  const apiKey = getApiKey();
  if (!apiKey) {
    const fallback: MCQExplanation = {
      questionId,
      selectedOptionId,
      whyWrong: `Option ${selectedOptionId} (${selectedOptionText}) is incorrect.`,
      correctOptionId: q.correctOptionId,
      whyCorrect: q.correctExplanation,
      pinnable: `✓ Correct answer: ${correctOptionText}`,
      fromCache: false,
    };
    setCached(cacheKey, fallback);
    return fallback;
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      generationConfig: {
        maxOutputTokens: MAX_TOKENS,
        temperature: 0.2,
        responseMimeType: "application/json",
      },
    });

    const prompt = `NEET PG MCQ wrong-answer explanation. Respond ONLY with valid JSON.
Question: ${q.question}
Selected (WRONG) option ${selectedOptionId}: ${selectedOptionText}
Correct option ${q.correctOptionId}: ${correctOptionText}
Correct explanation: ${q.correctExplanation}

JSON schema:
{
  "whyWrong": "Why option ${selectedOptionId} is incorrect (1-2 sentences, address the common misconception)",
  "whyCorrect": "Why option ${q.correctOptionId} is correct (concise, high-yield)",
  "pinnable": "One high-yield takeaway bullet for Important Points (max 100 chars)"
}`;

    const result = await withTimeout(model.generateContent(prompt), 8000);
    const parsed = parseLLMJson<{
      whyWrong?: string;
      whyCorrect?: string;
      pinnable?: string;
    }>(result.response.text());
    if (!parsed) throw new Error("Invalid JSON from Gemini");

    const explanation: MCQExplanation = {
      questionId,
      selectedOptionId,
      whyWrong: parsed.whyWrong ?? "",
      correctOptionId: q.correctOptionId,
      whyCorrect: parsed.whyCorrect ?? q.correctExplanation,
      pinnable: parsed.pinnable ?? correctOptionText,
      fromCache: false,
    };
    setCached(cacheKey, explanation);
    return explanation;
  } catch {
    return {
      questionId,
      selectedOptionId,
      whyWrong: `Option ${selectedOptionId} is not the best answer for this question.`,
      correctOptionId: q.correctOptionId,
      whyCorrect: q.correctExplanation,
      pinnable: `Correct: ${correctOptionText.slice(0, 100)}`,
      fromCache: false,
    };
  }
}
