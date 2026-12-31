import { formatINR } from "@/lib/format";

export interface PrincipalInterestDonutProps {
  principal: number;
  totalInterest: number;
  principalSharePercent: number;
  interestSharePercent: number;
}

export function PrincipalInterestDonut({
  principal,
  totalInterest,
  principalSharePercent,
  interestSharePercent,
}: PrincipalInterestDonutProps) {
  const radius = 60;
  const circumference = 2 * Math.PI * radius;
  const principalLength = (principalSharePercent / 100) * circumference;
  const interestLength = Math.max(0, circumference - principalLength);

  return (
    <div className="flex flex-col items-center gap-5">
      <svg
        width="160"
        height="160"
        viewBox="0 0 160 160"
        role="img"
        aria-label={`Principal ${Math.round(principalSharePercent)} percent, Total Interest ${Math.round(interestSharePercent)} percent`}
        className="shrink-0"
      >
        <circle
          cx="80"
          cy="80"
          r={radius}
          fill="none"
          stroke="#F5F5F4"
          strokeWidth="16"
        />
        <circle
          cx="80"
          cy="80"
          r={radius}
          fill="none"
          stroke="#C2410C"
          strokeWidth="16"
          strokeDasharray={`${principalLength} ${circumference}`}
          transform="rotate(-90 80 80)"
        />
        {interestLength > 0.5 && (
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            stroke="#059669"
            strokeWidth="16"
            strokeDasharray={`${interestLength} ${circumference}`}
            strokeDashoffset={-principalLength}
            transform="rotate(-90 80 80)"
          />
        )}
        <text
          x="80"
          y="75"
          textAnchor="middle"
          className="fill-[#71717A] text-[10px] font-semibold uppercase tracking-wider"
        >
          Principal
        </text>
        <text
          x="80"
          y="96"
          textAnchor="middle"
          className="fill-[#18181B] text-[19px] font-extrabold"
        >
          {Math.round(principalSharePercent)}%
        </text>
      </svg>

      <div className="grid w-full grid-cols-1 gap-2.5 text-sm">
        <div className="flex items-center justify-between gap-3 rounded-xl bg-[#FAF9F6] px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="h-3 w-3 shrink-0 rounded-full bg-[#C2410C]" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#52525B]">Principal Amount</p>
              <p className="text-[11px] text-[#71717A]">
                {Math.round(principalSharePercent)}% of total
              </p>
            </div>
          </div>
          <p className="shrink-0 font-bold tabular-nums text-[#18181B]">
            {formatINR(principal)}
          </p>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-xl bg-[#FAF9F6] px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="h-3 w-3 shrink-0 rounded-full bg-[#059669]" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#52525B]">Total Interest</p>
              <p className="text-[11px] text-[#71717A]">
                {Math.round(interestSharePercent)}% of total
              </p>
            </div>
          </div>
          <p className="shrink-0 font-bold tabular-nums text-[#18181B]">
            {formatINR(totalInterest)}
          </p>
        </div>
      </div>
    </div>
  );
}
