// ============================================================
// LLM — Topic Description Generator (cached, RAG-grounded)
// ============================================================

import { createHash } from "crypto";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { getCached, setCached, buildTopicDescKey } from "../rag/cache";
import { retrieve, buildContext } from "../rag/retrieve";
import { getTopicById } from "../../shared/data/kb/subjects";
import { getVideosForTopic } from "../../shared/data/kb/videos";
import { getPYQsByTopic } from "../../shared/data/kb/pyqs";

function getApiKey(): string {
  const raw = process.env.GOOGLE_GENERATIVE_AI_API_KEY ?? "";
  return raw && !raw.startsWith("your_") ? raw : "";
}
const MAX_TOKENS = parseInt(process.env.LLM_MAX_OUTPUT_TOKENS ?? "1200", 10);
const PROMPT_VERSION = "v2";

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

export interface TopicDescription {
  topicId: string;
  subjectName: string;
  topicTitle: string;
  summary: string;
  keyPoints: string[];
  examTraps: string[];
  clinicalPearls: string[];
  generatedAt: number;
  fromCache: boolean;
}

function buildFallbackDescription(topicId: string): TopicDescription | null {
  const hit = getTopicById(topicId);
  if (!hit) return null;

  const videos = getVideosForTopic(topicId);
  const pyqs = getPYQsByTopic(topicId);

  const keyPoints: string[] = [];
  if (hit.topic.threeDConfig?.summary) {
    keyPoints.push(hit.topic.threeDConfig.summary);
  }
  for (const part of hit.topic.threeDConfig?.partNotes ?? []) {
    keyPoints.push(`${part.name}: ${part.note}`);
  }
  for (const v of videos) {
    keyPoints.push(`Verified lecture: ${v.title} (${v.channel})`);
  }
  if (keyPoints.length === 0) {
    keyPoints.push(
      `Core ${hit.subject.name} topic covering high-yield concepts in ${hit.topic.title}.`
    );
  }

  const clinicalPearls = pyqs.slice(0, 3).map(
    (q) => `[${q.exam} '${String(q.year).slice(-2)}] ${q.correctExplanation.slice(0, 180)}`
  );

  return {
    topicId,
    subjectName: hit.subject.name,
    topicTitle: hit.topic.title,
    summary:
      hit.topic.threeDConfig?.summary ??
      `${hit.topic.title} is a ${hit.topic.highYield ? "high-yield " : ""}${hit.subject.name} topic (${hit.subject.phase.replace("-", " ")}). ${
        videos.length > 0
          ? `Review the ${videos.length} linked lecture${videos.length > 1 ? "s" : ""} above`
          : "Explore the reference directories below"
      }${pyqs.length > 0 ? ` and practice ${pyqs.length} seeded PYQ${pyqs.length > 1 ? "s" : ""}` : ""}.`,
    keyPoints: keyPoints.slice(0, 6),
    examTraps:
      (hit.topic.threeDConfig?.partNotes ?? [])
        .map((p) => p.highYieldTip)
        .filter((t): t is string => Boolean(t))
        .slice(0, 3) ?? [],
    clinicalPearls,
    generatedAt: Date.now(),
    fromCache: false,
  };
}

export async function generateTopicDescription(
  topicId: string
): Promise<TopicDescription | null> {
  const hit = getTopicById(topicId);
  if (!hit) return null;

  // Key the cache on the topic's current KB record, so editing its summary or
  // 3D config invalidates any description cached before the edit.
  const topicFingerprint = createHash("sha1")
    .update(JSON.stringify(hit.topic))
    .digest("hex");
  const cacheKey = buildTopicDescKey(topicId, PROMPT_VERSION, topicFingerprint);
  const cached = getCached<TopicDescription>(cacheKey);
  if (cached) return { ...cached, fromCache: true };

  // RAG retrieval — top-4 chunks about this topic
  const chunks = await retrieve(`${hit.subject.name} ${hit.topic.title}`, {
    subjectId: hit.subject.id,
    topicId,
    topK: 4,
  });
  const ragContext = buildContext(chunks, 1200);

  const apiKey = getApiKey();
  if (!apiKey) {
    const fallback = buildFallbackDescription(topicId);
    if (fallback) setCached(cacheKey, fallback);
    return fallback;
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      generationConfig: {
        maxOutputTokens: MAX_TOKENS,
        temperature: 0.3,
        responseMimeType: "application/json",
      },
    });

    const systemPrompt = `You are a NEET PG / INI-CET medical education expert. 
Using the RAG context below, generate a concise, high-yield topic description in STRICT JSON.
RAG CONTEXT:
${ragContext}

TOPIC: ${hit.topic.title} (${hit.subject.name})

Respond with ONLY valid JSON matching this schema:
{
  "summary": "2-3 sentence high-yield overview",
  "keyPoints": ["bullet 1", "bullet 2", ...],
  "examTraps": ["trap 1", ...],
  "clinicalPearls": ["pearl 1", ...]
}`;

    const result = await withTimeout(model.generateContent(systemPrompt), 8000);
    const text = result.response.text();
    const parsed = parseLLMJson<{
      summary?: string;
      keyPoints?: string[];
      examTraps?: string[];
      clinicalPearls?: string[];
    }>(text);
    if (!parsed) {
      throw new Error("Invalid JSON from Gemini");
    }

    const desc: TopicDescription = {
      topicId,
      subjectName: hit.subject.name,
      topicTitle: hit.topic.title,
      summary: parsed.summary ?? "",
      keyPoints: parsed.keyPoints ?? [],
      examTraps: parsed.examTraps ?? [],
      clinicalPearls: parsed.clinicalPearls ?? [],
      generatedAt: Date.now(),
      fromCache: false,
    };
    setCached(cacheKey, desc);
    return desc;
  } catch {
    // Graceful fallback on 429 quota limit, invalid key, or network error
    return getCached<TopicDescription>(cacheKey) ?? buildFallbackDescription(topicId);
  }
}
