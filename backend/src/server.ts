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
import { studentRepository } from "./auth/repository";
import { createCorsMiddleware, resolveAllowedOrigins } from "./middleware/cors";
import { log, safeError } from "./middleware/logger";
import { createRateLimiter } from "./middleware/rateLimit";
import { describeRouter } from "./routes/describe";
import { embedRouter } from "./routes/embed";
import { authRouter } from "./routes/auth";
import { healthRouter } from "./routes/health";
import { mcqRouter } from "./routes/mcq";
import { paymentsRouter, handlePaymentWebhook } from "./routes/payments";
import { pyqRouter } from "./routes/pyq";
import { topicsRouter } from "./routes/topics";
import { videosRouter } from "./routes/videos";
import { vivaRouter } from "./routes/viva";
import { tutorRouter } from "./routes/tutor";
import { paymentSettings } from "./payments/config";
import { startSheetSyncScheduler } from "./payments/sheet-sync";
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
  // The AI Live Tutor streams microphone audio in the browser; the API never
  // receives it, but the policy must allow the page to use the device.
  res.setHeader("Permissions-Policy", "camera=(), microphone=(self), geolocation=()");
  next();
});

app.use(createCorsMiddleware(allowedOrigins));

// Razorpay signs the exact bytes it sends. This route must run before the JSON
// parser so req.body is still the raw Buffer used for the HMAC.
app.post(
  "/api/payments/webhook",
  express.raw({ type: "application/json", limit: "256kb" }),
  (req, res, next) => {
    handlePaymentWebhook(req, res).catch(next);
  }
);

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
// Account creation and sign-in are the brute-force surface: keep them tight.
const authLimit = createRateLimiter({ windowMs: 60_000, max: 20, scope: "auth" });
// Order creation hits the payment gateway; checkout verification is cheap but
// must not become a signature-guessing oracle.
const paymentLimit = createRateLimiter({
  windowMs: 60_000,
  max: 10,
  scope: "payments",
});

// Limiters are mounted per route path, never on the bare "/api" prefix: a
// limiter mounted at "/api" runs again for every router that does not match,
// so one request would be counted several times and trip the limit early.
app.use("/api/auth/register", authLimit);
app.use("/api/auth/login", authLimit);
app.use("/api/auth/logout", readLimit);
app.use("/api/auth/me", readLimit);
app.use("/api/me", readLimit);
app.use("/api/payments/config", readLimit);
app.use("/api/payments/order", paymentLimit);
app.use("/api/payments/verify", paymentLimit);
app.use("/api/payments/refresh", paymentLimit);
app.use("/api/payments/sheet/sync", paymentLimit);
app.use("/api/payments/demo-unlock", paymentLimit);
app.use("/api/topics", readLimit);
app.use("/api/videos", readLimit);
app.use("/api/pyq", readLimit);
app.use("/api/describe", llmLimit);
app.use("/api/mcq", llmLimit);
app.use("/api/viva", llmLimit);
app.use("/api/embed", llmLimit);
// Live tutor: session writes are cheap, narration/answers spend LLM quota.
app.use("/api/tutor/sessions", readLimit);
app.use("/api/tutor/narrate", llmLimit);
app.use("/api/tutor/answer", llmLimit);
app.use("/api/tutor/script", llmLimit);
app.use("/api/tutor/intent", llmLimit);

app.use("/api", topicsRouter);
app.use("/api", videosRouter);
app.use("/api", pyqRouter);
app.use("/api", describeRouter);
app.use("/api", mcqRouter);
app.use("/api", vivaRouter);
app.use("/api", embedRouter);
app.use("/api", tutorRouter);
app.use("/api", authRouter);
app.use("/api", paymentsRouter);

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
  log.info("accounts_configured", {
    store: studentRepository.kind,
    durable: studentRepository.durable,
  });
  log.info("payments_configured", {
    mode: paymentSettings.mode,
    configured: paymentSettings.configured,
    required: paymentSettings.required,
    priceInr: paymentSettings.priceInr,
    webhook: Boolean(paymentSettings.webhookSecret),
    sheet: paymentSettings.mode === "sheet" ? paymentSettings.sheetId : null,
    sheetAdminSync: Boolean(paymentSettings.sheetAdminSecret),
  });
  if (isProduction && paymentSettings.mode === "demo" && paymentSettings.configured) {
    log.warn("demo_payments_enabled_in_production", {
      hint: "Unset PAYMENTS_MODE=demo or PAYMENTS_ALLOW_DEMO before going live",
    });
  }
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

// Hourly backstop (configurable): read the subscription sheet and unlock every
// paid account, even if nobody has the app open. Off in non-sheet modes.
const sheetScheduler = startSheetSyncScheduler();

// ── Graceful shutdown ──────────────────────────────────────
// Stop accepting connections, let in-flight requests finish, then exit.
// A forced exit prevents a hung keep-alive socket from blocking a redeploy.
let shuttingDown = false;
for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.on(signal, () => {
    if (shuttingDown) return;
    shuttingDown = true;
    log.info("shutdown_started", { signal });
    sheetScheduler?.stop();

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
