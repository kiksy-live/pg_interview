// ============================================================
// Paid access API
//
//   GET  /api/payments/config       public: price, mode, public key
//   POST /api/payments/order        signed-in: create a Razorpay order
//   POST /api/payments/verify       signed-in: verify checkout + grant access
//   POST /api/payments/refresh      signed-in: re-check the subscription sheet
//   POST /api/payments/sheet/sync   admin: grant every paid sheet row
//   POST /api/payments/demo-unlock  signed-in: local development only
//   POST /api/payments/webhook      Razorpay webhook (raw body, HMAC checked)
//
// Razorpay access is granted only after the server verifies the signature AND
// fetches the payment to confirm it is captured for the right order and amount.
// Sheet access is granted when a row's status says paid. The browser can never
// unlock an account by itself.
// ============================================================

import { randomUUID, timingSafeEqual } from "crypto";
import { Router, type NextFunction, type Request, type Response } from "express";
import { requireStudent, type AuthenticatedRequest } from "../auth/middleware";
import {
  publicAccess,
  publicStudent,
  studentRepository,
} from "../auth/repository";
import { log, safeError } from "../middleware/logger";
import {
  paymentSettings,
  publicPaymentConfig,
  type PaymentSettings,
} from "../payments/config";
import {
  PaymentProviderError,
  createOrder,
  fetchPayment,
  verifyCheckoutSignature,
  verifyWebhookSignature,
} from "../payments/razorpay";
import {
  refreshStudentFromSheet,
  resetSheetCache,
  sheetModeActive,
  syncAllPaidStudents,
} from "../payments/sheet-sync";
import { SheetError } from "../payments/sheets";

export const paymentsRouter = Router();

type AsyncHandler = (req: Request, res: Response) => Promise<void>;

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
  maxLength: number
): string | null {
  const value = body[key];
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > maxLength) return null;
  return trimmed;
}

