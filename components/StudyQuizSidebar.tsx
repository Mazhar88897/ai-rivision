"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { SUBJECT_COURSES } from "@/lib/subjects";

export type CourseTier = {
  id: string;
  course_name: string;
  domain_id: string;
  domain_name: string;
  total_subtopics: number;
  completed_subtopics: number;
  progress_percentage: number;
};

export type ExamTypeItem = {
  id: string;
  exam_type_name: string;
  domain_id: string;
  domain_name: string;
};

export type TopicItem = {
  id: string;
  topic_name: string;
  course_id: string;
  course_name: string;
};

export type SubtopicItem = {
  id: string;
  subtopic_name: string;
  topic_id: string;
  topic_name: string;
};

const toggleBtn =
  "flex-1 border-2 border-black px-2 py-2 text-[10px] font-bold uppercase tracking-wide transition sm:text-xs";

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

function parseTimedExamName(value: string) {
  const match = value.trim().match(/^(.*)-\[(\d+)\]$/);
  if (!match) {
    return { title: value, mins: null as number | null };
  }
  return { title: match[1], mins: Number(match[2]) };
}

export function isTimedExamType(examTypeName: string) {
  const parsed = parseTimedExamName(examTypeName);
  return (
    parsed.mins != null || parsed.title.trim().toLowerCase() === "exam"
  );
}

function matchSubjectLevel(domainName: string) {
  const needle = domainName.trim().toLowerCase();
  const course =
    SUBJECT_COURSES.find((c) => c.title.trim().toLowerCase() === needle) ??
    SUBJECT_COURSES.find((c) =>
      needle.includes(c.title.trim().toLowerCase())
    ) ??
    null;
  return course?.level ?? null;
}

type StudyQuizSidebarProps = {
  domainId: string;
  selectedCourseId: string | null;
  onCourseChange: (course: CourseTier) => void;
  selectedTopicId: string | null;
  onTopicChange: (topic: TopicItem) => void;
  selectedSubtopicId: string | null;
  onSubtopicChange: (subtopic: SubtopicItem | null) => void;
  onSubtopicQueueChange?: (queue: SubtopicItem[]) => void;
  onAllSubtopicsComplete?: (done: boolean) => void;
  onExamTypeChange?: (examType: ExamTypeItem | null) => void;
  onAttemptNavigate?: (next: () => void) => void;
};

