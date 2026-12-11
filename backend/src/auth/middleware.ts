// ============================================================
// Authentication middleware
//
// Reads `Authorization: Bearer <token>`, verifies the HMAC and expiry, then
// loads the account and checks that the token was not invalidated by logout.
// The account is attached to the request for the route handlers.
// ============================================================

import type { NextFunction, Request, Response } from "express";
import { studentRepository, type StudentRecord } from "./repository";
import { verifyToken } from "./tokens";

export interface AuthenticatedRequest extends Request {
  student?: StudentRecord;
}

function bearerToken(header: string | undefined): string | null {
  if (!header) return null;
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match ? match[1].trim() : null;
}

export async function requireStudent(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const token = bearerToken(req.headers.authorization);
  if (!token) {
    res.setHeader("WWW-Authenticate", "Bearer");
    res.status(401).json({ error: "Authentication required" });
    return;
  }

  const payload = verifyToken(token);
  if (!payload) {
    res.setHeader("WWW-Authenticate", "Bearer");
    res.status(401).json({ error: "Session expired or invalid" });
    return;
  }

  try {
    const student = await studentRepository.findById(payload.sub);
    if (!student || student.tokenVersion !== payload.ver) {
      res.setHeader("WWW-Authenticate", "Bearer");
      res.status(401).json({ error: "Session expired or invalid" });
      return;
    }
    (req as AuthenticatedRequest).student = student;
    next();
  } catch (err) {
    next(err);
  }
}
