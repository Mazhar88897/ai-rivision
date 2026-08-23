"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  getAccessToken,
  getRefreshToken,
  getSessionUser,
  getSubscription,
  persistAuthSession,
  type SessionUser,
  type SubscriptionInfo,
} from "@/lib/authSession";

function extractSubscription(result: unknown): SubscriptionInfo | null {
  if (!result || typeof result !== "object") return null;
  const root = result as Record<string, unknown>;
  const data =
    root.data && typeof root.data === "object"
      ? (root.data as Record<string, unknown>)
      : root;

  if (data.subscription && typeof data.subscription === "object") {
    return data.subscription as SubscriptionInfo;
  }

  if (data.user && typeof data.user === "object") {
    const user = data.user as SessionUser;
    if (user.subscription && typeof user.subscription === "object") {
      return user.subscription;
    }
  }

  if (
    typeof data.status === "string" ||
    typeof data.isActive === "boolean" ||
    data.plan != null
  ) {
    return data as SubscriptionInfo;
  }

  return null;
}

function formatPlan(plan: unknown): string {
  if (typeof plan !== "string" || !plan.trim()) return "—";
  const lower = plan.toLowerCase();
  if (lower.includes("year") || lower.includes("annual")) return "Yearly";
  if (lower.includes("month")) return "Monthly";
  return plan.charAt(0).toUpperCase() + plan.slice(1);
}

