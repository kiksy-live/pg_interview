"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Brain,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

type Mode = "signin" | "signup";

const FEATURES = [
  {
    icon: Brain,
    title: "Pick up where you stopped",
    text: "Every topic you open is remembered, with your quiz scores and mock-test history.",
  },
  {
    icon: Sparkles,
    title: "One account, every device",
    text: "Sign in on a phone or laptop and your study list follows you.",
  },
  {
    icon: ShieldCheck,
    title: "Private by default",
    text: "Passwords are hashed. Your learning record is only returned to your own session.",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const { status, paymentRequired, signIn, signUp, continueAsGuest } = useAuth();

  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [next, setNext] = useState("/dashboard");

  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get("next");
    if (raw && raw.startsWith("/") && !raw.startsWith("//")) setNext(raw);
  }, []);

  useEffect(() => {
    if (status === "authenticated") router.replace(next);
  }, [status, next, router]);

  const switchMode = (nextMode: Mode) => {
    setMode(nextMode);
    setError(null);
    setPassword("");
    setConfirm("");
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (mode === "signup" && name.trim().length < 2) {
      setError("Enter your name (at least 2 characters).");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (mode === "signup" && password !== confirm) {
      setError("The two passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const result =
        mode === "signup"
          ? await signUp(name.trim(), email.trim(), password)
          : await signIn(email.trim(), password);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.replace(next);
    } finally {
      setSubmitting(false);
    }
  };

  const enterAsGuest = () => {
    continueAsGuest();
    router.push(next);
  };

  return (
    <div className="h-full w-full overflow-y-auto bg-[#F8FAFC] dark:bg-[#0B1120]">
      <div className="min-h-full grid lg:grid-cols-[1.05fr_0.95fr]">
        {/* Brand / promise panel */}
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
              href="/login"
              className="inline-flex items-center gap-2.5 text-white/90 hover:text-white transition-colors"
            >
              <span className="h-10 w-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center">
                <BookOpen className="h-5 w-5" />
              </span>
              <span className="font-bold tracking-tight text-lg">NEET PG Study Workspace</span>
            </Link>

            <div className="mt-16 max-w-md space-y-4">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white/70">
                <Sparkles className="h-3.5 w-3.5" /> Student sign in
              </p>
              <h1 className="text-3xl xl:text-4xl font-bold leading-tight tracking-tight">
                Your preparation,
                <br />
                remembered.
              </h1>
              <p className="text-sm leading-relaxed text-white/60">
                Keep a continuous record of what you have learned, what you
                scored, and what deserves another look before exam day.
              </p>
            </div>
          </div>

          <ul className="relative mt-12 space-y-5">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-3.5">
                <span className="mt-0.5 h-9 w-9 shrink-0 rounded-lg bg-white/10 border border-white/10 flex items-center justify-center">
                  <Icon className="h-4 w-4 text-cyan-200" />
                </span>
                <div>
                  <p className="text-sm font-semibold">{title}</p>
                  <p className="text-xs leading-relaxed text-white/50 mt-0.5">{text}</p>
                </div>
              </li>
            ))}
          </ul>

          <p className="relative mt-10 text-[11px] text-white/35">
            Study content is for exam preparation and is not clinical advice.
          </p>
        </section>

        {/* Form panel */}
        <section className="flex items-center justify-center px-4 py-10 sm:px-8">
          <div className="w-full max-w-md">
            <div className="lg:hidden mb-8 flex items-center gap-2.5">
              <span className="h-10 w-10 rounded-xl bg-[#1D4ED8] text-white flex items-center justify-center">
                <BookOpen className="h-5 w-5" />
              </span>
              <div>
                <p className="font-bold text-sm text-foreground">NEET PG Study Workspace</p>
                <p className="text-[11px] text-muted-foreground">Sign in to keep your progress</p>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card p-5 sm:p-7 shadow-sm">
              <div className="mb-6">
                <h2 className="text-xl font-bold text-foreground">
                  {mode === "signin" ? "Welcome back" : "Create your account"}
                </h2>
                <p className="text-xs text-muted-foreground mt-1">
                  {mode === "signin"
                    ? "Sign in to restore your topics, scores and revision schedule."
                    : "One account keeps every device in step."}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1 mb-5">
                <button
                  type="button"
                  onClick={() => switchMode("signin")}
                  className={cn(
                    "h-8 rounded-md text-xs font-semibold transition-colors",
                    mode === "signin"
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => switchMode("signup")}
                  className={cn(
                    "h-8 rounded-md text-xs font-semibold transition-colors",
                    mode === "signup"
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Create account
                </button>
              </div>

              <form onSubmit={submit} className="space-y-4">
                {mode === "signup" && (
                  <label className="block">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Full name
                    </span>
                    <span className="mt-1.5 flex items-center gap-2 rounded-lg border border-border bg-background px-3 h-11 focus-within:border-[#1D4ED8] focus-within:ring-2 focus-within:ring-[#1D4ED8]/15 transition-colors">
                      <UserRound className="h-4 w-4 text-muted-foreground/70 shrink-0" />
                      <input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        autoComplete="name"
                        placeholder="Dr. Asha Rao"
                        className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground/50"
                      />
                    </span>
                  </label>
                )}

                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Email
                  </span>
                  <span className="mt-1.5 flex items-center gap-2 rounded-lg border border-border bg-background px-3 h-11 focus-within:border-[#1D4ED8] focus-within:ring-2 focus-within:ring-[#1D4ED8]/15 transition-colors">
                    <Mail className="h-4 w-4 text-muted-foreground/70 shrink-0" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="email"
                      placeholder="you@example.com"
                      required
                      className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground/50"
                    />
                  </span>
                </label>

                <label className="block">
                  <span className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Password
                    {mode === "signup" && (
                      <span className="normal-case font-normal tracking-normal text-[10px] text-muted-foreground/70">
                        At least 8 characters
                      </span>
                    )}
                  </span>
                  <span className="mt-1.5 flex items-center gap-2 rounded-lg border border-border bg-background px-3 h-11 focus-within:border-[#1D4ED8] focus-within:ring-2 focus-within:ring-[#1D4ED8]/15 transition-colors">
                    <Lock className="h-4 w-4 text-muted-foreground/70 shrink-0" />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete={mode === "signin" ? "current-password" : "new-password"}
                      placeholder="••••••••"
                      required
                      minLength={8}
                      className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground/50"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      className="text-muted-foreground/70 hover:text-foreground transition-colors"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </span>
                </label>

                {mode === "signup" && (
                  <label className="block">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Confirm password
                    </span>
                    <span className="mt-1.5 flex items-center gap-2 rounded-lg border border-border bg-background px-3 h-11 focus-within:border-[#1D4ED8] focus-within:ring-2 focus-within:ring-[#1D4ED8]/15 transition-colors">
                      <Lock className="h-4 w-4 text-muted-foreground/70 shrink-0" />
                      <input
                        type={showPassword ? "text" : "password"}
                        value={confirm}
                        onChange={(e) => setConfirm(e.target.value)}
                        autoComplete="new-password"
                        placeholder="Repeat your password"
                        required
                        minLength={8}
                        className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground/50"
                      />
                    </span>
                  </label>
                )}

                {error && (
                  <p
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting || status === "loading"}
                  className="w-full h-11 rounded-lg bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 transition-colors"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {mode === "signin" ? "Signing in…" : "Creating account…"}
                    </>
                  ) : (
                    <>
                      {mode === "signin" ? "Sign in" : "Create account"}
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>

              <div className="my-5 flex items-center gap-3">
                <span className="h-px flex-1 bg-border" />
                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60">
                  or
                </span>
                <span className="h-px flex-1 bg-border" />
              </div>

              {paymentRequired ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-[11px] leading-relaxed text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
                  This workspace requires the one-time plan. Sign in or create an
                  account, then unlock full access on the plan page.
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={enterAsGuest}
                    className="w-full h-10 rounded-lg border border-border text-xs font-semibold text-foreground hover:bg-muted transition-colors inline-flex items-center justify-center gap-2"
                  >
                    Continue as guest
                    <CheckCircle2 className="h-3.5 w-3.5 text-muted-foreground" />
                  </button>
                  <p className="mt-2 text-center text-[10px] leading-relaxed text-muted-foreground/70">
                    Guest progress stays on this device. Create an account to sync it
                    later.
                  </p>
                </>
              )}
            </div>

            <p className="mt-5 text-center text-[11px] text-muted-foreground">
              Back to{" "}
              <Link href="/dashboard" className="font-semibold text-[#1D4ED8] hover:underline">
                the dashboard
              </Link>
              {" "}· Content is not clinically reviewed.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
