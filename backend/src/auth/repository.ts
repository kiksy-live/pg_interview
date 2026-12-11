// ============================================================
// Student account store
//
// Two interchangeable backends:
//   • Postgres through Prisma when DATABASE_URL is set and AUTH_STORE is not
//     forced to "file". Accounts survive redeploys.
//   • A JSON file otherwise. It is enough for local development and small
//     single-instance deployments; on an ephemeral host (Render's free plan)
//     it lasts only for the life of the container. AUTH_STORE_PATH can point
//     at a mounted disk for durability.
//
// The repository API is deliberately small: create, look up, bump the token
// version (logout everywhere), and save one progress document.
// ============================================================

import { randomUUID } from "crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "fs";
import { dirname, join } from "path";
import { log, safeError } from "../middleware/logger";
import { sanitizeProgress, type ProgressData } from "./progress";

export interface StudentRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: number;
  tokenVersion: number;
  progress: ProgressData | null;
  progressUpdatedAt: number | null;
  /** Present once the student has bought the one-time full-access plan. */
  access: StudentAccess | null;
}

export interface StudentAccess {
  plan: "lifetime";
  purchasedAt: number;
  amountPaise: number;
  currency: "INR";
  provider: "razorpay" | "demo" | "sheet";
  /** Gateway payment id, demo marker, or `sheet:<row>` reference. */
  reference: string;
}

export function readAccess(raw: unknown): StudentAccess | null {
  if (typeof raw !== "object" || raw === null) return null;
  const row = raw as Record<string, unknown>;
  const purchasedAt = row.purchasedAt;
  const amountPaise = row.amountPaise;
  const reference = row.reference;
  if (
    row.plan !== "lifetime" ||
    typeof purchasedAt !== "number" ||
    !Number.isFinite(purchasedAt) ||
    purchasedAt <= 0 ||
    typeof amountPaise !== "number" ||
    !Number.isInteger(amountPaise) ||
    amountPaise < 0 ||
    row.currency !== "INR" ||
    (row.provider !== "razorpay" &&
      row.provider !== "demo" &&
      row.provider !== "sheet") ||
    typeof reference !== "string" ||
    reference.length === 0 ||
    reference.length > 120
  ) {
    return null;
  }
  return {
    plan: "lifetime",
    purchasedAt,
    amountPaise,
    currency: "INR",
    provider: row.provider,
    reference,
  };
}

export function publicAccess(access: StudentAccess | null) {
  return {
    active: access !== null,
    plan: access?.plan ?? null,
    purchasedAt: access?.purchasedAt ?? null,
    amountInr: access ? Math.round(access.amountPaise / 100) : 0,
    currency: access?.currency ?? "INR",
    provider: access?.provider ?? null,
    reference: access?.reference ?? null,
  };
}

export interface CreateStudentInput {
  name: string;
  email: string;
  passwordHash: string;
}

export type CreateStudentResult =
  | { ok: true; student: StudentRecord }
  | { ok: false; reason: "duplicate" };

export interface StudentRepository {
  readonly kind: "file" | "postgres";
  readonly durable: boolean;
  create(input: CreateStudentInput): Promise<CreateStudentResult>;
  findByEmail(email: string): Promise<StudentRecord | null>;
  findById(id: string): Promise<StudentRecord | null>;
  saveProgress(id: string, progress: ProgressData): Promise<number>;
  bumpTokenVersion(id: string): Promise<void>;
  /**
   * Attach the paid plan to an account. Idempotent: an account that already
   * has access keeps its original record (and therefore its first receipt).
   */
  grantAccess(id: string, access: StudentAccess): Promise<StudentAccess | null>;
  /**
   * Remove a sheet-granted plan (used only when the sheet explicitly marks the
   * student as unpaid and GOOGLE_SHEET_REVOKE_ON_UNPAID is on). Gateway
   * purchases are never removed here.
   */
  clearAccess(id: string, provider: StudentAccess["provider"]): Promise<boolean>;
}

interface FileShape {
  version: 1;
  students: StudentRecord[];
}

function emptyFile(): FileShape {
  return { version: 1, students: [] };
}

