"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import AuthShell, { AuthLink, AuthPrimaryButton } from "@/components/AuthShell";

export default function OtpPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    const pendingEmail = sessionStorage.getItem("pendingVerifyEmail") ?? "";
    const pendingToken =
      sessionStorage.getItem("pendingVerifyAccessToken") ??
      sessionStorage.getItem("accessToken") ??
      "";
    setEmail(pendingEmail);
    setAccessToken(pendingToken);
  }, []);

  function clearPendingVerify() {
    sessionStorage.removeItem("pendingVerifyEmail");
    sessionStorage.removeItem("pendingVerifyAccessToken");
    sessionStorage.removeItem("pendingVerifyRefreshToken");
  }

  function updateDigit(index: number, value: string) {
    const nextChar = value.replace(/\D/g, "").slice(-1);
    setDigits((prev) => {
      const next = [...prev];
      next[index] = nextChar;
      return next;
    });
    setErrorMessage("");
    if (nextChar && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(
    index: number,
    event: React.KeyboardEvent<HTMLInputElement>
  ) {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  }

  function handlePaste(event: React.ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    const pasted = event.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);
    if (!pasted) return;

    const next = Array(6).fill("");
    pasted.split("").forEach((char, index) => {
      next[index] = char;
    });
    setDigits(next);
    setErrorMessage("");
    inputRefs.current[Math.min(pasted.length, 5)]?.focus();
  }

  async function handleVerify(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const otp = digits.join("");
    if (otp.length !== 6) {
      setErrorMessage("Enter the full 6-digit code.");
      return;
    }

    const verifyEmail =
      email || sessionStorage.getItem("pendingVerifyEmail") || "";
    const token =
      accessToken ||
      sessionStorage.getItem("pendingVerifyAccessToken") ||
      sessionStorage.getItem("accessToken") ||
      "";

    if (!verifyEmail) {
      setErrorMessage("Missing email. Please register again.");
      return;
    }

    setIsLoading(true);
    setErrorMessage("");

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/auth/verify-otp`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ email: verifyEmail, otp }),
        }
      );
      const result = await response.json();

      if (!response.ok || !result?.success) {
        throw new Error(
          result?.error || result?.message || "Invalid or expired code."
        );
      }

      clearPendingVerify();
      router.push("/auth/login");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to verify code."
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <AuthShell
      title="Enter OTP"
      subtitle={
        email
          ? `We've sent a 6-digit one-time code to ${email}. Type it below to continue.`
          : "We've sent a 6-digit one-time code to your email. Type it below to continue."
      }
      footer={
        <p className="text-sm text-black/75">
          Wrong email? <AuthLink href="/auth/register">Back to register</AuthLink>
        </p>
      }
    >
      <form className="mt-6 space-y-4" onSubmit={handleVerify}>
        <div className="flex justify-between gap-2">
          {digits.map((digit, idx) => (
            <input
              key={idx}
              ref={(el) => {
                inputRefs.current[idx] = el;
              }}
              type="text"
              inputMode="numeric"
              autoComplete={idx === 0 ? "one-time-code" : "off"}
              maxLength={1}
              value={digit}
              onChange={(e) => updateDigit(idx, e.target.value)}
              onKeyDown={(e) => handleKeyDown(idx, e)}
              onPaste={idx === 0 ? handlePaste : undefined}
              className="h-11 w-11 border-2 border-black bg-white text-center text-sm font-semibold outline-none focus:bg-[#FFF7D6] sm:h-12 sm:w-12"
            />
          ))}
        </div>

        <AuthPrimaryButton disabled={isLoading}>
          {isLoading ? "Please wait..." : "Verify code"}
        </AuthPrimaryButton>

        {errorMessage ? (
          <p className="text-sm font-medium text-[#DC2626]">{errorMessage}</p>
        ) : null}
      </form>
    </AuthShell>
  );
}
