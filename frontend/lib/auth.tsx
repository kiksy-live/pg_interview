"use client";
// ============================================================
// Student session context
//
// The token and public profile are cached in localStorage so a refresh keeps
// the student signed in and the app still opens offline. Progress is merged
// from three copies on sign-in: the account on the server, this browser's copy
// for that account, and any guest progress accumulated before the first login.
// ============================================================

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import {
  GUEST_LEARNER,
  hasProgressData,
  loadProgress,
  mergeProgress,
  saveProgress,
  setActiveLearner,
  setProgressSyncHandler,
  type LearningProgress,
} from "@/lib/learning-progress";

export interface StudentAccess {
  active: boolean;
  plan: string | null;
  purchasedAt: number | null;
  amountInr: number;
  currency: string;
  provider: string | null;
  reference: string | null;
}

export interface Student {
  id: string;
  name: string;
  email: string;
  createdAt: number;
  access: StudentAccess;
}

const NO_ACCESS: StudentAccess = {
  active: false,
  plan: null,
  purchasedAt: null,
  amountInr: 0,
  currency: "INR",
  provider: null,
  reference: null,
};

function normalizeAccess(raw: unknown): StudentAccess {
  if (typeof raw !== "object" || raw === null) return NO_ACCESS;
  const row = raw as Partial<StudentAccess>;
  return {
    active: row.active === true,
    plan: typeof row.plan === "string" ? row.plan : null,
    purchasedAt:
      typeof row.purchasedAt === "number" && Number.isFinite(row.purchasedAt)
        ? row.purchasedAt
        : null,
    amountInr:
      typeof row.amountInr === "number" && Number.isFinite(row.amountInr)
        ? row.amountInr
        : 0,
    currency: typeof row.currency === "string" ? row.currency : "INR",
    provider: typeof row.provider === "string" ? row.provider : null,
    reference: typeof row.reference === "string" ? row.reference : null,
  };
}

export type AuthStatus = "loading" | "authenticated" | "guest" | "signedOut";

interface AuthContextValue {
  student: Student | null;
  status: AuthStatus;
  /** True when this server requires a paid plan for the app. */
  paymentRequired: boolean;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (name: string, email: string, password: string) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  continueAsGuest: () => void;
  /** Fetch the current profile (used after a payment unlocks the account). */
  refreshStudent: () => Promise<Student | null>;
  /** fetch() with the session bearer token attached. */
  authorizedFetch: (path: string, init?: RequestInit) => Promise<Response>;
}

export type AuthResult = { ok: true } | { ok: false; error: string };

const TOKEN_KEY = "pg-student-token";
const STUDENT_KEY = "pg-student-profile";
const GUEST_KEY = "pg-guest-mode";

type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string };

async function apiCall<T>(
  path: string,
  init: RequestInit = {}
): Promise<ApiResult<T>> {
  try {
    const headers = new Headers(init.headers);
    if (init.body && !headers.has("content-type")) {
      headers.set("content-type", "application/json");
    }
    const res = await fetch(path, { ...init, headers });
    let body: unknown = null;
    try {
      body = await res.json();
    } catch {
      // Some errors have no JSON body; the status still tells the story.
    }
    if (!res.ok) {
      const message =
        typeof body === "object" &&
        body !== null &&
        typeof (body as { error?: unknown }).error === "string"
          ? (body as { error: string }).error
          : `Request failed (${res.status})`;
      return { ok: false, status: res.status, error: message };
    }
    return { ok: true, data: body as T };
  } catch {
    return {
      ok: false,
      status: 0,
      error: "Cannot reach the study server. Check your connection and try again.",
    };
  }
}

function readCachedStudent(): Student | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STUDENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Student>;
    if (
      typeof parsed.id !== "string" ||
      typeof parsed.name !== "string" ||
      typeof parsed.email !== "string"
    ) {
      return null;
    }
    return {
      id: parsed.id,
      name: parsed.name,
      email: parsed.email,
      createdAt: typeof parsed.createdAt === "number" ? parsed.createdAt : 0,
      access: normalizeAccess(parsed.access),
    };
  } catch {
    return null;
  }
}

function storeSession(token: string, student: Student): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(TOKEN_KEY, token);
    window.localStorage.setItem(STUDENT_KEY, JSON.stringify(student));
    window.localStorage.removeItem(GUEST_KEY);
  } catch {
    // Private mode with storage blocked: the in-memory session still works.
  }
}

