import Link from "next/link";

type PlanProps = {
  label: string;
  price: string;
  period: string;
  features: string[];
  bestValue?: boolean;
};

function Plan({ label, price, period, features, bestValue }: PlanProps) {
  return (
    <div className="relative flex flex-col p-4 sm:p-5">
      {bestValue ? (
        <span className="absolute -top-3 right-4 border-2 border-black bg-[#DC2626] px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-white">
          Best value
        </span>
      ) : null}
      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-black/45">
        {label}
      </p>
      <p className="mt-1.5 flex items-baseline gap-0.5">
        <span className="text-3xl font-extrabold tracking-tight text-black">
          {price}
        </span>
        <span className="text-sm font-bold text-black/55">{period}</span>
      </p>
      <ul className="mt-3 flex-1 space-y-1.5">
        {features.map((feature) => (
          <li key={feature} className="flex gap-2 text-sm text-black/80">
            <span className="font-bold text-black" aria-hidden>
              ✓
            </span>
            <span>{feature}</span>
          </li>
        ))}
      </ul>
      <Link
        href="/auth/register"
        className="mt-4 inline-flex w-full items-center justify-center border-2 border-black bg-[#1D4ED8] px-4 py-2.5 text-[10px] font-bold uppercase tracking-wide text-white shadow-[4px_4px_0_#000] transition hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0_#000]"
      >
        Get started
      </Link>
    </div>
  );
}

export default function CourseAllAccessCard() {
  return (
    <div className="border-[3px] border-black bg-white shadow-[6px_6px_0_#000]">
      <div className="border-b-[3px] border-black bg-[#FACC15] px-4 py-3 sm:px-5">
        <p className="text-sm font-extrabold text-black sm:text-base">
          Unlock all 8 subjects with All Access:
        </p>
      </div>
      <div className="grid sm:grid-cols-2 sm:divide-x-[3px] sm:divide-black">
        <Plan
          label="Monthly"
          price="£10"
          period="/mo"
          features={["Every subject & tier", "Cancel anytime"]}
        />
        <div className="border-t-[3px] border-black sm:border-t-0">
          <Plan
            label="Annually"
            price="£100"
            period="/yr"
            features={["Save £20 vs monthly", "Every subject & tier"]}
            bestValue
          />
        </div>
      </div>
    </div>
  );
}