export default function StudyQuizSidebar({
  domainId,
  selectedCourseId,
  onCourseChange,
  selectedTopicId,
  onTopicChange,
  selectedSubtopicId,
  onSubtopicChange,
  onSubtopicQueueChange,
  onAllSubtopicsComplete,
  onExamTypeChange,
  onAttemptNavigate,
}: StudyQuizSidebarProps) {
  const router = useRouter();
  const [examTypes, setExamTypes] = useState<ExamTypeItem[]>([]);
  const [selectedExamTypeId, setSelectedExamTypeId] = useState<string | null>(
    null
  );
  const [examTypesLoading, setExamTypesLoading] = useState(true);
  const [examTypesError, setExamTypesError] = useState("");
  const [courses, setCourses] = useState<CourseTier[]>([]);
  const [topics, setTopics] = useState<TopicItem[]>([]);
  const [subtopicsByTopic, setSubtopicsByTopic] = useState<
    Record<string, SubtopicItem[]>
  >({});
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [topicsLoading, setTopicsLoading] = useState(false);
  const [coursesError, setCoursesError] = useState("");
  const [topicsError, setTopicsError] = useState("");

  const selectedExamType = useMemo(
    () => examTypes.find((item) => item.id === selectedExamTypeId) ?? null,
    [examTypes, selectedExamTypeId]
  );
  const examMode = selectedExamType
    ? isTimedExamType(selectedExamType.exam_type_name)
    : false;

  useEffect(() => {
    let isMounted = true;

    async function fetchExamTypes() {
      if (!domainId) return;
      setExamTypesLoading(true);
      setExamTypesError("");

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

        const fetched: ExamTypeItem[] = Array.isArray(result?.data?.examTypes)
          ? result.data.examTypes
          : [];

        if (!isMounted) return;
        setExamTypes(fetched);
        const first = fetched[0] ?? null;
        setSelectedExamTypeId(first?.id ?? null);
        onExamTypeChange?.(first);
      } catch (error) {
        if (isMounted) {
          setExamTypesError(
            error instanceof Error
              ? error.message
              : "Unable to load exam types."
          );
          setExamTypes([]);
          setSelectedExamTypeId(null);
          onExamTypeChange?.(null);
        }
      } finally {
        if (isMounted) setExamTypesLoading(false);
      }
    }

    fetchExamTypes();
    return () => {
      isMounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [domainId]);

  useEffect(() => {
    let isMounted = true;

    async function fetchCourses() {
      if (!selectedExamTypeId) {
        setCourses([]);
        setCoursesLoading(false);
        return;
      }

      setCoursesLoading(true);
      setCoursesError("");

      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/courses?examTypeId=${encodeURIComponent(selectedExamTypeId)}`,
          { headers: authHeaders() }
        );
        const result = await response.json();

        if (!response.ok || !result?.success) {
          throw new Error(result?.message || "Failed to load tiers.");
        }

        const fetched: CourseTier[] = Array.isArray(result?.data?.courses)
          ? result.data.courses
          : [];

        if (!isMounted) return;
        setCourses(fetched);
        if (fetched.length > 0) {
          const alreadySelected = fetched.find((c) => c.id === selectedCourseId);
          if (!alreadySelected) {
            onCourseChange(fetched[0]);
          }
        } else if (selectedCourseId) {
          onCourseChange({
            id: "",
            course_name: "",
            domain_id: domainId,
            domain_name: "",
            total_subtopics: 0,
            completed_subtopics: 0,
            progress_percentage: 0,
          });
        }
      } catch (error) {
        if (isMounted) {
          setCoursesError(
            error instanceof Error ? error.message : "Unable to load tiers."
          );
          setCourses([]);
        }
      } finally {
        if (isMounted) setCoursesLoading(false);
      }
    }

    fetchCourses();
    return () => {
      isMounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedExamTypeId]);

  useEffect(() => {
    let isMounted = true;

    async function fetchTopics() {
      if (!selectedCourseId || examMode) {
        setTopics([]);
        setSubtopicsByTopic({});
        onSubtopicQueueChange?.([]);
        return;
      }

      setTopicsLoading(true);
      setTopicsError("");
      setSubtopicsByTopic({});

      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/topics?courseId=${encodeURIComponent(selectedCourseId)}`,
          { headers: authHeaders() }
        );
        const result = await response.json();

        if (!response.ok || !result?.success) {
          throw new Error(result?.message || "Failed to load topics.");
        }

        const fetched: TopicItem[] = Array.isArray(result?.data?.topics)
          ? result.data.topics
          : [];

        if (!isMounted) return;
        setTopics(fetched);

        if (fetched.length > 0) {
          const alreadySelected = fetched.find((t) => t.id === selectedTopicId);
          if (!alreadySelected) {
            onTopicChange(fetched[0]);
          }
        } else {
          onTopicChange({
            id: "",
            topic_name: "",
            course_id: selectedCourseId,
            course_name: "",
          });
        }

        const subtopicEntries = await Promise.all(
          fetched.map(async (topic) => {
            try {
              const subRes = await fetch(
                `${process.env.NEXT_PUBLIC_API_URL}/api/subtopics?topicId=${encodeURIComponent(topic.id)}`,
                { headers: authHeaders() }
              );
              const subJson = await subRes.json();
              const list: SubtopicItem[] = Array.isArray(subJson?.data?.subtopics)
                ? subJson.data.subtopics
                : [];
              return [topic.id, list] as const;
            } catch {
              return [topic.id, []] as const;
            }
          })
        );

        if (isMounted) {
          const map = Object.fromEntries(subtopicEntries);
          setSubtopicsByTopic(map);

          const flatQueue = fetched.flatMap((topic) => map[topic.id] ?? []);
          onSubtopicQueueChange?.(flatQueue);

          let completedIds = new Set<string>();
          try {
            const progressRes = await fetch(
              `${process.env.NEXT_PUBLIC_API_URL}/api/progress/subtopics?courseId=${encodeURIComponent(selectedCourseId)}`,
              { headers: authHeaders() }
            );
            const progressJson = await progressRes.json();
            if (progressRes.ok && progressJson?.success) {
              const progressList = Array.isArray(progressJson?.data?.subtopics)
                ? progressJson.data.subtopics
                : [];
              completedIds = new Set(
                progressList
                  .filter(
                    (item: { completed?: boolean; subtopicId?: string }) =>
                      item.completed && item.subtopicId
                  )
                  .map(
                    (item: { subtopicId: string }) => item.subtopicId
                  )
              );
            }
          } catch {
            // Fall back to first subtopic if progress fetch fails
          }

          if (!isMounted) return;

          const resumeSubtopic =
            flatQueue.find((s) => !completedIds.has(s.id)) ?? null;
          const allDone = flatQueue.length > 0 && resumeSubtopic === null;

          if (resumeSubtopic) {
            const topic =
              fetched.find((t) => t.id === resumeSubtopic.topic_id) ?? {
                id: resumeSubtopic.topic_id,
                topic_name: resumeSubtopic.topic_name,
                course_id: selectedCourseId,
                course_name: "",
              };
            onTopicChange(topic);
            onSubtopicChange(resumeSubtopic);
            onAllSubtopicsComplete?.(false);
          } else if (allDone) {
            if (fetched[0]) onTopicChange(fetched[0]);
            onSubtopicChange(null);
            onAllSubtopicsComplete?.(true);
          } else {
            onSubtopicChange(null);
            onAllSubtopicsComplete?.(false);
          }
        }
      } catch (error) {
        if (isMounted) {
          setTopicsError(
            error instanceof Error ? error.message : "Unable to load topics."
          );
          setTopics([]);
        }
      } finally {
        if (isMounted) setTopicsLoading(false);
      }
    }

    fetchTopics();
    return () => {
      isMounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCourseId, examMode]);

  const domainName =
    courses[0]?.domain_name || examTypes[0]?.domain_name || "";
  const subjectLevel = useMemo(
    () => (domainName ? matchSubjectLevel(domainName) : null),
    [domainName]
  );
  const subjectLabel = [domainName, subjectLevel].filter(Boolean).join(", ");

  function runOrGuard(next: () => void) {
    if (onAttemptNavigate) {
      onAttemptNavigate(next);
      return;
    }
    next();
  }

  return (
    <aside className="flex h-full min-h-0 w-full shrink-0 flex-col border-b-2 border-black bg-[#F2F0E4] lg:h-auto lg:min-h-full lg:w-64 lg:border-b-0 lg:border-r-2 lg:bg-[#F2F0E4]">
      <div className="px-3 pt-4">
        {onAttemptNavigate ? (
          <button
            type="button"
            onClick={() => runOrGuard(() => router.push("/dashboard"))}
            className="inline-flex w-full items-center justify-center border-2 border-black bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-black shadow-[3px_3px_0_#000] transition hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[1px_1px_0_#000]"
          >
            ← Subjects
          </button>
        ) : (
          <Link
            href="/dashboard"
            className="inline-flex w-full items-center justify-center border-2 border-black bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-black shadow-[3px_3px_0_#000] transition hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[1px_1px_0_#000]"
          >
            ← Subjects
          </Link>
        )}
      </div>

      <div className="space-y-3 border-b-2 border-black p-3">
        {subjectLabel ? (
          <p className="text-[10px] font-bold uppercase tracking-wide text-black/50">
            {subjectLabel}
          </p>
        ) : null}

        {examTypesLoading ? (
          <p className="text-xs text-black/60">Loading exam types...</p>
        ) : examTypesError ? (
          <p className="text-xs text-[#DC2626]">{examTypesError}</p>
        ) : examTypes.length === 0 ? (
          <p className="text-xs text-black/60">No exam types found.</p>
        ) : (
          <div className="flex gap-2">
            {examTypes.map((examType) => {
              const parsed = parseTimedExamName(examType.exam_type_name);
              const isActive = selectedExamTypeId === examType.id;
              return (
                <button
                  key={examType.id}
                  type="button"
                  onClick={() => {
                    if (selectedExamTypeId === examType.id) return;
                    runOrGuard(() => {
                      setSelectedExamTypeId(examType.id);
                      onExamTypeChange?.(examType);
                    });
                  }}
                  className={`${toggleBtn} ${
                    isActive
                      ? "bg-black text-white"
                      : "bg-transparent text-black"
                  }`}
                >
                  {parsed.title}
                </button>
              );
            })}
          </div>
        )}

        <div>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-black/50">
            Tier
          </p>
          {coursesLoading ? (
            <p className="text-xs text-black/60">Loading tiers...</p>
          ) : coursesError ? (
            <p className="text-xs text-[#DC2626]">{coursesError}</p>
          ) : courses.length === 0 ? (
            <p className="text-xs text-black/60">No tiers found.</p>
          ) : (
            <div className="flex gap-2">
              {courses.map((course) => (
                <button
                  key={course.id}
                  type="button"
                  onClick={() => {
                    if (selectedCourseId === course.id) return;
                    runOrGuard(() => onCourseChange(course));
                  }}
                  className={`${toggleBtn} ${
                    selectedCourseId === course.id
                      ? "bg-[#DC2626] text-white"
                      : "bg-transparent text-black"
                  }`}
                >
                  {course.course_name}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {examMode ? (
          <div className="border-2 border-dashed border-black/30 px-3 py-4">
            <p className="text-xs leading-relaxed text-black/55">
              The practice exam covers every topic in this subject, so there&apos;s
              no need to pick one.
            </p>
          </div>
        ) : (
          <>
            <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-black/50">
              Topics
            </p>
            {topicsLoading ? (
              <p className="text-xs text-black/60">Loading topics...</p>
            ) : topicsError ? (
              <p className="text-xs text-[#DC2626]">{topicsError}</p>
            ) : topics.length === 0 ? (
              <p className="text-xs text-black/60">No topics for this tier.</p>
            ) : (
              <ul className="space-y-2">
                {topics.map((topic) => {
                  const isActive = topic.id === selectedTopicId;
                  const subtopics = subtopicsByTopic[topic.id] ?? [];
                  return (
                    <li key={topic.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onTopicChange(topic);
                          const subs = subtopicsByTopic[topic.id] ?? [];
                          onSubtopicChange(subs[0] ?? null);
                        }}
                        className={`flex w-full items-center justify-between border-2 border-black px-2.5 py-2 text-left text-xs font-bold transition ${
                          isActive
                            ? "bg-[#1D4ED8] text-white"
                            : "bg-transparent text-black hover:bg-white/70"
                        }`}
                      >
                        <span>{topic.topic_name}</span>
                        <span
                          className={
                            isActive ? "text-white/90" : "text-black/45"
                          }
                        >
                          {subtopics.length}Q
                        </span>
                      </button>
                      {isActive && subtopics.length > 0 && (
                        <ul className="mt-1.5 space-y-0.5 border-l-2 border-black pl-3">
                          {subtopics.map((sub) => (
                            <li key={sub.id}>
                              <button
                                type="button"
                                onClick={() => onSubtopicChange(sub)}
                                className={`w-full text-left text-[11px] transition ${
                                  selectedSubtopicId === sub.id
                                    ? "font-bold text-black"
                                    : "text-black/60 hover:text-black"
                                }`}
                              >
                                {sub.subtopic_name}
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </div>
    </aside>
  );
}

export function useStudyParams() {
  const searchParams = useSearchParams();
  const domainId = searchParams.get("subject") ?? "";
  return { domainId };
}
