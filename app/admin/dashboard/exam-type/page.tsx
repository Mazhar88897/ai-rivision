"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";

type ExamType = {
  id: string;
  exam_type_name: string;
  domain_id: string;
  domain_name: string;
  created_at: string;
  updated_at: string;
};

type ModalMode = "create" | "edit" | "delete" | null;

const btn =
  "inline-flex items-center justify-center border-2 border-black px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide shadow-[3px_3px_0_#000] transition hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[1px_1px_0_#000] disabled:cursor-not-allowed disabled:opacity-50 sm:text-xs";

function authHeaders() {
  const accessToken =
    typeof window !== "undefined"
      ? sessionStorage.getItem("adminAccessToken")
      : null;
  return {
    "Content-Type": "application/json",
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
  };
}

function formatDate(value: string) {
  try {
    return new Date(value).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return value;
  }
}

function AdminExamTypesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const domainId = searchParams.get("domainId") ?? "";

  const [domainName, setDomainName] = useState("Domain");
  const [examTypes, setExamTypes] = useState<ExamType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [selected, setSelected] = useState<ExamType | null>(null);
  const [nameInput, setNameInput] = useState("");
  const [isTimedExam, setIsTimedExam] = useState(false);
  const [timeMins, setTimeMins] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [modalError, setModalError] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const token = sessionStorage.getItem("adminAccessToken");
    if (!token) {
      router.replace("/admin");
      return;
    }
    setReady(true);
  }, [router]);

  useEffect(() => {
    if (!domainId || !ready) return;

    async function loadDomainName() {
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/domains`,
          { headers: authHeaders() }
        );
        const result = await response.json();
        const domains: { id: string; name: string }[] = Array.isArray(
          result?.data?.domains
        )
          ? result.data.domains
          : [];
        const match = domains.find((d) => d.id === domainId);
        if (match) setDomainName(match.name);
      } catch {
        /* keep default */
      }
    }

    loadDomainName();
  }, [domainId, ready]);

  const fetchExamTypes = useCallback(async () => {
    if (!domainId) {
      setExamTypes([]);
      setIsLoading(false);
      setErrorMessage("Missing domain. Go back and select a domain.");
      return;
    }

    setIsLoading(true);
    setErrorMessage("");

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/exam-types?domainId=${encodeURIComponent(domainId)}`,
        { headers: authHeaders() }
      );
      const result = await response.json();

      if (!response.ok || !result?.success) {
        throw new Error(
          result?.error || result?.message || "Failed to load exam types."
        );
      }

      setExamTypes(
        Array.isArray(result?.data?.examTypes) ? result.data.examTypes : []
      );
      const first = result?.data?.examTypes?.[0];
      if (first?.domain_name) setDomainName(first.domain_name);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to fetch exam types."
      );
      setExamTypes([]);
    } finally {
      setIsLoading(false);
    }
  }, [domainId]);

  useEffect(() => {
    if (!ready) return;
    fetchExamTypes();
  }, [fetchExamTypes, ready]);

  function parseTimedName(value: string) {
    const match = value.trim().match(/^(.*)-\[(\d+)\]$/);
    if (!match) {
      return { baseName: value, mins: "", timed: false };
    }
    return { baseName: match[1], mins: match[2], timed: true };
  }

  function openCreate() {
    setSelected(null);
    setNameInput("");
    setIsTimedExam(false);
    setTimeMins("");
    setModalError("");
    setModalMode("create");
  }

  function openEdit(item: ExamType) {
    const parsed = parseTimedName(item.exam_type_name);
    setSelected(item);
    setNameInput(parsed.baseName);
    setIsTimedExam(parsed.timed);
    setTimeMins(parsed.mins);
    setModalError("");
    setModalMode("edit");
  }

  function openDelete(item: ExamType) {
    setSelected(item);
    setModalError("");
    setModalMode("delete");
  }

  function closeModal() {
    if (isSaving) return;
    setModalMode(null);
    setSelected(null);
    setNameInput("");
    setIsTimedExam(false);
    setTimeMins("");
    setModalError("");
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    const baseName = nameInput.trim();
    if (!baseName) {
      setModalError("Exam type name is required.");
      return;
    }
    if (!domainId) {
      setModalError("Domain is required.");
      return;
    }

    let examTypeName = baseName;
    if (isTimedExam) {
      if (!/^\d+$/.test(timeMins.trim()) || Number(timeMins) <= 0) {
        setModalError("Enter time in minutes as a positive number.");
        return;
      }
      examTypeName = `${baseName}-[${Number(timeMins)}]`;
    }

    setIsSaving(true);
    setModalError("");

    try {
      const isEdit = modalMode === "edit" && selected;
      const url = isEdit
        ? `${process.env.NEXT_PUBLIC_API_URL}/api/exam-types/${selected.id}`
        : `${process.env.NEXT_PUBLIC_API_URL}/api/exam-types`;

      const body = { examTypeName, domainId };

      const response = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: authHeaders(),
        body: JSON.stringify(body),
      });
      const result = await response.json();

      if (!response.ok || result?.success === false) {
        throw new Error(
          result?.error ||
            result?.message ||
            (isEdit
              ? "Failed to update exam type."
              : "Failed to create exam type.")
        );
      }

      setModalMode(null);
      setSelected(null);
      setNameInput("");
      setIsTimedExam(false);
      setTimeMins("");
      await fetchExamTypes();
    } catch (error) {
      setModalError(
        error instanceof Error ? error.message : "Unable to save exam type."
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    if (!selected) return;

    setIsSaving(true);
    setModalError("");

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/exam-types/${selected.id}`,
        {
          method: "DELETE",
          headers: authHeaders(),
        }
      );
      const result = await response.json().catch(() => ({}));

      if (!response.ok || result?.success === false) {
        throw new Error(
          result?.error || result?.message || "Failed to delete exam type."
        );
      }

      setModalMode(null);
      setSelected(null);
      await fetchExamTypes();
    } catch (error) {
      setModalError(
        error instanceof Error ? error.message : "Unable to delete exam type."
      );
    } finally {
      setIsSaving(false);
    }
  }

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
          <Link
            href="/admin/dashboard"
            className="inline-flex items-center gap-2.5"
          >
            <span
              className="inline-block h-3 w-3 shrink-0 bg-[#DC2626]"
              style={{ transform: "rotate(12deg)" }}
              aria-hidden
            />
            <span className="text-sm font-extrabold uppercase tracking-wide text-black">
              Grademark Admin
            </span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className={`${btn} bg-white`}
          >
            Log out
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6">
        <Link href="/admin/dashboard" className={`${btn} bg-white`}>
          ← Domains
        </Link>

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold uppercase tracking-tight text-black sm:text-3xl">
              {domainName}
            </h1>
            <p className="mt-2 text-sm text-black/65">
              Manage exam types for this domain.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            disabled={!domainId}
            className={`${btn} bg-[#1D4ED8] text-white`}
          >
            + Add exam type
          </button>
        </div>

        {isLoading ? (
          <p className="text-sm text-black/65">Loading exam types...</p>
        ) : errorMessage ? (
          <div className="space-y-3">
            <p className="text-sm text-[#DC2626]">{errorMessage}</p>
            {domainId ? (
              <button
                type="button"
                onClick={fetchExamTypes}
                className={`${btn} bg-white`}
              >
                Retry
              </button>
            ) : null}
          </div>
        ) : examTypes.length === 0 ? (
          <div className="border-2 border-black bg-white p-5 shadow-[4px_4px_0_#000]">
            <p className="text-sm text-black/70">
              No exam types yet. Add Quiz or Exam to get started.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto border-2 border-black bg-white shadow-[4px_4px_0_#000]">
            <table className="w-full min-w-[560px] border-collapse text-left">
              <thead>
                <tr className="border-b-2 border-black bg-[#F2F0E4]">
                  {["Name", "Domain", "Updated", ""].map((col) => (
                    <th
                      key={col || "actions"}
                      className="px-4 py-3 text-[10px] font-bold uppercase tracking-wide sm:text-xs"
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {examTypes.map((item) => (
                  <tr
                    key={item.id}
                    role="link"
                    tabIndex={0}
                    onClick={() =>
                      router.push(
                        `/admin/dashboard/placeholder?domainId=${encodeURIComponent(domainId)}&examTypeId=${encodeURIComponent(item.id)}`
                      )
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        router.push(
                          `/admin/dashboard/placeholder?domainId=${encodeURIComponent(domainId)}&examTypeId=${encodeURIComponent(item.id)}`
                        );
                      }
                    }}
                    className="cursor-pointer border-b border-black/15 transition hover:bg-[#FFF7D6] last:border-b-0"
                  >
                    <td className="px-4 py-3 text-sm font-semibold text-black">
                      {item.exam_type_name}
                    </td>
                    <td className="px-4 py-3 text-sm text-black">
                      {item.domain_name}
                    </td>
                    <td className="px-4 py-3 text-sm text-black/70">
                      {formatDate(item.updated_at)}
                    </td>
                    <td className="px-4 py-3">
                      <div
                        className="flex flex-wrap justify-end gap-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className={`${btn} bg-white`}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => openDelete(item)}
                          className={`${btn} bg-[#DC2626] text-white`}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalMode ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={closeModal}
        >
          <div
            className="w-full max-w-md border-2 border-black bg-white p-5 shadow-[8px_8px_0_#000] sm:p-6"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            {modalMode === "delete" ? (
              <>
                <h3 className="text-lg font-extrabold uppercase text-black">
                  Delete exam type
                </h3>
                <p className="mt-3 text-sm text-black/75">
                  Delete{" "}
                  <span className="font-bold text-black">
                    {selected?.exam_type_name}
                  </span>
                  ? This cannot be undone.
                </p>
                {modalError ? (
                  <p className="mt-3 text-sm text-[#DC2626]">{modalError}</p>
                ) : null}
                <div className="mt-5 flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={isSaving}
                    className={`${btn} bg-white`}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={isSaving}
                    className={`${btn} bg-[#DC2626] text-white`}
                  >
                    {isSaving ? "Deleting..." : "Delete"}
                  </button>
                </div>
              </>
            ) : (
              <form onSubmit={handleSave}>
                <h3 className="text-lg font-extrabold uppercase text-black">
                  {modalMode === "create" ? "Add exam type" : "Edit exam type"}
                </h3>
                <label className="mt-4 block text-[10px] font-bold uppercase tracking-wide text-black">
                  Name
                  <input
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="e.g. Quiz or Exam"
                    autoFocus
                    className="mt-1.5 h-11 w-full border-2 border-black px-3 text-sm outline-none focus:bg-[#FFF7D6]"
                  />
                </label>

                <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm font-semibold text-black">
                  <input
                    type="checkbox"
                    checked={isTimedExam}
                    onChange={(e) => {
                      setIsTimedExam(e.target.checked);
                      if (!e.target.checked) setTimeMins("");
                    }}
                    className="h-4 w-4 accent-black"
                  />
                  Exam (timed)
                </label>

                {isTimedExam ? (
                  <label className="mt-3 block text-[10px] font-bold uppercase tracking-wide text-black">
                    Time (mins)
                    <input
                      value={timeMins}
                      onChange={(e) => {
                        const next = e.target.value.replace(/\D/g, "");
                        setTimeMins(next);
                      }}
                      inputMode="numeric"
                      pattern="[0-9]*"
                      placeholder="e.g. 20"
                      className="mt-1.5 h-11 w-full border-2 border-black px-3 text-sm outline-none focus:bg-[#FFF7D6]"
                    />
                    <span className="mt-1.5 block text-[11px] font-medium normal-case tracking-normal text-black/55">
                      Will save as{" "}
                      <span className="font-bold text-black">
                        {nameInput.trim() || "Exam"}-[{timeMins || "…"}]
                      </span>
                    </span>
                  </label>
                ) : null}

                {modalError ? (
                  <p className="mt-3 text-sm text-[#DC2626]">{modalError}</p>
                ) : null}
                <div className="mt-5 flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={isSaving}
                    className={`${btn} bg-white`}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className={`${btn} bg-[#1D4ED8] text-white`}
                  >
                    {isSaving
                      ? "Saving..."
                      : modalMode === "create"
                        ? "Create"
                        : "Save"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </main>
  );
}

export default function AdminExamTypePage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#F2F0E4]">
          <p className="text-sm text-black/65">Loading...</p>
        </main>
      }
    >
      <AdminExamTypesContent />
    </Suspense>
  );
}
