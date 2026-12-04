// ============================================================
// Backend API server (Express)
//
// Implements the endpoints the front end calls under /api/*.
// Deployed on Render; the Vercel front end proxies /api/* here so the
// browser keeps making same-origin requests.
//
// Order of the middleware chain matters:
//   request id -> logging -> security headers -> CORS -> body parsing
//   -> rate-limited routers -> 404 -> error handler
// ============================================================

import { randomUUID } from "crypto";
import express from "express";
import { createCorsMiddleware, resolveAllowedOrigins } from "./middleware/cors";
import { log, safeError } from "./middleware/logger";
import { createRateLimiter } from "./middleware/rateLimit";
import { describeRouter } from "./routes/describe";
import { embedRouter } from "./routes/embed";
import { healthRouter } from "./routes/health";
import { mcqRouter } from "./routes/mcq";
import { pyqRouter } from "./routes/pyq";
import { topicsRouter } from "./routes/topics";
import { videosRouter } from "./routes/videos";
import { vivaRouter } from "./routes/viva";
import { SUBJECTS } from "../shared/data/kb/subjects";

const isProduction = process.env.NODE_ENV === "production";

const app = express();
app.disable("x-powered-by");
// Render terminates TLS in front of the app, so the client IP is one hop away.
app.set("trust proxy", 1);

const allowedOrigins = resolveAllowedOrigins(process.env.CORS_ORIGINS, isProduction);

// ── Request identity + structured access logging ────────────
app.use((req, res, next) => {
  const incoming = req.headers["x-request-id"];
  const requestId =
    typeof incoming === "string" && incoming.length > 0 && incoming.length <= 64
      ? incoming
      : randomUUID();
  res.setHeader("X-Request-Id", requestId);
  (req as express.Request & { requestId?: string }).requestId = requestId;

  const startedAt = Date.now();
  res.on("finish", () => {
    log.info("request", {
      requestId,
      method: req.method,
      // Log the path only: query strings can carry user answers.
      path: req.path,
      status: res.statusCode,
      durationMs: Date.now() - startedAt,
    });
  });
  next();
});

// ── Baseline security headers ───────────────────────────────
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Cross-Origin-Resource-Policy", "same-site");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
});

app.use(createCorsMiddleware(allowedOrigins));
app.use(express.json({ limit: "64kb" }));

// ── Routes ─────────────────────────────────────────────────
// Health is not rate limited: Render probes it, and a throttled probe would
// mark a healthy service as down.
app.use("/api", healthRouter);
// `GET /health` as well, for platforms or uptime monitors configured that way.
app.use(healthRouter);

// Read-only syllabus/metadata routes: generous limit, they touch no quota.
const readLimit = createRateLimiter({ windowMs: 60_000, max: 120, scope: "read" });
// LLM-backed routes: every uncached call spends the owner's Gemini quota.
const llmLimit = createRateLimiter({ windowMs: 60_000, max: 20, scope: "llm" });

// Limiters are mounted per route path, never on the bare "/api" prefix: a
// limiter mounted at "/api" runs again for every router that does not match,
// so one request would be counted several times and trip the limit early.
app.use("/api/topics", readLimit);
app.use("/api/videos", readLimit);
app.use("/api/pyq", readLimit);
app.use("/api/describe", llmLimit);
app.use("/api/mcq", llmLimit);
app.use("/api/viva", llmLimit);
app.use("/api/embed", llmLimit);

app.use("/api", topicsRouter);
app.use("/api", videosRouter);
app.use("/api", pyqRouter);
app.use("/api", describeRouter);
app.use("/api", mcqRouter);
app.use("/api", vivaRouter);
app.use("/api", embedRouter);

// ── 404 for unknown paths ──────────────────────────────────
app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Not found" });
});
app.use((_req, res) => {
  res.status(404).json({ error: "Not found" });
});

// ── Centralised error handling ─────────────────────────────
app.use(
  (
    err: Error & { status?: number; type?: string },
    req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    const requestId = (req as express.Request & { requestId?: string }).requestId;

    // Body parser failures are the client's fault, not a server fault.
    if (err.type === "entity.parse.failed") {
      res.status(400).json({ error: "Malformed JSON body", requestId });
      return;
    }
    if (err.type === "entity.too.large") {
      res.status(413).json({ error: "Request body too large", requestId });
      return;
    }

    log.error("unhandled_error", { requestId, ...safeError(err) });
    res.status(500).json({
      error: "Internal server error",
      ...(requestId ? { requestId } : {}),
    });
  }
);

// ── Startup validation ─────────────────────────────────────
// Fail fast on a build that lost its knowledge base, rather than serving
// 200s from an API with no syllabus data.
function assertKnowledgeBase(): void {
  const topicCount = SUBJECTS.reduce((total, subject) => total + subject.topics.length, 0);
  if (SUBJECTS.length !== 19 || topicCount === 0) {
    throw new Error(
      `Knowledge base invalid: ${SUBJECTS.length} subjects, ${topicCount} topics (expected 19 subjects)`
    );
  }
  log.info("knowledge_base_loaded", {
    subjects: SUBJECTS.length,
    topics: topicCount,
  });
  log.info("llm_configured", {
    configured: Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY),
  });
  log.info("cors_configured", {
    allowedOrigins: allowedOrigins.length,
    production: isProduction,
  });
}

try {
  assertKnowledgeBase();
} catch (err) {
  log.error("startup_failed", safeError(err));
  process.exit(1);
}

// Render injects PORT; binding 0.0.0.0 is required to receive its traffic.
const port = Number(process.env.PORT ?? 4000);
const server = app.listen(port, "0.0.0.0", () => {
  log.info("server_listening", { port, host: "0.0.0.0" });
});

// ── Graceful shutdown ──────────────────────────────────────
// Stop accepting connections, let in-flight requests finish, then exit.
// A forced exit prevents a hung keep-alive socket from blocking a redeploy.
let shuttingDown = false;
for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.on(signal, () => {
    if (shuttingDown) return;
    shuttingDown = true;
    log.info("shutdown_started", { signal });

    const forceExit = setTimeout(() => {
      log.error("shutdown_forced", { signal });
      process.exit(1);
    }, 10_000);
    forceExit.unref?.();

    server.close(() => {
      log.info("shutdown_complete", { signal });
      process.exit(0);
    });
  });
}

process.on("unhandledRejection", (reason) => {
  log.error("unhandled_rejection", safeError(reason));
});
