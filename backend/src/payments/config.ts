// ============================================================
// Paid access configuration
//
// One plan: a one-time payment (₹4,999 by default) that unlocks every feature
// for the account. There are no subscriptions or renewals.
//
// Modes:
//   razorpay  live/test Razorpay checkout; requires RAZORPAY_KEY_ID/SECRET
//   sheet     manual Paytm/UPI collection, verified from a Google Sheet.
//             Requires GOOGLE_SHEET_ID plus a service-account credential.
//   demo      local development unlock without a gateway or sheet. Refused
//             when NODE_ENV=production unless PAYMENTS_ALLOW_DEMO=true.
//   disabled  payments are not configured; the app stays free
//
// The gate is on only when payments are actually usable. A deployment that has
// no keys and no sheet can never lock its owner out of the product.
// ============================================================

export type PaymentMode = "razorpay" | "sheet" | "demo" | "disabled";

export interface PaymentSettings {
  mode: PaymentMode;
  configured: boolean;
  /** Whether the app should require paid access right now. */
  required: boolean;
  priceInr: number;
  amountPaise: number;
  currency: "INR";
  keyId: string | null;
  keySecret: string | null;
  webhookSecret: string | null;
  apiBase: string;
  demoAllowed: boolean;
  /** Sheet-driven manual collection (Paytm/UPI marked paid in a spreadsheet). */
  sheetId: string | null;
  sheetTab: string | null;
  sheetRange: string;
  sheetCacheSeconds: number;
  sheetRevokeOnUnpaid: boolean;
  /** How often the server re-reads the sheet and grants access (0 = off). */
  sheetSyncMinutes: number;
  /** Delay before the first scheduled read, so boot and deploys stay fast. */
  sheetSyncStartupSeconds: number;
  /** Guards POST /api/payments/sheet/sync. Never sent to the browser. */
  sheetAdminSecret: string | null;
  /** Shown on /pricing in manual mode. Never contains a secret. */
  paymentLink: string | null;
  upiId: string | null;
  supportContact: string | null;
}

export const FALLBACK_PRICE_INR = 4999;
export const PLAN_ID = "lifetime" as const;
export const PLAN_NAME = "NEET PG Full Access";

function clean(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function readPrice(raw: string | undefined): number {
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 1_000_000) {
    return FALLBACK_PRICE_INR;
  }
  return parsed;
}

function readBoolean(raw: string | undefined, fallback: boolean): boolean {
  if (raw === undefined) return fallback;
  const value = raw.trim().toLowerCase();
  if (value === "true" || value === "1" || value === "yes") return true;
  if (value === "false" || value === "0" || value === "no") return false;
  return fallback;
}

function readSeconds(raw: string | undefined, fallback: number): number {
  const parsed = Number(raw);
  // A one-second floor keeps tests fast without allowing a hot loop.
  if (!Number.isFinite(parsed) || parsed < 1 || parsed > 86_400) {
    return fallback;
  }
  return Math.floor(parsed);
}

/** Minutes, fractions allowed so tests can use a two-second interval. */
function readMinutes(raw: string | undefined, fallback: number): number {
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1_440) {
    return fallback;
  }
  return parsed;
}

function readDelaySeconds(raw: string | undefined, fallback: number): number {
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 600) {
    return fallback;
  }
  return Math.floor(parsed);
}

export function hasSheetCredentials(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(
    clean(env.GOOGLE_SERVICE_ACCOUNT_JSON) || clean(env.GOOGLE_SERVICE_ACCOUNT_FILE)
  );
}

