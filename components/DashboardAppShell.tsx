"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import {
  clearAuthSession,
  getSessionUser,
  getSubscription,
  hasActiveSubscription,
} from "@/lib/authSession";

const navBtn =
  "inline-flex items-center justify-center border-2 border-black bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-black shadow-[3px_3px_0_#000] transition hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[1px_1px_0_#000] sm:px-4 sm:text-xs";

function formatPlanLabel(plan: unknown): string {
  if (typeof plan !== "string" || !plan.trim()) return "Monthly";
  const lower = plan.toLowerCase();
  if (lower.includes("year") || lower.includes("annual")) return "Yearly";
  if (lower.includes("month")) return "Monthly";
  return plan.charAt(0).toUpperCase() + plan.slice(1);
}

export default function DashboardAppShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const menuRef = useRef<HTMLDivElement>(null);
  const isStudyRoute =
    pathname?.startsWith("/dashboard/study") ||
    pathname?.startsWith("/dashboard/exam");

  const [initials, setInitials] = useState("DS");
  const [displayName, setDisplayName] = useState("Student");
  const [email, setEmail] = useState("");
  const [subscriptionLabel, setSubscriptionLabel] = useState("Active · Monthly");
  const [menuOpen, setMenuOpen] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      router.replace("/auth/login");
      return;
    }
    if (!hasActiveSubscription()) {
      router.replace("/payment");
      return;
    }

    const user = getSessionUser();
    const subscription = getSubscription();

    if (user) {
      const first = user.firstName?.trim() ?? "";
      const last = user.lastName?.trim() ?? "";
      const name = [first, last].filter(Boolean).join(" ");
      if (name) setDisplayName(name);

      const firstInitial = first.charAt(0);
      const lastInitial = last.charAt(0);
      if (firstInitial || lastInitial) {
        setInitials(`${firstInitial}${lastInitial}`.toUpperCase());
      }

      if (user.email) setEmail(user.email);
    }

    const status =
      subscription?.status === "active" || subscription?.isActive
        ? "Active"
        : "Inactive";
    const plan = formatPlanLabel(subscription?.plan ?? user?.plan);
    setSubscriptionLabel(`${status} · ${plan}`);

    setReady(true);
  }, [router, pathname]);

  useEffect(() => {
    if (!menuOpen) return;

    function handlePointerDown(event: MouseEvent) {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [menuOpen]);

  function handleLogout() {
    clearAuthSession();
    router.push("/auth/login");
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F2F0E4] font-sans">
        <p className="text-sm text-black/65">Loading...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F2F0E4] font-sans">
      <header className="shrink-0 border-b-2 border-black bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <span
              className="inline-block h-3 w-3 shrink-0 bg-[#DC2626]"
              style={{ transform: "rotate(12deg)" }}
              aria-hidden
            />
            <span className="text-sm font-extrabold uppercase tracking-wide text-black">
              Examology
            </span>
          </Link>

          <nav className="relative flex flex-wrap items-center justify-end gap-2">
            <Link href="/dashboard" className={navBtn}>
              Dashboard
            </Link>

            <div className="relative" ref={menuRef}>
              <button
                type="button"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                onClick={() => setMenuOpen((open) => !open)}
                className="inline-flex h-9 w-9 items-center justify-center border-2 border-black bg-[#1D4ED8] text-xs font-extrabold uppercase tracking-wide text-white shadow-[3px_3px_0_#000] transition hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[1px_1px_0_#000]"
              >
                {initials}
              </button>

              {menuOpen ? (
                <div
                  role="menu"
                  className="absolute right-0 z-50 mt-2 w-64 border-2 border-black bg-white shadow-[6px_6px_0_#000]"
                >
                  <div className="border-b-2 border-black px-4 py-3">
                    <p className="text-sm font-extrabold text-black">
                      {displayName}
                    </p>
                    {email ? (
                      <p className="mt-0.5 truncate text-xs text-black/55">
                        {email}
                      </p>
                    ) : null}
                  </div>

                  <div className="border-b-2 border-black px-4 py-3">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-black/45">
                      Subscription
                    </p>
                    <p className="mt-1 text-sm font-bold text-[#1D4ED8]">
                      {subscriptionLabel}
                    </p>
                  </div>

                  <Link
                    href="/dashboard/subscription"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="block border-b-2 border-black px-4 py-3 text-sm font-bold text-black transition hover:bg-[#F2F0E4]"
                  >
                    Subscription
                  </Link>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="block w-full px-4 py-3 text-left text-sm font-bold text-black transition hover:bg-[#F2F0E4]"
                  >
                    Log out
                  </button>
                </div>
              ) : null}
            </div>
          </nav>
        </div>
      </header>

      <main
        className={
          isStudyRoute
            ? "flex min-h-0 flex-1 flex-col"
            : "mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10"
        }
      >
        {children}
      </main>
    </div>
  );
}
