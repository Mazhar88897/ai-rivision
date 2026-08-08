import Link from "next/link";

const MONTHLY_FEATURES = [
  "Every subject & tier",
  "Cancel anytime",
  "Full AI marking",
];

const ANNUAL_FEATURES = [
  "Save £20 vs monthly",
  "Every subject & tier",
  "Full AI marking",
];

function PlanColumn({
  label,
  price,
  period,
  features,
  bestValue,
}: {
  label: string;
  price: string;
  period: string;
  features: string[];
  bestValue?: boolean;
}) {
  return (
    <div className="relative flex flex-col p-5 sm:p-6">
      {bestValue ? (
        <span className="absolute -top-3 left-5 border-2 border-black bg-[#DC2626] px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-white">
          Best value
        </span>
      ) : null}

      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-black/45">
        {label}
      </p>
      <p className="mt-2 flex items-baseline gap-0.5">
        <span className="text-3xl font-extrabold tracking-tight text-black sm:text-4xl">
          {price}
        </span>
        <span className="text-sm font-bold text-black/55">{period}</span>
      </p>

      <ul className="mt-4 flex-1 space-y-2">
        {features.map((feature) => (
          <li
            key={feature}
            className="flex items-start gap-2 text-sm text-black/80"
          >
            <span className="mt-0.5 font-bold text-black" aria-hidden>
              ✓
            </span>
            <span>{feature}</span>
          </li>
        ))}
      </ul>

      <Link
        href="/auth/register"
        className="mt-5 inline-flex w-full items-center justify-center border-2 border-black bg-[#1D4ED8] px-4 py-2.5 text-[10px] font-bold uppercase tracking-wide text-white shadow-[4px_4px_0_#000] transition hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0_#000] sm:text-xs"
      >
        Get started
      </Link>
    </div>
  );
}

export default function AllAccessFlipCard() {
  return (
    <div className="mt-8 overflow-hidden border-[3px] border-black bg-white shadow-[6px_6px_0_#000]">
      <div className="border-b-[3px] border-black bg-[#FACC15] px-5 py-5 sm:px-6 sm:py-6">
        <h3 className="text-2xl font-extrabold uppercase tracking-tight text-black sm:text-3xl">
          All access
        </h3>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-black/80">
          Every subject, every tier, GCSE &amp; A Level. Quizzes, AI marking, AI
          assistant and practice exams.
        </p>
      </div>

      <div className="grid md:grid-cols-2 md:divide-x-[3px] md:divide-black">
        <PlanColumn
          label="Monthly"
          price="£10"
          period="/mo"
          features={MONTHLY_FEATURES}
        />
        <div className="border-t-[3px] border-black md:border-t-0">
          <PlanColumn
            label="Annually"
            price="£100"
            period="/yr"
            features={ANNUAL_FEATURES}
            bestValue
          />
        </div>
      </div>
    </div>
  );
}
