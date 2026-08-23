import Link from "next/link";

const PILLARS = [
  {
    title: "Clarity first",
    description:
      "Questions, mark schemes, and feedback written so you know exactly what earns the marks.",
  },
  {
    title: "Practice that sticks",
    description:
      "Free-text answers marked for meaning — not keywords — with model answers when you need them.",
  },
  {
    title: "Progress you can see",
    description:
      "Results history, scores, and shortcomings so every session shows where to improve next.",
  },
];

const STEPS = [
  {
    number: "01",
    title: "Pick your subject",
    description:
      "Choose GCSE or A Level subjects — Foundation, Higher, AS, or A Level tiers load to match.",
  },
  {
    number: "02",
    title: "Practise free-text",
    description:
      "Write real answers. Get AI marking against mark schemes, plus an assistant if you get stuck.",
  },
  {
    number: "03",
    title: "Review & improve",
    description:
      "Track scores by course, revisit unanswered questions, and close gaps before exam day.",
  },
];

export default function AboutPage() {
  return (
    <section className="bg-[#F2F0E4] py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4">
        <div className="mb-10 max-w-3xl">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#DC2626] sm:text-xs">
            About us
          </p>
          <h1 className="mt-2 text-2xl font-extrabold uppercase leading-tight tracking-tight text-black sm:text-3xl lg:text-4xl">
            Exam practice that marks like a teacher
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-black/70">
            Examology helps students practise free-text exam questions with
            instant AI marking, model answers, and a clear results history.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <div className="border-2 border-black bg-white p-5 shadow-[6px_6px_0_#000] sm:p-6">
            <h2 className="text-sm font-extrabold uppercase tracking-wide text-black">
              Why we built Examology
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-black/80">
              Past papers are useful — but waiting days for feedback is not.
              Examology gives you unlimited practice with marking that reads for
              meaning against real mark schemes, so you learn what full marks
              look like while the topic is still fresh.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-black/80">
              Pick a subject or go all-access, choose your tier, and work through
              topics and subtopics at your pace. An AI assistant is there when
              you need a hint — without spoiling the full answer.
            </p>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              {[
                { value: "AI", label: "Marking" },
                { value: "GCSE", label: "& A Level" },
                { value: "Live", label: "Feedback" },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="border-2 border-black bg-white px-2 py-4 text-center shadow-[4px_4px_0_#000]"
                >
                  <p className="text-lg font-extrabold text-black sm:text-xl">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-[10px] font-bold uppercase tracking-wide text-black/60">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>

            <div className="border-2 border-black bg-[#FACC15] p-5 shadow-[6px_6px_0_#000]">
              <p className="text-[10px] font-bold uppercase tracking-wide text-black/70">
                Our pillars
              </p>
              <ul className="mt-3 space-y-3">
                {PILLARS.map((pillar) => (
                  <li key={pillar.title}>
                    <p className="text-sm font-extrabold text-black">
                      {pillar.title}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-black/75 sm:text-sm">
                      {pillar.description}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <section className="mt-14">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#DC2626] sm:text-xs">
            How it helps
          </p>
          <h2 className="mt-2 text-xl font-extrabold uppercase tracking-tight text-black sm:text-2xl">
            From signup to stronger answers
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {STEPS.map((step) => (
              <div
                key={step.number}
                className="border-2 border-black bg-white p-5 shadow-[4px_4px_0_#000]"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center border-2 border-black bg-[#FACC15] text-xs font-extrabold shadow-[2px_2px_0_#000]">
                  {step.number}
                </span>
                <h3 className="mt-3 text-sm font-extrabold text-black">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-black/75 sm:text-sm">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-14 border-2 border-black bg-white p-5 shadow-[6px_6px_0_#000] sm:p-6">
          <h2 className="text-sm font-extrabold uppercase tracking-wide text-black">
            Our promise
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-black/80">
            Every practice session should leave you clearer than when you
            started — what you got right, what cost marks, and what a full-mark
            answer looks like. No fluff, no keyword games: honest feedback you
            can act on before the real exam.
          </p>
          <div className="mt-6">
            <Link
              href="/auth/register"
              className="inline-flex items-center justify-center border-2 border-black bg-[#1D4ED8] px-6 py-2.5 text-[10px] font-bold uppercase tracking-wide text-white shadow-[4px_4px_0_#000] transition hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0_#000] sm:text-xs"
            >
              Get started
            </Link>
          </div>
        </section>
      </div>
    </section>
  );
}
