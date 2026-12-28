"use client";

import { percent } from "@/lib/format";
import { useLit } from "../ui/use-lit";

/**
 * A single "1" hanging from a bar, lit from the floor up. Only an actual
 * pull-up lights all of it.
 */
export function One({ progress, className = "" }: { progress: number; className?: string }) {
  const lit = useLit(progress);
  const glyph = { fontFamily: "var(--font-serif)", fontSize: 411, fontVariationSettings: '"opsz" 28', textAnchor: "middle" as const };
  return (
    <svg viewBox="0 0 300 326" role="img" aria-label={`Progress towards the first pull-up: ${percent(progress)}`} className={className}>
      <defs>
        <clipPath id="one-lit">
          <rect
            width="300"
            height="326"
            style={{ transform: `translateY(${326 - 308 * lit}px)`, transition: "transform 1.8s var(--ease-quiet)" }}
          />
        </clipPath>
      </defs>
      <text x="150" y="322" style={glyph} fill="#37312c">1</text>
      <text x="150" y="322" style={glyph} fill="var(--color-ivory)" clipPath="url(#one-lit)">1</text>
      <rect x="0" y="12" width="300" height="3" fill="var(--color-champagne)" />
    </svg>
  );
}
