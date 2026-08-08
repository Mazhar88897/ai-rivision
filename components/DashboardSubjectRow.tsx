"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";

export type DashboardSubjectRowData = {
  id: string;
  name: string;
  meta: string;
  progress: number;
  progressColor: string;
  icon: LucideIcon;
  iconColor: string;
  studyHref: string;
};

const PROGRESS_COLORS = [
  "#1D4ED8",
  "#16A34A",
  "#DC2626",
  "#EA580C",
  "#7C3AED",
  "#0D9488",
  "#DB2777",
  "#CA8A04",
];

function pickRandomColor() {
  return PROGRESS_COLORS[Math.floor(Math.random() * PROGRESS_COLORS.length)];
}

export default function DashboardSubjectRow({
  subject,
}: {
  subject: DashboardSubjectRowData;
}) {
  const Icon = subject.icon;
  const [barColor, setBarColor] = useState(subject.progressColor);

  useEffect(() => {
    setBarColor(pickRandomColor());
  }, [subject.id]);

  return (
    <article className="flex flex-col gap-2.5 border-2 border-black bg-white px-3 py-2 shadow-[3px_3px_0_#000] sm:flex-row sm:items-center sm:gap-4 sm:px-3 sm:py-2">
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center"
          style={{ color: subject.iconColor }}
        >
          <Icon className="h-4 w-4" strokeWidth={2} />
        </div>
        <div className="min-w-0 leading-tight">
          <h3 className="text-sm font-extrabold text-black">{subject.name}</h3>
          <p className="text-[10px] text-black/55">{subject.meta}</p>
        </div>
      </div>

      <div className="w-full min-w-0 sm:w-36 sm:shrink-0">
        <div className="h-1.5 border border-black bg-[#E8E4D9]">
          <div
            className="h-full transition-all"
            style={{
              width: `${Math.min(100, Math.max(0, subject.progress))}%`,
              backgroundColor: barColor,
            }}
          />
        </div>
        <p className="mt-0.5 text-[10px] font-semibold leading-none text-black/60">
          {subject.progress}% done
        </p>
      </div>

      <Link
        href={subject.studyHref}
        className="inline-flex shrink-0 items-center justify-center border-2 border-black bg-[#1D4ED8] px-3.5 py-1 text-[9px] font-bold uppercase tracking-wide text-white shadow-[2px_2px_0_#000] transition hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[1px_1px_0_#000]"
      >
        Practice
      </Link>
    </article>
  );
}
