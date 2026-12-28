import { daysBetween } from "./dates";
import type { DayKey } from "./types";

const LINES = [
  "A little progress goes a long way.",
  "Slow progress is still progress.",
  "One day closer to the person you're becoming.",
  "Discipline looks good on you.",
  "Consistency is its own kind of luxury.",
  "Make today count.",
];

/** Occasional by design: roughly two days in three say something. */
export function messageFor(day: DayKey): string | null {
  const n = daysBetween("2026-01-01", day);
  if (((n % 3) + 3) % 3 === 2) return null;
  const spoken = Math.floor(n / 3) * 2 + (((n % 3) + 3) % 3);
  return LINES[((spoken % LINES.length) + LINES.length) % LINES.length];
}
