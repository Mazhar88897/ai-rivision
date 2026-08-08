"use client";

import Link from "next/link";
import { useState } from "react";

const TICKER_ITEMS = [
  "GCSE CHEMISTRY",
  "GCSE PHYSICS",
  "A LEVEL MATHS",
  "A LEVEL BIOLOGY",
  "A LEVEL CHEMISTRY",
  "A LEVEL PHYSICS",
  "GCSE MATHS",
  "GCSE BIOLOGY",
];

type PreviewTab = "quiz" | "practice" | "assistant";

function TickerStrip({ stripId }: { stripId: string }) {
  const items = [...TICKER_ITEMS, ...TICKER_ITEMS];
  return (
    <div className="ticker-strip" aria-hidden={stripId === "b"}>
      {items.map((item, index) => (
        <span key={`${stripId}-${item}-${index}`} className="ticker-item">
          ★ {item}
        </span>
      ))}
    </div>
  );
}

function QuizPanel() {
  return (
    <div className="border-2 border-black bg-white p-3 sm:p-4">
      <p className="text-[10px] font-bold uppercase tracking-wide text-[#DC2626]">
        Quiz · Algebra · GCSE Maths · Higher
      </p>
      <p className="mt-3 text-sm font-extrabold leading-snug text-black sm:text-base">
        Factorise fully: 6x² + 9x{" "}
        <span className="font-bold text-black/50">2 marks</span>
      </p>
      <div className="mt-3 border-2 border-black bg-[#F2F0E4] px-3 py-2 text-sm font-semibold text-black">
        3x(2x + 3)
      </div>
      <div className="mt-3 space-y-1.5 border-t border-dashed border-black/30 pt-3 text-xs leading-relaxed text-black sm:text-sm">
        <p>
          <span className="font-extrabold">2/2 marks.</span> The highest common
          factor 3x is correctly identified and factored out, giving 3x(2x + 3).
        </p>
        <p className="font-bold">
          AI marking found: matched: 3x, 2x + 3
        </p>
      </div>
      <div className="mt-3 border-2 border-[#16A34A] bg-[#DCFCE7] px-3 py-2">
        <p className="text-[10px] font-extrabold uppercase tracking-wide text-[#15803D]">
          Model answer
        </p>
        <p className="mt-1 text-sm font-semibold text-black">3x(2x + 3)</p>
      </div>
    </div>
  );
}

function PracticePanel() {
  return (
    <div className="border-2 border-black bg-white p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[10px] font-bold uppercase tracking-wide text-[#DC2626]">
          Practice exam · GCSE Biology · Higher
        </p>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-semibold text-black/60">
            Question 3 of 8
          </span>
          <span className="border-2 border-black bg-black px-2 py-0.5 text-[10px] font-bold tabular-nums text-white">
            42:17
          </span>
        </div>
      </div>
      <p className="mt-3 text-sm font-extrabold leading-snug text-black sm:text-base">
        Explain why the heart rate increases during exercise.{" "}
        <span className="font-bold text-black/50">3 marks</span>
      </p>
      <div className="mt-3 min-h-[88px] border-2 border-black bg-[#F2F0E4] px-3 py-2.5 text-xs leading-relaxed text-black/70 sm:text-sm">
        Muscles need more oxygen and glucose during exercise…
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1">
          {[true, true, false, false, false].map((done, i) => (
            <span
              key={i}
              className={`h-3 w-3 border-2 border-black ${
                done ? "bg-[#16A34A]" : "bg-white"
              }`}
            />
          ))}
        </div>
        <div className="flex gap-2">
          <span className="border-2 border-black bg-white px-2.5 py-1 text-[9px] font-bold uppercase shadow-[2px_2px_0_#000]">
            ← Back
          </span>
          <span className="border-2 border-black bg-white px-2.5 py-1 text-[9px] font-bold uppercase shadow-[2px_2px_0_#000]">
            Next →
          </span>
        </div>
      </div>
    </div>
  );
}

