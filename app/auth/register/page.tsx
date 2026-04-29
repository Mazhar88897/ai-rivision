"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

function Field({
  label,
  type = "text",
  name,
  placeholder,
}: {
  label: string;
  type?: string;
  name: string;
  placeholder?: string;
}) {
  return (
    <div className="flex flex-col gap-1 text-sm">
      <label htmlFor={name} className="font-semibold text-black">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        placeholder={placeholder}
        className="h-10 border-2 border-black bg-white px-3 text-sm outline-none focus:bg-[#fff7d6]"
      />
    </div>
  );
}

export default function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const router = useRouter();

  async function handleSignup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setErrorMessage("");
    setIsLoading(true);

    const formData = new FormData(form);
    const firstName = String(formData.get("firstName") || "").trim();
    const lastName = String(formData.get("lastName") || "").trim();
    const email = String(formData.get("email") || "").trim();
    const password = String(formData.get("password") || "").trim();
    const confirmPassword = String(formData.get("confirmPassword") || "").trim();

    if (!firstName || !lastName || !email || !password || !confirmPassword) {
      setErrorMessage("All fields are required.");
      setIsLoading(false);
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/auth/signup`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email, password, firstName, lastName }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Signup failed.");
      }

      form.reset();
      router.push("/auth/login");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to sign up."
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#33e1cd] border-t-4 border-black flex items-center justify-center px-4 py-12">
      <section className="w-full max-w-md border-2 border-black bg-[#ffc928] p-6 shadow-[10px_10px_0_#000]">
        <h1 className="text-2xl font-extrabold text-black sm:text-3xl">
          Create an account
        </h1>
        <p className="mt-2 text-sm text-black/80">
          One profile for all your courses, projects, and achievements.
        </p>

        <form className="mt-6 space-y-4" onSubmit={handleSignup}>
          <Field
            label="First name"
            name="firstName"
            placeholder="Huzaifa"
          />
          <Field
            label="Last name"
            name="lastName"
            placeholder="Naser"
          />
          <Field
            label="Email"
            name="email"
            type="email"
            placeholder="you@example.com"
          />

          {/* Password with eye toggle */}
          <div className="flex flex-col gap-1 text-sm">
            <label htmlFor="password" className="font-semibold text-black">
              Password
            </label>
            <div className="flex items-stretch border-2 border-black bg-white">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder="Create a strong password"
                className="h-10 flex-1 bg-transparent px-3 text-sm outline-none focus:bg-[#fff7d6]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="flex items-center px-3 text-xs font-semibold border-l-2 border-black bg-[#ffe47a] hover:bg-[#ffd84a]"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          {/* Confirm password with eye toggle */}
          <div className="flex flex-col gap-1 text-sm">
            <label htmlFor="confirm-password" className="font-semibold text-black">
              Re‑type password
            </label>
            <div className="flex items-stretch border-2 border-black bg-white">
              <input
                id="confirm-password"
                name="confirmPassword"
                type={showConfirm ? "text" : "password"}
                placeholder="Type the password again"
                className="h-10 flex-1 bg-transparent px-3 text-sm outline-none focus:bg-[#fff7d6]"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                className="flex items-center px-3 text-xs font-semibold border-l-2 border-black bg-[#ffe47a] hover:bg-[#ffd84a]"
              >
                {showConfirm ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="mt-2 inline-flex w-full items-center justify-center border-2 border-black bg-black px-6 py-2 text-sm font-semibold text-[#ffc928] shadow-[4px_4px_0_#000]"
          >
            {isLoading ? "Please wait..." : "Sign up"}
          </button>
          {errorMessage ? (
            <p className="text-sm font-medium text-red-700">{errorMessage}</p>
          ) : null}
        </form>
        <p className="mt-4 text-sm text-black/80">
          Already have an account?{" "}
          <Link href="/auth/login" className="font-semibold underline">
            Log in
          </Link>
        </p>
      </section>
    </main>
  );
}