function asStudentRecord(value: unknown): StudentRecord | null {
  if (typeof value !== "object" || value === null) return null;
  const row = value as Record<string, unknown>;
  if (
    typeof row.id !== "string" ||
    typeof row.name !== "string" ||
    typeof row.email !== "string" ||
    typeof row.passwordHash !== "string" ||
    typeof row.createdAt !== "number" ||
    typeof row.tokenVersion !== "number"
  ) {
    return null;
  }
  let progress: ProgressData | null = null;
  if (row.progress) {
    const parsed = sanitizeProgress(row.progress);
    if (parsed.ok) progress = parsed.value;
  }
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.passwordHash,
    createdAt: row.createdAt,
    tokenVersion: row.tokenVersion,
    progress,
    progressUpdatedAt:
      typeof row.progressUpdatedAt === "number" ? row.progressUpdatedAt : null,
    access: readAccess(row.access),
  };
}

class FileStudentRepository implements StudentRepository {
  readonly kind = "file" as const;
  private students: StudentRecord[] = [];
  private writable = true;

  constructor(private readonly filePath: string) {
    this.load();
  }

  get durable(): boolean {
    return this.writable;
  }

  private load(): void {
    if (!existsSync(this.filePath)) return;
    try {
      const parsed = JSON.parse(readFileSync(this.filePath, "utf8")) as unknown;
      if (typeof parsed !== "object" || parsed === null) return;
      const rows = (parsed as { students?: unknown }).students;
      if (!Array.isArray(rows)) return;
      this.students = rows
        .map(asStudentRecord)
        .filter((row): row is StudentRecord => row !== null);
    } catch (err) {
      // A corrupt file must not stop the API from booting. Keep the bad file
      // untouched for inspection and start with an empty in-memory store.
      log.warn("auth_store_unreadable", safeError(err));
    }
  }

  private persist(): void {
    if (!this.writable) return;
    try {
      mkdirSync(dirname(this.filePath), { recursive: true });
      const temp = `${this.filePath}.tmp`;
      const body: FileShape = { version: 1, students: this.students };
      writeFileSync(temp, JSON.stringify(body, null, 2), "utf8");
      renameSync(temp, this.filePath);
    } catch (err) {
      this.writable = false;
      log.warn("auth_store_persist_failed", safeError(err));
    }
  }

  async create(input: CreateStudentInput): Promise<CreateStudentResult> {
    if (this.students.some((row) => row.email === input.email)) {
      return { ok: false, reason: "duplicate" };
    }
    const student: StudentRecord = {
      id: `stu_${randomUUID()}`,
      name: input.name,
      email: input.email,
      passwordHash: input.passwordHash,
      createdAt: Date.now(),
      tokenVersion: 0,
      progress: null,
      progressUpdatedAt: null,
      access: null,
    };
    this.students.push(student);
    this.persist();
    return { ok: true, student };
  }

  async findByEmail(email: string): Promise<StudentRecord | null> {
    return this.students.find((row) => row.email === email) ?? null;
  }

  async findById(id: string): Promise<StudentRecord | null> {
    return this.students.find((row) => row.id === id) ?? null;
  }

  async saveProgress(id: string, progress: ProgressData): Promise<number> {
    const student = this.students.find((row) => row.id === id);
    const updatedAt = Date.now();
    if (student) {
      student.progress = progress;
      student.progressUpdatedAt = updatedAt;
      this.persist();
    }
    return updatedAt;
  }

  async bumpTokenVersion(id: string): Promise<void> {
    const student = this.students.find((row) => row.id === id);
    if (!student) return;
    student.tokenVersion += 1;
    this.persist();
  }

  async grantAccess(id: string, access: StudentAccess): Promise<StudentAccess | null> {
    const student = this.students.find((row) => row.id === id);
    if (!student) return null;
    if (student.access) return student.access;
    student.access = access;
    this.persist();
    return student.access;
  }

  async clearAccess(
    id: string,
    provider: StudentAccess["provider"]
  ): Promise<boolean> {
    const student = this.students.find((row) => row.id === id);
    if (!student || student.access?.provider !== provider) return false;
    student.access = null;
    this.persist();
    return true;
  }
}

interface PrismaStudentRow {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: Date;
  tokenVersion: number;
  progress: unknown;
  progressUpdatedAt: Date | null;
  access: unknown;
}

