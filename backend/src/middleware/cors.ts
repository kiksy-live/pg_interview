// ============================================================
// CORS — explicit allowlist, no wildcard
//
// The browser normally never calls this API cross-origin: the Vercel
// front end proxies /api/* server-side (see frontend/next.config.ts).
// CORS still matters for:
//   • Vercel preview deployments and custom domains calling directly
//   • local development from http://localhost:3000
//
// CORS_ORIGINS is a comma-separated allowlist. Unset in production means
// "no cross-origin browser access", which is the safe default.
// Wildcards are rejected so credentials can stay enabled.
// ============================================================

import type { NextFunction, Request, Response } from "express";

const DEFAULT_DEV_ORIGINS = ["http://localhost:3000", "http://127.0.0.1:3000"];

/** Parse CORS_ORIGINS, dropping any entry that is not a concrete origin. */
export function resolveAllowedOrigins(raw: string | undefined, isProduction: boolean): string[] {
  const parsed = (raw ?? "")
    .split(",")
    .map((value) => value.trim().replace(/\/+$/, ""))
    .filter(Boolean)
    // `*` or "*" with credentials is invalid and unsafe: refuse it outright.
    .filter((value) => value !== "*" && /^https?:\/\/[^/]+$/.test(value));

  if (parsed.length > 0) return Array.from(new Set(parsed));
  return isProduction ? [] : DEFAULT_DEV_ORIGINS;
}

export function createCorsMiddleware(allowedOrigins: string[]) {
  const allowed = new Set(allowedOrigins);

  return function cors(req: Request, res: Response, next: NextFunction): void {
    const origin = req.headers.origin;

    // Same-origin and non-browser callers send no Origin header.
    if (!origin) {
      next();
      return;
    }

    res.setHeader("Vary", "Origin");

    if (!allowed.has(origin)) {
      // Answer the preflight so the browser reports a clean CORS failure
      // instead of a server error; do not echo the rejected origin back.
      if (req.method === "OPTIONS") {
        res.status(403).json({ error: "Origin not allowed" });
        return;
      }
      next();
      return;
    }

    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization,X-Request-Id");
    res.setHeader("Access-Control-Max-Age", "600");

    if (req.method === "OPTIONS") {
      res.status(204).end();
      return;
    }

    next();
  };
}
