// ============================================================
// Razorpay client
//
// Uses the REST API directly (Node's global fetch) so there is no SDK to keep
// in step with the Node runtime. Only three things are needed:
//   • create an order for the configured amount
//   • verify the checkout signature the browser returns
//   • fetch the payment so a signature alone cannot unlock an unpaid account
// ============================================================

import { createHmac, timingSafeEqual } from "crypto";
import type { PaymentSettings } from "./config";

const REQUEST_TIMEOUT_MS = 12_000;

export class PaymentProviderError extends Error {
  constructor(
    message: string,
    readonly status: number = 502
  ) {
    super(message);
    this.name = "PaymentProviderError";
  }
}

interface RazorpayOrder {
  id: string;
  amount: number;
  currency: string;
  status: string;
}

export interface RazorpayPayment {
  id: string;
  order_id: string | null;
  amount: number;
  currency: string;
  status: string;
}

function credentials(settings: PaymentSettings): string {
  if (!settings.keyId || !settings.keySecret) {
    throw new PaymentProviderError("Payments are not configured", 503);
  }
  return Buffer.from(`${settings.keyId}:${settings.keySecret}`).toString("base64");
}

async function request(
  path: string,
  init: RequestInit,
  settings: PaymentSettings
): Promise<unknown> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  timeout.unref?.();

  try {
    const res = await fetch(`${settings.apiBase}${path}`, {
      ...init,
      headers: {
        authorization: `Basic ${credentials(settings)}`,
        "content-type": "application/json",
        ...(init.headers ?? {}),
      },
      signal: controller.signal,
    });
    const text = await res.text();
    let body: unknown = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      // A non-JSON gateway error is still an error; fall through to the status.
    }
    if (!res.ok) {
      const description =
        typeof body === "object" &&
        body !== null &&
        typeof (body as { error?: { description?: unknown } }).error?.description ===
          "string"
          ? (body as { error: { description: string } }).error.description
          : "";
      // 401 from Razorpay means our own keys are wrong: a configuration fault,
      // not the student's problem. Report 503 so the UI can say "not available".
      throw new PaymentProviderError(
        description
          ? `Payment provider rejected the request: ${description}`
          : "Payment provider rejected the request",
        res.status === 401 ? 503 : 502
      );
    }
    return body;
  } catch (err) {
    if (err instanceof PaymentProviderError) throw err;
    throw new PaymentProviderError(
      "Could not reach the payment provider. Try again in a moment.",
      502
    );
  } finally {
    clearTimeout(timeout);
  }
}

export async function createOrder(
  input: {
    amountPaise: number;
    receipt: string;
    notes: Record<string, string>;
  },
  settings: PaymentSettings
): Promise<RazorpayOrder> {
  const body = await request(
    "/orders",
    {
      method: "POST",
      body: JSON.stringify({
        amount: input.amountPaise,
        currency: "INR",
        receipt: input.receipt,
        // Razorpay captures the payment automatically for these orders.
        payment_capture: 1,
        notes: input.notes,
      }),
    },
    settings
  );

  const order = body as Partial<RazorpayOrder> | null;
  if (
    !order ||
    typeof order.id !== "string" ||
    typeof order.amount !== "number" ||
    typeof order.currency !== "string"
  ) {
    throw new PaymentProviderError("Payment provider returned an invalid order");
  }
  return {
    id: order.id,
    amount: order.amount,
    currency: order.currency,
    status: typeof order.status === "string" ? order.status : "created",
  };
}

export async function fetchPayment(
  paymentId: string,
  settings: PaymentSettings
): Promise<RazorpayPayment> {
  const body = await request(
    `/payments/${encodeURIComponent(paymentId)}`,
    { method: "GET" },
    settings
  );
  const payment = body as Partial<RazorpayPayment> | null;
  if (
    !payment ||
    typeof payment.id !== "string" ||
    typeof payment.amount !== "number" ||
    typeof payment.currency !== "string" ||
    typeof payment.status !== "string"
  ) {
    throw new PaymentProviderError("Payment provider returned an invalid payment");
  }
  return {
    id: payment.id,
    order_id: typeof payment.order_id === "string" ? payment.order_id : null,
    amount: payment.amount,
    currency: payment.currency,
    status: payment.status,
  };
}

function constantTimeHexEqual(expected: string, received: string): boolean {
  // Both values are hex digests of the same length; anything else is a forgery
  // or a malformed header, and must not reach timingSafeEqual.
  if (!/^[a-f0-9]{64}$/i.test(received)) return false;
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(received, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Razorpay checkout signature: HMAC_SHA256(order_id|payment_id, key_secret). */
export function verifyCheckoutSignature(
  orderId: string,
  paymentId: string,
  signature: string,
  secret: string
): boolean {
  const expected = createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
  return constantTimeHexEqual(expected, signature);
}

/** Webhook signature: HMAC_SHA256(raw body, webhook secret). */
export function verifyWebhookSignature(
  rawBody: string,
  signature: string,
  secret: string
): boolean {
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  return constantTimeHexEqual(expected, signature);
}
