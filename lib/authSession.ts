export type SubscriptionInfo = {
  status?: string | null;
  isActive?: boolean;
  plan?: string | null;
  priceId?: string | null;
  currentPeriodStart?: string | null;
  currentPeriodEnd?: string | null;
  cancelAtPeriodEnd?: boolean;
  cancelsAt?: string | null;
  scheduledChange?: unknown;
  lastPaymentStatus?: string | null;
  [key: string]: unknown;
};

export type SessionUser = {
  id?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  isAdmin?: boolean;
  isEmailVerified?: boolean;
  createdAt?: string;
  paymentStatus?: string | boolean | null;
  subscriptionStatus?: string | null;
  subscription?: SubscriptionInfo | null;
  plan?: string | null;
  isPaid?: boolean;
  hasPaid?: boolean;
  [key: string]: unknown;
};

export type AuthSessionData = {
  user?: SessionUser;
  accessToken?: string;
  refreshToken?: string;
  paymentStatus?: string | boolean | null;
  subscriptionStatus?: string | null;
  subscription?: SubscriptionInfo | null;
  plan?: string | null;
  isPaid?: boolean;
  hasPaid?: boolean;
  [key: string]: unknown;
};

const SESSION_KEYS = [
  "accessToken",
  "refreshToken",
  "user",
  "paymentStatus",
  "subscriptionStatus",
  "subscription",
  "plan",
  "isPaid",
  "authData",
  "stripePublishableKey",
  "selectedPriceId",
  "selectedPlanId",
  "selectedPlan",
  "checkoutSessionId",
] as const;

function asSubscription(
  value: unknown
): SubscriptionInfo | null {
  if (!value || typeof value !== "object") return null;
  return value as SubscriptionInfo;
}

function resolvePayment(data: AuthSessionData) {
  const user = (data.user ?? {}) as SessionUser;
  const subscription =
    asSubscription(data.subscription) ??
    asSubscription(user.subscription) ??
    null;

  const subscriptionStatus =
    subscription?.status ??
    data.subscriptionStatus ??
    user.subscriptionStatus ??
    null;

  const lastPaymentStatus =
    subscription?.lastPaymentStatus ??
    data.paymentStatus ??
    user.paymentStatus ??
    null;

  const plan =
    subscription?.plan ??
    data.plan ??
    user.plan ??
    null;

  const isActiveFlag =
    typeof subscription?.isActive === "boolean"
      ? subscription.isActive
      : null;

  const isPaid =
    isActiveFlag === true ||
    subscriptionStatus === "active" ||
    lastPaymentStatus === "paid" ||
    lastPaymentStatus === "success" ||
    data.isPaid === true ||
    user.isPaid === true ||
    data.hasPaid === true ||
    user.hasPaid === true;

  return {
    subscription,
    subscriptionStatus,
    paymentStatus: lastPaymentStatus,
    plan,
    isPaid,
  };
}

export function persistAuthSession(data: AuthSessionData) {
  if (typeof window === "undefined" || !data) return;

  if (data.accessToken) {
    sessionStorage.setItem("accessToken", String(data.accessToken));
  }
  if (data.refreshToken) {
    sessionStorage.setItem("refreshToken", String(data.refreshToken));
  }

  const payment = resolvePayment(data);
  const enrichedUser: SessionUser = {
    ...(data.user ?? {}),
    ...payment,
  };

  sessionStorage.setItem("user", JSON.stringify(enrichedUser));
  sessionStorage.setItem(
    "paymentStatus",
    JSON.stringify(payment.paymentStatus)
  );
  sessionStorage.setItem(
    "subscriptionStatus",
    JSON.stringify(payment.subscriptionStatus)
  );
  sessionStorage.setItem(
    "subscription",
    JSON.stringify(payment.subscription)
  );
  sessionStorage.setItem("plan", JSON.stringify(payment.plan));
  sessionStorage.setItem("isPaid", JSON.stringify(payment.isPaid));
  sessionStorage.setItem(
    "authData",
    JSON.stringify({
      ...data,
      user: enrichedUser,
      ...payment,
    })
  );
}

export function clearAuthSession() {
  if (typeof window === "undefined") return;
  for (const key of SESSION_KEYS) {
    sessionStorage.removeItem(key);
  }
}

export function getSessionUser(): SessionUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem("user");
    return raw ? (JSON.parse(raw) as SessionUser) : null;
  } catch {
    return null;
  }
}

export function getSubscription(): SubscriptionInfo | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem("subscription");
    return raw ? (JSON.parse(raw) as SubscriptionInfo | null) : null;
  } catch {
    return null;
  }
}

/** True when subscription is active / payment succeeded. */
export function hasActiveSubscription(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const isPaidRaw = sessionStorage.getItem("isPaid");
    if (isPaidRaw != null && Boolean(JSON.parse(isPaidRaw))) return true;

    const subscription = getSubscription();
    if (subscription?.isActive === true) return true;
    if (subscription?.status === "active") return true;

    const statusRaw = sessionStorage.getItem("subscriptionStatus");
    if (statusRaw != null) {
      const status = JSON.parse(statusRaw);
      if (status === "active") return true;
    }

    return false;
  } catch {
    return false;
  }
}

export function getIsPaid(): boolean {
  return hasActiveSubscription();
}
