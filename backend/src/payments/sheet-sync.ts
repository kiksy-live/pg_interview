// ============================================================
// Sheet → account entitlement sync
//
// The spreadsheet is read at most once per cache window. A student check
// (page load, /api/auth/me, /api/payments/refresh) uses the cached snapshot, so
// normal browsing does not hammer Google. "Check access now" forces a read.
//
// Grant-only by default: removing a row or changing it to unpaid does not take
// access away. Set GOOGLE_SHEET_REVOKE_ON_UNPAID=true to let an explicit
// unpaid row remove a sheet-granted plan (gateway purchases are never touched).
// ============================================================

import { log, safeError } from "../middleware/logger";
import {
  publicAccess,
  studentRepository,
  type StudentAccess,
  type StudentRecord,
} from "../auth/repository";
import { paymentSettings } from "./config";
import {
  fetchSheetSnapshot,
  SheetError,
  type SheetEntitlement,
  type SheetSnapshot,
} from "./sheets";

interface SnapshotCache {
  snapshot: SheetSnapshot;
  fetchedAt: number;
}

let cache: SnapshotCache | null = null;
let inFlight: Promise<SheetSnapshot> | null = null;
let lastFailure: { at: number; error: SheetError } | null = null;
const FAILURE_BACKOFF_MS = 30_000;

export function sheetModeActive(): boolean {
  return paymentSettings.mode === "sheet" && paymentSettings.configured;
}

/** Read the sheet, reusing the snapshot until its TTL expires. */
export async function getSheetSnapshot(force = false): Promise<SheetSnapshot> {
  const ttlMs = paymentSettings.sheetCacheSeconds * 1000;
  if (!force && cache && Date.now() - cache.fetchedAt < ttlMs) {
    return cache.snapshot;
  }
  if (!force && lastFailure && Date.now() - lastFailure.at < FAILURE_BACKOFF_MS) {
    throw lastFailure.error;
  }
  if (inFlight) return inFlight;

  inFlight = fetchSheetSnapshot(paymentSettings)
    .then((snapshot) => {
      cache = { snapshot, fetchedAt: Date.now() };
      lastFailure = null;
      log.info("sheet_snapshot_loaded", {
        sheet: snapshot.sheetTitle,
        rows: snapshot.totalRows,
        paidEmails: snapshot.paidCount,
      });
      return snapshot;
    })
    .catch((err) => {
      const failure =
        err instanceof SheetError
          ? err
          : new SheetError("Could not read the subscription sheet.", 502);
      if (!force) lastFailure = { at: Date.now(), error: failure };
      log.warn("sheet_snapshot_failed", safeError(err));
      throw failure;
    })
    .finally(() => {
      inFlight = null;
    });

  return inFlight;
}

/** Drop the cached snapshot (tests and the admin force-sync use this). */
export function resetSheetCache(): void {
  cache = null;
  lastFailure = null;
}

export interface StudentSheetResult {
  checked: boolean;
  granted: boolean;
  revoked: boolean;
  access: ReturnType<typeof publicAccess>;
  error?: string;
}

function toAccess(entitlement: SheetEntitlement): StudentAccess {
  return {
    plan: "lifetime",
    purchasedAt: entitlement.purchasedAt ?? Date.now(),
    amountPaise: entitlement.amountPaise || paymentSettings.amountPaise,
    currency: "INR",
    provider: "sheet",
    reference:
      entitlement.reference.length > 120
        ? entitlement.reference.slice(0, 120)
        : entitlement.reference || `sheet:row-${entitlement.rowNumber}`,
  };
}

/**
 * Apply the sheet to one account. Never throws: a sheet outage leaves the
 * existing account state untouched and returns a message the UI can show.
 */
export async function refreshStudentFromSheet(
  student: StudentRecord,
  force = false
): Promise<StudentSheetResult> {
  const base = {
    checked: false,
    granted: false,
    revoked: false,
    access: publicAccess(student.access),
  };

  if (!sheetModeActive()) return base;

  let snapshot: SheetSnapshot;
  try {
    snapshot = await getSheetSnapshot(force);
  } catch (err) {
    const message =
      err instanceof SheetError
        ? err.message
        : "Could not read the subscription sheet right now.";
    return { ...base, error: message };
  }

  const entitlement = snapshot.byEmail.get(student.email.toLowerCase());
  if (entitlement?.paid) {
    if (student.access) {
      return { ...base, checked: true };
    }
    const granted = await studentRepository.grantAccess(
      student.id,
      toAccess(entitlement)
    );
    if (granted) {
      log.info("sheet_access_granted", {
        studentId: student.id,
        row: entitlement.rowNumber,
        amountPaise: granted.amountPaise,
      });
    }
    return {
      checked: true,
      granted: Boolean(granted),
      revoked: false,
      access: publicAccess(granted ?? student.access),
    };
  }

  // Explicit unpaid row + opt-in revocation. A missing row is treated as
  // "no change", so a deleted line never silently locks anyone out.
  const row = snapshot.rows.find(
    (entry) => entry.email === student.email.toLowerCase() && !entry.paid
  );
  if (
    row &&
    paymentSettings.sheetRevokeOnUnpaid &&
    student.access?.provider === "sheet"
  ) {
    const revoked = await studentRepository.clearAccess(student.id, "sheet");
    if (revoked) {
      log.warn("sheet_access_revoked", {
        studentId: student.id,
        row: row.rowNumber,
        status: row.status,
      });
    }
    return {
      checked: true,
      granted: false,
      revoked,
      access: publicAccess(null),
    };
  }

  return { ...base, checked: true };
}

