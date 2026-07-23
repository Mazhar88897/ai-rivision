"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import AuthShell, {
  AuthField,
  AuthPasswordToggle,
  AuthPrimaryButton,
} from "@/components/AuthShell";

export default function AdminLoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const router = useRouter();

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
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
        throw new Error(result?.message || "Admin login failed.");
      }

      sessionStorage.setItem("adminAccessToken", result.data.accessToken);
      sessionStorage.setItem("adminRefreshToken", result.data.refreshToken);
      sessionStorage.setItem("adminUser", JSON.stringify(result.data.user));

      router.push("/admin/dashboard");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to login."
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <AuthShell
      title="Admin log in"
      subtitle="Sign in with your admin credentials to manage domains, courses, topics, and questions."
    >
      <form className="mt-6 space-y-4" onSubmit={handleLogin}>
        <AuthField
          label="Email"
          name="email"
          type="email"
          placeholder="admin@grademark.com"
        />

        <AuthPasswordToggle
          id="admin-password"
          name="password"
          label="Password"
          placeholder="Enter your password"
          show={showPassword}
          onToggle={() => setShowPassword((prev) => !prev)}
        />

        <AuthPrimaryButton disabled={isLoading}>
          {isLoading ? "Please wait..." : "Log in"}
        </AuthPrimaryButton>

        {errorMessage ? (
          <p className="text-sm font-medium text-[#DC2626]">{errorMessage}</p>
        ) : null}
      </form>
    </AuthShell>
  );
}
