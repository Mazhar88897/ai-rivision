"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  clearAuthSession,
  getSessionUser,
  getSubscription,
  hasActiveSubscription,
} from "@/lib/authSession";

type SubscriptionPlan = {
  id: string;
  label: string;
  priceId: string;
  unitAmount: number;
  currency: string;
  interval: string;
  intervalCount: number;
};

const SHARED_FEATURES = [
  "Every subject & tier",
  "Full AI marking",
  "AI assistant & practice exams",
];

function formatMoney(unitAmount: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency.toUpperCase(),
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(unitAmount / 100);
  } catch {
    return `${(unitAmount / 100).toFixed(2)} ${currency.toUpperCase()}`;
  }
}

function intervalSuffix(interval: string, count: number): string {
  if (interval === "month") return count > 1 ? `/${count}mo` : "/mo";
  if (interval === "year") return count > 1 ? `/${count}yr` : "/yr";
  return `/${interval}`;
}

function planFeatures(plan: SubscriptionPlan): string[] {
  if (plan.interval === "year") {
    return ["Best yearly value", ...SHARED_FEATURES];
  }
  return ["Cancel anytime", ...SHARED_FEATURES];
}

function PlanColumn({
  plan,
  bestValue,
  onSelect,
  selecting,
  disabled,
}: {
  plan: SubscriptionPlan;
  bestValue?: boolean;
  onSelect: (plan: SubscriptionPlan) => void;
  selecting: boolean;
  disabled?: boolean;
}) {
  return (
    <div className="relative flex flex-col p-5 sm:p-6">
      {bestValue ? (
        <span className="absolute -top-3 left-5 border-2 border-black bg-[#DC2626] px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-white">
          Best value
        </span>
      ) : null}

      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-black/45">
        {plan.label}
      </p>
      <p className="mt-2 flex items-baseline gap-0.5">
        <span className="text-3xl font-extrabold tracking-tight text-black sm:text-4xl">
          {formatMoney(plan.unitAmount, plan.currency)}
        </span>
        <span className="text-sm font-bold text-black/55">
          {intervalSuffix(plan.interval, plan.intervalCount)}
        </span>
      </p>

      <ul className="mt-4 flex-1 space-y-2">
        {planFeatures(plan).map((feature) => (
          <li
            key={feature}
            className="flex items-start gap-2 text-sm text-black/80"
          >
            <span className="mt-0.5 font-bold text-black" aria-hidden>
              ✓
            </span>
            <span>{feature}</span>
          </li>
        ))}
      </ul>

      <button
        type="button"
        disabled={disabled || selecting}
        onClick={() => onSelect(plan)}
        className="mt-5 inline-flex w-full items-center justify-center border-2 border-black bg-[#1D4ED8] px-4 py-2.5 text-[10px] font-bold uppercase tracking-wide text-white shadow-[4px_4px_0_#000] transition hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0_#000] disabled:cursor-not-allowed disabled:opacity-60 sm:text-xs"
      >
        {selecting ? "Please wait..." : "Subscribe"}
      </button>
    </div>
  );
}

