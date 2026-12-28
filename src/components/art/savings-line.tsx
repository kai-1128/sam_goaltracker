"use client";

import { percent } from "@/lib/format";
import { MILESTONES } from "@/lib/savings";
import { useLit } from "../ui/use-lit";

/** A hairline with a point of light on it. `fraction` is already limited to 0–1. */
export function SavingsLine({ fraction, marks = false }: { fraction: number; marks?: boolean }) {
  const lit = useLit(fraction);
  return (
    <div role="progressbar" aria-label="Savings" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(fraction * 100)} aria-valuetext={percent(fraction)}>
      <div className="relative h-3">
        <div className="absolute inset-x-0 top-1/2 h-px bg-line" />
        <div
          className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-px origin-left bg-champagne transition-transform duration-[1600ms] ease-quiet"
          style={{ transform: `scaleX(${lit})` }}
        />
        {marks &&
          MILESTONES.map((m) => (
            <span key={m} className={`absolute top-0 h-3 w-px ${fraction * 100 >= m ? "bg-ivory" : "bg-taupe"}`} style={{ left: `calc(${m}% - ${m === 100 ? 1 : 0}px)` }} />
          ))}
      </div>
      {marks && (
        <div className="figure relative mt-1.5 h-4 text-[0.6875rem] text-sand" aria-hidden>
          {MILESTONES.map((m) => (
            <span key={m} className={`absolute ${m === 100 ? "right-0" : "-translate-x-1/2"}`} style={m === 100 ? undefined : { left: `${m}%` }}>{m}%</span>
          ))}
        </div>
      )}
    </div>
  );
}
