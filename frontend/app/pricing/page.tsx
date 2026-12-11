"use client";

// ============================================================
// Plan & checkout
//
// One plan, one price. The button creates an order on the API, opens Razorpay
// Checkout, then sends the signed result back to the API. The account only
// unlocks after the server has checked the signature and confirmed the payment
// with Razorpay. Demo mode is for local development and says so on screen.
// ============================================================

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Box,
  Brain,
  Check,
  ClipboardCheck,
  CreditCard,
  ExternalLink,
  FlaskConical,
  Loader2,
  LogIn,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Video,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

interface PaymentConfig {
  mode: "razorpay" | "sheet" | "demo" | "disabled";
  configured: boolean;
  required: boolean;
  priceInr: number;
  currency: string;
  keyId: string | null;
  demo: boolean;
  manual: boolean;
  paymentLink: string | null;
  upiId: string | null;
  supportContact: string | null;
  syncSeconds: number;
  syncMinutes: number;
}

interface RazorpayCheckout {
  open: () => void;
  on: (event: string, handler: () => void) => void;
}

type RazorpayConstructor = new (options: Record<string, unknown>) => RazorpayCheckout;

declare global {
  interface Window {
    Razorpay?: RazorpayConstructor;
  }
}

const FALLBACK_PRICE = 4999;

const INCLUDED = [
  {
    icon: BookOpen,
    title: "19 subjects, 116 topics",
    text: "The full pre-clinical, para-clinical and clinical syllabus.",
  },
  {
    icon: Video,
    title: "Curated lecture library",
    text: "Topic-linked videos from public teaching channels.",
  },
  {
    icon: Box,
    title: "3D anatomy models",
    text: "Interactive heart, spine and procedural visuals.",
  },
  {
    icon: ClipboardCheck,
    title: "Mock tests & PYQs",
    text: "Timed papers with negative marking, palette and analytics.",
  },
  {
    icon: Brain,
    title: "AI viva & live tutor",
    text: "Question practice, explanations and a teaching board.",
  },
  {
    icon: Sparkles,
    title: "Revision & progress sync",
    text: "Spaced revision plus your topics and scores on every device.",
  },
] as const;

let checkoutScript: Promise<void> | null = null;

function loadCheckout(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Checkout can only open in a browser."));
  }
  if (window.Razorpay) return Promise.resolve();
  if (checkoutScript) return checkoutScript;

  checkoutScript = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      "script[data-razorpay-checkout]"
    );
    const script = existing ?? document.createElement("script");
    const fail = () => {
      checkoutScript = null;
      reject(
        new Error(
          "The payment window could not load. Check your connection or any blocker, then try again."
        )
      );
    };
    script.addEventListener("load", () => resolve(), { once: true });
    script.addEventListener("error", fail, { once: true });
    if (!existing) {
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.dataset.razorpayCheckout = "true";
      document.body.appendChild(script);
    }
  });
  return checkoutScript;
}

