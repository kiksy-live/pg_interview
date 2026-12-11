// ============================================================
// Student session tokens (stateless HMAC)
//
// A token is `base64url(payload).base64url(HMAC-SHA256)`. It carries the
// student id, the account's token version and an expiry. No session table is
// needed, and logout works by incrementing the stored token version, which
// invalidates every token issued before it.
//
// Set AUTH_SECRET on the server. Without it a random secret is generated at
// boot, which is fine for local development but signs everyone out on restart.
// ============================================================

import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import { log } from "../middleware/logger";

const TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60;
const MAX_TOKEN_LENGTH = 4096;

export interface TokenPayload {
  /** Student id. */
  sub: string;
  /** Account token version at issue time. */
  ver: number;
  /** Issued at, epoch seconds. */
  iat: number;
  /** Expires at, epoch seconds. */
  exp: number;
  typ: "student";
}

function resolveSecret(): Buffer {
  const configured = process.env.AUTH_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return Buffer.from(configured, "utf8");
  }
  if (process.env.NODE_ENV === "production") {
    log.warn("auth_secret_missing", {
      message: "AUTH_SECRET is unset; sessions will not survive a restart",
    });
  }
  return randomBytes(32);
}

const secret = resolveSecret();

function sign(encodedPayload: string): string {
  return createHmac("sha256", secret).update(encodedPayload).digest("base64url");
}

export function issueToken(studentId: string, tokenVersion: number): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: TokenPayload = {
    sub: studentId,
    ver: tokenVersion,
    iat: now,
    exp: now + TOKEN_TTL_SECONDS,
    typ: "student",
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return `${encoded}.${sign(encoded)}`;
}

export function verifyToken(token: string): TokenPayload | null {
  if (token.length === 0 || token.length > MAX_TOKEN_LENGTH) return null;
  const dot = token.indexOf(".");
  if (dot <= 0 || dot === token.length - 1) return null;

  const encoded = token.slice(0, dot);
  const suppliedSignature = token.slice(dot + 1);
  const expectedSignature = sign(encoded);

  const supplied = Buffer.from(suppliedSignature, "utf8");
  const expected = Buffer.from(expectedSignature, "utf8");
  if (
    supplied.length !== expected.length ||
    !timingSafeEqual(supplied, expected)
  ) {
    return null;
  }

  let payload: unknown;
  try {
    payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (typeof payload !== "object" || payload === null) return null;

  const row = payload as Record<string, unknown>;
  if (
    typeof row.sub !== "string" ||
    row.sub.length === 0 ||
    row.sub.length > 80 ||
    typeof row.ver !== "number" ||
    !Number.isInteger(row.ver) ||
    row.ver < 0 ||
    typeof row.iat !== "number" ||
    typeof row.exp !== "number" ||
    row.typ !== "student"
  ) {
    return null;
  }

  const now = Math.floor(Date.now() / 1000);
  // Allow a minute of clock skew on iat, but never accept an expired token.
  if (row.exp <= now || row.iat > now + 60 || row.exp <= row.iat) return null;

  return {
    sub: row.sub,
    ver: row.ver,
    iat: row.iat,
    exp: row.exp,
    typ: "student",
  };
}
