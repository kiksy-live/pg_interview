import { Router } from "express";

export const healthRouter = Router();

/**
 * Liveness/readiness probe for the deployment platform.
 * Deliberately reports only non-sensitive configuration state.
 */
healthRouter.get("/health", (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.json({
    status: "ok",
    service: "pg-interview",
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    checks: {
      llmConfigured: Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY),
      databaseConfigured: Boolean(process.env.DATABASE_URL),
    },
  });
});
