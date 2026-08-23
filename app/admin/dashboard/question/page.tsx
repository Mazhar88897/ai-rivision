"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";

type Question = {
  id: string;
  question: string;
  ideal_answer: string;
  marks: number;
  subtopic_id: string;
  subtopic_name: string;
  topic_id?: string;
  topic_name?: string;
  course_id?: string;
  course_name?: string;
  created_at: string;
  updated_at: string;
};

type ModalMode = "create" | "edit" | "delete" | "bulk" | null;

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

function AdminQuestionsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const subtopicId = searchParams.get("subtopicId") ?? "";
  const topicId = searchParams.get("topicId") ?? "";
  const courseId = searchParams.get("courseId") ?? "";
  const domainId = searchParams.get("domainId") ?? "";

  const [subtopicName, setSubtopicName] = useState("Subtopic");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [selected, setSelected] = useState<Question | null>(null);
  const [questionInput, setQuestionInput] = useState("");
  const [idealAnswerInput, setIdealAnswerInput] = useState("");
  const [marksInput, setMarksInput] = useState("1");
  const [csvFile, setCsvFile] = useState<File | null>(null);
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

  const fetchQuestions = useCallback(async () => {
    if (!subtopicId) {
      setQuestions([]);
      setIsLoading(false);
      setErrorMessage("Missing subtopic. Go back and select a subtopic.");
      return;
    }

    setIsLoading(true);
    setErrorMessage("");

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/questions?subtopicId=${encodeURIComponent(subtopicId)}`,
        { headers: authHeaders() }
      );
      const result = await response.json();

      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to load questions.");
      }

      const fetched: Question[] = Array.isArray(result?.data?.questions)
        ? result.data.questions
        : [];
      setQuestions(fetched);
      if (fetched[0]?.subtopic_name) {
        setSubtopicName(fetched[0].subtopic_name);
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to fetch questions."
      );
      setQuestions([]);
    } finally {
      setIsLoading(false);
    }
  }, [subtopicId]);

  useEffect(() => {
    if (!ready) return;
    fetchQuestions();
  }, [fetchQuestions, ready]);

  useEffect(() => {
    if (!ready || !subtopicId || !topicId) return;

    async function loadSubtopicName() {
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/subtopics?topicId=${encodeURIComponent(topicId)}`,
          { headers: authHeaders() }
        );
        const result = await response.json();
        const list: { id: string; subtopic_name: string }[] = Array.isArray(
          result?.data?.subtopics
        )
          ? result.data.subtopics
          : [];
        const match = list.find((s) => s.id === subtopicId);
        if (match) setSubtopicName(match.subtopic_name);
      } catch {
        /* keep default */
      }
    }

    loadSubtopicName();
  }, [subtopicId, topicId, ready]);

  function openCreate() {
    setSelected(null);
    setQuestionInput("");
    setIdealAnswerInput("");
    setMarksInput("1");
    setModalError("");
    setModalMode("create");
  }

  function openEdit(item: Question) {
    setSelected(item);
    setQuestionInput(item.question);
    setIdealAnswerInput(item.ideal_answer);
    setMarksInput(String(item.marks));
    setModalError("");
    setModalMode("edit");
  }

  function openDelete(item: Question) {
    setSelected(item);
    setModalError("");
    setModalMode("delete");
  }

  function openBulk() {
    setSelected(null);
    setCsvFile(null);
    setModalError("");
    setModalMode("bulk");
  }

  function closeModal() {
    if (isSaving) return;
    setModalMode(null);
    setSelected(null);
    setQuestionInput("");
    setIdealAnswerInput("");
    setMarksInput("1");
    setCsvFile(null);
    setModalError("");
  }

  async function handleBulkUpload(event: React.FormEvent) {
    event.preventDefault();
    if (!csvFile) {
      setModalError("Please choose a CSV file.");
      return;
    }

    setIsSaving(true);
    setModalError("");

    try {
      const formData = new FormData();
      formData.append("file", csvFile);

      const accessToken = sessionStorage.getItem("adminAccessToken");
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/questions/bulk-upload`,
        {
          method: "POST",
          headers: {
            ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
          },
          body: formData,
        }
      );
      const result = await response.json().catch(() => ({}));

      if (!response.ok || result?.success === false) {
        throw new Error(result?.message || "Bulk upload failed.");
      }

      setModalMode(null);
      setCsvFile(null);
      await fetchQuestions();
    } catch (error) {
      setModalError(
        error instanceof Error ? error.message : "Unable to upload CSV."
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    const question = questionInput.trim();
    const idealAnswer = idealAnswerInput.trim();
    const marks = Number(marksInput);

    if (!question) {
      setModalError("Question is required.");
      return;
    }
    if (!idealAnswer) {
      setModalError("Ideal answer is required.");
      return;
    }
    if (!Number.isFinite(marks) || marks <= 0) {
      setModalError("Marks must be a positive number.");
      return;
    }

    setIsSaving(true);
    setModalError("");

    try {
      const isEdit = modalMode === "edit" && selected;
      const url = isEdit
        ? `${process.env.NEXT_PUBLIC_API_URL}/api/questions/${selected.id}`
        : `${process.env.NEXT_PUBLIC_API_URL}/api/questions`;

      const body = isEdit
        ? {
            question,
            idealAnswer,
            marks,
            subtopicId: selected.subtopic_id || subtopicId,
          }
        : { question, idealAnswer, marks, subtopicId };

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
            (isEdit ? "Failed to update question." : "Failed to create question.")
        );
      }

      setModalMode(null);
      setSelected(null);
      await fetchQuestions();
    } catch (error) {
      setModalError(
        error instanceof Error ? error.message : "Unable to save question."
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
        `${process.env.NEXT_PUBLIC_API_URL}/api/questions/${selected.id}`,
        {
          method: "DELETE",
          headers: authHeaders(),
        }
      );
      const result = await response.json().catch(() => ({}));

      if (!response.ok || result?.success === false) {
        throw new Error(result?.message || "Failed to delete question.");
      }

      setModalMode(null);
      setSelected(null);
      await fetchQuestions();
    } catch (error) {
      setModalError(
        error instanceof Error ? error.message : "Unable to delete question."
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
    topicId && courseId && domainId
      ? `/admin/dashboard/subtopic?topicId=${encodeURIComponent(topicId)}&courseId=${encodeURIComponent(courseId)}&domainId=${encodeURIComponent(domainId)}`
      : topicId
        ? `/admin/dashboard/subtopic?topicId=${encodeURIComponent(topicId)}`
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
          ← Subtopics
        </Link>

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold uppercase tracking-tight text-black sm:text-3xl">
              {subtopicName}
            </h1>
            <p className="mt-2 text-sm text-black/65">
              Manage questions for this subtopic.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={openBulk}
              disabled={!subtopicId}
              className={`${btn} bg-white`}
            >
              Bulk upload
            </button>
            <button
              type="button"
              onClick={openCreate}
              disabled={!subtopicId}
              className={`${btn} bg-[#1D4ED8] text-white`}
            >
              + Add question
            </button>
          </div>
        </div>

        {isLoading ? (
          <p className="text-sm text-black/65">Loading questions...</p>
        ) : errorMessage ? (
          <div className="space-y-3">
            <p className="text-sm text-[#DC2626]">{errorMessage}</p>
            {subtopicId ? (
              <button
                type="button"
                onClick={fetchQuestions}
                className={`${btn} bg-white`}
              >
                Retry
              </button>
            ) : null}
          </div>
        ) : questions.length === 0 ? (
          <div className="border-2 border-black bg-white p-5 shadow-[4px_4px_0_#000]">
            <p className="text-sm text-black/70">
              No questions yet. Add your first one.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto border-2 border-black bg-white shadow-[4px_4px_0_#000]">
            <table className="w-full min-w-[640px] border-collapse text-left">
              <thead>
                <tr className="border-b-2 border-black bg-[#F2F0E4]">
                  {["Question", "Marks", "Updated", ""].map((col) => (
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
                {questions.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-black/15 last:border-b-0"
                  >
                    <td className="max-w-md px-4 py-3 text-sm font-semibold text-black">
                      <span className="line-clamp-2">{item.question}</span>
                    </td>
                    <td className="px-4 py-3 text-sm text-black">{item.marks}</td>
                    <td className="px-4 py-3 text-sm text-black/70">
                      {formatDate(item.updated_at)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap justify-end gap-2">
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
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto border-2 border-black bg-white p-5 shadow-[8px_8px_0_#000] sm:p-6"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            {modalMode === "delete" ? (
              <>
                <h3 className="text-lg font-extrabold uppercase text-black">
                  Delete question
                </h3>
                <p className="mt-3 text-sm text-black/75">
                  Delete this question? This cannot be undone.
                </p>
                <p className="mt-2 text-sm font-semibold text-black">
                  {selected?.question}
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
            ) : modalMode === "bulk" ? (
              <form onSubmit={handleBulkUpload} className="space-y-4">
                <h3 className="text-lg font-extrabold uppercase text-black">
                  Bulk upload
                </h3>
                <p className="text-sm text-black/70">
                  Upload a CSV with columns: Question, Ideal Answer, Marks,
                  Course, Topic, Subtopic.
                </p>
                <pre className="overflow-x-auto border-2 border-black bg-[#F2F0E4] p-3 text-[10px] leading-relaxed text-black/80">
{`Question,Ideal Answer,Marks,Course,Topic,Subtopic
"Solve 2x + 4 = 10","x = 3",1,"Software Engineering","Advanced Algebra","Ordinary Linear Equations"`}
                </pre>
                <label className="block text-[10px] font-bold uppercase tracking-wide text-black">
                  CSV file
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={(e) => setCsvFile(e.target.files?.[0] ?? null)}
                    className="mt-1.5 block w-full text-sm"
                  />
                </label>
                {csvFile ? (
                  <p className="text-xs text-black/60">{csvFile.name}</p>
                ) : null}
                {modalError ? (
                  <p className="text-sm text-[#DC2626]">{modalError}</p>
                ) : null}
                <div className="flex flex-wrap justify-end gap-2 pt-1">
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
                    disabled={isSaving || !csvFile}
                    className={`${btn} bg-[#1D4ED8] text-white`}
                  >
                    {isSaving ? "Uploading..." : "Upload"}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSave} className="space-y-4">
                <h3 className="text-lg font-extrabold uppercase text-black">
                  {modalMode === "create" ? "Add question" : "Edit question"}
                </h3>

                <label className="block text-[10px] font-bold uppercase tracking-wide text-black">
                  Question
                  <textarea
                    value={questionInput}
                    onChange={(e) => setQuestionInput(e.target.value)}
                    rows={3}
                    placeholder="e.g. Solve 2x + 4 = 10"
                    autoFocus
                    className="mt-1.5 w-full border-2 border-black px-3 py-2 text-sm outline-none focus:bg-[#FFF7D6]"
                  />
                </label>

                <label className="block text-[10px] font-bold uppercase tracking-wide text-black">
                  Ideal answer
                  <textarea
                    value={idealAnswerInput}
                    onChange={(e) => setIdealAnswerInput(e.target.value)}
                    rows={4}
                    placeholder="e.g. Subtract 4 from both sides and divide by 2. x = 3."
                    className="mt-1.5 w-full border-2 border-black px-3 py-2 text-sm outline-none focus:bg-[#FFF7D6]"
                  />
                </label>

                <label className="block text-[10px] font-bold uppercase tracking-wide text-black">
                  Marks
                  <input
                    type="number"
                    min={1}
                    value={marksInput}
                    onChange={(e) => setMarksInput(e.target.value)}
                    className="mt-1.5 h-11 w-full border-2 border-black px-3 text-sm outline-none focus:bg-[#FFF7D6]"
                  />
                </label>

                {modalError ? (
                  <p className="text-sm text-[#DC2626]">{modalError}</p>
                ) : null}

                <div className="flex flex-wrap justify-end gap-2 pt-1">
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

export default function AdminQuestionsPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#F2F0E4]">
          <p className="text-sm text-black/65">Loading...</p>
        </main>
      }
    >
      <AdminQuestionsContent />
    </Suspense>
  );
}