export interface AdminSheetSyncResult {
  sheetTitle: string;
  totalRows: number;
  paidEmails: number;
  accountsMatched: number;
  accountsGranted: number;
  alreadyActive: number;
  paidWithoutAccount: number;
  unmatchedEmails: string[];
  durationMs: number;
}

/**
 * Grant every paid row whose email has an account. Run from the admin endpoint
 * after editing the sheet, or on a schedule.
 */
export async function syncAllPaidStudents(): Promise<AdminSheetSyncResult> {
  const startedAt = Date.now();
  const snapshot = await getSheetSnapshot(true);

  let accountsMatched = 0;
  let accountsGranted = 0;
  let alreadyActive = 0;
  const unmatched: string[] = [];

  for (const [email, entitlement] of snapshot.byEmail) {
    const student = await studentRepository.findByEmail(email);
    if (!student) {
      unmatched.push(email);
      continue;
    }
    accountsMatched += 1;
    if (student.access) {
      alreadyActive += 1;
      continue;
    }
    const granted = await studentRepository.grantAccess(
      student.id,
      toAccess(entitlement)
    );
    if (granted) accountsGranted += 1;
  }

  return {
    sheetTitle: snapshot.sheetTitle,
    totalRows: snapshot.totalRows,
    paidEmails: snapshot.paidCount,
    accountsMatched,
    accountsGranted,
    alreadyActive,
    paidWithoutAccount: unmatched.length,
    unmatchedEmails: unmatched.slice(0, 20),
    durationMs: Date.now() - startedAt,
  };
}

// ── Scheduled sync ──────────────────────────────────────────

export interface SheetSyncScheduler {
  /** How often the sheet is re-read, in milliseconds. */
  readonly intervalMs: number;
  stop(): void;
}

/**
 * Re-read the sheet and grant access on a timer (every hour by default).
 *
 * This is the backstop for accounts that are not open in a browser: session
 * restore, the pricing poll and the "check access" button already cover active
 * students. Timers are unref'd so they never keep the process alive, and only
 * one run happens at a time. Granting is idempotent, so running this on several
 * instances is safe (they each read the sheet once).
 *
 * Returns null when sheet mode is off or the interval is 0.
 */
export function startSheetSyncScheduler(): SheetSyncScheduler | null {
  if (!sheetModeActive()) return null;
  const intervalMs = Math.round(paymentSettings.sheetSyncMinutes * 60_000);
  if (!Number.isFinite(intervalMs) || intervalMs <= 0) return null;

  let stopped = false;
  let running = false;

  const run = async (): Promise<void> => {
    if (stopped || running) return;
    running = true;
    try {
      // Force a fresh sheet read; the cached snapshot may predate an edit.
      resetSheetCache();
      const summary = await syncAllPaidStudents();
      log.info("sheet_sync_completed", {
        paidEmails: summary.paidEmails,
        accountsMatched: summary.accountsMatched,
        accountsGranted: summary.accountsGranted,
        alreadyActive: summary.alreadyActive,
        paidWithoutAccount: summary.paidWithoutAccount,
        durationMs: summary.durationMs,
      });
    } catch (err) {
      // A Google outage or a misconfigured sheet must not crash the API; the
      // next run tries again.
      log.warn("sheet_sync_failed", safeError(err));
    } finally {
      running = false;
    }
  };

  const delayMs = paymentSettings.sheetSyncStartupSeconds * 1000;
  const first = setTimeout(run, delayMs);
  first.unref?.();
  const timer = setInterval(run, intervalMs);
  timer.unref?.();

  log.info("sheet_sync_scheduled", {
    intervalMinutes: paymentSettings.sheetSyncMinutes,
    firstRunInSeconds: paymentSettings.sheetSyncStartupSeconds,
  });

  return {
    intervalMs,
    stop() {
      stopped = true;
      clearTimeout(first);
      clearInterval(timer);
    },
  };
}
