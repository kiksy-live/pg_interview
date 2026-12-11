// ============================================================
// Student account + progress API
//
//   POST   /api/auth/register   create an account and sign in
//   POST   /api/auth/login      sign in
//   POST   /api/auth/logout     invalidate every token for this account
//   GET    /api/auth/me         restore a session on page load
//   GET    /api/me/progress     pull the saved learning record
//   PUT    /api/me/progress     push the merged learning record
//
// The progress document is the same shape the browser already keeps locally,
// so guest progress can be merged into an account on first login without a
// migration step.
// ============================================================

import { Router, type NextFunction, type Request, type Response } from "express";
import { requireStudent, type AuthenticatedRequest } from "../auth/middleware";
import { hashPassword, verifyPassword } from "../auth/password";
import {
  emptyProgress,
  sanitizeProgress,
  type ProgressData,
} from "../auth/progress";
import {
  publicStudent,
  studentRepository,
} from "../auth/repository";
import { issueToken } from "../auth/tokens";
import {
  refreshStudentFromSheet,
  sheetModeActive,
} from "../payments/sheet-sync";

export const authRouter = Router();

const MAX_NAME = 80;
const MIN_PASSWORD = 8;
const MAX_PASSWORD = 128;
const MAX_EMAIL = 200;

type AsyncHandler = (
  req: Request,
  res: Response
) => Promise<void>;

/** Express 4 does not forward rejected promises, so every handler is wrapped. */
function handle(fn: AsyncHandler) {
  return (req: Request, res: Response, next: NextFunction): void => {
    fn(req, res).catch(next);
  };
}

function bodyOf(raw: unknown): Record<string, unknown> | null {
  return typeof raw === "object" && raw !== null
    ? (raw as Record<string, unknown>)
    : null;
}

function stringField(
  body: Record<string, unknown>,
  key: string,
  maxLength: number,
  trim = true
): string | null {
  const value = body[key];
  if (typeof value !== "string") return null;
  const result = trim ? value.trim() : value;
  if (result.length === 0 || result.length > maxLength) return null;
  return result;
}

function normalizeEmail(value: string): string | null {
  const email = value.trim().toLowerCase();
  if (email.length > MAX_EMAIL) return null;
  // Deliberately simple: one @, a dot in the domain, no whitespace.
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email;
}

function readCredentials(body: Record<string, unknown>) {
  const rawEmail = stringField(body, "email", MAX_EMAIL);
  const email = rawEmail ? normalizeEmail(rawEmail) : null;
  const password = stringField(body, "password", MAX_PASSWORD, false);
  return { email, password };
}

authRouter.post(
  "/auth/register",
  handle(async (req, res) => {
    const body = bodyOf(req.body);
    if (!body) {
      res.status(400).json({ error: "A JSON body is required" });
      return;
    }

    const name = stringField(body, "name", MAX_NAME);
    const { email, password } = readCredentials(body);

    if (!name || name.length < 2) {
      res.status(400).json({ error: "Enter your name (at least 2 characters)" });
      return;
    }
    if (!email) {
      res.status(400).json({ error: "Enter a valid email address" });
      return;
    }
    if (!password || password.length < MIN_PASSWORD) {
      res
        .status(400)
        .json({ error: `Password must be at least ${MIN_PASSWORD} characters` });
      return;
    }

    const passwordHash = await hashPassword(password);
    const created = await studentRepository.create({ name, email, passwordHash });
    if (!created.ok) {
      res.status(409).json({ error: "An account with this email already exists" });
      return;
    }

    res.setHeader("Cache-Control", "no-store");
    res.status(201).json({
      token: issueToken(created.student.id, created.student.tokenVersion),
      student: publicStudent(created.student),
      progressUpdatedAt: null,
    });
  })
);

authRouter.post(
  "/auth/login",
  handle(async (req, res) => {
    const body = bodyOf(req.body);
    if (!body) {
      res.status(400).json({ error: "A JSON body is required" });
      return;
    }

    const { email, password } = readCredentials(body);
    if (!email || !password) {
      // Same message as a wrong password: do not help account enumeration.
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    const student = await studentRepository.findByEmail(email);
    const valid = student
      ? await verifyPassword(password, student.passwordHash)
      : false;
    if (!student || !valid) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    res.setHeader("Cache-Control", "no-store");
    res.json({
      token: issueToken(student.id, student.tokenVersion),
      student: publicStudent(student),
      progressUpdatedAt: student.progressUpdatedAt,
    });
  })
);

authRouter.post(
  "/auth/logout",
  requireStudent,
  handle(async (req, res) => {
    const student = (req as AuthenticatedRequest).student!;
    await studentRepository.bumpTokenVersion(student.id);
    res.setHeader("Cache-Control", "no-store");
    res.json({ ok: true });
  })
);

authRouter.get(
  "/auth/me",
  requireStudent,
  handle(async (req, res) => {
    const student = (req as AuthenticatedRequest).student!;
    // In sheet mode, every session restore is a chance to pick up a payment
    // the admin just marked paid. Uses the cached snapshot, so this is cheap.
    let current = student;
    if (sheetModeActive()) {
      await refreshStudentFromSheet(student);
      current = (await studentRepository.findById(student.id)) ?? student;
    }
    res.setHeader("Cache-Control", "no-store");
    res.json({
      student: publicStudent(current),
      progressUpdatedAt: current.progressUpdatedAt,
    });
  })
);

authRouter.get(
  "/me/progress",
  requireStudent,
  handle(async (req, res) => {
    const student = (req as AuthenticatedRequest).student!;
    res.setHeader("Cache-Control", "no-store");
    res.json({
      progress: student.progress ?? emptyProgress(0),
      updatedAt: student.progressUpdatedAt,
    });
  })
);

authRouter.put(
  "/me/progress",
  requireStudent,
  handle(async (req, res) => {
    const student = (req as AuthenticatedRequest).student!;
    const body = bodyOf(req.body);
    const result = sanitizeProgress(body?.progress);
    if (!result.ok) {
      const status = result.reason === "progress is too large" ? 413 : 400;
      res.status(status).json({ error: result.reason });
      return;
    }

    const updatedAt = await studentRepository.saveProgress(student.id, result.value);
    res.setHeader("Cache-Control", "no-store");
    res.json({ updatedAt, progress: result.value satisfies ProgressData });
  })
);
