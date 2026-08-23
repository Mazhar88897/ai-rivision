"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthShell, {
  AuthField,
  AuthLink,
  AuthPasswordToggle,
  AuthPrimaryButton,
} from "@/components/AuthShell";
import { getAccessToken, persistAuthSession } from "@/lib/authSession";

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [needsVerification, setNeedsVerification] = useState(false);
  const [pendingEmail, setPendingEmail] = useState("");
  const router = useRouter();

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setNeedsVerification(false);
    setIsLoading(true);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") || "").trim();
    const password = String(formData.get("password") || "").trim();

    if (!email || !password) {
      setErrorMessage("Email and password are required.");
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/auth/signin`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email, password }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result?.success) {
        const apiError = String(
          result?.error || result?.message || "Login failed."
        );
        const isUnverified = /verify your email/i.test(apiError);

        if (isUnverified) {
          setPendingEmail(email);
          setNeedsVerification(true);
          setErrorMessage(apiError);
          return;
        }

        throw new Error(apiError);
      }

      const data = result.data ?? {};
      persistAuthSession({
        ...data,
        accessToken:
          data.accessToken || data.token || result.accessToken || undefined,
        refreshToken: data.refreshToken || result.refreshToken || undefined,
        user: data.user,
        subscription: data.subscription ?? data.user?.subscription,
      });

      if (!getAccessToken()) {
        throw new Error("Login succeeded but no access token was returned.");
      }

      const subscription =
        data.subscription ?? data.user?.subscription ?? null;
      const isActive =
        subscription?.isActive === true || subscription?.status === "active";

      router.push(isActive ? "/dashboard" : "/payment");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to login."
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleGoVerify() {
    if (!pendingEmail || isSendingCode) return;

    setIsSendingCode(true);
    setErrorMessage("");

    try {
      sessionStorage.setItem("pendingVerifyEmail", pendingEmail);

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/auth/resend-verification-otp`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: pendingEmail }),
        }
      );
      const result = await response.json();

      if (!response.ok || result?.success === false) {
        throw new Error(
          result?.error || result?.message || "Unable to send verification code."
        );
      }

      router.push("/auth/otp");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to send verification code."
      );
    } finally {
      setIsSendingCode(false);
    }
  }

  return (
    <AuthShell
      title="Log in"
      subtitle="Welcome back. Enter your details to access your Examology account and continue practising."
      footer={
        <p className="text-sm text-black/75">
          Don&apos;t have an account?{" "}
          <AuthLink href="/auth/register">Register</AuthLink>
        </p>
      }
    >
      <form className="mt-6 space-y-4" onSubmit={handleLogin}>
        <AuthField
          label="Email"
          name="email"
          type="email"
          placeholder="you@example.com"
        />

        <AuthPasswordToggle
          id="password"
          name="password"
          label="Password"
          placeholder="Enter your password"
          show={showPassword}
          onToggle={() => setShowPassword((prev) => !prev)}
        />

        <div className="flex justify-end">
          <Link
            href="/auth/forgot"
            className="text-xs font-semibold text-black/70 underline underline-offset-2 hover:text-black"
          >
            Forgot password?
          </Link>
        </div>

        <AuthPrimaryButton disabled={isLoading || isSendingCode}>
          {isLoading ? "Please wait..." : "Log in"}
        </AuthPrimaryButton>

        {errorMessage ? (
          <p className="text-sm font-medium text-[#DC2626]">{errorMessage}</p>
        ) : null}

        {needsVerification ? (
          <div className="border-2 border-black bg-[#FFF7D6] p-4 shadow-[3px_3px_0_#000]">
            <p className="text-sm text-black/80">
              Want to verify your email now? We&apos;ll send a code to{" "}
              <span className="font-semibold text-black">{pendingEmail}</span>.
            </p>
            <button
              type="button"
              onClick={() => void handleGoVerify()}
              disabled={isSendingCode}
              className="mt-3 inline-flex items-center justify-center border-2 border-black bg-[#1D4ED8] px-4 py-2 text-xs font-bold uppercase tracking-wide text-white shadow-[3px_3px_0_#000] transition hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[1px_1px_0_#000] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSendingCode ? "Sending code..." : "Verify email"}
            </button>
          </div>
        ) : null}
      </form>
    </AuthShell>
  );
}
