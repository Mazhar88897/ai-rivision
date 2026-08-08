"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
// import StudyPlanner from "@/components/StudyPlanner";
import DashboardSubjectRow, {
  type DashboardSubjectRowData,
} from "@/components/DashboardSubjectRow";
import { SUBJECT_COURSES } from "@/lib/subjects";
import { Atom, BookOpen } from "lucide-react";

type Domain = {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
  total_subtopics: number;
  completed_subtopics: number;
  progress_percentage: number;
};

const FALLBACK_COLORS = ["#1D4ED8", "#16A34A", "#EAB308", "#DC2626", "#7C3AED"];

function matchCourse(domainName: string) {
  const needle = domainName.trim().toLowerCase();
  return (
    SUBJECT_COURSES.find((c) => c.title.trim().toLowerCase() === needle) ??
    SUBJECT_COURSES.find((c) =>
      needle.includes(c.title.trim().toLowerCase())
    ) ??
    null
  );
}

export default function StudentDashboard() {
  const [domains, setDomains] = useState<Domain[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function fetchDomains() {
      setIsLoading(true);
      setErrorMessage("");

      try {
        const accessToken = sessionStorage.getItem("accessToken");
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/domains`,
          {
            headers: {
              "Content-Type": "application/json",
              ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
            },
          }
        );

        const result = await response.json();

        if (!response.ok || !result?.success) {
          throw new Error(result?.message || "Failed to load subjects.");
        }

        const list: Domain[] = Array.isArray(result?.data?.domains)
          ? result.data.domains
          : [];

        if (isMounted) setDomains(list);
      } catch (error) {
        if (isMounted) {
          setErrorMessage(
            error instanceof Error ? error.message : "Unable to fetch subjects."
          );
          setDomains([]);
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    fetchDomains();

    return () => {
      isMounted = false;
    };
  }, []);

  const sections = useMemo(() => {
    const levels: Array<"GCSE" | "A LEVEL" | "Subjects"> = [
      "GCSE",
      "A LEVEL",
      "Subjects",
    ];

    const rowsByLevel: Record<string, DashboardSubjectRowData[]> = {
      GCSE: [],
      "A LEVEL": [],
      Subjects: [],
    };

    domains.forEach((domain, index) => {
      const course = matchCourse(domain.name);
      const topicCount = domain.total_subtopics ?? 0;
      const tiersLabel = course
        ? course.tiers.join(" & ")
        : "quizzes & practice exams";
      const level = course?.level ?? "Subjects";

      const row: DashboardSubjectRowData = {
        id: domain.id,
        name: domain.name,
        meta:
          topicCount === 1
            ? `1 topic · ${tiersLabel}`
            : `${topicCount} topics · ${tiersLabel}`,
        progress: Math.round(domain.progress_percentage ?? 0),
        progressColor:
          course?.iconColor ?? FALLBACK_COLORS[index % FALLBACK_COLORS.length],
        icon: course?.icon ?? (index % 2 === 0 ? BookOpen : Atom),
        iconColor:
          course?.iconColor ?? FALLBACK_COLORS[index % FALLBACK_COLORS.length],
        studyHref: `/dashboard/study?subject=${encodeURIComponent(domain.id)}`,
      };

      rowsByLevel[level].push(row);
    });

    return levels
      .filter((level) => rowsByLevel[level].length > 0)
      .map((level) => ({ level, rows: rowsByLevel[level] }));
  }, [domains]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold uppercase tracking-tight text-black sm:text-3xl">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-black/65">
            All access, every subject unlocked
          </p>
        </div>
        <Link
          href="/dashboard/results"
          className="border-2 border-black bg-white px-4 py-2 text-[10px] font-bold uppercase tracking-wide text-black shadow-[3px_3px_0_#000] transition hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[1px_1px_0_#000] sm:text-xs"
        >
          Results history
        </Link>
      </div>

      {/* <StudyPlanner /> */}

      {isLoading ? (
        <p className="text-sm text-black/65">Loading subjects...</p>
      ) : errorMessage ? (
        <p className="text-sm text-[#DC2626]">{errorMessage}</p>
      ) : domains.length === 0 ? (
        <p className="text-sm text-black/65">No subjects available yet.</p>
      ) : (
        <div className="space-y-8">
          {sections.map(({ level, rows }) => (
            <section key={level} className="space-y-3">
              <span
                className={`inline-flex px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white ${
                  level === "A LEVEL"
                    ? "bg-[#EA580C]"
                    : level === "GCSE"
                      ? "bg-[#7C3AED]"
                      : "bg-[#1D4ED8]"
                }`}
              >
                {level}
              </span>
              <div className="space-y-2">
                {rows.map((subject) => (
                  <DashboardSubjectRow key={subject.id} subject={subject} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