export default function PaymentPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [name, setName] = useState("");
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [plansLoading, setPlansLoading] = useState(true);
  const [plansError, setPlansError] = useState("");
  const [selectedPriceId, setSelectedPriceId] = useState<string | null>(null);
  const [checkoutError, setCheckoutError] = useState("");

  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      router.replace("/auth/login");
      return;
    }

    if (hasActiveSubscription()) {
      router.replace("/dashboard");
      return;
    }

    const user = getSessionUser();
    const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(" ");
    setName(fullName || user?.email || "there");
    setReady(true);

    async function fetchPlans() {
      setPlansLoading(true);
      setPlansError("");
      try {
        const accessToken = sessionStorage.getItem("accessToken");
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/subscriptions/plans`,
          {
            headers: {
              "Content-Type": "application/json",
              ...(accessToken
                ? { Authorization: `Bearer ${accessToken}` }
                : {}),
            },
          }
        );
        const result = await response.json();

        if (!response.ok || !result?.success) {
          throw new Error(
            result?.error || result?.message || "Failed to load plans."
          );
        }

        const list: SubscriptionPlan[] = Array.isArray(result?.data?.plans)
          ? result.data.plans
          : [];

        if (result?.data?.publishableKey) {
          sessionStorage.setItem(
            "stripePublishableKey",
            String(result.data.publishableKey)
          );
        }

        setPlans(list);
      } catch (error) {
        setPlansError(
          error instanceof Error ? error.message : "Unable to load plans."
        );
        setPlans([]);
      } finally {
        setPlansLoading(false);
      }
    }

    fetchPlans();
  }, [router]);

  function handleLogout() {
    clearAuthSession();
    router.push("/auth/login");
  }

  async function handleSelectPlan(plan: SubscriptionPlan) {
    if (selectedPriceId) return;

    setSelectedPriceId(plan.priceId);
    setCheckoutError("");
    sessionStorage.setItem("selectedPriceId", plan.priceId);
    sessionStorage.setItem("selectedPlanId", plan.id);
    sessionStorage.setItem("selectedPlan", JSON.stringify(plan));

    try {
      const accessToken = sessionStorage.getItem("accessToken");
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/subscriptions/checkout-session`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
          },
          body: JSON.stringify({ plan: plan.id }),
        }
      );
      const result = await response.json();

      if (!response.ok || !result?.success) {
        throw new Error(
          result?.error || result?.message || "Failed to start checkout."
        );
      }

      const checkoutUrl = result?.data?.url;
      if (!checkoutUrl || typeof checkoutUrl !== "string") {
        throw new Error("Checkout URL missing from response.");
      }

      if (result?.data?.sessionId) {
        sessionStorage.setItem(
          "checkoutSessionId",
          String(result.data.sessionId)
        );
      }

      window.location.href = checkoutUrl;
    } catch (error) {
      setCheckoutError(
        error instanceof Error ? error.message : "Unable to start checkout."
      );
      setSelectedPriceId(null);
    }
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F2F0E4]">
        <p className="text-sm text-black/65">Loading...</p>
      </div>
    );
  }

  const subscription = getSubscription();
  const status = subscription?.status ?? "inactive";
  const yearlyId = plans.find((p) => p.interval === "year")?.id;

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
              Grademark
            </span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center justify-center border-2 border-black bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-black shadow-[3px_3px_0_#000] transition hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[1px_1px_0_#000] sm:px-4 sm:text-xs"
          >
            Log out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#DC2626] sm:text-xs">
          Subscription required
        </p>
        <h1 className="mt-2 text-2xl font-extrabold uppercase tracking-tight text-black sm:text-3xl">
          Choose a plan to continue, {name.split(" ")[0]}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-black/70">
          Your subscription is{" "}
          <span className="font-semibold text-black">{status}</span>. Unlock All
          Access to practise quizzes, get AI marking, and use the assistant.
        </p>

        <div className="mt-8 overflow-hidden border-[3px] border-black bg-white shadow-[6px_6px_0_#000]">
          <div className="border-b-[3px] border-black bg-[#FACC15] px-5 py-5 sm:px-6">
            <h2 className="text-xl font-extrabold uppercase tracking-tight text-black sm:text-2xl">
              All access
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-black/80">
              Every subject, every tier, GCSE &amp; A Level. Quizzes, AI marking,
              AI assistant and practice exams.
            </p>
          </div>

          {plansLoading ? (
            <p className="p-6 text-sm text-black/65">Loading plans...</p>
          ) : plansError ? (
            <p className="p-6 text-sm font-semibold text-[#DC2626]">{plansError}</p>
          ) : plans.length === 0 ? (
            <p className="p-6 text-sm text-black/65">No plans available right now.</p>
          ) : (
            <>
              {checkoutError ? (
                <p className="border-b-[3px] border-black px-5 py-3 text-sm font-semibold text-[#DC2626]">
                  {checkoutError}
                </p>
              ) : null}
              <div className="grid md:grid-cols-2 md:divide-x-[3px] md:divide-black">
                {plans.map((plan, index) => (
                  <div
                    key={plan.id}
                    className={
                      index > 0
                        ? "border-t-[3px] border-black md:border-t-0"
                        : undefined
                    }
                  >
                    <PlanColumn
                      plan={plan}
                      bestValue={plan.id === yearlyId || plan.interval === "year"}
                      onSelect={handleSelectPlan}
                      selecting={selectedPriceId === plan.priceId}
                      disabled={Boolean(selectedPriceId)}
                    />
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