function AssistantPanel() {
  return (
    <div className="border-2 border-black bg-white p-3 sm:p-4">
      <p className="text-[10px] font-bold uppercase tracking-wide text-[#DC2626]">
        AI assistant · Chemistry · A Level
      </p>
      <div className="mt-3 space-y-2.5">
        <div className="border-2 border-black bg-[#F2F0E4] px-3 py-2 text-xs leading-relaxed text-black shadow-[2px_2px_0_#000] sm:text-sm">
          I&apos;m stuck on this question about equilibrium. Can you help?
        </div>
        <div className="ml-4 border-2 border-black bg-[#DC2626] px-3 py-2 text-xs leading-relaxed text-white shadow-[2px_2px_0_#000] sm:ml-8 sm:text-sm">
          Think about Le Chatelier&apos;s principle. If you increase the
          pressure, which direction does the equilibrium shift to reduce it?
        </div>
        <div className="border-2 border-black bg-[#F2F0E4] px-3 py-2 text-xs leading-relaxed text-black shadow-[2px_2px_0_#000] sm:text-sm">
          Toward the side with fewer moles of gas. Now apply that to the
          equation in front of you.
        </div>
      </div>
    </div>
  );
}

function HeroPreview() {
  const [tab, setTab] = useState<PreviewTab>("quiz");

  const tabs: Array<{ id: PreviewTab; label: string }> = [
    { id: "quiz", label: "Quiz" },
    { id: "practice", label: "Practice exam" },
    { id: "assistant", label: "AI assistant" },
  ];

  return (
    <div className="w-full max-w-lg -rotate-2 border-2 border-black bg-white p-4 shadow-[8px_8px_0_#000] sm:p-5">
      <span className="mb-3 inline-block border border-dashed border-[#DC2626] px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-[#DC2626]">
        Preview
      </span>

      <div className="flex flex-wrap gap-1.5">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`border-2 border-black px-2.5 py-1.5 text-[9px] font-extrabold uppercase tracking-wide shadow-[2px_2px_0_#000] transition hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[1px_1px_0_#000] ${
              tab === item.id
                ? "bg-[#DC2626] text-white"
                : "bg-white text-black"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-4">
        {tab === "quiz" ? <QuizPanel /> : null}
        {tab === "practice" ? <PracticePanel /> : null}
        {tab === "assistant" ? <AssistantPanel /> : null}
      </div>
    </div>
  );
}

export default function Hero() {
  return (
    <section className="flex min-h-[calc(100vh-4rem)] flex-col border-b-2 border-black bg-[#F2F0E4] font-sans">
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-4 py-12 sm:px-6 lg:flex-row lg:items-center lg:gap-12 lg:px-8 lg:py-16">
        <div className="flex flex-1 flex-col justify-center">
          <h1 className="max-w-xl text-[2rem] font-extrabold uppercase leading-[1.05] tracking-tight text-black sm:text-[2.75rem] lg:text-[3.25rem]">
            Practice like it&apos;s the real exam.
          </h1>

          <p className="mt-5 max-w-lg text-sm leading-relaxed text-black/80 sm:text-base">
            Free-text answers marked by AI against real mark schemes — with
            feedback, a model answer, and an assistant when you&apos;re stuck.
            Built for GCSE and A Level.
          </p>

          <p className="mt-4 max-w-lg text-[10px] font-extrabold uppercase tracking-wide text-[#DC2626] sm:text-xs">
            Quizzes, AI marking, AI assistant and practice exams.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3 sm:gap-4">
            <Link
              href="/auth/register"
              className="inline-flex items-center justify-center border-2 border-black bg-[#1D4ED8] px-6 py-3 text-xs font-bold uppercase tracking-wide text-white shadow-[4px_4px_0_#000] transition hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0_#000] sm:px-8 sm:text-sm"
            >
              Get started
            </Link>
            <Link
              href="/main/courses"
              className="inline-flex items-center justify-center border-2 border-black bg-white px-6 py-3 text-xs font-bold uppercase tracking-wide text-black shadow-[4px_4px_0_#000] transition hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0_#000] sm:px-8 sm:text-sm"
            >
              See subjects &amp; pricing
            </Link>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center lg:justify-end">
          <HeroPreview />
        </div>
      </div>

      <div className="ticker-viewport border-t-2 border-black bg-black py-3">
        <div className="ticker-track" aria-label="Featured subjects">
          <TickerStrip stripId="a" />
          <TickerStrip stripId="b" />
        </div>
      </div>
    </section>
  );
}
