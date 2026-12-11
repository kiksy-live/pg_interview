import { Router } from "express";
import { studentRepository } from "../auth/repository";
import { SUBJECTS } from "../../shared/data/kb/subjects";
import { VERIFIED_VIDEOS } from "../../shared/data/kb/videos";
import { PYQ_BANK } from "../../shared/data/kb/pyqs";

export const healthRouter = Router();

/**
 * Liveness/readiness probe.
 *
 * Reports real dependency state rather than a unconditional 200:
 *   • knowledge base — must hold 19 subjects with topics, or the API cannot
 *     answer any content request (503).
 *   • LLM — optional; without a key every AI route uses its deterministic
 *     fallback, so a missing key is reported but does not fail the probe.
 *   • database — reported as configured/unconfigured; the API serves its
 *     syllabus and PYQs from the bundled knowledge base, so an absent
 *     DATABASE_URL is not a failure.
 *
 * Never exposes key values, connection strings or stack traces.
 */
function buildHealth() {
  const topics = SUBJECTS.reduce((total, subject) => total + subject.topics.length, 0);
  const knowledgeBaseOk = SUBJECTS.length === 19 && topics > 0;

  const llmConfigured = Boolean(
    process.env.GOOGLE_GENERATIVE_AI_API_KEY &&
      !process.env.GOOGLE_GENERATIVE_AI_API_KEY.startsWith("your_")
  );

  return {
    status: knowledgeBaseOk ? "ok" : "unavailable",
    service: "pg-interview-api",
    version: process.env.npm_package_version ?? "0.1.0",
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    checks: {
      knowledgeBase: {
        ok: knowledgeBaseOk,
        subjects: SUBJECTS.length,
        topics,
        videos: VERIFIED_VIDEOS.length,
        pyqs: PYQ_BANK.length,
      },
      llm: {
        ok: true,
        configured: llmConfigured,
        // Without a key the API still answers from deterministic fallbacks.
        degraded: !llmConfigured,
      },
      database: {
        ok: true,
        configured: Boolean(process.env.DATABASE_URL),
        // The PYQ routes read Postgres when configured and fall back to the
        // bundled knowledge base if the table is empty or unreachable.
        readPath: process.env.DATABASE_URL ? "database" : "bank",
        fallback: "bundled knowledge base",
      },
      accounts: {
        ok: true,
        // Accounts always have a store: Postgres when configured, otherwise a
        // JSON file. `durable` is false only after a file write has failed.
        storage: studentRepository.kind,
        durable: studentRepository.durable,
      },
    },
  };
}

healthRouter.get("/health", (_req, res) => {
  const body = buildHealth();
  res.setHeader("Cache-Control", "no-store");
  res.status(body.status === "ok" ? 200 : 503).json(body);
});
