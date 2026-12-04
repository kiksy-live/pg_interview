// ============================================================
// LLM — Viva / Interview Session Manager
// RAG-grounded, turn-aware, with deterministic KB+PYQ fallback
// examiner & answer evaluator when LLM is unavailable/offline.
// ============================================================

import { GoogleGenerativeAI } from "@google/generative-ai";
import { retrieve, buildContext } from "../rag/retrieve";
import { getTopicById, type Topic, type Subject } from "../../shared/data/kb/subjects";
import { PYQ_BANK, getPYQsByTopic, type PYQ } from "../../shared/data/kb/pyqs";
import { getVideosForTopic } from "../../shared/data/kb/videos";

const RAW_KEY = process.env.GOOGLE_GENERATIVE_AI_API_KEY ?? "";
const API_KEY = RAW_KEY && !RAW_KEY.startsWith("your_") ? RAW_KEY : "";
const MAX_TOKENS = 1200;

export interface VivaMessage {
  role: "examiner" | "student";
  content: string;
}

export interface VivaResponse {
  examinerQuestion: string;
  feedback?: string; // feedback on student's previous answer
  score?: number; // 0-10 for previous answer
  missedPoints?: string[];
  fromCache: boolean;
}

/** Robustly parse JSON even if wrapped in markdown fences or extra text */
function parseLLMJson<T>(raw: string): T | null {
  try {
    return JSON.parse(raw) as T;
  } catch {
    const cleaned = raw
      .replace(/```json\s*/gi, "")
      .replace(/```\s*/g, "")
      .trim();
    try {
      return JSON.parse(cleaned) as T;
    } catch {
      const firstBrace = cleaned.indexOf("{");
      const lastBrace = cleaned.lastIndexOf("}");
      if (firstBrace !== -1 && lastBrace > firstBrace) {
        try {
          return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as T;
        } catch {
          return null;
        }
      }
      return null;
    }
  }
}

async function generateWithTimeout<T>(promise: Promise<T>, ms = 14000): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error("LLM request timeout")), ms)
    ),
  ]);
}

// ── Deterministic KB + PYQ Viva Engine (fallback & grounding) ──────

interface VivaQuestionItem {
  question: string;
  expectedSummary: string;
  keyFacts: string[];
  keywords: string[];
}

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "into", "when", "which",
  "where", "what", "most", "common", "during", "after", "before", "about", "there",
  "their", "these", "those", "have", "been", "being", "also", "only", "both", "than",
  "such", "more", "less", "over", "under", "between", "through", "caused", "causes",
  "leads", "occurs", "seen", "used", "called", "known", "due", "not", "are", "was",
  "were", "can", "will", "may", "but", "all", "any", "one", "two", "three", "first",
]);

function extractKeywords(text: string): string[] {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
  return Array.from(new Set(words));
}

