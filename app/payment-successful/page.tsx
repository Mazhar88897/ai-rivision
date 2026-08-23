"use client";

import Link from "next/link";
import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { getSessionUser, persistAuthSession } from "@/lib/authSession";

function PaymentSuccessfulContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id") ?? "";

  useEffect(() => {
    const user = getSessionUser();
    const accessToken =
      typeof window !== "undefined"
        ? sessionStorage.getItem("accessToken")
        : null;
    const refreshToken =
      typeof window !== "undefined"
        ? sessionStorage.getItem("refreshToken")
        : null;

    const previous =
      user?.subscription && typeof user.subscription === "object"
        ? user.subscription
        : {};

    const activeSubscription = {
      ...previous,
      status: "active",
      isActive: true,
      lastPaymentStatus: "paid",
    };

    persistAuthSession({
      user: user
        ? {
            ...user,
            subscription: activeSubscription,
          }
        : undefined,
      accessToken: accessToken ?? undefined,
      refreshToken: refreshToken ?? undefined,
      subscription: activeSubscription,
    });

    if (sessionId) {
      sessionStorage.setItem("checkoutSessionId", sessionId);
    }
  }, [sessionId]);

  return (
    <div className="min-h-screen bg-[#F2F0E4] font-sans">
      <header className="border-b-2 border-black bg-white">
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
        </div>
      </header>

      <main className="mx-auto flex max-w-lg flex-col items-center px-4 py-16 sm:px-6 sm:py-24">
        <div className="w-full border-2 border-black bg-white p-6 shadow-[8px_8px_0_#000] sm:p-8">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#16A34A]">
            Payment complete
          </p>
          <h1 className="mt-2 text-2xl font-extrabold uppercase tracking-tight text-black sm:text-3xl">
            You&apos;re all set
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-black/70">
            Your subscription is active. Head to the dashboard to start
            practising quizzes, exams, and AI-marked papers.
          </p>

          <Link
            href="/dashboard"
            className="mt-8 inline-flex w-full items-center justify-center border-2 border-black bg-[#1D4ED8] px-6 py-3 text-xs font-bold uppercase tracking-wide text-white shadow-[4px_4px_0_#000] transition hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0_#000]"
          >
            Go to dashboard
          </Link>
        </div>
      </main>
    </div>
  );
}

export default function PaymentSuccessfulPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F2F0E4]">
          <p className="text-sm text-black/65">Loading...</p>
        </div>
      }
    >
      <PaymentSuccessfulContent />
    </Suspense>
  );
}
