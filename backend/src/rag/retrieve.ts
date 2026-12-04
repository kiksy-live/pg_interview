// ============================================================
// RAG Retrieval — JSON vector store (dev) / pgvector-ready
// Retrieves top-K chunks matching a query, respecting token budget
// ============================================================

import { createHash } from "crypto";
import fs from "fs";
import path from "path";
import { embedText, cosineSimilarity, keywordFallbackVector } from "./embed";
import { getCacheDir } from "./cache";
import { SUBJECTS } from "../../shared/data/kb/subjects";
import { VERIFIED_VIDEOS } from "../../shared/data/kb/videos";
import { PYQ_BANK } from "../../shared/data/kb/pyqs";

const TOP_K = parseInt(process.env.RAG_TOP_K ?? "4", 10);

function getVectorStorePath(): string {
  return path.join(getCacheDir(), "vector_store.json");
}

function getBundledVectorStorePath(): string {
  return path.join(process.cwd(), ".cache", "vector_store.json");
}

export interface KBChunk {
  id: string;
  subjectId: string;
  topicId?: string;
  type: "topic_summary" | "video_meta" | "pyq" | "three_d_summary";
  text: string; // the chunk text used for embedding & retrieval
  metadata: Record<string, string | number | boolean>;
  embedding?: number[];
}

/** In-memory vector store */
let store: KBChunk[] = [];
let storeFingerprint = "";
let storeLoaded = false;

interface StoredVectorStore {
  version: number;
  fingerprint: string;
  chunks: KBChunk[];
}

const STORE_VERSION = 2;

/** Hash of the chunk texts, so an edited topic rebuilds instead of serving stale RAG text. */
function fingerprintChunks(chunks: KBChunk[]): string {
  return createHash("sha1")
    .update(chunks.map((chunk) => `${chunk.id}\u0000${chunk.text}`).join("\u0001"))
    .digest("hex");
}

function loadStore() {
  if (storeLoaded) return;
  // Building the chunks is cheap (text only); it is the source of truth for the
  // fingerprint and is reused if the persisted store is stale.
  const fresh = buildChunksFromKB();
  const fingerprint = fingerprintChunks(fresh);

  for (const candidatePath of [getVectorStorePath(), getBundledVectorStorePath()]) {
    if (!fs.existsSync(candidatePath)) continue;
    try {
      const parsed = JSON.parse(fs.readFileSync(candidatePath, "utf-8")) as unknown;
      // Legacy stores were a bare array with no fingerprint: rebuild them.
      if (Array.isArray(parsed)) continue;
      const file = parsed as Partial<StoredVectorStore>;
      if (
        file.fingerprint !== fingerprint ||
        !Array.isArray(file.chunks) ||
        file.chunks.length === 0
      ) {
        continue;
      }
      store = file.chunks;
      storeFingerprint = fingerprint;
      storeLoaded = true;
      return;
    } catch {
      // ignore corrupt cache and rebuild
    }
  }

  store = fresh;
  storeFingerprint = fingerprint;
  storeLoaded = true;
  // Persist (without embeddings for now — embeddings are lazy)
  saveStore();
}