function buildTopicVivaDeck(subject: Subject, topic: Topic): VivaQuestionItem[] {
  const topicPyqs = getPYQsByTopic(topic.id);
  const subjectPyqs =
    topicPyqs.length > 0
      ? topicPyqs
      : PYQ_BANK.filter((q) => q.subjectId === subject.id);
  const videos = getVideosForTopic(topic.id);
  const deck: VivaQuestionItem[] = [];

  // Card 1: Core definition / 3D summary / high-yield overview
  if (topic.threeDConfig) {
    const cfg = topic.threeDConfig;
    // 3D configs are partially populated (a real-mesh topic has no partNotes and
    // a diagram-only topic may have no stages), so every list is defaulted.
    const partNotes = cfg.partNotes ?? [];
    const stages = cfg.stages ?? [];
    const partFacts = partNotes.map(
      (p) => `${p.name}: ${p.highYieldTip ?? p.note}`
    );
    const stageNames = stages.map((s) => s.label).join(", ");
    deck.push({
      question: `Let's begin the viva on ${topic.title} (${subject.name}). Outline the core anatomical/physiological organization${stageNames ? ` — specifically its phases/components (${stageNames})` : ""}.`,
      expectedSummary: cfg.summary,
      keyFacts: partFacts.slice(0, 4),
      keywords: extractKeywords(
        `${cfg.summary} ${partNotes.map((p) => `${p.name} ${p.note} ${p.highYieldTip ?? ""}`).join(" ")}`
      ),
    });

    // Additional stage-specific or structure-specific question
    if (stages.length > 0) {
      const stageFacts = stages.map((s) => `${s.label}: ${s.description}`);
      deck.push({
        question: `Focusing on the mechanisms of ${topic.title}, explain ${stages[0].label}${stages[1] ? ` and contrast it with ${stages[1].label}` : ""}.`,
        expectedSummary: stageFacts.slice(0, 2).join(" | "),
        keyFacts: stageFacts.slice(0, 3),
        keywords: extractKeywords(stageFacts.join(" ")),
      });
    }
  } else {
    const firstPyq: PYQ | undefined = topicPyqs[0] ?? subjectPyqs[0];
    const vidTags = videos.flatMap((v) => v.tags ?? []).join(" ");
    const baseSummary = firstPyq
      ? firstPyq.correctExplanation
      : `${topic.title} is a core ${subject.name} concept (${subject.phase.replace("-", " ")}) requiring mastery of etiology, pathophysiology, diagnostic criteria, and first-line management.`;
    deck.push({
      question: `Let's begin the ${subject.name} viva on "${topic.title}". Define the core mechanism or primary clinical principle involved.`,
      expectedSummary: baseSummary,
      keyFacts: firstPyq
        ? [
            `Correct concept (${firstPyq.exam} '${String(firstPyq.year).slice(-2)}): ${firstPyq.options.find((o) => o.id === firstPyq.correctOptionId)?.text ?? ""}`,
            firstPyq.correctExplanation.slice(0, 160),
          ]
        : [
            `Identify primary etiology and hallmark mechanism of ${topic.title}`,
            `Know the gold-standard investigation and first-line drug/intervention`,
          ],
      keywords: extractKeywords(`${topic.title} ${vidTags} ${baseSummary}`),
    });
  }

  // Turn each matching PYQ into an examiner-style oral vignette question
  for (const pyq of subjectPyqs.slice(0, 3)) {
    const correctOpt = pyq.options.find((o) => o.id === pyq.correctOptionId);
    const distractors = Object.entries(pyq.distractorReasons)
      .slice(0, 2)
      .map(([k, reason]) => `Why not ${k}: ${reason}`);
    deck.push({
      question: `Examiner scenario (${pyq.exam} '${String(pyq.year).slice(-2)}): ${pyq.question} Explain your answer and why alternative choices are ruled out.`,
      expectedSummary: `Correct answer: ${correctOpt?.text ?? pyq.correctOptionId}. ${pyq.correctExplanation}`,
      keyFacts: [
        `Key Answer: ${correctOpt?.text ?? pyq.correctOptionId}`,
        pyq.correctExplanation,
        ...distractors,
      ].slice(0, 3),
      keywords: extractKeywords(
        `${correctOpt?.text ?? ""} ${pyq.correctExplanation} ${(pyq.tags ?? []).join(" ")}`
      ),
    });
  }

  // Final wrap-up clinical trap / management card
  deck.push({
    question: `Final viva check on ${topic.title}: What is the classic NEET PG / INI-CET exam trap or first-line clinical management point students commonly confuse here?`,
    expectedSummary:
      (topic.threeDConfig?.partNotes ?? [])[0]?.highYieldTip ??
      subjectPyqs[0]?.correctExplanation ??
      `Always correlate the diagnostic hallmark of ${topic.title} with first-line management and rule out look-alike differentials.`,
    keyFacts: [
      ...(topic.threeDConfig?.partNotes ?? [])
        .map((p) => p.highYieldTip)
        .filter((t): t is string => Boolean(t)),
      ...subjectPyqs.slice(0, 2).map((q) => q.correctExplanation.slice(0, 150)),
    ].slice(0, 3),
    keywords: extractKeywords(
      `${topic.title} ${subjectPyqs.map((q) => q.correctExplanation).join(" ")}`
    ),
  });

  return deck;
}

function buildGroundContextString(subject: Subject, topic: Topic): string {
  const parts: string[] = [];
  if (topic.threeDConfig) {
    parts.push(`3D SUMMARY: ${topic.threeDConfig.summary}`);
    parts.push(
      "STRUCTURES: " +
        (topic.threeDConfig.partNotes ?? [])
          .map((p) => `${p.name}: ${p.note}${p.highYieldTip ? ` [Tip: ${p.highYieldTip}]` : ""}`)
          .join(" | ")
    );
  }
  const pyqs = getPYQsByTopic(topic.id);
  for (const q of pyqs.slice(0, 3)) {
    const ans = q.options.find((o) => o.id === q.correctOptionId)?.text ?? q.correctOptionId;
    parts.push(`PYQ (${q.exam} ${q.year}): ${q.question} -> Ans: ${ans}. ${q.correctExplanation}`);
  }
  return parts.join("\n").slice(0, 1400);
}

