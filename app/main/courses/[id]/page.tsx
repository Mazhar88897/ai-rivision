import Link from "next/link";
import { notFound } from "next/navigation";
import CourseAllAccessCard from "@/components/CourseAllAccessCard";
import { getSubjectCourse, SUBJECT_COURSES } from "@/lib/subjects";

type CoursePageProps = {
  params: Promise<{ id: string }>;
};

export function generateStaticParams() {
  return SUBJECT_COURSES.map((course) => ({ id: course.id }));
}

export default async function CourseDetailPage({ params }: CoursePageProps) {
  const { id } = await params;
  const course = getSubjectCourse(id);
  if (!course) notFound();

  const Icon = course.icon;
  const levelClass =
    course.level === "GCSE"
      ? "bg-[#7C3AED] text-white"
      : "bg-[#EA580C] text-white";

  return (
    <section className="bg-[#F2F0E4] py-10 sm:py-14">
      <div className="mx-auto max-w-6xl px-4">
        <Link
          href="/main/courses"
          className="inline-flex items-center border-2 border-black bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-black shadow-[3px_3px_0_#000] transition hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[1px_1px_0_#000]"
        >
          ← All subjects
        </Link>

        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-start lg:gap-10">
          <div>
            <div className="flex flex-wrap items-start gap-4">
              <div
                className="flex h-14 w-14 shrink-0 items-center justify-center border-2 border-black bg-white shadow-[3px_3px_0_#000]"
                style={{ color: course.iconColor }}
              >
                <Icon className="h-8 w-8" strokeWidth={1.75} />
              </div>
              <div className="min-w-0">
                <span
                  className={`inline-flex px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${levelClass}`}
                >
                  {course.level}
                </span>
                <h1 className="mt-2 text-3xl font-extrabold uppercase tracking-tight text-black sm:text-4xl">
                  {course.title}
                </h1>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-black/70">
                  {course.detailDescription}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              {course.tiers.map((tier) => (
                <span
                  key={tier}
                  className="inline-flex items-center justify-center border-2 border-black bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-black shadow-[2px_2px_0_#000]"
                >
                  {tier}
                </span>
              ))}
            </div>

            <div className="mt-8">
              <p className="text-sm font-semibold text-black">
                Topics covered (AQA-aligned)
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {course.topics.map((topic) => (
                  <span
                    key={topic}
                    className="inline-flex items-center justify-center border-2 border-black bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-black"
                  >
                    {topic}
                  </span>
                ))}
              </div>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-black/70">
                {course.topicsNote}
              </p>
            </div>
          </div>

          <CourseAllAccessCard />
        </div>
      </div>
    </section>
  );
}
