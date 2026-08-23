"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import AdminDomainsPanel from "@/components/AdminDomainsPanel";

export default function AdminDashboardPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const token = sessionStorage.getItem("adminAccessToken");
    if (!token) {
      router.replace("/admin");
      return;
    }

    try {
      const raw = sessionStorage.getItem("adminUser");
      if (raw) {
        const user = JSON.parse(raw) as { email?: string };
        setEmail(user.email ?? "");
      }
    } catch {
      /* ignore */
    }
    setReady(true);
  }, [router]);

  function handleLogout() {
    sessionStorage.removeItem("adminAccessToken");
    sessionStorage.removeItem("adminRefreshToken");
    sessionStorage.removeItem("adminUser");
    router.push("/admin");
  }

  if (!ready) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F2F0E4]">
        <p className="text-sm text-black/65">Loading...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F2F0E4] font-sans">
      <header className="border-b-2 border-black bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <span
              className="inline-block h-3 w-3 shrink-0 bg-[#DC2626]"
              style={{ transform: "rotate(12deg)" }}
              aria-hidden
            />
            <span className="text-sm font-extrabold uppercase tracking-wide text-black">
              Examology Admin
            </span>
          </Link>
          <div className="flex items-center gap-3">
            {email ? (
              <span className="hidden text-xs font-semibold text-black/70 sm:inline">
                {email}
              </span>
            ) : null}
            <button
              type="button"
              onClick={handleLogout}
              className="border-2 border-black bg-white px-3 py-1.5 text-[10px] font-bold uppercase shadow-[3px_3px_0_#000] sm:text-xs"
            >
              Log out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
        <div>
          <h1 className="text-2xl font-extrabold uppercase tracking-tight text-black sm:text-3xl">
            Admin dashboard
          </h1>
          <p className="mt-2 text-sm text-black/65">
            Manage domains and content from here.
          </p>
        </div>

        <AdminDomainsPanel />
      </div>
    </main>
  );
}