function formatDate(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function yesNo(value: boolean | undefined): string {
  return value ? "Yes" : "No";
}

type DetailCell = {
  label: string;
  value: string;
};

function DetailGrid({ cells }: { cells: DetailCell[] }) {
  return (
    <div className="grid divide-y-2 divide-black sm:grid-cols-2 sm:divide-y-0">
      {cells.map((cell, index) => {
        const isRight = index % 2 === 1;
        const row = Math.floor(index / 2);
        const lastRow = Math.floor((cells.length - 1) / 2);
        return (
          <div
            key={cell.label}
            className={[
              "px-5 py-4 sm:px-6",
              isRight ? "sm:border-l-2 sm:border-black" : "",
              row < lastRow ? "sm:border-b-2 sm:border-black" : "",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-black/45">
              {cell.label}
            </p>
            <p className="mt-1 text-sm font-extrabold text-black">{cell.value}</p>
          </div>
        );
      })}
    </div>
  );
}

const btn =
  "inline-flex items-center justify-center border-2 border-black px-4 py-2.5 text-xs font-bold uppercase tracking-wide shadow-[3px_3px_0_#000] transition hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[1px_1px_0_#000] disabled:cursor-not-allowed disabled:opacity-50";

export default function SubscriptionPage() {
  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function fetchSubscription() {
    setError("");

    const accessToken = getAccessToken();
    if (!accessToken) {
      setError("You are not signed in.");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/subscriptions`,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );
      const result = await response.json();

      if (!response.ok || result?.success === false) {
        throw new Error(
          result?.error || result?.message || "Unable to load subscription."
        );
      }

      const nextSubscription =
        extractSubscription(result) ?? getSubscription() ?? null;

      if (!nextSubscription) {
        throw new Error("Subscription details were not returned.");
      }

      const user = getSessionUser();
      persistAuthSession({
        user: user ? { ...user, subscription: nextSubscription } : undefined,
        accessToken,
        refreshToken: getRefreshToken() ?? undefined,
        subscription: nextSubscription,
      });

      setSubscription(nextSubscription);
    } catch (err) {
      const cached = getSubscription();
      if (cached) {
        setSubscription(cached);
      }
      setError(
        err instanceof Error ? err.message : "Unable to load subscription."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void fetchSubscription();
  }, []);

  async function confirmCancel() {
    if (cancelling) return;

    setCancelling(true);
    setError("");
    setMessage("");

    try {
      const accessToken = getAccessToken();
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/subscriptions/cancel`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
          },
        }
      );
      const result = await response.json();

      if (!response.ok || result?.success === false) {
        throw new Error(
          result?.message || "Unable to cancel subscription right now."
        );
      }

      setShowCancelModal(false);
      setMessage(
        result?.data?.message ||
          "Subscription will cancel at the end of the current billing period."
      );
      await fetchSubscription();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to cancel subscription."
      );
    } finally {
      setCancelling(false);
    }
  }

  const isActive =
    subscription?.isActive === true || subscription?.status === "active";
  const statusLabel = isActive ? "Active" : (subscription?.status ?? "Inactive");
  const alreadyCancelling = Boolean(subscription?.cancelAtPeriodEnd);

  const cells: DetailCell[] = [
    { label: "Plan", value: formatPlan(subscription?.plan) },
    { label: "Active", value: yesNo(isActive) },
    {
      label: "Period start",
      value: formatDate(subscription?.currentPeriodStart),
    },
    {
      label: "Period end",
      value: formatDate(subscription?.currentPeriodEnd),
    },
    {
      label: "Cancel at period end",
      value: yesNo(Boolean(subscription?.cancelAtPeriodEnd)),
    },
    {
      label: "Cancels at",
      value: formatDate(subscription?.cancelsAt),
    },
  ];

  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#1D4ED8] sm:text-xs">
        Account
      </p>
      <h1 className="mt-2 text-2xl font-extrabold uppercase tracking-tight text-black sm:text-3xl">
        Subscription
      </h1>
      <p className="mt-2 text-sm text-black/70">
        Your current Examology All Access plan details.
      </p>

      <div className="mt-8 overflow-hidden border-2 border-black bg-white shadow-[6px_6px_0_#000]">
        <div className="border-b-2 border-black bg-[#1D4ED8] px-5 py-5 sm:px-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/80">
            Status
          </p>
          <p className="mt-1 text-2xl font-extrabold uppercase tracking-tight text-white sm:text-3xl">
            {loading ? "Loading..." : statusLabel}
          </p>
        </div>
        {loading ? (
          <p className="px-5 py-6 text-sm text-black/65 sm:px-6">
            Fetching your latest subscription details...
          </p>
        ) : (
          <DetailGrid cells={cells} />
        )}
      </div>

      {message ? (
        <p className="mt-4 text-sm font-semibold text-[#16A34A]">{message}</p>
      ) : null}
      {error ? (
        <p className="mt-4 text-sm font-semibold text-[#DC2626]">{error}</p>
      ) : null}

      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => {
            setError("");
            setShowCancelModal(true);
          }}
          disabled={cancelling || !isActive || alreadyCancelling}
          className="inline-flex items-center justify-center border-2 border-black bg-[#DC2626] px-5 py-3 text-xs font-bold uppercase tracking-wide text-white shadow-[4px_4px_0_#000] transition hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0_#000] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {alreadyCancelling
            ? "Cancellation scheduled"
            : "Cancel subscription"}
        </button>
        <Link
          href="/dashboard"
          className="inline-flex items-center justify-center border-2 border-black bg-white px-5 py-3 text-xs font-bold uppercase tracking-wide text-black shadow-[4px_4px_0_#000] transition hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0_#000]"
        >
          Back to dashboard
        </Link>
      </div>

      {showCancelModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => {
            if (!cancelling) setShowCancelModal(false);
          }}
        >
          <div
            className="w-full max-w-md border-2 border-black bg-white p-5 shadow-[8px_8px_0_#000] sm:p-6"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-subscription-title"
          >
            <h3
              id="cancel-subscription-title"
              className="text-lg font-extrabold uppercase text-black"
            >
              Cancel subscription?
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-black/75">
              Your plan stays active until the end of the current billing
              period. After that, All Access will stop renewing.
            </p>
            {error ? (
              <p className="mt-3 text-sm font-semibold text-[#DC2626]">{error}</p>
            ) : null}
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                disabled={cancelling}
                onClick={() => setShowCancelModal(false)}
                className={`${btn} bg-white text-black`}
              >
                Keep plan
              </button>
              <button
                type="button"
                disabled={cancelling}
                onClick={() => void confirmCancel()}
                className={`${btn} bg-[#DC2626] text-white`}
              >
                {cancelling ? "Cancelling..." : "Yes, cancel"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
