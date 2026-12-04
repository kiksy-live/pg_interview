// ============================================================
// Embedding Utility — Google gemini-embedding-001 via Generative AI SDK
// Fast-fails with short timeout and falls back to keyword vectors
// ============================================================

import { GoogleGenerativeAI } from "@google/generative-ai";

const RAW_KEY = process.env.GOOGLE_GENERATIVE_AI_API_KEY ?? "";
const API_KEY = RAW_KEY && !RAW_KEY.startsWith("your_") ? RAW_KEY : "";

let genAI: GoogleGenerativeAI | null = null;
let remoteBlockedUntil = 0;

function getGenAI() {
  if (!genAI && API_KEY) genAI = new GoogleGenerativeAI(API_KEY);
  return genAI;
}

/** Generate a text embedding vector (fast fallback if offline/error) */
export async function embedText(text: string): Promise<number[]> {
  const ai = getGenAI();
  if (!ai || Date.now() < remoteBlockedUntil) {
    return keywordFallbackVector(text);
  }
  try {
    const model = ai.getGenerativeModel({ model: "gemini-embedding-001" });
    const result = await Promise.race([
      model.embedContent(text),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Embedding timeout")), 3000)
      ),
    ]);
    return result.embedding.values;
  } catch {
    // Back off remote embeddings for 5 minutes to avoid stalling chunk loops
    remoteBlockedUntil = Date.now() + 5 * 60 * 1000;
    return keywordFallbackVector(text);
  }
}

/** Cosine similarity between two vectors */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

/** Simple keyword fallback vector when no API key is configured or offline */
export function keywordFallbackVector(text: string): number[] {
  const words = text.toLowerCase().split(/\W+/).filter(Boolean);
  const vec = new Array(64).fill(0);
  for (const word of words) {
    for (let i = 0; i < word.length; i++) {
      const idx = (word.charCodeAt(i) * 31 + i) % 64;
      vec[idx] += 1;
    }
  }
  const norm = Math.sqrt(vec.reduce((s, v) => s + v * v, 0)) || 1;
  return vec.map((v) => v / norm);
}
