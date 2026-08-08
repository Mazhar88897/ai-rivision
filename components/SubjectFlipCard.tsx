import Link from "next/link";
import type { SubjectCourse } from "@/lib/subjects";

type SubjectFlipCardProps = {
  course: SubjectCourse;
};

export default function SubjectFlipCard({ course }: SubjectFlipCardProps) {
  const levelClass =
    course.level === "GCSE"
      ? "bg-[#7C3AED] text-white"
      : "bg-[#EA580C] text-white";

  return (
    <Link
      href={course.href}
      className="group flex h-full flex-col border-[3px] border-black bg-white p-3 shadow-[5px_5px_0_#000] transition duration-200 hover:translate-x-[2px] hover:translate-y-[2px] hover:scale-[0.98] hover:bg-[#E8E4D9] hover:shadow-[3px_3px_0_#000] sm:p-3.5"
    >
      <span
        className={`inline-flex w-fit px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide ${levelClass}`}
      >
        {course.level}
      </span>

      <h3 className="mt-2.5 text-lg font-extrabold text-black">{course.title}</h3>

      <p className="mt-1.5 flex-1 text-[11px] leading-relaxed text-black/65 sm:text-xs">
        {course.description}
      </p>

      <div className="mt-3 grid grid-cols-2 gap-1.5">
        {course.tiers.map((tier) => (
          <span
            key={tier}
            className="inline-flex items-center justify-center border-[2.5px] border-black bg-white px-1.5 py-1 text-[9px] font-bold uppercase tracking-wide text-black"
          >
            {tier}
          </span>
        ))}
      </div>
    </Link>
  );
}
