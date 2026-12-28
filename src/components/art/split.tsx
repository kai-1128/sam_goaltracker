"use client";

import { sharePercents, type Balance } from "@/lib/nutrition";
import { useLit } from "../ui/use-lit";

/** Two slabs in the real proportion of meals, with a notch where 80/20 sits. */
export function Split({ balance, tall = false }: { balance: Balance; tall?: boolean }) {
  const shares = sharePercents(balance);
  const position = useLit(shares ? shares.healthy : 0);
  const at = shares ? position : 80;
  const empty = !shares;
  return (
    <div
      role="img"
      aria-label={shares ? `${shares.healthy}% healthy, ${shares.out}% eating out. The aim is 80 and 20.` : "No meals in this period yet. The aim is 80% healthy, 20% eating out."}
    >
      <div className={`flex gap-0.5 ${tall ? "h-52 md:h-80" : "h-36 md:h-48"}`}>
        <Slab size={at} value={shares?.healthy} ghost="80" name="Healthy" empty={empty} tone="bg-ivory text-night" />
        <Slab size={100 - at} value={shares?.out} ghost="20" name="Eating out" empty={empty} tone="bg-champagne text-night" />
      </div>
      <div className="relative mt-1 h-7" aria-hidden>
        <span className="absolute left-[80%] h-3 w-px -translate-x-px bg-sand" />
        <span className="figure absolute left-[80%] top-3 -translate-x-1/2 text-[0.6875rem] text-sand">80</span>
      </div>
    </div>
  );
}

function Slab({ size, value, ghost, name, empty, tone }: { size: number; value?: number; ghost: string; name: string; empty: boolean; tone: string }) {
  return (
    <div
      className={`relative min-w-0 overflow-hidden transition-[flex-grow] duration-[1400ms] ease-quiet ${empty ? "border border-line text-taupe" : tone}`}
      style={{ flexGrow: size, flexBasis: 0 }}
    >
      {(empty || size >= 14) && <span className="display absolute bottom-2.5 left-2.5 text-[2.75rem] md:bottom-4 md:left-4 md:text-7xl">{value ?? ghost}</span>}
      {size >= 35 && <span className="absolute top-3 left-3.5 text-[0.8125rem] whitespace-nowrap md:top-4 md:left-5">{name}</span>}
    </div>
  );
}