interface PrismaLike {
  student: {
    create(args: unknown): Promise<PrismaStudentRow>;
    findUnique(args: unknown): Promise<PrismaStudentRow | null>;
    update(args: unknown): Promise<PrismaStudentRow>;
  };
}

class PrismaStudentRepository implements StudentRepository {
  readonly kind = "postgres" as const;
  readonly durable = true;
  private client: PrismaLike | null = null;

  private prisma(): PrismaLike {
    if (this.client) return this.client;
    // Required lazily so a file-only deployment does not need a generated
    // Prisma client at boot.
    const { PrismaClient } = require("@prisma/client") as {
      PrismaClient: new () => PrismaLike;
    };
    this.client = new PrismaClient();
    return this.client;
  }

  private map(row: PrismaStudentRow): StudentRecord {
    const parsed = row.progress ? sanitizeProgress(row.progress) : null;
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      passwordHash: row.passwordHash,
      createdAt: row.createdAt.getTime(),
      tokenVersion: row.tokenVersion,
      progress: parsed?.ok ? parsed.value : null,
      progressUpdatedAt: row.progressUpdatedAt?.getTime() ?? null,
      access: readAccess(row.access),
    };
  }

  async create(input: CreateStudentInput): Promise<CreateStudentResult> {
    try {
      const row = await this.prisma().student.create({
        data: {
          id: `stu_${randomUUID()}`,
          name: input.name,
          email: input.email,
          passwordHash: input.passwordHash,
          tokenVersion: 0,
          progress: null,
          access: null,
        },
      });
      return { ok: true, student: this.map(row) };
    } catch (err) {
      if ((err as { code?: string }).code === "P2002") {
        return { ok: false, reason: "duplicate" };
      }
      throw err;
    }
  }

  async findByEmail(email: string): Promise<StudentRecord | null> {
    const row = await this.prisma().student.findUnique({ where: { email } });
    return row ? this.map(row) : null;
  }

  async findById(id: string): Promise<StudentRecord | null> {
    const row = await this.prisma().student.findUnique({ where: { id } });
    return row ? this.map(row) : null;
  }

  async saveProgress(id: string, progress: ProgressData): Promise<number> {
    const updatedAt = new Date();
    await this.prisma().student.update({
      where: { id },
      data: {
        progress: progress as unknown as object,
        progressUpdatedAt: updatedAt,
      },
    });
    return updatedAt.getTime();
  }

  async bumpTokenVersion(id: string): Promise<void> {
    await this.prisma().student.update({
      where: { id },
      data: { tokenVersion: { increment: 1 } },
    });
  }

  async grantAccess(id: string, access: StudentAccess): Promise<StudentAccess | null> {
    const existing = await this.findById(id);
    if (!existing) return null;
    // Keep the first receipt if a second verification/webhook arrives late.
    if (existing.access) return existing.access;
    const row = await this.prisma().student.update({
      where: { id },
      data: { access: access as unknown as object },
    });
    return readAccess(row.access) ?? access;
  }

  async clearAccess(
    id: string,
    provider: StudentAccess["provider"]
  ): Promise<boolean> {
    const existing = await this.findById(id);
    if (!existing || existing.access?.provider !== provider) return false;
    await this.prisma().student.update({
      where: { id },
      data: { access: null },
    });
    return true;
  }
}

function createRepository(): StudentRepository {
  const mode = (process.env.AUTH_STORE ?? "auto").trim().toLowerCase();
  if (mode === "file") {
    return new FileStudentRepository(resolveStorePath());
  }
  if (mode === "postgres" || (mode === "auto" && process.env.DATABASE_URL)) {
    return new PrismaStudentRepository();
  }
  return new FileStudentRepository(resolveStorePath());
}

function resolveStorePath(): string {
  return (
    process.env.AUTH_STORE_PATH?.trim() ||
    join(process.cwd(), "data", "students.json")
  );
}

export const studentRepository = createRepository();

export function publicStudent(student: StudentRecord) {
  return {
    id: student.id,
    name: student.name,
    email: student.email,
    createdAt: student.createdAt,
    access: publicAccess(student.access),
  };
}