export function resolvePaymentSettings(
  env: NodeJS.ProcessEnv = process.env
): PaymentSettings {
  const priceInr = readPrice(env.PAYMENT_PRICE_INR);
  const keyId = clean(env.RAZORPAY_KEY_ID);
  const keySecret = clean(env.RAZORPAY_KEY_SECRET);
  const webhookSecret = clean(env.RAZORPAY_WEBHOOK_SECRET);
  const apiBase =
    clean(env.RAZORPAY_API_BASE)?.replace(/\/+$/, "") ??
    "https://api.razorpay.com/v1";
  const sheetId = clean(env.GOOGLE_SHEET_ID);
  const sheetTab = clean(env.GOOGLE_SHEET_TAB);

  const requested = (env.PAYMENTS_MODE ?? "auto").trim().toLowerCase();
  const hasKeys = Boolean(keyId && keySecret);
  const sheetReady = Boolean(sheetId && hasSheetCredentials(env));
  const production = env.NODE_ENV === "production";
  const demoAllowed =
    readBoolean(env.PAYMENTS_ALLOW_DEMO, false) || !production;

  let mode: PaymentMode;
  if (requested === "disabled" || requested === "off") {
    mode = "disabled";
  } else if (requested === "demo") {
    mode = "demo";
  } else if (requested === "sheet" || requested === "manual") {
    mode = "sheet";
  } else if (requested === "razorpay") {
    mode = "razorpay";
  } else if (hasKeys) {
    mode = "razorpay";
  } else if (sheetReady) {
    // No gateway keys but a subscription sheet is configured: manual Paytm/UPI.
    mode = "sheet";
  } else {
    mode = "disabled";
  }

  const configured =
    mode === "razorpay"
      ? hasKeys
      : mode === "sheet"
        ? sheetReady
        : mode === "demo"
          ? demoAllowed
          : false;

  return {
    mode,
    configured,
    // One switch turns the paywall on/off without removing keys, which is handy
    // for a launch preview or a support window.
    required: configured && readBoolean(env.PAYMENTS_REQUIRED, true),
    priceInr,
    amountPaise: priceInr * 100,
    currency: "INR",
    keyId,
    keySecret,
    webhookSecret,
    apiBase,
    demoAllowed,
    sheetId,
    sheetTab,
    sheetRange: clean(env.GOOGLE_SHEET_RANGE) ?? "A1:Z2000",
    sheetCacheSeconds: readSeconds(env.GOOGLE_SHEET_CACHE_SECONDS, 300),
    sheetRevokeOnUnpaid: readBoolean(env.GOOGLE_SHEET_REVOKE_ON_UNPAID, false),
    sheetSyncMinutes: readMinutes(env.SHEET_SYNC_INTERVAL_MINUTES, 60),
    sheetSyncStartupSeconds: readDelaySeconds(
      env.SHEET_SYNC_STARTUP_DELAY_SECONDS,
      30
    ),
    sheetAdminSecret: clean(env.SHEET_ADMIN_SECRET),
    paymentLink: clean(env.PAYTM_PAYMENT_LINK),
    upiId: clean(env.PAYTM_UPI_ID),
    supportContact: clean(env.PAYMENT_SUPPORT_CONTACT),
  };
}

export const paymentSettings = resolvePaymentSettings();

/** Copy safe to send to the browser. Never includes a secret. */
export function publicPaymentConfig(settings = paymentSettings) {
  return {
    mode: settings.mode,
    configured: settings.configured,
    required: settings.required,
    priceInr: settings.priceInr,
    currency: settings.currency,
    keyId:
      settings.mode === "razorpay" && settings.configured ? settings.keyId : null,
    demo: settings.mode === "demo" && settings.configured,
    manual: settings.mode === "sheet" && settings.configured,
    paymentLink: settings.mode === "sheet" ? settings.paymentLink : null,
    upiId: settings.mode === "sheet" ? settings.upiId : null,
    supportContact: settings.mode === "sheet" ? settings.supportContact : null,
    syncSeconds: settings.mode === "sheet" ? settings.sheetCacheSeconds : 0,
    syncMinutes: settings.mode === "sheet" ? settings.sheetSyncMinutes : 0,
    priceInrLabel: `₹${settings.priceInr.toLocaleString("en-IN")}`,
  };
}