const money = (inr: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(inr);

const fmtDate = (ms: number) =>
  new Date(ms).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export default function PricingPage() {
  const router = useRouter();
  const {
    status,
    student,
    paymentRequired,
    refreshStudent,
    authorizedFetch,
    signOut,
  } = useAuth();

  const [config, setConfig] = useState<PaymentConfig | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [checkedAt, setCheckedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [justPaid, setJustPaid] = useState(false);
  const [next, setNext] = useState("/dashboard");

  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get("next");
    if (raw && raw.startsWith("/") && !raw.startsWith("//")) setNext(raw);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch("/api/payments/config", { cache: "no-store" });
        if (!res.ok) throw new Error(`Request failed (${res.status})`);
        const body = (await res.json()) as PaymentConfig;
        if (!cancelled) setConfig(body);
      } catch {
        if (!cancelled) {
          setConfigError(
            "The payment service could not be reached. Check your connection and reload."
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const price = config?.priceInr ?? FALLBACK_PRICE;
  const active = justPaid || student?.access.active === true;

  const recordPayment = useCallback(
    async (payment: {
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    }) => {
      const res = await authorizedFetch("/api/payments/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payment),
      });
      const body = (await res.json().catch(() => null)) as
        | { error?: string; access?: { active?: boolean } }
        | null;
      if (!res.ok) {
        if (res.status === 409 && body?.access?.active) {
          await refreshStudent();
          setJustPaid(true);
          return;
        }
        throw new Error(body?.error ?? `Verification failed (${res.status})`);
      }
      const fresh = await refreshStudent();
      if (!fresh?.access.active) {
        throw new Error(
          "Payment was received but access did not activate. Reload the page, or sign out and back in."
        );
      }
      setJustPaid(true);
    },
    [authorizedFetch, refreshStudent]
  );

  const payWithRazorpay = useCallback(async () => {
    if (!config?.keyId) {
      setError("Payments are not configured on this server.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await authorizedFetch("/api/payments/order", { method: "POST" });
      const body = (await res.json().catch(() => null)) as
        | {
            error?: string;
            orderId?: string;
            amount?: number;
            currency?: string;
            keyId?: string;
            name?: string;
            description?: string;
            prefill?: { name?: string; email?: string };
          }
        | null;
      if (!res.ok) {
        if (res.status === 409) {
          await refreshStudent();
          setJustPaid(true);
          return;
        }
        throw new Error(body?.error ?? `Could not start checkout (${res.status})`);
      }
      if (!body?.orderId || !body.keyId) {
        throw new Error("The server did not return a valid order.");
      }

      await loadCheckout();
      const Razorpay = window.Razorpay;
      if (!Razorpay) throw new Error("The payment window is unavailable.");

      const checkout = new Razorpay({
        key: body.keyId,
        amount: body.amount,
        currency: body.currency,
        order_id: body.orderId,
        name: body.name ?? "NEET PG Study Workspace",
        description: body.description ?? "Lifetime full access",
        prefill: body.prefill,
        theme: { color: "#1D4ED8" },
        // Retry is safe: the server verifies before granting anything.
        handler: (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          void recordPayment(response)
            .catch((err: unknown) => {
              setError(err instanceof Error ? err.message : "Verification failed.");
            })
            .finally(() => setBusy(false));
        },
        modal: {
          ondismiss: () => setBusy(false),
        },
      });
      checkout.on("payment.failed", () => {
        setError("The payment did not go through. No access was charged or granted.");
        setBusy(false);
      });
      checkout.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start checkout.");
      setBusy(false);
    }
  }, [authorizedFetch, config, recordPayment, refreshStudent]);

  const unlockDemo = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await authorizedFetch("/api/payments/demo-unlock", {
        method: "POST",
      });
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(body?.error ?? "Demo unlock failed.");
      const fresh = await refreshStudent();
      if (!fresh?.access.active) throw new Error("Demo unlock did not stick. Reload.");
      setJustPaid(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo unlock failed.");
    } finally {
      setBusy(false);
    }
  }, [authorizedFetch, refreshStudent]);

  const checkManualAccess = useCallback(async () => {
    setChecking(true);
    setError(null);
    try {
      const res = await authorizedFetch("/api/payments/refresh", { method: "POST" });
      const body = (await res.json().catch(() => null)) as
        | { error?: string; granted?: boolean }
        | null;
      if (!res.ok) {
        throw new Error(body?.error ?? `Could not check the sheet (${res.status})`);
      }
      const fresh = await refreshStudent();
      if (fresh?.access.active) {
        setJustPaid(true);
      } else {
        setError(
          `No paid row is recorded yet for ${fresh?.email ?? "your account"}. ` +
            "If you just paid, give the administrator a moment, then check again."
        );
      }
      setCheckedAt(Date.now());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not check the subscription sheet."
      );
    } finally {
      setChecking(false);
    }
  }, [authorizedFetch, refreshStudent]);

  // In manual mode the admin edits the sheet outside the app. Poll the account
  // (which uses the cached sheet snapshot) so access appears without a reload.
  useEffect(() => {
    if (!config?.manual || !student || student.access.active || justPaid) return;
    const timer = setInterval(() => {
      void refreshStudent();
    }, 20_000);
    return () => clearInterval(timer);
  }, [config?.manual, student, justPaid, refreshStudent]);

  const startStudying = useCallback(() => {
    router.replace(next);
  }, [next, router]);

  const priceLabel = useMemo(() => money(price), [price]);
  const purchased = student?.access ?? null;

  const cta = (() => {
    if (active) {
      return (
        <button
          type="button"
          onClick={startStudying}
          className="w-full h-11 rounded-lg bg-[#059669] text-white text-sm font-semibold hover:bg-[#047857] inline-flex items-center justify-center gap-2 transition-colors"
        >
          Start studying <ArrowRight className="h-4 w-4" />
        </button>
      );
    }

    if (status === "loading") {
      return (
        <div className="h-11 rounded-lg bg-muted flex items-center justify-center gap-2 text-xs font-medium text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Checking your account…
        </div>
      );
    }

    if (status === "signedOut") {
      return (
        <Link
          href={`/login?next=${encodeURIComponent("/pricing")}`}
          className="w-full h-11 rounded-lg bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] inline-flex items-center justify-center gap-2 transition-colors"
        >
          <LogIn className="h-4 w-4" /> Sign in to unlock
        </Link>
      );
    }

    if (status === "guest") {
      return (
        <Link
          href={`/login?next=${encodeURIComponent("/pricing")}`}
          className="w-full h-11 rounded-lg bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] inline-flex items-center justify-center gap-2 transition-colors"
        >
          <LogIn className="h-4 w-4" /> Sign in to unlock
        </Link>
      );
    }

    if (config?.manual) {
      const contact = config.supportContact;
      return (
        <div className="rounded-xl border border-[#1D4ED8]/25 bg-blue-50/60 p-3.5 dark:border-blue-900/50 dark:bg-blue-950/20">
          <p className="flex items-center gap-2 text-xs font-bold text-foreground">
            <Smartphone className="h-4 w-4 text-[#1D4ED8]" />
            Pay {priceLabel} with Paytm / UPI
          </p>
          <ol className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-muted-foreground">
            <li>
              <span className="font-semibold text-foreground">1.</span> Pay{" "}
              <span className="font-semibold text-foreground">{priceLabel}</span>
              {config.upiId ? (
                <>
                  {" "}to <span className="font-mono text-foreground">{config.upiId}</span>
                </>
              ) : (
                " using the administrator's Paytm/UPI details"
              )}
              .
            </li>
            <li>
              <span className="font-semibold text-foreground">2.</span> Put{" "}
              <span className="font-semibold text-foreground">{student?.email}</span> in
              the payment note. Your account is matched by this email.
            </li>
            <li>
              <span className="font-semibold text-foreground">3.</span> The administrator
              marks your row <span className="font-semibold text-foreground">Paid</span>{" "}
              in the subscription sheet. This page unlocks within a few minutes, or
              immediately when you check below.
              {config.syncMinutes > 0 && (
                <>
                  {" "}The server also re-checks the sheet{" "}
                  {config.syncMinutes === 60
                    ? "every hour"
                    : `every ${config.syncMinutes} minutes`}{" "}
                  on its own.
                </>
              )}
            </li>
            {contact && (
              <li>
                <span className="font-semibold text-foreground">4.</span> Send the receipt
                to <span className="text-foreground">{contact}</span> if it has not
                appeared.
              </li>
            )}
          </ol>

          <div className="mt-3 space-y-2">
            {config.paymentLink && (
              <a
                href={config.paymentLink}
                target="_blank"
                rel="noreferrer noopener"
                className="w-full h-10 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-[#1E40AF] inline-flex items-center justify-center gap-2 transition-colors"
              >
                Open Paytm payment <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            <button
              type="button"
              onClick={() => void checkManualAccess()}
              disabled={checking}
              className={cn(
                "w-full h-10 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 disabled:cursor-not-allowed",
                config.paymentLink
                  ? "border border-border bg-card hover:bg-muted text-foreground"
                  : "bg-[#1D4ED8] text-white hover:bg-[#1E40AF]"
              )}
            >
              {checking ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Checking the sheet…
                </>
              ) : (
                <>
                  <RefreshCw className="h-3.5 w-3.5" /> I&apos;ve paid — check access
                </>
              )}
            </button>
          </div>
          {checkedAt && (
            <p className="mt-2 text-center text-[10px] text-muted-foreground">
              Checked{" "}
              {new Date(checkedAt).toLocaleTimeString("en-IN", {
                hour: "numeric",
                minute: "2-digit",
              })}
              . This page also refreshes automatically.
            </p>
          )}
        </div>
      );
    }

    if (!config) {
      return (
        <div className={cn(
          "min-h-11 rounded-lg border px-3 py-2.5 text-xs font-medium flex items-center gap-2",
          configError
            ? "border-red-200 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
            : "border-border bg-muted text-muted-foreground"
        )}>
          {configError ?? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Loading payment options…
            </>
          )}
        </div>
      );
    }

    if (!config.configured) {
      return (
        <div className="space-y-2">
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
            Payments are not set up on this server yet. Ask the administrator to
            add Razorpay keys or a subscription sheet before selling access.
          </div>
          <button
            type="button"
            onClick={startStudying}
            className="w-full h-10 rounded-lg border border-border text-xs font-semibold hover:bg-muted transition-colors"
          >
            {paymentRequired ? "Continue anyway" : "Browse the app"}
          </button>
        </div>
      );
    }

    if (config.demo) {
      return (
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => void unlockDemo()}
            disabled={busy}
            className="w-full h-11 rounded-lg bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 transition-colors"
          >
            {busy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Unlocking…
              </>
            ) : (
              <>
                <FlaskConical className="h-4 w-4" /> Demo unlock (no charge)
              </>
            )}
          </button>
          <p className="text-[10px] leading-relaxed text-muted-foreground">
            Development mode: this server has no gateway keys, so the unlock is
            free and marked as a demo purchase. It is refused in production
            unless explicitly allowed.
          </p>
        </div>
      );
    }

    return (
      <button
        type="button"
        onClick={() => void payWithRazorpay()}
        disabled={busy}
        className="w-full h-11 rounded-lg bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 transition-colors"
      >
        {busy ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Opening secure checkout…
          </>
        ) : (
          <>
            <CreditCard className="h-4 w-4" /> Pay {priceLabel} & unlock
          </>
        )}
      </button>
    );
  })();

  return (
    <div className="h-full w-full overflow-y-auto bg-[#F8FAFC] dark:bg-[#0B1120]">
      <div className="min-h-full grid lg:grid-cols-[1.05fr_0.95fr]">
        {/* Promise panel */}
        <section className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-[#0F172A] p-10 xl:p-14 text-white">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#1D4ED8]/35 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-28 -left-20 h-80 w-80 rounded-full bg-cyan-400/15 blur-3xl"
          />

          <div className="relative">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2.5 text-white/90 hover:text-white transition-colors"
            >
              <span className="h-10 w-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center">
                <BookOpen className="h-5 w-5" />
              </span>
              <span className="font-bold tracking-tight text-lg">NEET PG Study Workspace</span>
            </Link>

            <div className="mt-14 max-w-md space-y-4">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white/70">
                <BadgeCheck className="h-3.5 w-3.5" /> Full access
              </p>
              <h1 className="text-3xl xl:text-4xl font-bold leading-tight tracking-tight">
                Everything unlocked.
                <br />
                One payment.
              </h1>
              <p className="text-sm leading-relaxed text-white/60">
                Pay once and every subject, video, 3D model, mock test, viva and
                revision tool opens for your account — on every device you sign
                in to.
              </p>
            </div>
          </div>

          <ul className="relative mt-10 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
            {INCLUDED.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-3">
                <span className="mt-0.5 h-8 w-8 shrink-0 rounded-lg bg-white/10 border border-white/10 flex items-center justify-center">
                  <Icon className="h-4 w-4 text-cyan-200" />
                </span>
                <div>
                  <p className="text-xs font-semibold">{title}</p>
                  <p className="text-[11px] leading-relaxed text-white/45 mt-0.5">{text}</p>
                </div>
              </li>
            ))}
          </ul>

          <p className="relative mt-10 text-[11px] text-white/35">
            Study content is for exam preparation and is not clinical advice.
          </p>
        </section>

        {/* Checkout panel */}
        <section className="flex items-center justify-center px-4 py-10 sm:px-8">
          <div className="w-full max-w-md">
            <div className="lg:hidden mb-7 flex items-center gap-2.5">
              <span className="h-10 w-10 rounded-xl bg-[#1D4ED8] text-white flex items-center justify-center">
                <BookOpen className="h-5 w-5" />
              </span>
              <div>
                <p className="font-bold text-sm text-foreground">NEET PG Study Workspace</p>
                <p className="text-[11px] text-muted-foreground">One payment, full access</p>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card p-5 sm:p-7 shadow-sm">
              {active ? (
                <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/30">
                  <p className="flex items-center gap-2 text-sm font-bold text-emerald-800 dark:text-emerald-300">
                    <BadgeCheck className="h-5 w-5" /> Full access is active
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-emerald-800/80 dark:text-emerald-300/80">
                    {purchased?.plan === "lifetime"
                      ? "Lifetime access to every feature, tied to this account."
                      : "Every feature is open. Welcome back."}
                  </p>
                  {purchased?.purchasedAt && (
                    <dl className="mt-3 grid grid-cols-2 gap-y-1.5 text-[11px]">
                      <dt className="text-emerald-800/60 dark:text-emerald-300/60">Purchased</dt>
                      <dd className="text-right font-medium text-emerald-900 dark:text-emerald-200">
                        {fmtDate(purchased.purchasedAt)}
                      </dd>
                      <dt className="text-emerald-800/60 dark:text-emerald-300/60">Amount</dt>
                      <dd className="text-right font-medium text-emerald-900 dark:text-emerald-200">
                        {purchased.amountInr > 0 ? money(purchased.amountInr) : "Demo access"}
                      </dd>
                      <dt className="text-emerald-800/60 dark:text-emerald-300/60">Receipt</dt>
                      <dd className="text-right font-mono text-[10px] text-emerald-900/80 dark:text-emerald-200/80 truncate">
                        {purchased.reference ?? "—"}
                      </dd>
                    </dl>
                  )}
                </div>
              ) : (
                <div className="mb-5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8]">
                    Lifetime plan
                  </p>
                  <div className="mt-1 flex items-end gap-2">
                    <span className="text-3xl font-bold tracking-tight text-foreground">
                      {priceLabel}
                    </span>
                    <span className="pb-1 text-xs text-muted-foreground">one-time</span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    No subscription, no renewal. Every current and future study
                    feature on this account.
                  </p>
                </div>
              )}

              <ul className="mb-5 space-y-2">
                {INCLUDED.slice(0, 5).map(({ title }) => (
                  <li key={title} className="flex items-center gap-2 text-xs text-foreground">
                    <span className="h-4 w-4 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 flex items-center justify-center shrink-0">
                      <Check className="h-2.5 w-2.5" />
                    </span>
                    {title}
                  </li>
                ))}
                <li className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="h-4 w-4 rounded-full bg-muted text-muted-foreground flex items-center justify-center shrink-0">
                    <Check className="h-2.5 w-2.5" />
                  </span>
                  Progress and revision schedule sync to your account
                </li>
              </ul>

              {error && (
                <p
                  role="alert"
                  className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
                >
                  {error}
                </p>
              )}

              {cta}

              {!active && (
                <>
                  <div className="mt-4 flex items-start gap-2 text-[10px] leading-relaxed text-muted-foreground">
                    <ShieldCheck className="h-3.5 w-3.5 mt-0.5 shrink-0 text-muted-foreground/80" />
                    <span>
                      {config?.manual
                        ? "Manual Paytm/UPI collection. The administrator marks your email Paid in the subscription sheet, and this account unlocks after the server verifies that row."
                        : "Secure checkout by Razorpay. Card details are entered on Razorpay's page and never reach this server. Access is granted only after the payment is verified."}
                    </span>
                  </div>
                  {student && (
                    <p className="mt-3 rounded-lg bg-muted px-3 py-2 text-[10px] leading-relaxed text-muted-foreground">
                      Buying for <span className="font-semibold text-foreground">{student.email}</span>.
                      The plan is tied to this account, so use the same sign-in on
                      another device.
                    </p>
                  )}
                </>
              )}
            </div>

            <p className="mt-5 text-center text-[11px] text-muted-foreground">
              {status === "authenticated" ? (
                <>
                  Wrong account?{" "}
                  <button
                    type="button"
                    onClick={() => void signOut()}
                    className="font-semibold text-[#1D4ED8] hover:underline"
                  >
                    Sign out
                  </button>
                </>
              ) : (
                <>
                  Already paid?{" "}
                  <Link
                    href={`/login?next=${encodeURIComponent("/pricing")}`}
                    className="font-semibold text-[#1D4ED8] hover:underline"
                  >
                    Sign in
                  </Link>
                </>
              )}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
