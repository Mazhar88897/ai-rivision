"use client";

const beginBtn =
  "inline-flex items-center justify-center border-2 border-black bg-[#DC2626] px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-white shadow-[4px_4px_0_#000] transition hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#000]";

type ExamPreTestViewProps = {
  domainName: string;
  subjectLevel: string | null;
  courseName: string;
  timeMins: number | null;
  onBegin: () => void;
};

export default function ExamPreTestView({
  domainName,
  subjectLevel,
  courseName,
  timeMins,
  onBegin,
}: ExamPreTestViewProps) {
  const parenthetical = [subjectLevel || domainName, courseName]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="flex min-h-0 flex-1 items-start justify-center overflow-y-auto p-4 sm:p-8">
      <div className="w-full max-w-2xl border-2 border-black bg-white p-6 shadow-[8px_8px_0_#000] sm:p-8">
        <h1 className="text-2xl font-extrabold uppercase tracking-tight text-black sm:text-3xl">
          Before you begin
        </h1>

        <div className="mt-5 border-2 border-dashed border-[#DC2626] bg-[#FEF2F2] px-4 py-3">
          <p className="text-sm font-semibold text-[#DC2626]">
            This is a practice exam for revision purposes, it is not a real exam
            and your result has no official standing.
          </p>
        </div>

        <p className="mt-5 text-sm leading-relaxed text-black/80">
          You are about to start a timed practice paper on{" "}
          <span className="font-bold text-black">
            {domainName || "this subject"}
          </span>
          {parenthetical ? (
            <>
              {" "}
              <span className="text-black/70">({parenthetical})</span>
            </>
          ) : null}
          .
        </p>

        <ul className="mt-5 list-disc space-y-2.5 pl-5 text-sm leading-relaxed text-black/80">
          <li>
            You will have{" "}
            <span className="font-bold text-black">
              {timeMins != null ? `${timeMins} minutes` : "a set time"}
            </span>{" "}
            on the clock once you begin.
          </li>
          <li>
            You can move back and forward between questions, change answers, and
            flag any to revisit.
          </li>
          <li>
            You can submit at any time, unanswered questions will simply score
            zero.
          </li>
          <li>The exam auto-submits if the timer runs out.</li>
          <li>
            Free-text answers are marked the same way as in quizzes, against a
            real mark scheme.
          </li>
        </ul>

        <div className="mt-8">
          <button type="button" onClick={onBegin} className={beginBtn}>
            Begin practice exam
          </button>
        </div>
      </div>
    </div>
  );
}
