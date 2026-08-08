"use client";

import { Suspense, useCallback, useMemo, useRef, useState } from "react";
import StudyQuizSidebar, {
  useStudyParams,
  isTimedExamType,
  type CourseTier,
  type ExamTypeItem,
  type TopicItem,
  type SubtopicItem,
} from "@/components/StudyQuizSidebar";
import StudyQuizView from "@/components/StudyQuizView";
import ExamPreTestView from "@/components/ExamPreTestView";
import PracticeExamView from "@/components/PracticeExamView";
import { SUBJECT_COURSES } from "@/lib/subjects";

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

function parseTimedExamName(value: string) {
  const match = value.trim().match(/^(.*)-\[(\d+)\]$/);
  if (!match) {
    return { title: value, mins: null as number | null };
  }
  return { title: match[1], mins: Number(match[2]) };
}

function StudySessionInner() {
  const { domainId } = useStudyParams();
  const [selectedCourse, setSelectedCourse] = useState<CourseTier | null>(null);
  const [selectedExamType, setSelectedExamType] = useState<ExamTypeItem | null>(
    null
  );
  const [selectedTopic, setSelectedTopic] = useState<TopicItem | null>(null);
  const [selectedSubtopic, setSelectedSubtopic] = useState<SubtopicItem | null>(
    null
  );
  const [subtopicQueue, setSubtopicQueue] = useState<SubtopicItem[]>([]);
  const [allTopicsDone, setAllTopicsDone] = useState(false);
  const [isSubmittingSubtopic, setIsSubmittingSubtopic] = useState(false);
  const [submitSubtopicError, setSubmitSubtopicError] = useState("");
  const [examStarted, setExamStarted] = useState(false);
  const leaveGuardRef = useRef<((next: () => void) => void) | null>(null);

  const examMode = selectedExamType
    ? isTimedExamType(selectedExamType.exam_type_name)
    : false;
  const examMins = selectedExamType
    ? parseTimedExamName(selectedExamType.exam_type_name).mins
    : null;

  const domainName = selectedCourse?.domain_name ?? "";
  const subjectLevel = useMemo(
    () => (domainName ? matchSubjectLevel(domainName) : null),
    [domainName]
  );

  const registerLeaveGuard = useCallback(
    (guard: ((next: () => void) => void) | null) => {
      leaveGuardRef.current = guard;
    },
    []
  );

  function attemptNavigate(next: () => void) {
    if (examStarted && leaveGuardRef.current) {
      leaveGuardRef.current(next);
      return;
    }
    next();
  }

  async function handleSubmitSubtopic() {
    if (!selectedSubtopic || isSubmittingSubtopic) return;

    setIsSubmittingSubtopic(true);
    setSubmitSubtopicError("");

    try {
      const accessToken = sessionStorage.getItem("accessToken");
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/progress/subtopics`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
          },
          body: JSON.stringify({
            subtopicId: selectedSubtopic.id,
            completed: true,
          }),
        }
      );
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          result?.message || "Failed to mark subtopic as complete."
        );
      }

      const currentIndex = subtopicQueue.findIndex(
        (s) => s.id === selectedSubtopic.id
      );
      const next = currentIndex >= 0 ? subtopicQueue[currentIndex + 1] : null;

      if (!next) {
        setSelectedSubtopic(null);
        setAllTopicsDone(true);
        return;
      }

      setAllTopicsDone(false);
      setSelectedTopic({
        id: next.topic_id,
        topic_name: next.topic_name,
        course_id: selectedCourse?.id ?? next.topic_id,
        course_name: selectedCourse?.course_name ?? "",
      });
      setSelectedSubtopic(next);
    } catch (error) {
      setSubmitSubtopicError(
        error instanceof Error
          ? error.message
          : "Unable to submit subtopic progress."
      );
    } finally {
      setIsSubmittingSubtopic(false);
    }
  }

  const currentQueueIndex = selectedSubtopic
    ? subtopicQueue.findIndex((s) => s.id === selectedSubtopic.id)
    : -1;
  const hasNextSubtopic =
    currentQueueIndex >= 0 && currentQueueIndex < subtopicQueue.length - 1;

  const showPreTest = examMode && !!selectedCourse && !examStarted;

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[#F2F0E4] lg:flex-row">
      <StudyQuizSidebar
        domainId={domainId}
        selectedCourseId={selectedCourse?.id ?? null}
        onCourseChange={(course) => {
          setSelectedCourse(course?.id ? course : null);
          setSelectedTopic(null);
          setSelectedSubtopic(null);
          setSubtopicQueue([]);
          setAllTopicsDone(false);
          setExamStarted(false);
        }}
        selectedTopicId={selectedTopic?.id || null}
        onTopicChange={(topic) => {
          if (!topic.id) {
            setSelectedTopic(null);
            setSelectedSubtopic(null);
            return;
          }
          setSelectedTopic(topic);
          setAllTopicsDone(false);
        }}
        selectedSubtopicId={selectedSubtopic?.id ?? null}
        onSubtopicChange={(sub) => {
          setSelectedSubtopic(sub);
          setAllTopicsDone(false);
        }}
        onSubtopicQueueChange={setSubtopicQueue}
        onAllSubtopicsComplete={setAllTopicsDone}
        onExamTypeChange={(examType) => {
          setSelectedExamType(examType);
          setExamStarted(false);
          if (examType && isTimedExamType(examType.exam_type_name)) {
            setSelectedTopic(null);
            setSelectedSubtopic(null);
            setSubtopicQueue([]);
            setAllTopicsDone(false);
          }
        }}
        onAttemptNavigate={examStarted ? attemptNavigate : undefined}
      />
      {showPreTest ? (
        <ExamPreTestView
          domainName={domainName}
          subjectLevel={subjectLevel}
          courseName={selectedCourse?.course_name ?? ""}
          timeMins={examMins}
          onBegin={() => setExamStarted(true)}
        />
      ) : examMode && examStarted && selectedCourse?.id ? (
        <PracticeExamView
          courseId={selectedCourse.id}
          courseName={selectedCourse.course_name}
          timeMins={examMins}
          onRegisterLeaveGuard={registerLeaveGuard}
        />
      ) : (
        <StudyQuizView
          domainId={domainId}
          courseId={selectedCourse?.id ?? null}
          courseName={selectedCourse?.course_name ?? ""}
          topicId={selectedTopic?.id || null}
          topicName={selectedTopic?.topic_name || "Topic"}
          topicTag={(selectedTopic?.topic_name || "TOPIC").toUpperCase()}
          subtopicId={selectedSubtopic?.id ?? null}
          subtopicName={selectedSubtopic?.subtopic_name ?? null}
          hasNextSubtopic={hasNextSubtopic}
          allSubtopicsDone={allTopicsDone}
          isSubmittingSubtopic={isSubmittingSubtopic}
          submitSubtopicError={submitSubtopicError}
          onSubmitSubtopic={handleSubmitSubtopic}
        />
      )}
    </div>
  );
}

export default function StudySession() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-0 flex-1 flex-col bg-[#F2F0E4] p-6">
          <p className="text-sm text-black/70">Loading quiz...</p>
        </div>
      }
    >
      <StudySessionInner />
    </Suspense>
  );
}
