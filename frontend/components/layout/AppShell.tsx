"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { BookOpen } from "lucide-react";
import MobileNav from "@/components/layout/MobileNav";
import { useAuth } from "@/lib/auth";

function Splash({ label }: { label: string }) {
  return (
    <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-3 bg-[#F8FAFC] dark:bg-[#0B1120]">
      <div className="h-11 w-11 rounded-2xl bg-[#1D4ED8] text-white flex items-center justify-center shadow-sm">
        <BookOpen className="h-5 w-5" />
      </div>
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
    </div>
  );
}

/**
 * App chrome plus two soft gates:
 *   • a visitor who has not chosen guest mode is sent to /login
 *   • when the server sells access, a signed-in account without the plan is
 *     sent to /pricing. Guests cannot buy, so they are sent there too and
 *     asked to sign in.
 * /login and /pricing are always open. The API routes are untouched — this
 * only governs rendered pages.
 */
export default function AppShell({ children }: { children: React.ReactNode }) {
  const { status, student, paymentRequired } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const isLogin = pathname === "/login";
  const isPricing = pathname === "/pricing";
  const isPublic = isLogin || isPricing;
  const paid = student?.access.active === true;
  const needsPlan =
    paymentRequired &&
    (status === "guest" || (status === "authenticated" && !paid));

  useEffect(() => {
    if (status === "signedOut" && !isPublic) {
      const next = pathname && pathname !== "/" ? pathname : "/dashboard";
      router.replace(`/login?next=${encodeURIComponent(next)}`);
    }
  }, [status, isPublic, pathname, router]);

  useEffect(() => {
    if (!needsPlan || isPublic || pathname === null) return;
    const next = pathname !== "/" ? pathname : "/dashboard";
    router.replace(`/pricing?next=${encodeURIComponent(next)}`);
  }, [needsPlan, isPublic, pathname, router]);

  if (isLogin || isPricing) {
    return <div className="flex-1 min-h-0 overflow-hidden">{children}</div>;
  }

  // While the session is being restored we keep rendering the page: the server
  // already sent its HTML and a splash here would replace it with an empty shell
  // in the first paint (and in no-JS/smoke-test HTML).
  if (status === "signedOut") {
    return <Splash label="Taking you to sign in…" />;
  }

  if (needsPlan) {
    return <Splash label="Taking you to the plan…" />;
  }

  return (
    <>
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {children}
      </div>
      <MobileNav />
    </>
  );
}
