"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

type Question = {
  id: string;
  question: string;
  ideal_answer: string;
  marks: number;
  course_id: string;
  course_name: string;
  topic_id?: string;
  topic_name?: string;
  subtopic_id?: string;
  subtopic_name?: string;
};

type EvaluateApiResponse = {
  rating?: number;
  shortComing?: string;
  data?: { rating?: number; shortComing?: string };
  message?: string;
};

const RATING_SCALE = 10;

const actionBtn =
  "inline-flex items-center justify-center border-2 border-black bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-black shadow-[3px_3px_0_#000] transition hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[1px_1px_0_#000] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none disabled:hover:translate-x-0 disabled:hover:translate-y-0";

const btn =
  "inline-flex items-center justify-center border-2 border-black px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide shadow-[3px_3px_0_#000] transition hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[1px_1px_0_#000] disabled:cursor-not-allowed disabled:opacity-50 sm:text-xs";

function normalizeRatingToMarks(ratingOutOf10: number, maxMarks: number): number {
  if (!Number.isFinite(maxMarks) || maxMarks <= 0) return ratingOutOf10;
  return (ratingOutOf10 / RATING_SCALE) * maxMarks;
}

function formatTimer(totalSeconds: number) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function authHeaders() {
  const accessToken =
    typeof window !== "undefined"
      ? sessionStorage.getItem("accessToken")
      : null;
  return {
    "Content-Type": "application/json",
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
  };
}

type PracticeExamViewProps = {
  courseId: string;
  courseName: string;
  timeMins: number | null;
  onRegisterLeaveGuard?: (
    guard: ((next: () => void) => void) | null
  ) => void;
};

