"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";

type Subtopic = {
  id: string;
  subtopic_name: string;
  topic_id: string;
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

function AdminSubtopicsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const topicId = searchParams.get("topicId") ?? "";
  const courseId = searchParams.get("courseId") ?? "";
  const domainId = searchParams.get("domainId") ?? "";

  const [topicName, setTopicName] = useState("Topic");
  const [subtopics, setSubtopics] = useState<Subtopic[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [selected, setSelected] = useState<Subtopic | null>(null);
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

  const fetchSubtopics = useCallback(async () => {
    if (!topicId) {
      setSubtopics([]);
      setIsLoading(false);
      setErrorMessage("Missing topic. Go back and select a topic.");
      return;
    }

    setIsLoading(true);
    setErrorMessage("");

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/subtopics?topicId=${encodeURIComponent(topicId)}`,
        { headers: authHeaders() }
      );
      const result = await response.json();

      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to load subtopics.");
      }

      const fetched: Subtopic[] = Array.isArray(result?.data?.subtopics)
        ? result.data.subtopics
        : [];
      setSubtopics(fetched);
      if (fetched[0]?.topic_name) {
        setTopicName(fetched[0].topic_name);
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to fetch subtopics."
      );
      setSubtopics([]);
    } finally {
      setIsLoading(false);
    }
  }, [topicId]);

  useEffect(() => {
    if (!ready) return;
    fetchSubtopics();
  }, [fetchSubtopics, ready]);

  useEffect(() => {
    if (!ready || !topicId || !courseId) return;

    async function loadTopicName() {
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/topics?courseId=${encodeURIComponent(courseId)}`,
          { headers: authHeaders() }
        );
        const result = await response.json();
        const topics: { id: string; topic_name: string }[] = Array.isArray(
          result?.data?.topics
        )
          ? result.data.topics
          : [];
        const match = topics.find((t) => t.id === topicId);
        if (match) setTopicName(match.topic_name);
      } catch {
        /* keep default */
      }
    }

    loadTopicName();
  }, [topicId, courseId, ready]);

  function openCreate() {
    setSelected(null);
    setNameInput("");
    setModalError("");
    setModalMode("create");
  }

  function openEdit(subtopic: Subtopic) {
    setSelected(subtopic);
    setNameInput(subtopic.subtopic_name);
    setModalError("");
    setModalMode("edit");
  }

  function openDelete(subtopic: Subtopic) {
    setSelected(subtopic);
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
    const subtopicName = nameInput.trim();
    if (!subtopicName) {
      setModalError("Subtopic name is required.");
      return;
    }

    setIsSaving(true);
    setModalError("");

    try {
      const isEdit = modalMode === "edit" && selected;
      const url = isEdit
        ? `${process.env.NEXT_PUBLIC_API_URL}/api/subtopics/${selected.id}`
        : `${process.env.NEXT_PUBLIC_API_URL}/api/subtopics`;

      const body = isEdit
        ? { subtopicName }
        : { subtopicName, topicId };

      const response = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: authHeaders(),
        body: JSON.stringify(body),
      });
      const result = await response.json();

      if (!response.ok || result?.success === false) {
        throw new Error(
          result?.message ||
            (isEdit ? "Failed to update subtopic." : "Failed to create subtopic.")
        );
      }

      setModalMode(null);
      setSelected(null);
      setNameInput("");
      await fetchSubtopics();
    } catch (error) {
      setModalError(
        error instanceof Error ? error.message : "Unable to save subtopic."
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
        `${process.env.NEXT_PUBLIC_API_URL}/api/subtopics/${selected.id}`,
        {
          method: "DELETE",
          headers: authHeaders(),
        }
      );
      const result = await response.json().catch(() => ({}));

      if (!response.ok || result?.success === false) {
        throw new Error(result?.message || "Failed to delete subtopic.");
      }

      setModalMode(null);
      setSelected(null);
      await fetchSubtopics();
    } catch (error) {
      setModalError(
        error instanceof Error ? error.message : "Unable to delete subtopic."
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
    courseId && domainId
      ? `/admin/dashboard/topic?courseId=${encodeURIComponent(courseId)}&domainId=${encodeURIComponent(domainId)}`
      : courseId
        ? `/admin/dashboard/topic?courseId=${encodeURIComponent(courseId)}`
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
          ← Topics
        </Link>

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold uppercase tracking-tight text-black sm:text-3xl">
              {topicName}
            </h1>
            <p className="mt-2 text-sm text-black/65">
              Manage subtopics for this topic.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            disabled={!topicId}
            className={`${btn} bg-[#1D4ED8] text-white`}
          >
            + Add subtopic
          </button>
        </div>

        {isLoading ? (
          <p className="text-sm text-black/65">Loading subtopics...</p>
        ) : errorMessage ? (
          <div className="space-y-3">
            <p className="text-sm text-[#DC2626]">{errorMessage}</p>
            {topicId ? (
              <button
                type="button"
                onClick={fetchSubtopics}
                className={`${btn} bg-white`}
              >
                Retry
              </button>
            ) : null}
          </div>
        ) : subtopics.length === 0 ? (
          <div className="border-2 border-black bg-white p-5 shadow-[4px_4px_0_#000]">
            <p className="text-sm text-black/70">
              No subtopics yet. Add your first one.
            </p>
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
                {subtopics.map((subtopic) => (
                  <tr
                    key={subtopic.id}
                    role="link"
                    tabIndex={0}
                    onClick={() =>
                      router.push(
                        `/admin/dashboard/question?subtopicId=${encodeURIComponent(subtopic.id)}&topicId=${encodeURIComponent(topicId)}&courseId=${encodeURIComponent(courseId)}&domainId=${encodeURIComponent(domainId)}`
                      )
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        router.push(
                          `/admin/dashboard/question?subtopicId=${encodeURIComponent(subtopic.id)}&topicId=${encodeURIComponent(topicId)}&courseId=${encodeURIComponent(courseId)}&domainId=${encodeURIComponent(domainId)}`
                        );
                      }
                    }}
                    className="cursor-pointer border-b border-black/15 transition hover:bg-[#FFF7D6] last:border-b-0"
                  >
                    <td className="px-4 py-3 text-sm font-semibold text-black">
                      {subtopic.subtopic_name}
                    </td>
                    <td className="px-4 py-3 text-sm text-black/70">
                      {formatDate(subtopic.updated_at)}
                    </td>
                    <td className="px-4 py-3">
                      <div
                        className="flex flex-wrap justify-end gap-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => openEdit(subtopic)}
                          className={`${btn} bg-white`}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => openDelete(subtopic)}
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
                  Delete subtopic
                </h3>
                <p className="mt-3 text-sm text-black/75">
                  Delete{" "}
                  <span className="font-bold text-black">
                    {selected?.subtopic_name}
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
                  {modalMode === "create" ? "Add subtopic" : "Edit subtopic"}
                </h3>
                <label className="mt-4 block text-[10px] font-bold uppercase tracking-wide text-black">
                  Name
                  <input
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="e.g. Ordinary Linear Equations"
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

export default function AdminSubtopicsPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#F2F0E4]">
          <p className="text-sm text-black/65">Loading...</p>
        </main>
      }
    >
      <AdminSubtopicsContent />
    </Suspense>
  );
}