function evaluateOfflineAnswer(
  subject: Subject,
  topic: Topic,
  history: VivaMessage[],
  studentAnswer: string
): VivaResponse {
  const deck = buildTopicVivaDeck(subject, topic);
  // How many student messages exist in history (including the current one)
  const studentTurns = history.filter((m) => m.role === "student").length;
  const answeredIdx = Math.max(0, studentTurns - 1) % deck.length;
  const nextIdx = (answeredIdx + 1) % deck.length;

  const currentCard = deck[answeredIdx];
  const nextCard = deck[nextIdx];
  const ansLower = studentAnswer.trim().toLowerCase();

  const isDontKnow =
    ansLower.length < 8 ||
    /^(idk|dont know|don't know|no idea|pass|skip|not sure|hint|\?+)$/i.test(ansLower);

  const expectedKeywords = currentCard.keywords;
  const matchedKeywords = expectedKeywords.filter((kw) => ansLower.includes(kw));
  const missedKeywords = expectedKeywords.filter((kw) => !ansLower.includes(kw));

  const wordCount = ansLower.split(/\s+/).filter(Boolean).length;
  const coverage =
    expectedKeywords.length > 0 ? matchedKeywords.length / Math.min(8, expectedKeywords.length) : 0;

  let score: number;
  let feedback: string;
  let missedPoints: string[] = [];

  if (isDontKnow) {
    score = 1;
    feedback = `No worries — here is the examiner's correction: ${currentCard.expectedSummary}`;
    missedPoints =
      currentCard.keyFacts.length > 0
        ? currentCard.keyFacts.slice(0, 3)
        : [`Review core principles of ${topic.title}`];
  } else {
    const rawScore = Math.round(
      Math.min(10, Math.max(2, coverage * 6.5 + Math.min(wordCount, 24) / 8))
    );
    score = matchedKeywords.length === 0 && wordCount < 15 ? 2 : rawScore;

    // Pick keyFacts whose core words weren't mostly covered by the student
    missedPoints = currentCard.keyFacts
      .filter((fact) => {
        const fWords = extractKeywords(fact);
        const hits = fWords.filter((w) => ansLower.includes(w)).length;
        return hits < Math.max(1, Math.floor(fWords.length * 0.45));
      })
      .slice(0, 3);

    if (missedPoints.length >= 2 && score > 8) {
      score = 8;
    } else if (missedPoints.length === 1 && score === 10) {
      score = 9;
    }

    if (missedPoints.length === 0 && score < 8 && missedKeywords.length > 0) {
      missedPoints = [`Mention high-yield terms: ${missedKeywords.slice(0, 4).join(", ")}`];
    }

    const matchedPreview =
      matchedKeywords.length > 0
        ? `Correctly identified: ${matchedKeywords.slice(0, 4).join(", ")}. `
        : `Your answer did not hit the core discriminating keywords for ${topic.title}. `;

    const correction =
      score >= 8
        ? `Strong response! Key takeaway confirmed: ${currentCard.expectedSummary}`
        : `Correction / Model Answer: ${currentCard.expectedSummary}`;

    feedback = `${matchedPreview}${correction}`;
  }

  return {
    examinerQuestion: nextCard.question,
    feedback,
    score,
    missedPoints,
    fromCache: false,
  };
}

/** Start a viva session — returns the opening question */
export async function startViva(topicId: string): Promise<VivaResponse> {
  const hit = getTopicById(topicId);
  if (!hit) {
    return {
      examinerQuestion: "Select a valid topic to start your clinical viva examination.",
      fromCache: false,
    };
  }

  const deck = buildTopicVivaDeck(hit.subject, hit.topic);
  const fallbackQuestion = deck[0]?.question ?? `Define ${hit.topic.title} and outline its clinical significance.`;

  if (!API_KEY) {
    return {
      examinerQuestion: fallbackQuestion,
      fromCache: false,
    };
  }

  try {
    const chunks = await retrieve(`${hit.subject.name} ${hit.topic.title} viva questions`, {
      subjectId: hit.subject.id,
      topicId,
      topK: 4,
    });
    const ragContext = `${buildContext(chunks, 800)}\n${buildGroundContextString(hit.subject, hit.topic)}`;

    const genAI = new GoogleGenerativeAI(API_KEY);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      generationConfig: {
        maxOutputTokens: MAX_TOKENS,
        temperature: 0.4,
        responseMimeType: "application/json",
      },
    });

    const prompt = `You are a senior NEET PG / INI-CET MBBS viva examiner for ${hit.subject.name}.
Topic: ${hit.topic.title}
Reference Context:
${ragContext}

Ask ONE crisp, specific, high-yield opening viva question (either clinical mechanism, classification, or diagnostic hallmark — NOT vague "tell me everything").
Respond ONLY with valid JSON:
{ "examinerQuestion": "..." }`;

    const result = await generateWithTimeout(model.generateContent(prompt));
    const parsed = parseLLMJson<{ examinerQuestion?: string }>(result.response.text());
    if (parsed?.examinerQuestion?.trim()) {
      return { examinerQuestion: parsed.examinerQuestion.trim(), fromCache: false };
    }
    return { examinerQuestion: fallbackQuestion, fromCache: false };
  } catch {
    return {
      examinerQuestion: fallbackQuestion,
      fromCache: false,
    };
  }
}