function paymentFailure(err: unknown, res: Response): void {
  if (err instanceof PaymentProviderError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  throw err;
}

paymentsRouter.get("/payments/config", (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.json(publicPaymentConfig());
});

paymentsRouter.post(
  "/payments/order",
  requireStudent,
  handle(async (req, res) => {
    const student = (req as AuthenticatedRequest).student!;
    const settings = paymentSettings;

    if (!settings.configured) {
      res.status(503).json({ error: "Payments are not configured on this server" });
      return;
    }
    if (!settings.required) {
      res.status(409).json({ error: "Payments are not required on this server" });
      return;
    }
    if (settings.mode !== "razorpay") {
      res.status(409).json({
        error:
          settings.mode === "sheet"
            ? "This server collects payments manually. Follow the Paytm/UPI steps on the plan page and check access."
            : "Online checkout is not available on this server",
      });
      return;
    }
    if (student.access) {
      res.status(409).json({
        error: "This account already has full access",
        access: publicAccess(student.access),
      });
      return;
    }

    const receipt = `pg_${student.id.replace(/^stu_/, "").slice(0, 12)}_${Date.now().toString(36)}`;
    try {
      const order = await createOrder(
        {
          amountPaise: settings.amountPaise,
          receipt,
          notes: { studentId: student.id, email: student.email },
        },
        settings
      );
      log.info("payment_order_created", {
        studentId: student.id,
        orderId: order.id,
        amountPaise: order.amount,
      });
      res.setHeader("Cache-Control", "no-store");
      res.json({
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: settings.keyId,
        name: "NEET PG Study Workspace",
        description: `Full access — ${settings.priceInr.toLocaleString("en-IN")} INR`,
        prefill: { name: student.name, email: student.email },
      });
    } catch (err) {
      paymentFailure(err, res);
    }
  })
);

paymentsRouter.post(
  "/payments/verify",
  requireStudent,
  handle(async (req, res) => {
    const student = (req as AuthenticatedRequest).student!;
    const settings = paymentSettings;
    if (!settings.configured || settings.mode !== "razorpay") {
      res.status(503).json({ error: "Payments are not configured on this server" });
      return;
    }

    const body = bodyOf(req.body);
    const orderId = body ? stringField(body, "razorpay_order_id", 64) : null;
    const paymentId = body ? stringField(body, "razorpay_payment_id", 64) : null;
    const signature = body ? stringField(body, "razorpay_signature", 128) : null;
    if (!orderId || !paymentId || !signature) {
      res.status(400).json({ error: "A complete Razorpay payment is required" });
      return;
    }

    if (!settings.keySecret) {
      res.status(503).json({ error: "Payments are not configured on this server" });
      return;
    }
    if (
      !verifyCheckoutSignature(
        orderId,
        paymentId,
        signature,
        settings.keySecret
      )
    ) {
      log.warn("payment_signature_rejected", {
        studentId: student.id,
        orderId,
        paymentId,
      });
      res.status(400).json({ error: "Payment signature did not match" });
      return;
    }

    // A signature proves the checkout came from Razorpay, but not that the
    // payment was captured for this amount. Ask the gateway directly.
    let payment;
    try {
      payment = await fetchPayment(paymentId, settings);
    } catch (err) {
      paymentFailure(err, res);
      return;
    }
    if (payment.order_id !== orderId) {
      res.status(400).json({ error: "Payment does not belong to this order" });
      return;
    }
    if (payment.currency !== "INR" || payment.amount < settings.amountPaise) {
      res.status(400).json({ error: "Payment amount does not match the plan" });
      return;
    }
    if (payment.status !== "captured") {
      res.status(409).json({
        error: "Payment is not captured yet. Wait a moment and try again.",
      });
      return;
    }

    const access = await studentRepository.grantAccess(student.id, {
      plan: "lifetime",
      purchasedAt: Date.now(),
      amountPaise: payment.amount,
      currency: "INR",
      provider: "razorpay",
      reference: payment.id,
    });
    if (!access) {
      res.status(404).json({ error: "Account not found" });
      return;
    }

    const fresh = await studentRepository.findById(student.id);
    log.info("payment_access_granted", {
      studentId: student.id,
      paymentId: payment.id,
      amountPaise: payment.amount,
    });
    res.setHeader("Cache-Control", "no-store");
    res.json({
      access: publicAccess(access),
      student: fresh ? publicStudent(fresh) : null,
    });
  })
);

paymentsRouter.post(
  "/payments/refresh",
  requireStudent,
  handle(async (req, res) => {
    const student = (req as AuthenticatedRequest).student!;
    if (!sheetModeActive()) {
      res.status(409).json({
        error:
          "This server does not use a subscription sheet. Use the checkout shown on the plan page.",
      });
      return;
    }

    const result = await refreshStudentFromSheet(student, true);
    const fresh = await studentRepository.findById(student.id);
    res.setHeader("Cache-Control", "no-store");
    if (result.error) {
      res.status(503).json({
        error: result.error,
        access: publicAccess(fresh?.access ?? null),
        student: fresh ? publicStudent(fresh) : null,
      });
      return;
    }
    res.json({
      ...result,
      student: fresh ? publicStudent(fresh) : null,
    });
  })
);

function secretMatches(provided: string | null, expected: string | null): boolean {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Admin trigger: read the sheet now and grant every paid row that has an
 * account. Protected by SHEET_ADMIN_SECRET; disabled when that is unset.
 */
paymentsRouter.post(
  "/payments/sheet/sync",
  handle(async (req, res) => {
    const expected = paymentSettings.sheetAdminSecret;
    if (!sheetModeActive() || !expected) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    const bearer = /^Bearer\s+(.+)$/i.exec(req.headers.authorization ?? "")?.[1];
    const provided =
      headerValue(req.headers["x-admin-secret"]) ?? bearer?.trim() ?? null;
    if (!secretMatches(provided, expected)) {
      log.warn("sheet_admin_sync_rejected", { ip: req.ip });
      res.status(401).json({ error: "Not authorised" });
      return;
    }

    try {
      resetSheetCache();
      const summary = await syncAllPaidStudents();
      log.info("sheet_admin_sync_done", {
        ...summary,
        unmatchedEmails: summary.unmatchedEmails.length,
      });
      res.setHeader("Cache-Control", "no-store");
      res.json({ ok: true, ...summary });
    } catch (err) {
      if (err instanceof SheetError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      throw err;
    }
  })
);

paymentsRouter.post(
  "/payments/demo-unlock",
  requireStudent,
  handle(async (req, res) => {
    const student = (req as AuthenticatedRequest).student!;
    const settings = paymentSettings;
    if (settings.mode !== "demo" || !settings.configured) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    if (student.access) {
      res.json({ access: publicAccess(student.access) });
      return;
    }

    const access = await studentRepository.grantAccess(student.id, {
      plan: "lifetime",
      purchasedAt: Date.now(),
      amountPaise: 0,
      currency: "INR",
      provider: "demo",
      reference: `demo_${randomUUID()}`,
    });
    log.warn("demo_payment_access_granted", { studentId: student.id });
    res.setHeader("Cache-Control", "no-store");
    res.json({ access: publicAccess(access) });
  })
);

function headerValue(value: string | string[] | undefined): string | null {
  if (typeof value === "string") return value.trim();
  return null;
}

/**
 * Razorpay webhook. Mounted with express.raw BEFORE express.json so the HMAC is
 * computed over the exact bytes Razorpay signed.
 */
export async function handlePaymentWebhook(
  req: Request,
  res: Response
): Promise<void> {
  const settings: PaymentSettings = paymentSettings;
  if (!settings.configured || !settings.webhookSecret) {
    res.status(503).json({ error: "Webhook is not configured" });
    return;
  }

  const signature = headerValue(req.headers["x-razorpay-signature"]);
  const raw = Buffer.isBuffer(req.body) ? req.body : null;
  if (!signature || !raw) {
    res.status(400).json({ error: "Missing signature or body" });
    return;
  }
  if (!verifyWebhookSignature(raw.toString("utf8"), signature, settings.webhookSecret)) {
    log.warn("payment_webhook_signature_rejected");
    res.status(400).json({ error: "Invalid signature" });
    return;
  }

  let payload: unknown;
  try {
    payload = JSON.parse(raw.toString("utf8"));
  } catch {
    res.status(400).json({ error: "Malformed webhook body" });
    return;
  }

  try {
    const event =
      typeof payload === "object" && payload !== null
        ? (payload as { event?: unknown }).event
        : null;
    if (event !== "payment.captured" && event !== "order.paid") {
      // Acknowledge unrelated events so Razorpay stops retrying.
      res.json({ ok: true, ignored: true });
      return;
    }

    const entity =
      typeof payload === "object" && payload !== null
        ? (
            payload as {
              payload?: { payment?: { entity?: Record<string, unknown> } };
            }
          ).payload?.payment?.entity
        : undefined;
    if (!entity) {
      res.json({ ok: true, ignored: true });
      return;
    }

    const paymentId = typeof entity.id === "string" ? entity.id : null;
    const orderId = typeof entity.order_id === "string" ? entity.order_id : null;
    const status = typeof entity.status === "string" ? entity.status : null;
    const amount = typeof entity.amount === "number" ? entity.amount : null;
    const currency = typeof entity.currency === "string" ? entity.currency : null;
    const notes =
      typeof entity.notes === "object" && entity.notes !== null
        ? (entity.notes as Record<string, unknown>)
        : null;
    const studentId =
      notes && typeof notes.studentId === "string" ? notes.studentId : null;

    if (
      !paymentId ||
      !orderId ||
      !studentId ||
      status !== "captured" ||
      amount === null ||
      currency !== "INR" ||
      amount < settings.amountPaise
    ) {
      log.warn("payment_webhook_unusable", { paymentId, orderId, studentId });
      res.json({ ok: true, ignored: true });
      return;
    }

    const student = await studentRepository.findById(studentId);
    if (!student) {
      log.warn("payment_webhook_unknown_student", { studentId, paymentId });
      res.json({ ok: true, ignored: true });
      return;
    }

    const access = await studentRepository.grantAccess(studentId, {
      plan: "lifetime",
      purchasedAt: Date.now(),
      amountPaise: amount,
      currency: "INR",
      provider: "razorpay",
      reference: paymentId,
    });
    log.info("payment_webhook_access_granted", {
      studentId,
      paymentId,
      amountPaise: amount,
      alreadyActive: Boolean(student.access),
      access: access?.reference,
    });
    res.json({ ok: true });
  } catch (err) {
    log.error("payment_webhook_failed", safeError(err));
    // A 500 makes Razorpay retry, which is what we want for a transient fault.
    res.status(500).json({ error: "Could not process the webhook" });
  }
}
