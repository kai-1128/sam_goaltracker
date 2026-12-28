"use client";

import type { CSSProperties } from "react";
import { useLit } from "../ui/use-lit";

/** Rough set width in ems, so any target fills the page edge to edge. */
const ems = (text: string) => [...text].reduce((sum, c) => sum + (/\d/.test(c) ? 0.505 : c === "$" ? 0.55 : 0.25), 0);

/** The target figure, lit from the left by however much has been saved. */
export function LitAmount({ fraction, children }: { fraction: number; children: string }) {
  const lit = useLit(fraction);
  return (
    <span className="@container block">
      <span
        className="lit-text display -ml-[0.03em] inline-block pr-[0.05em] pb-[0.12em] leading-[0.85] whitespace-nowrap"
        style={{ "--lit": `${lit * 100}%`, fontSize: `${98.5 / ems(children)}cqw` } as CSSProperties}
      >
        {children}
      </span>
    </span>
  );
}
