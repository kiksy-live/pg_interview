// ============================================================
// Google Sheets subscription source
//
// The admin keeps a spreadsheet of students. A row whose status says paid is
// the source of truth for manual Paytm/UPI collections. This module reads the
// sheet with a service account and turns it into a small, validated snapshot.
//
// No googleapis SDK: a signed JWT becomes an OAuth token, and two REST calls
// fetch the tab name and the values. That keeps the backend dependency-free
// and the token cache tiny.
//
// What it deliberately does NOT import: passwords. If the sheet happens to
// contain a password column it is ignored.
// ============================================================

import { createSign } from "crypto";
import { readFileSync } from "fs";
import { isAbsolute, resolve } from "path";
import { log, safeError } from "../middleware/logger";
import type { PaymentSettings } from "./config";

const TOKEN_SCOPE = "https://www.googleapis.com/auth/spreadsheets.readonly";
const REQUEST_TIMEOUT_MS = 12_000;
const TOKEN_SAFETY_MS = 60_000;

export class SheetError extends Error {
  constructor(
    message: string,
    readonly status: number = 502
  ) {
    super(message);
    this.name = "SheetError";
  }
}

interface ServiceAccount {
  client_email: string;
  private_key: string;
  token_uri: string;
}

export interface SheetEntitlement {
  email: string;
  paid: boolean;
  status: string;
  name: string | null;
  amountPaise: number;
  purchasedAt: number | null;
  reference: string;
  rowNumber: number;
}

export interface SheetSnapshot {
  fetchedAt: number;
  sheetTitle: string;
  totalRows: number;
  paidCount: number;
  /** Latest paid row per email. Emails are lower-cased. */
  byEmail: Map<string, SheetEntitlement>;
  /** Every parsed row that had a usable email, paid or not. */
  rows: SheetEntitlement[];
}

// ── Credentials ─────────────────────────────────────────────

function readServiceAccount(): ServiceAccount {
  const inline = process.env.GOOGLE_SERVICE_ACCOUNT_JSON?.trim();
  let raw: string | null = null;

  if (inline) {
    raw = inline;
  } else {
    const file = process.env.GOOGLE_SERVICE_ACCOUNT_FILE?.trim();
    if (!file) {
      throw new SheetError(
        "Google service-account credentials are not configured",
        503
      );
    }
    const path = isAbsolute(file) ? file : resolve(process.cwd(), file);
    try {
      raw = readFileSync(path, "utf8");
    } catch (err) {
      log.error("sheet_credentials_unreadable", { path, ...safeError(err) });
      throw new SheetError("Google service-account file could not be read", 503);
    }
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new SheetError("Google service-account JSON is not valid JSON", 503);
  }
  const row =
    typeof parsed === "object" && parsed !== null
      ? (parsed as Record<string, unknown>)
      : {};
  const email = typeof row.client_email === "string" ? row.client_email : "";
  const key = typeof row.private_key === "string" ? row.private_key : "";
  const tokenUri =
    typeof row.token_uri === "string" && row.token_uri
      ? row.token_uri
      : "https://oauth2.googleapis.com/token";

  if (!email.includes("@") || !key.includes("BEGIN PRIVATE KEY")) {
    throw new SheetError(
      "Google service-account JSON is missing client_email or private_key",
      503
    );
  }
  return {
    client_email: email,
    // Render sometimes stores the key with literal \n sequences.
    private_key: key.includes("\\n") ? key.replace(/\\n/g, "\n") : key,
    token_uri: process.env.GOOGLE_OAUTH_TOKEN_URL?.trim() || tokenUri,
  };
}

// ── OAuth token cache ───────────────────────────────────────

interface CachedToken {
  value: string;
  expiresAt: number;
}

const tokenCache = new Map<string, CachedToken>();
let tokenInFlight: Promise<string> | null = null;

