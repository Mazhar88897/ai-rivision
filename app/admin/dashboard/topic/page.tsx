"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";

type Topic = {
  id: string;
  topic_name: string;
  course_id: string;
  course_name: string;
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

function AdminTopicsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const courseId = searchParams.get("courseId") ?? "";
  const domainId = searchParams.get("domainId") ?? "";
  const examTypeId = searchParams.get("examTypeId") ?? "";
  const placeholderId = searchParams.get("placeholderId") ?? "";

  const [courseName, setCourseName] = useState("Tier");
  const [topics, setTopics] = useState<Topic[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [selected, setSelected] = useState<Topic | null>(null);
  const [nameInput, setNameInput] = useState("");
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

  const fetchTopics = useCallback(async () => {
    if (!courseId) {
      setTopics([]);
      setIsLoading(false);
      setErrorMessage("Missing tier. Go back and select a tier.");
      return;
    }

    setIsLoading(true);
    setErrorMessage("");

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/topics?courseId=${encodeURIComponent(courseId)}`,
        { headers: authHeaders() }
      );
      const result = await response.json();

      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to load topics.");
      }

      const fetched: Topic[] = Array.isArray(result?.data?.topics)
        ? result.data.topics
        : [];
      setTopics(fetched);
      if (fetched[0]?.course_name) {
        setCourseName(fetched[0].course_name);
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to fetch topics."
      );
      setTopics([]);
    } finally {
      setIsLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    if (!ready) return;
    fetchTopics();
  }, [fetchTopics, ready]);

  useEffect(() => {
    if (!ready || !courseId || !domainId) return;

    async function loadCourseName() {
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/courses?domainId=${encodeURIComponent(domainId)}`,
          { headers: authHeaders() }
        );
        const result = await response.json();
        const courses: { id: string; course_name: string }[] = Array.isArray(
          result?.data?.courses
        )
          ? result.data.courses
          : [];
        const match = courses.find((c) => c.id === courseId);
        if (match) setCourseName(match.course_name);
      } catch {
        /* keep default */
      }
    }

    loadCourseName();
  }, [courseId, domainId, ready]);

  function openCreate() {
    setSelected(null);
    setNameInput("");
    setModalError("");
    setModalMode("create");
  }

  function openEdit(topic: Topic) {
    setSelected(topic);
    setNameInput(topic.topic_name);
    setModalError("");
    setModalMode("edit");
  }

  function openDelete(topic: Topic) {
    setSelected(topic);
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
    const topicName = nameInput.trim();
    if (!topicName) {
      setModalError("Topic name is required.");
      return;
    }

    setIsSaving(true);
    setModalError("");

    try {
      const isEdit = modalMode === "edit" && selected;
      const url = isEdit
        ? `${process.env.NEXT_PUBLIC_API_URL}/api/topics/${selected.id}`
        : `${process.env.NEXT_PUBLIC_API_URL}/api/topics`;

      const body = isEdit
        ? { topicName }
        : { topicName, courseId };

      const response = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: authHeaders(),
        body: JSON.stringify(body),
      });
      const result = await response.json();

      if (!response.ok || result?.success === false) {
        throw new Error(
          result?.message ||
            (isEdit ? "Failed to update topic." : "Failed to create topic.")
        );
      }

      setModalMode(null);
      setSelected(null);
      setNameInput("");
      await fetchTopics();
    } catch (error) {
      setModalError(
        error instanceof Error ? error.message : "Unable to save topic."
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
        `${process.env.NEXT_PUBLIC_API_URL}/api/topics/${selected.id}`,
        {
          method: "DELETE",
          headers: authHeaders(),
        }
      );
      const result = await response.json().catch(() => ({}));

      if (!response.ok || result?.success === false) {
        throw new Error(result?.message || "Failed to delete topic.");
      }

      setModalMode(null);
      setSelected(null);
      await fetchTopics();
    } catch (error) {
      setModalError(
        error instanceof Error ? error.message : "Unable to delete topic."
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

  const backHref =
    domainId && placeholderId
      ? `/admin/dashboard/teir?domainId=${encodeURIComponent(domainId)}&examTypeId=${encodeURIComponent(examTypeId)}&placeholderId=${encodeURIComponent(placeholderId)}`
      : domainId
        ? `/admin/dashboard/teir?domainId=${encodeURIComponent(domainId)}`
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
          <button type="button" onClick={handleLogout} className={`${btn} bg-white`}>
            Log out
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6">
        <Link href={backHref} className={`${btn} bg-white`}>
          ← Tiers
        </Link>

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold uppercase tracking-tight text-black sm:text-3xl">
              {courseName}
            </h1>
            <p className="mt-2 text-sm text-black/65">
              Manage topics for this tier.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            disabled={!courseId}
            className={`${btn} bg-[#1D4ED8] text-white`}
          >
            + Add topic
          </button>
        </div>

        {isLoading ? (
          <p className="text-sm text-black/65">Loading topics...</p>
        ) : errorMessage ? (
          <div className="space-y-3">
            <p className="text-sm text-[#DC2626]">{errorMessage}</p>
            {courseId ? (
              <button type="button" onClick={fetchTopics} className={`${btn} bg-white`}>
                Retry
              </button>
            ) : null}
          </div>
        ) : topics.length === 0 ? (
          <div className="border-2 border-black bg-white p-5 shadow-[4px_4px_0_#000]">
            <p className="text-sm text-black/70">No topics yet. Add your first one.</p>
          </div>
        ) : (
          <div className="overflow-x-auto border-2 border-black bg-white shadow-[4px_4px_0_#000]">
            <table className="w-full min-w-[480px] border-collapse text-left">
              <thead>
                <tr className="border-b-2 border-black bg-[#F2F0E4]">
                  {["Name", "Updated", ""].map((col) => (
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
                {topics.map((topic) => (
                  <tr
                    key={topic.id}
                    role="link"
                    tabIndex={0}
                    onClick={() =>
                      router.push(
                        `/admin/dashboard/subtopic?topicId=${encodeURIComponent(topic.id)}&courseId=${encodeURIComponent(courseId)}&domainId=${encodeURIComponent(domainId)}`
                      )
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        router.push(
                          `/admin/dashboard/subtopic?topicId=${encodeURIComponent(topic.id)}&courseId=${encodeURIComponent(courseId)}&domainId=${encodeURIComponent(domainId)}`
                        );
                      }
                    }}
                    className="cursor-pointer border-b border-black/15 transition hover:bg-[#FFF7D6] last:border-b-0"
                  >
                    <td className="px-4 py-3 text-sm font-semibold text-black">
                      {topic.topic_name}
                    </td>
                    <td className="px-4 py-3 text-sm text-black/70">
                      {formatDate(topic.updated_at)}
                    </td>
                    <td className="px-4 py-3">
                      <div
                        className="flex flex-wrap justify-end gap-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => openEdit(topic)}
                          className={`${btn} bg-white`}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => openDelete(topic)}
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
                  Delete topic
                </h3>
                <p className="mt-3 text-sm text-black/75">
                  Delete{" "}
                  <span className="font-bold text-black">
                    {selected?.topic_name}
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
                  {modalMode === "create" ? "Add topic" : "Edit topic"}
                </h3>
                <label className="mt-4 block text-[10px] font-bold uppercase tracking-wide text-black">
                  Name
                  <input
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="e.g. Advanced Algebra"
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

export default function AdminTopicsPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#F2F0E4]">
          <p className="text-sm text-black/65">Loading...</p>
        </main>
      }
    >
      <AdminTopicsContent />
    </Suspense>
  );
}