export default function PracticeExamView({
  courseId,
  courseName,
  timeMins,
  onRegisterLeaveGuard,
}: PracticeExamViewProps) {
  const router = useRouter();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [secondsLeft, setSecondsLeft] = useState(() =>
    Math.max(1, (timeMins ?? 15) * 60)
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isQuitting, setIsQuitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [showQuitModal, setShowQuitModal] = useState(false);

  const submittingRef = useRef(false);
  const answersRef = useRef(answers);
  const questionsRef = useRef(questions);
  const savedFingerprintRef = useRef<Record<number, string>>({});
  const pendingEvalsRef = useRef<Promise<void>[]>([]);
  const pendingLeaveRef = useRef<(() => void) | null>(null);
  const allowLeaveRef = useRef(false);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    questionsRef.current = questions;
  }, [questions]);

  useEffect(() => {
    let isMounted = true;

    async function fetchQuestions() {
      setIsLoading(true);
      setErrorMessage("");
      setCurrentIndex(0);
      setAnswers({});
      savedFingerprintRef.current = {};
      pendingEvalsRef.current = [];

      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/questions?courseId=${encodeURIComponent(courseId)}`,
          { headers: authHeaders() }
        );
        const result = await response.json();

        if (!response.ok || !result?.success) {
          throw new Error(result?.message || "Failed to load exam questions.");
        }

        if (isMounted) {
          setQuestions(
            Array.isArray(result?.data?.questions) ? result.data.questions : []
          );
        }
      } catch (error) {
        if (isMounted) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Unable to fetch exam questions."
          );
          setQuestions([]);
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    fetchQuestions();
    return () => {
      isMounted = false;
    };
  }, [courseId]);

  const saveQuestionAt = useCallback(
    async (index: number) => {
      const question = questionsRef.current[index];
      if (!question) return;

      const userAnswer = (answersRef.current[index] ?? "").trim();
      if (savedFingerprintRef.current[index] === userAnswer) return;

      let obtainedMarks = 0;
      let shortcomings = "";

      if (userAnswer) {
        const response = await fetch("/api/evaluate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            idealAnswer: question.ideal_answer,
            myAnswer: userAnswer,
            question: question.question,
          }),
        });
        const result = (await response.json()) as EvaluateApiResponse;

        if (response.ok) {
          const rating =
            typeof result.rating === "number"
              ? result.rating
              : typeof result.data?.rating === "number"
                ? result.data.rating
                : null;
          shortcomings =
            typeof result.shortComing === "string"
              ? result.shortComing
              : typeof result.data?.shortComing === "string"
                ? result.data.shortComing
                : "";
          obtainedMarks =
            rating !== null
              ? normalizeRatingToMarks(rating, question.marks)
              : 0;
        }
      }

      const resultsRes = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/results`,
        {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({
            questionId: question.id,
            userAnswer,
            obtainedMarks,
            shortcomings,
          }),
        }
      );
      const resultsJson = await resultsRes.json().catch(() => null);
      if (!resultsRes.ok) {
        throw new Error(
          resultsJson?.message || "Failed to save question result."
        );
      }

      savedFingerprintRef.current[index] = userAnswer;
    },
    []
  );

  const queueSave = useCallback(
    (index: number) => {
      const task = saveQuestionAt(index).catch(() => {
        /* keep moving; submit will retry */
      });
      pendingEvalsRef.current.push(task);
    },
    [saveQuestionAt]
  );

  const goToQuestion = useCallback(
    (nextIndex: number) => {
      if (nextIndex === currentIndex) return;
      queueSave(currentIndex);
      setCurrentIndex(nextIndex);
    },
    [currentIndex, queueSave]
  );

  const clearExamProgress = useCallback(async () => {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/api/results/courses/${encodeURIComponent(courseId)}`,
      {
        method: "DELETE",
        headers: authHeaders(),
      }
    );
    const result = await response.json().catch(() => null);
    if (!response.ok || result?.success === false) {
      throw new Error(
        result?.error || result?.message || "Failed to clear exam progress."
      );
    }
  }, [courseId]);

  const requestLeave = useCallback((next: () => void) => {
    if (allowLeaveRef.current || submittingRef.current) {
      next();
      return;
    }
    pendingLeaveRef.current = next;
    setShowQuitModal(true);
  }, []);

  useEffect(() => {
    onRegisterLeaveGuard?.(requestLeave);
    return () => onRegisterLeaveGuard?.(null);
  }, [onRegisterLeaveGuard, requestLeave]);

  useEffect(() => {
    function onBeforeUnload(event: BeforeUnloadEvent) {
      if (allowLeaveRef.current || submittingRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);

  async function confirmQuit() {
    setIsQuitting(true);
    setSubmitError("");
    try {
      await clearExamProgress();
      allowLeaveRef.current = true;
      setShowQuitModal(false);
      const next = pendingLeaveRef.current;
      pendingLeaveRef.current = null;
      next?.();
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "Unable to clear progress."
      );
    } finally {
      setIsQuitting(false);
    }
  }

  const finishExam = useCallback(async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setIsSubmitting(true);
    setSubmitError("");

    try {
      queueSave(currentIndex);
      await Promise.all(pendingEvalsRef.current);

      const currentQuestions = questionsRef.current;
      for (let i = 0; i < currentQuestions.length; i += 1) {
        const fingerprint = (answersRef.current[i] ?? "").trim();
        if (savedFingerprintRef.current[i] !== fingerprint) {
          await saveQuestionAt(i);
        }
      }

      allowLeaveRef.current = true;
      router.push(`/dashboard/results/${encodeURIComponent(courseId)}`);
    } catch (error) {
      submittingRef.current = false;
      setIsSubmitting(false);
      setSubmitError(
        error instanceof Error ? error.message : "Unable to submit exam."
      );
    }
  }, [courseId, currentIndex, queueSave, router, saveQuestionAt]);

  useEffect(() => {
    if (isLoading || isSubmitting || questions.length === 0) return;

    const id = window.setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => window.clearInterval(id);
  }, [isLoading, isSubmitting, questions.length]);

  useEffect(() => {
    if (
      secondsLeft === 0 &&
      !isLoading &&
      !isSubmitting &&
      questions.length > 0
    ) {
      void finishExam();
    }
  }, [secondsLeft, isLoading, isSubmitting, questions.length, finishExam]);

  const total = questions.length;
  const activeQuestion = questions[currentIndex];
  const canGoBack = currentIndex > 0;
  const canGoNext = currentIndex < total - 1;
  const answer = answers[currentIndex] ?? "";
  const topicTag = (
    activeQuestion?.topic_name ||
    activeQuestion?.subtopic_name ||
    "TOPIC"
  ).toUpperCase();

  if (isLoading) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center p-6">
        <p className="text-sm text-black/65">Loading practice exam...</p>
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center p-6">
        <p className="text-sm text-[#DC2626]">{errorMessage}</p>
      </div>
    );
  }

  if (total === 0) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center p-6">
        <p className="text-sm text-black/65">No questions found for this exam.</p>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-y-auto p-4 sm:p-6">
      {isSubmitting ? (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#F2F0E4]/90">
          <p className="border-2 border-black bg-white px-4 py-3 text-sm font-bold uppercase shadow-[4px_4px_0_#000]">
            Submitting exam...
          </p>
        </div>
      ) : null}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-bold uppercase tracking-wide text-black">
            Practice exam, Question {currentIndex + 1} of {total}
          </p>
          <span className="border-2 border-black bg-white px-2 py-0.5 text-[10px] font-bold uppercase">
            {courseName || "Tier"}
          </span>
        </div>

        <div className="border-2 border-black bg-black px-3 py-1.5 font-mono text-sm font-bold text-white tabular-nums">
          {formatTimer(secondsLeft)}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {questions.map((_, index) => (
            <button
              key={index}
              type="button"
              onClick={() => goToQuestion(index)}
              className={`flex h-8 w-8 items-center justify-center border-2 text-xs font-bold ${
                index === currentIndex
                  ? "border-[#DC2626] bg-white text-black"
                  : "border-black bg-white text-black"
              }`}
            >
              {index + 1}
            </button>
          ))}
        </div>
      </div>

      <div className="mx-auto w-full max-w-3xl border-2 border-black bg-white p-5 shadow-[8px_8px_0_#000] sm:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <span className="border-2 border-black bg-white px-2 py-0.5 text-[10px] font-bold uppercase">
            {topicTag}
          </span>
          <span className="border-2 border-black bg-[#F97316] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
            {activeQuestion.marks}{" "}
            {activeQuestion.marks === 1 ? "mark" : "marks"}
          </span>
        </div>

        <p className="text-base font-semibold leading-relaxed text-black sm:text-lg">
          {activeQuestion.question}
        </p>

        <textarea
          value={answer}
          onChange={(e) =>
            setAnswers((prev) => ({ ...prev, [currentIndex]: e.target.value }))
          }
          placeholder="Write your answer here..."
          rows={6}
          disabled={isSubmitting}
          className="mt-5 w-full resize-y border-2 border-black bg-[#F5F5F4] px-3 py-3 text-sm outline-none focus:bg-white"
        />
      </div>

      {submitError ? (
        <p className="mx-auto mt-4 w-full max-w-3xl text-sm text-[#DC2626]">
          {submitError}
        </p>
      ) : null}

      <div className="mx-auto mt-5 flex w-full max-w-3xl flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!canGoBack || isSubmitting}
            onClick={() => goToQuestion(currentIndex - 1)}
            className={actionBtn}
          >
            ← Back
          </button>
          <button
            type="button"
            disabled={!canGoNext || isSubmitting}
            onClick={() => goToQuestion(currentIndex + 1)}
            className={actionBtn}
          >
            Next →
          </button>
        </div>

        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => void finishExam()}
          className="inline-flex items-center justify-center border-2 border-black bg-[#DC2626] px-4 py-2 text-xs font-bold uppercase tracking-wide text-white shadow-[4px_4px_0_#000] transition hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#000] disabled:cursor-not-allowed disabled:opacity-50"
        >
          Submit exam
        </button>
      </div>

      {showQuitModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => {
            if (isQuitting) return;
            setShowQuitModal(false);
            pendingLeaveRef.current = null;
          }}
        >
          <div
            className="w-full max-w-md border-2 border-black bg-white p-5 shadow-[8px_8px_0_#000] sm:p-6"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <h3 className="text-lg font-extrabold uppercase text-black">
              Leave exam?
            </h3>
            <p className="mt-3 text-sm text-black/75">
              Your progress will be lost if you leave now. This cannot be undone.
            </p>
            {submitError ? (
              <p className="mt-3 text-sm text-[#DC2626]">{submitError}</p>
            ) : null}
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                disabled={isQuitting}
                onClick={() => {
                  setShowQuitModal(false);
                  pendingLeaveRef.current = null;
                }}
                className={`${btn} bg-white`}
              >
                Stay
              </button>
              <button
                type="button"
                disabled={isQuitting}
                onClick={() => void confirmQuit()}
                className={`${btn} bg-[#DC2626] text-white`}
              >
                {isQuitting ? "Leaving..." : "Leave & lose progress"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