function saveStore() {
  try {
    const storePath = getVectorStorePath();
    const dir = path.dirname(storePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const file: StoredVectorStore = {
      version: STORE_VERSION,
      fingerprint: storeFingerprint,
      chunks: store,
    };
    fs.writeFileSync(storePath, JSON.stringify(file));
  } catch {
    // non-fatal on read-only filesystems
  }
}

function buildChunksFromKB(): KBChunk[] {
  const chunks: KBChunk[] = [];

  // 1. Topic summaries & brief 3D summaries from subject taxonomy (never raw 3D mesh/JSON)
  for (const subject of SUBJECTS) {
    for (const topic of subject.topics) {
      chunks.push({
        id: `topic_${topic.id}`,
        subjectId: subject.id,
        topicId: topic.id,
        type: "topic_summary",
        text: `Subject: ${subject.name} | Phase: ${subject.phase} | Topic: ${topic.title}${topic.highYield ? " [HIGH YIELD]" : ""} | PYQ count: ${PYQ_BANK.filter((pyq) => pyq.topicId === topic.id).length}`,
        metadata: {
          subject: subject.name,
          phase: subject.phase,
          topicTitle: topic.title,
          highYield: topic.highYield,
        },
      });

      if (topic.threeDConfig) {
        // Real-mesh topics carry anatomyKeys but no partNotes, so default to
        // an empty list instead of throwing on the first RAG build.
        const partNames = (topic.threeDConfig.partNotes ?? [])
          .map((p) => p.name)
          .join(", ");
        chunks.push({
          id: `3d_${topic.id}`,
          subjectId: subject.id,
          topicId: topic.id,
          type: "three_d_summary",
          text: `3D Model: ${topic.threeDConfig.title} | ${topic.threeDConfig.summary} | Key structures: ${partNames}`,
          metadata: {
            subject: subject.name,
            topicTitle: topic.title,
            modelTitle: topic.threeDConfig.title,
          },
        });
      }
    }
  }

  // 2. Video metadata
  for (const video of VERIFIED_VIDEOS) {
    chunks.push({
      id: `video_${video.id}`,
      subjectId: video.subjectId,
      topicId: video.topicId,
      type: "video_meta",
      text: `Video: ${video.title} | Channel: ${video.channel} | Tags: ${(video.tags ?? []).join(", ")} | URL: ${video.url}`,
      metadata: {
        title: video.title,
        channel: video.channel,
        url: video.url,
        type: video.type,
      },
    });
  }

  // 3. PYQ chunks
  for (const pyq of PYQ_BANK) {
    chunks.push({
      id: `pyq_${pyq.id}`,
      subjectId: pyq.subjectId,
      topicId: pyq.topicId,
      type: "pyq",
      text: `[${pyq.exam} ${pyq.year}] ${pyq.question} Correct: ${pyq.correctOptionId}. ${pyq.correctExplanation.slice(0, 200)}`,
      metadata: {
        exam: pyq.exam,
        year: pyq.year,
        subject: pyq.subjectId,
        difficulty: pyq.difficulty ?? "medium",
      },
    });
  }

  return chunks;
}

/** Retrieve top-K relevant chunks for a query with optional subject filter */
export async function retrieve(
  query: string,
  options: {
    subjectId?: string;
    topicId?: string;
    type?: KBChunk["type"];
    topK?: number;
  } = {}
): Promise<KBChunk[]> {
  loadStore();
  const topK = options.topK ?? TOP_K;

  // Filter by metadata
  let candidates = store;
  if (options.subjectId) candidates = candidates.filter((c) => c.subjectId === options.subjectId);
  if (options.topicId) candidates = candidates.filter((c) => c.topicId === options.topicId);
  if (options.type) candidates = candidates.filter((c) => c.type === options.type);

  // Avoid cold-start API fan-out on large candidate sets (keeps Vercel serverless fast & rate-limit safe)
  const useRemoteEmbeddings = candidates.length <= 12;
  const queryVec = useRemoteEmbeddings
    ? await embedText(query)
    : keywordFallbackVector(query);
  const queryTerms = query
    .toLowerCase()
    .split(/\W+/)
    .filter((w) => w.length >= 2);

  let dirty = false;

  // Score all candidates (re-compute fallback vector if dimension mismatch)
  const scored = await Promise.all(
    candidates.map(async (chunk) => {
      if (!chunk.embedding) {
        chunk.embedding = useRemoteEmbeddings
          ? await embedText(chunk.text)
          : keywordFallbackVector(chunk.text);
        dirty = true;
      }
      const vec =
        chunk.embedding.length === queryVec.length
          ? chunk.embedding
          : keywordFallbackVector(chunk.text);
      const qVec =
        vec.length === queryVec.length ? queryVec : keywordFallbackVector(query);
      const textLower = chunk.text.toLowerCase();
      const lexicalHits = queryTerms.reduce(
        (acc, term) => (textLower.includes(term) ? acc + 1 : acc),
        0
      );
      const lexicalBoost =
        queryTerms.length > 0 ? (lexicalHits / queryTerms.length) * 0.35 : 0;
      return { chunk, score: cosineSimilarity(qVec, vec) + lexicalBoost };
    })
  );

  // Sort descending by similarity
  scored.sort((a, b) => b.score - a.score);

  if (dirty) {
    saveStore();
  }

  return scored.slice(0, topK).map((s) => s.chunk);
}

/** Build a compact RAG context string from retrieved chunks (token-budget aware) */
export function buildContext(chunks: KBChunk[], maxChars = 1500): string {
  let ctx = "";
  for (const chunk of chunks) {
    const line = `[${chunk.type.toUpperCase()}] ${chunk.text}\n`;
    if (ctx.length + line.length > maxChars) break;
    ctx += line;
  }
  return ctx.trim();
}
