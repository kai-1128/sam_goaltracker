"use client";

import { useEffect, useState } from "react";

/** Starts at zero and moves to the real value after first paint, so progress is seen to arrive. */
export function useLit(value: number): number {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setShown(value)));
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return shown;
}
