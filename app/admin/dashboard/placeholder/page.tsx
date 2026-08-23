"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";

type Placeholder = {
  id: string;
  placeholder_name: string;
  exam_type_id: string;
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

function parseTimedExamName(value: string) {
  const match = value.trim().match(/^(.*)-\[(\d+)\]$/);
  if (!match) {
    return { title: value, mins: null as number | null };
  }
  return { title: match[1], mins: Number(match[2]) };
}

function AdminPlaceholdersContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const domainId = searchParams.get("domainId") ?? "";
  const examTypeId = searchParams.get("examTypeId") ?? "";

  const [examTypeName, setExamTypeName] = useState("Exam type");
  const [placeholders, setPlaceholders] = useState<Placeholder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [selected, setSelected] = useState<Placeholder | null>(null);
  const [nameInput, setNameInput] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [modalError, setModalError] = useState("");
  const [ready, setReady] = useState(false);
  const autoCreateStarted = useRef(false);

  useEffect(() => {
    const token = sessionStorage.getItem("adminAccessToken");
    if (!token) {
      router.replace("/admin");
      return;
    }
    setReady(true);
  }, [router]);

  useEffect(() => {
    if (!domainId || !examTypeId || !ready) return;

    async function loadExamTypeName() {
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/exam-types?domainId=${encodeURIComponent(domainId)}`,
          { headers: authHeaders() }
        );
        const result = await response.json();
        const list: { id: string; exam_type_name: string }[] = Array.isArray(
          result?.data?.examTypes
        )
          ? result.data.examTypes
          : [];
        const match = list.find((item) => item.id === examTypeId);
        if (match) setExamTypeName(match.exam_type_name);
      } catch {
        /* keep default */
      }
    }

    loadExamTypeName();
  }, [domainId, examTypeId, ready]);

  const fetchPlaceholders = useCallback(async () => {
    if (!examTypeId) {
      setPlaceholders([]);
      setIsLoading(false);
      setErrorMessage("Missing exam type. Go back and select an exam type.");
      return;
    }

    setIsLoading(true);
    setErrorMessage("");

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/placeholders?examTypeId=${encodeURIComponent(examTypeId)}`,
        { headers: authHeaders() }
      );
      const result = await response.json();

      if (!response.ok || !result?.success) {
        throw new Error(
          result?.error || result?.message || "Failed to load placeholders."
        );
      }

      let list: Placeholder[] = Array.isArray(result?.data?.placeholders)
        ? result.data.placeholders
        : [];

      if (list.length === 0 && !autoCreateStarted.current) {
        autoCreateStarted.current = true;
        const createResponse = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/placeholders`,
          {
            method: "POST",
            headers: authHeaders(),
            body: JSON.stringify({
              placeholderName: "placeholder",
              examTypeId,
            }),
          }
        );
        const createResult = await createResponse.json();

        if (!createResponse.ok || createResult?.success === false) {
          throw new Error(
            createResult?.error ||
              createResult?.message ||
              "Failed to create placeholder."
          );
        }

        const refresh = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/placeholders?examTypeId=${encodeURIComponent(examTypeId)}`,
          { headers: authHeaders() }
        );
        const refreshResult = await refresh.json();
        if (!refresh.ok || !refreshResult?.success) {
          throw new Error(
            refreshResult?.error ||
              refreshResult?.message ||
              "Failed to load placeholders."
          );
        }
        list = Array.isArray(refreshResult?.data?.placeholders)
          ? refreshResult.data.placeholders
          : [];
      }

      setPlaceholders(list);
      const first = list[0];
      if (first?.exam_type_name) setExamTypeName(first.exam_type_name);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to fetch placeholders."
      );
      setPlaceholders([]);
    } finally {
      setIsLoading(false);
    }
  }, [examTypeId]);

  useEffect(() => {
    autoCreateStarted.current = false;
  }, [examTypeId]);

  useEffect(() => {
    if (!ready) return;
    fetchPlaceholders();
  }, [fetchPlaceholders, ready]);

  const timedExam = parseTimedExamName(examTypeName);
  const pageTitle = timedExam.title;
  const pageSubtitle =
    timedExam.mins != null
      ? `time completion ${timedExam.mins} min`
      : "Manage placeholders for this exam type.";

  function openCreate() {
    setSelected(null);
    setNameInput("");
    setModalError("");
    setModalMode("create");
  }

  function openEdit(item: Placeholder) {
    setSelected(item);
    setNameInput(item.placeholder_name);
    setModalError("");
    setModalMode("edit");
  }

  function openDelete(item: Placeholder) {
    setSelected(item);
    setModalError("");
    setModalMode("delete");
  }

  function closeModal() {
    if (isSaving) return;
    setModalMode(null);
    setSelected(null);
    setNameInput("");
    setModalError("");
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    const placeholderName = nameInput.trim();
    if (!placeholderName) {
      setModalError("Placeholder name is required.");
      return;
    }
    if (!examTypeId) {
      setModalError("Exam type is required.");
      return;
    }

    setIsSaving(true);
    setModalError("");

    try {
      const isEdit = modalMode === "edit" && selected;
      const url = isEdit
        ? `${process.env.NEXT_PUBLIC_API_URL}/api/placeholders/${selected.id}`
        : `${process.env.NEXT_PUBLIC_API_URL}/api/placeholders`;

      const body = { placeholderName, examTypeId };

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
              ? "Failed to update placeholder."
              : "Failed to create placeholder.")
        );
      }

      setModalMode(null);
      setSelected(null);
      setNameInput("");
      await fetchPlaceholders();
    } catch (error) {
      setModalError(
        error instanceof Error ? error.message : "Unable to save placeholder."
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
        `${process.env.NEXT_PUBLIC_API_URL}/api/placeholders/${selected.id}`,
        {
          method: "DELETE",
          headers: authHeaders(),
        }
      );
      const result = await response.json().catch(() => ({}));

      if (!response.ok || result?.success === false) {
        throw new Error(
          result?.error || result?.message || "Failed to delete placeholder."
        );
      }

      setModalMode(null);
      setSelected(null);
      await fetchPlaceholders();
    } catch (error) {
      setModalError(
        error instanceof Error ? error.message : "Unable to delete placeholder."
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

  const backHref = domainId
    ? `/admin/dashboard/exam-type?domainId=${encodeURIComponent(domainId)}`
    : "/admin/dashboard";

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
          <Link href="/admin/dashboard" className="inline-flex items-center gap-2.5">
            <span
              className="inline-block h-3 w-3 shrink-0 bg-[#DC2626]"
              style={{ transform: "rotate(12deg)" }}
              aria-hidden
            />
            <span className="text-sm font-extrabold uppercase tracking-wide text-black">
              Examology Admin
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
        <Link href={backHref} className={`${btn} bg-white`}>
          ← Exam types
        </Link>

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold uppercase tracking-tight text-black sm:text-3xl">
              {pageTitle}
            </h1>
            <p className="mt-2 text-sm text-black/65">{pageSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            disabled={!examTypeId}
            className={`${btn} bg-[#1D4ED8] text-white`}
          >
            + Add placeholder
          </button>
        </div>

        {isLoading ? (
          <p className="text-sm text-black/65">Loading placeholders...</p>
        ) : errorMessage ? (
          <div className="space-y-3">
            <p className="text-sm text-[#DC2626]">{errorMessage}</p>
            {examTypeId ? (
              <button
                type="button"
                onClick={fetchPlaceholders}
                className={`${btn} bg-white`}
              >
                Retry
              </button>
            ) : null}
          </div>
        ) : placeholders.length === 0 ? (
          <div className="border-2 border-black bg-white p-5 shadow-[4px_4px_0_#000]">
            <p className="text-sm text-black/70">
              No placeholders yet. Add your first one.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto border-2 border-black bg-white shadow-[4px_4px_0_#000]">
            <table className="w-full min-w-[560px] border-collapse text-left">
              <thead>
                <tr className="border-b-2 border-black bg-[#F2F0E4]">
                  {["Name", "Exam type", "Updated", ""].map((col) => (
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
                {placeholders.map((item) => (
                  <tr
                    key={item.id}
                    role="link"
                    tabIndex={0}
                    onClick={() =>
                      router.push(
                        `/admin/dashboard/teir?domainId=${encodeURIComponent(domainId || item.domain_id)}&examTypeId=${encodeURIComponent(examTypeId)}&placeholderId=${encodeURIComponent(item.id)}`
                      )
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        router.push(
                          `/admin/dashboard/teir?domainId=${encodeURIComponent(domainId || item.domain_id)}&examTypeId=${encodeURIComponent(examTypeId)}&placeholderId=${encodeURIComponent(item.id)}`
                        );
                      }
                    }}
                    className="cursor-pointer border-b border-black/15 transition hover:bg-[#FFF7D6] last:border-b-0"
                  >
                    <td className="px-4 py-3 text-sm font-semibold text-black">
                      {item.placeholder_name}
                    </td>
                    <td className="px-4 py-3 text-sm text-black">
                      {item.exam_type_name}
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
                  Delete placeholder
                </h3>
                <p className="mt-3 text-sm text-black/75">
                  Delete{" "}
                  <span className="font-bold text-black">
                    {selected?.placeholder_name}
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
                  {modalMode === "create"
                    ? "Add placeholder"
                    : "Edit placeholder"}
                </h3>
                <label className="mt-4 block text-[10px] font-bold uppercase tracking-wide text-black">
                  Name
                  <input
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="e.g. New Placeholder"
                    autoFocus
                    className="mt-1.5 h-11 w-full border-2 border-black px-3 text-sm outline-none focus:bg-[#FFF7D6]"
                  />
                </label>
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

export default function AdminPlaceholderPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#F2F0E4]">
          <p className="text-sm text-black/65">Loading...</p>
        </main>
      }
    >
      <AdminPlaceholdersContent />
    </Suspense>
  );
}