function base64url(value: unknown): string {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

function signedAssertion(account: ServiceAccount): string {
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${base64url({ alg: "RS256", typ: "JWT" })}.${base64url({
    iss: account.client_email,
    scope: TOKEN_SCOPE,
    aud: account.token_uri,
    iat: now,
    exp: now + 3600,
  })}`;
  const signer = createSign("RSA-SHA256");
  signer.update(unsigned);
  signer.end();
  return `${unsigned}.${signer.sign(account.private_key).toString("base64url")}`;
}

async function fetchToken(): Promise<string> {
  const account = readServiceAccount();
  const cacheKey = `${account.client_email}|${TOKEN_SCOPE}`;
  const cached = tokenCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.value;

  if (tokenInFlight) return tokenInFlight;

  tokenInFlight = (async () => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    timeout.unref?.();
    try {
      const assertion = signedAssertion(account);
      const res = await fetch(account.token_uri, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
          assertion,
        }).toString(),
        signal: controller.signal,
      });
      const text = await res.text();
      let body: unknown = null;
      try {
        body = text ? JSON.parse(text) : null;
      } catch {
        // handled below
      }
      const accessToken =
        typeof body === "object" &&
        body !== null &&
        typeof (body as { access_token?: unknown }).access_token === "string"
          ? (body as { access_token: string }).access_token
          : null;
      if (!res.ok || !accessToken) {
        const reason =
          typeof body === "object" &&
          body !== null &&
          typeof (body as { error?: unknown }).error === "string"
            ? (body as { error: string }).error
            : `HTTP ${res.status}`;
        throw new SheetError(
          `Google rejected the service-account credentials (${reason}). Check that the key is valid.`,
          503
        );
      }
      const expiresIn =
        typeof body === "object" &&
        body !== null &&
        typeof (body as { expires_in?: unknown }).expires_in === "number"
          ? (body as { expires_in: number }).expires_in
          : 3600;
      tokenCache.set(cacheKey, {
        value: accessToken,
        expiresAt: Date.now() + Math.max(60, expiresIn) * 1000 - TOKEN_SAFETY_MS,
      });
      return accessToken;
    } catch (err) {
      if (err instanceof SheetError) throw err;
      throw new SheetError(
        "Could not reach Google to verify the subscription sheet. Try again shortly.",
        502
      );
    } finally {
      clearTimeout(timeout);
      tokenInFlight = null;
    }
  })();

  return tokenInFlight;
}

// ── Google Sheets REST ──────────────────────────────────────

function sheetsBase(): string {
  return (
    process.env.GOOGLE_SHEETS_API_BASE?.trim().replace(/\/+$/, "") ||
    "https://sheets.googleapis.com/v4"
  );
}

async function googleGet(url: string, retry = true): Promise<unknown> {
  const token = await fetchToken();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  timeout.unref?.();
  try {
    const res = await fetch(url, {
      headers: {
        authorization: `Bearer ${token}`,
        accept: "application/json",
      },
      signal: controller.signal,
    });
    const text = await res.text();
    let body: unknown = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      // handled by status branch
    }

    if (res.status === 401 && retry) {
      // A revoked/expired token: drop the cache and try once more.
      tokenCache.clear();
      return googleGet(url, false);
    }

    if (!res.ok) {
      const message =
        typeof body === "object" &&
        body !== null &&
        typeof (body as { error?: { message?: unknown } }).error?.message ===
          "string"
          ? (body as { error: { message: string } }).error.message
          : `HTTP ${res.status}`;
      // 403s from Google are actionable configuration problems (API disabled
      // or the sheet is not shared with the service account), not outages.
      throw new SheetError(
        `Google Sheets rejected the request: ${message}`,
        res.status === 403 || res.status === 404 ? 503 : 502
      );
    }
    return body;
  } catch (err) {
    if (err instanceof SheetError) throw err;
    throw new SheetError(
      "Could not read the subscription sheet. Try again shortly.",
      502
    );
  } finally {
    clearTimeout(timeout);
  }
}

function safeSheetId(settings: PaymentSettings): string {
  if (!settings.sheetId) {
    throw new SheetError("GOOGLE_SHEET_ID is not configured", 503);
  }
  return encodeURIComponent(settings.sheetId);
}

async function fetchSheetTitle(settings: PaymentSettings): Promise<string> {
  if (settings.sheetTab) return settings.sheetTab;
  const body = await googleGet(
    `${sheetsBase()}/spreadsheets/${safeSheetId(settings)}?fields=sheets.properties(title,index)`
  );
  const sheets =
    typeof body === "object" && body !== null
      ? (body as { sheets?: unknown }).sheets
      : null;
  if (!Array.isArray(sheets)) {
    throw new SheetError("Google returned an unexpected spreadsheet shape", 502);
  }
  const first = sheets
    .map((sheet) =>
      typeof sheet === "object" && sheet !== null
        ? (sheet as { properties?: { title?: unknown; index?: unknown } })
            .properties
        : undefined
    )
    .filter(
      (props): props is { title?: unknown; index?: unknown } =>
        props !== undefined
    )
    .sort((a, b) => Number(a.index ?? 0) - Number(b.index ?? 0))[0];
  if (!first || typeof first.title !== "string" || !first.title) {
    throw new SheetError("The spreadsheet has no readable first tab", 502);
  }
  return first.title;
}

// ── Row parsing ─────────────────────────────────────────────

type ColumnKind =
  | "email"
  | "status"
  | "name"
  | "amount"
  | "date"
  | "reference";

const HEADER_ALIASES: Record<ColumnKind, string[]> = {
  email: [
    "email",
    "emailid",
    "emailaddress",
    "mail",
    "mailid",
    "studentemail",
    "loginemail",
    "loginid",
    "gmail",
    "username",
  ],
  status: [
    "status",
    "paymentstatus",
    "paystatus",
    "subscription",
    "subscriptionstatus",
    "plan",
    "planstatus",
    "access",
    "accessstatus",
    "paid",
    "payment",
    "paymentdone",
    "active",
  ],
  name: ["name", "studentname", "fullname", "username", "student"],
  amount: ["amount", "paidamount", "paymentamount", "price", "fees", "fee", "rupees", "inr"],
  date: [
    "paidon",
    "paiddate",
    "paymentdate",
    "date",
    "purchasedon",
    "purchaseddate",
    "updatedon",
    "updatedat",
    "timestamp",
  ],
  reference: [
    "transactionid",
    "txnid",
    "transaction",
    "paymentid",
    "paymentreference",
    "reference",
    "referenceid",
    "receipt",
    "orderid",
    "utr",
  ],
};

const PAID_TOKENS = new Set([
  "paid",
  "yes",
  "y",
  "true",
  "active",
  "subscribed",
  "subscriptionactive",
  "success",
  "successful",
  "completed",
  "complete",
  "done",
  "verified",
  "received",
  "full",
  "fullaccess",
  "lifetime",
  "1",
]);

const UNPAID_TOKENS = new Set([
  "unpaid",
  "notpaid",
  "no",
  "n",
  "false",
  "pending",
  "failed",
  "failure",
  "cancelled",
  "canceled",
  "cancel",
  "expired",
  "refunded",
  "refund",
  "revoked",
  "inactive",
  "void",
  "0",
  "due",
  "trial",
  "free",
]);

function normalizeHeader(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function normalizeStatus(value: string): string {
  return value.trim().toLowerCase().replace(/[\s_\-/]+/g, "");
}

function findColumn(headers: string[], kind: ColumnKind): number {
  const aliases = HEADER_ALIASES[kind];
  for (const alias of aliases) {
    const index = headers.indexOf(alias);
    if (index !== -1) return index;
  }
  // Fall back to a contains check, so "Payment Status (Paytm)" still matches.
  return headers.findIndex((header) =>
    aliases.some((alias) => header.includes(alias))
  );
}

function parseAmount(raw: string): number {
  const cleaned = raw.replace(/[^0-9.]/g, "");
  if (!cleaned) return 0;
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.round(value * 100);
}

function parseDate(raw: string): number | null {
  const value = raw.trim();
  if (!value) return null;
  const iso = Date.parse(value);
  if (Number.isFinite(iso) && iso > 0) return iso;
  const dmy = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(value);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]) - 1;
    const year = Number(dmy[3]);
    const parsed = new Date(year, month, day).getTime();
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return null;
}

function readCell(row: unknown[], index: number): string {
  if (index < 0 || index >= row.length) return "";
  const value = row[index];
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

export interface ParsedSheet {
  sheetTitle: string;
  totalRows: number;
  rows: SheetEntitlement[];
  byEmail: Map<string, SheetEntitlement>;
}

/**
 * Turn raw A1 rows into entitlements. Pure so it can be tested without Google.
 * The first row is the header; matching is case- and punctuation-insensitive.
 */
export function parseSheetRows(
  values: unknown[][],
  options: { sheetTitle: string; pricePaise: number }
): ParsedSheet {
  const headerRow = Array.isArray(values[0]) ? values[0] : [];
  const headers = headerRow.map(normalizeHeader);
  const emailIndex = findColumn(headers, "email");
  const statusIndex = findColumn(headers, "status");
  const amountIndex = findColumn(headers, "amount");
  const nameIndex = findColumn(headers, "name");
  const dateIndex = findColumn(headers, "date");
  const referenceIndex = findColumn(headers, "reference");

  if (emailIndex === -1) {
    throw new SheetError(
      "The subscription sheet needs an Email column (for example: Email, Status, Amount).",
      503
    );
  }
  if (statusIndex === -1 && amountIndex === -1) {
    throw new SheetError(
      "The subscription sheet needs a Status (paid/unpaid) or Amount column.",
      503
    );
  }

  const rows: SheetEntitlement[] = [];
  const byEmail = new Map<string, SheetEntitlement>();

  for (let i = 1; i < values.length; i += 1) {
    const row = Array.isArray(values[i]) ? values[i] : [];
    const email = readCell(row, emailIndex).toLowerCase();
    if (!email || !email.includes("@")) continue;

    const rawStatus = readCell(row, statusIndex);
    const status = rawStatus.slice(0, 60);
    const normalized = normalizeStatus(status);
    const amountPaise = amountIndex >= 0 ? parseAmount(readCell(row, amountIndex)) : 0;

    let paid: boolean;
    if (normalized) {
      // Negatives are checked first: "unpaid" contains "paid".
      paid = UNPAID_TOKENS.has(normalized)
        ? false
        : PAID_TOKENS.has(normalized)
          ? true
          : /paid|success|complete|active|subscribed|verified|received/.test(
              normalized
            ) && !/not|fail|cancel|expire|refund|revoke|pending|due/.test(normalized);
    } else {
      paid = amountPaise >= options.pricePaise && options.pricePaise > 0;
    }

    const entitlement: SheetEntitlement = {
      email,
      paid,
      status: status || (paid ? "paid" : "unpaid"),
      name: readCell(row, nameIndex) || null,
      amountPaise: amountPaise || (paid ? options.pricePaise : 0),
      purchasedAt: parseDate(readCell(row, dateIndex)),
      reference: readCell(row, referenceIndex) || `sheet:row-${i + 1}`,
      rowNumber: i + 1,
    };
    rows.push(entitlement);

    if (paid) {
      const existing = byEmail.get(email);
      if (!existing) {
        byEmail.set(email, entitlement);
      } else {
        const existingAt = existing.purchasedAt ?? 0;
        const nextAt = entitlement.purchasedAt ?? 0;
        if (nextAt >= existingAt) byEmail.set(email, entitlement);
      }
    }
  }

  return {
    sheetTitle: options.sheetTitle,
    totalRows: Math.max(0, values.length - 1),
    rows,
    byEmail,
  };
}

// ── Fetch ───────────────────────────────────────────────────

export async function fetchSheetSnapshot(
  settings: PaymentSettings
): Promise<SheetSnapshot> {
  if (!settings.sheetId) {
    throw new SheetError("GOOGLE_SHEET_ID is not configured", 503);
  }
  const sheetTitle = await fetchSheetTitle(settings);
  const range = settings.sheetRange || "A1:Z2000";
  const tab = sheetTitle.replace(/'/g, "''");
  const url = `${sheetsBase()}/spreadsheets/${safeSheetId(
    settings
  )}/values/${encodeURIComponent(`'${tab}'!${range}`)}?majorDimension=ROWS`;
  const body = await googleGet(url);
  const values =
    typeof body === "object" && body !== null
      ? (body as { values?: unknown }).values
      : null;
  if (!Array.isArray(values)) {
    throw new SheetError(
      "The subscription sheet is empty or unreadable. Add a header row with Email and Status.",
      503
    );
  }

  const parsed = parseSheetRows(values as unknown[][], {
    sheetTitle,
    pricePaise: settings.amountPaise,
  });

  return {
    fetchedAt: Date.now(),
    sheetTitle: parsed.sheetTitle,
    totalRows: parsed.totalRows,
    paidCount: parsed.byEmail.size,
    byEmail: parsed.byEmail,
    rows: parsed.rows,
  };
}
