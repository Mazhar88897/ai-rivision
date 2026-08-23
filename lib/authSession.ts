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

/** Persisted across Stripe redirects (localStorage, not tab sessionStorage). */
const AUTH_KEYS = [
  "accessToken",
  "refreshToken",
  "user",
  "paymentStatus",
  "subscriptionStatus",
  "subscription",
  "plan",
  "isPaid",
  "authData",
] as const;

const EXTRA_KEYS = [
  "stripePublishableKey",
  "selectedPriceId",
  "selectedPlanId",
  "selectedPlan",
  "checkoutSessionId",
] as const;

function storage(): Storage | null {
  if (typeof window === "undefined") return null;
  return window.localStorage;
}

/** Read auth value; falls back to sessionStorage for older sessions. */
function getItem(key: string): string | null {
  if (typeof window === "undefined") return null;
  return (
    window.localStorage.getItem(key) ?? window.sessionStorage.getItem(key)
  );
}

function setItem(key: string, value: string) {
  const store = storage();
  if (!store) return;
  store.setItem(key, value);
  // Keep sessionStorage in sync so older direct reads still work.
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
}

function removeItem(key: string) {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(key);
  window.sessionStorage.removeItem(key);
}

function asSubscription(value: unknown): SubscriptionInfo | null {
  if (!value || typeof value !== "object") return null;
  return value as SubscriptionInfo;
}

function pickToken(
  data: AuthSessionData,
  ...keys: string[]
): string | undefined {
  for (const key of keys) {
    const value = data[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return undefined;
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

  const accessToken =
    pickToken(data, "accessToken", "token") ??
    (typeof data.user === "object" && data.user
      ? pickToken(data.user as AuthSessionData, "accessToken", "token")
      : undefined);
  const refreshToken = pickToken(data, "refreshToken");

  if (accessToken) setItem("accessToken", accessToken);
  if (refreshToken) setItem("refreshToken", refreshToken);

  const payment = resolvePayment(data);
  const enrichedUser: SessionUser = {
    ...(data.user ?? {}),
    ...payment,
  };

  setItem("user", JSON.stringify(enrichedUser));
  setItem("paymentStatus", JSON.stringify(payment.paymentStatus));
  setItem("subscriptionStatus", JSON.stringify(payment.subscriptionStatus));
  setItem("subscription", JSON.stringify(payment.subscription));
  setItem("plan", JSON.stringify(payment.plan));
  setItem("isPaid", JSON.stringify(payment.isPaid));
  setItem(
    "authData",
    JSON.stringify({
      ...data,
      user: enrichedUser,
      accessToken: accessToken ?? getAccessToken() ?? undefined,
      refreshToken: refreshToken ?? getRefreshToken() ?? undefined,
      ...payment,
    })
  );
}

export function clearAuthSession() {
  if (typeof window === "undefined") return;
  for (const key of AUTH_KEYS) removeItem(key);
  for (const key of EXTRA_KEYS) removeItem(key);
}

export function getAccessToken(): string | null {
  return getItem("accessToken");
}

export function getRefreshToken(): string | null {
  return getItem("refreshToken");
}

export function getSessionUser(): SessionUser | null {
  try {
    const raw = getItem("user");
    return raw ? (JSON.parse(raw) as SessionUser) : null;
  } catch {
    return null;
  }
}

export function getSubscription(): SubscriptionInfo | null {
  try {
    const raw = getItem("subscription");
    return raw ? (JSON.parse(raw) as SubscriptionInfo | null) : null;
  } catch {
    return null;
  }
}

/** True when subscription is active / payment succeeded. */
export function hasActiveSubscription(): boolean {
  try {
    const isPaidRaw = getItem("isPaid");
    if (isPaidRaw != null && Boolean(JSON.parse(isPaidRaw))) return true;

    const subscription = getSubscription();
    if (subscription?.isActive === true) return true;
    if (subscription?.status === "active") return true;

    const statusRaw = getItem("subscriptionStatus");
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