function clearSession(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(STUDENT_KEY);
  } catch {
    // Nothing else to do.
  }
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [student, setStudent] = useState<Student | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [paymentRequired, setPaymentRequired] = useState(false);
  const tokenRef = useRef<string | null>(null);
  const initializedRef = useRef(false);

  const authorizedFetch = useCallback(
    async (path: string, init: RequestInit = {}): Promise<Response> => {
      const headers = new Headers(init.headers);
      if (tokenRef.current) {
        headers.set("authorization", `Bearer ${tokenRef.current}`);
      }
      return fetch(path, { ...init, headers });
    },
    []
  );

  const expireSession = useCallback(() => {
    clearSession();
    tokenRef.current = null;
    setProgressSyncHandler(null);
    setActiveLearner(null);
    setStudent(null);
    setStatus("signedOut");
  }, []);

  const refreshStudent = useCallback(async (): Promise<Student | null> => {
    const token = tokenRef.current;
    if (!token) return null;
    const res = await apiCall<{ student: Student }>("/api/auth/me", {
      headers: { authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      if (res.status === 401) expireSession();
      return null;
    }
    const fresh = res.data.student;
    setStudent(fresh);
    storeSession(token, fresh);
    setActiveLearner(fresh.id);
    return fresh;
  }, [expireSession]);

  const installSyncHandler = useCallback(
    (token: string) => {
      tokenRef.current = token;
      setProgressSyncHandler(async (progress: LearningProgress) => {
        const res = await fetch("/api/me/progress", {
          method: "PUT",
          headers: {
            authorization: `Bearer ${tokenRef.current ?? token}`,
            "content-type": "application/json",
          },
          body: JSON.stringify({ progress }),
        });
        if (res.status === 401) expireSession();
      });
    },
    [expireSession]
  );

  /** Merge server + this account + guest, then push the result. */
  const restoreProgress = useCallback(
    async (token: string, nextStudent: Student) => {
      setActiveLearner(nextStudent.id);
      const localAccount = loadProgress(nextStudent.id);
      const guest = loadProgress(GUEST_LEARNER);

      let remote: unknown = null;
      const res = await apiCall<{ progress: unknown }>("/api/me/progress", {
        headers: { authorization: `Bearer ${token}` },
      });
      if (!res.ok && res.status === 401) {
        expireSession();
        return;
      }
      if (res.ok) remote = res.data.progress;

      let merged = mergeProgress(remote, localAccount);

      // Union the guest's device-local study record in as well. The merge is
      // idempotent and keeps the guest copy intact for a later sign-out, so a
      // student who studies as guest between sessions does not lose those topics.
      if (hasProgressData(guest)) {
        merged = mergeProgress(merged, guest);
      }

      saveProgress(merged, { sync: false, learner: nextStudent.id });
      installSyncHandler(token);

      // Best effort: if the network is down now, the next edit retries.
      try {
        const pushed = await fetch("/api/me/progress", {
          method: "PUT",
          headers: {
            authorization: `Bearer ${token}`,
            "content-type": "application/json",
          },
          body: JSON.stringify({ progress: merged }),
        });
        if (pushed.status === 401) expireSession();
      } catch {
        // Offline: local progress stays authoritative until the next sync.
      }
    },
    [expireSession, installSyncHandler]
  );

  const establishSession = useCallback(
    async (token: string, nextStudent: Student) => {
      storeSession(token, nextStudent);
      tokenRef.current = token;
      setActiveLearner(nextStudent.id);
      setStudent(nextStudent);
      setStatus("authenticated");
      await restoreProgress(token, nextStudent);
    },
    [restoreProgress]
  );

  // Restore a session on page load. A 401 signs the student out; a network
  // failure keeps the cached profile usable offline.
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    // Whether this deployment sells access. A failed lookup leaves the app
    // free rather than locking a student out behind a broken config call.
    void apiCall<{ required?: unknown }>("/api/payments/config").then((res) => {
      if (res.ok) setPaymentRequired(res.data.required === true);
    });

    let token: string | null = null;
    let guestFlag = false;
    try {
      token = window.localStorage.getItem(TOKEN_KEY);
      guestFlag = window.localStorage.getItem(GUEST_KEY) === "true";
    } catch {
      // Storage blocked: start signed out.
    }

    if (!token) {
      setStatus(guestFlag ? "guest" : "signedOut");
      return;
    }

    const cached = readCachedStudent();
    tokenRef.current = token;
    if (cached) {
      setActiveLearner(cached.id);
      setStudent(cached);
      setStatus("authenticated");
      installSyncHandler(token);
    }

    void (async () => {
      const res = await apiCall<{ student: Student }>("/api/auth/me", {
        headers: { authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setStatus("authenticated");
        setStudent(res.data.student);
        await restoreProgress(token!, res.data.student);
        return;
      }
      if (res.status === 401) {
        clearSession();
        tokenRef.current = null;
        setProgressSyncHandler(null);
        setActiveLearner(null);
        setStudent(null);
        setStatus(guestFlag ? "guest" : "signedOut");
      }
      // status 0: keep the cached session, already installed above.
    })();
  }, [installSyncHandler, restoreProgress]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      const res = await apiCall<{ token: string; student: Student }>(
        "/api/auth/login",
        { method: "POST", body: JSON.stringify({ email, password }) }
      );
      if (!res.ok) return { ok: false, error: res.error };
      await establishSession(res.data.token, res.data.student);
      return { ok: true };
    },
    [establishSession]
  );

  const signUp = useCallback(
    async (
      name: string,
      email: string,
      password: string
    ): Promise<AuthResult> => {
      const res = await apiCall<{ token: string; student: Student }>(
        "/api/auth/register",
        { method: "POST", body: JSON.stringify({ name, email, password }) }
      );
      if (!res.ok) return { ok: false, error: res.error };
      await establishSession(res.data.token, res.data.student);
      return { ok: true };
    },
    [establishSession]
  );

  const signOut = useCallback(async () => {
    const token = tokenRef.current;
    setProgressSyncHandler(null);
    if (token) {
      try {
        await fetch("/api/auth/logout", {
          method: "POST",
          headers: { authorization: `Bearer ${token}` },
        });
      } catch {
        // The local session is cleared either way.
      }
    }
    expireSession();
    router.push("/login");
  }, [expireSession, router]);

  const continueAsGuest = useCallback(() => {
    try {
      window.localStorage.setItem(GUEST_KEY, "true");
    } catch {
      // The in-memory guest state still works for this tab.
    }
    setProgressSyncHandler(null);
    setActiveLearner(null);
    setStudent(null);
    setStatus("guest");
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      student,
      status,
      paymentRequired,
      signIn,
      signUp,
      signOut,
      continueAsGuest,
      refreshStudent,
      authorizedFetch,
    }),
    [
      student,
      status,
      paymentRequired,
      signIn,
      signUp,
      signOut,
      continueAsGuest,
      refreshStudent,
      authorizedFetch,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return value;
}