/** Continue viva — rigorously examine, score, correct student answer, and ask follow-up */
export async function continueViva(
  topicId: string,
  history: VivaMessage[],
  studentAnswer: string
): Promise<VivaResponse> {
  const hit = getTopicById(topicId);
  if (!hit) {
    return {
      examinerQuestion: "Please choose a syllabus topic to continue the viva.",
      feedback: "Topic metadata not found.",
      score: 0,
      missedPoints: [],
      fromCache: false,
    };
  }

  if (!API_KEY) {
    return evaluateOfflineAnswer(hit.subject, hit.topic, history, studentAnswer);
  }

  try {
    const chunks = await retrieve(`${hit.topic.title} ${studentAnswer.slice(0, 120)}`, {
      subjectId: hit.subject.id,
      topK: 4,
    });
    const ragContext = `${buildContext(chunks, 700)}\n${buildGroundContextString(hit.subject, hit.topic)}`;

    const recentHistory = history.slice(-6);
    const historyStr = recentHistory
      .map((m) => `${m.role.toUpperCase()}: ${m.content}`)
      .join("\n");

    const genAI = new GoogleGenerativeAI(API_KEY);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      generationConfig: {
        maxOutputTokens: MAX_TOKENS,
        temperature: 0.4,
        responseMimeType: "application/json",
      },
    });

    const prompt = `You are a strict, constructive NEET PG / INI-CET viva examiner for ${hit.subject.name} — Topic: ${hit.topic.title}.

Reference Context:
${ragContext}

Conversation History:
${historyStr}
LATEST STUDENT ANSWER: ${studentAnswer}

Examine the student's latest answer rigorously:
1. Give specific, educational feedback: state what is accurate, explicitly CORRECT any errors or misconceptions (giving the exact right medical fact/value/drug), and be honest if the answer is incomplete or wrong.
2. Assign a fair score from 0 to 10 (0-2 = wrong/blank/"don't know"; 3-5 = partial/vague; 6-8 = mostly correct with minor gaps; 9-10 = crisp & complete).
3. List 1 to 3 concrete missed high-yield exam points (empty array ONLY if score >= 9).
4. Ask ONE new progressive follow-up question (do NOT repeat prior questions; advance from definition -> mechanism -> clinical scenario/investigations -> management/exam trap).

Respond ONLY with valid JSON matching:
{
  "feedback": "Specific evaluation & correction (2-3 sentences)",
  "score": 6,
  "missedPoints": ["Specific missed fact 1", "Specific missed fact 2"],
  "examinerQuestion": "Next targeted follow-up question"
}`;

    const result = await generateWithTimeout(model.generateContent(prompt));
    const parsed = parseLLMJson<{
      feedback?: string;
      score?: number;
      missedPoints?: string[];
      examinerQuestion?: string;
    }>(result.response.text());

    if (parsed?.examinerQuestion?.trim() && parsed?.feedback?.trim()) {
      const normalizedScore =
        typeof parsed.score === "number"
          ? Math.max(0, Math.min(10, Math.round(parsed.score)))
          : undefined;
      return {
        examinerQuestion: parsed.examinerQuestion.trim(),
        feedback: parsed.feedback.trim(),
        score: normalizedScore,
        missedPoints: Array.isArray(parsed.missedPoints)
          ? parsed.missedPoints.filter((x) => typeof x === "string" && x.trim().length > 0).slice(0, 4)
          : [],
        fromCache: false,
      };
    }

    return evaluateOfflineAnswer(hit.subject, hit.topic, history, studentAnswer);
  } catch {
    return evaluateOfflineAnswer(hit.subject, hit.topic, history, studentAnswer);
  }
}
