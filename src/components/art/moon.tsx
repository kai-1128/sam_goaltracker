import type { Mood } from "@/lib/types";

export const MOODS: { value: Mood; label: string }[] = [
  { value: 1, label: "Low" },
  { value: 2, label: "Tired" },
  { value: 3, label: "Steady" },
  { value: 4, label: "Good" },
  { value: 5, label: "Glowing" },
];

export const moodLabel = (mood: Mood) => MOODS[mood - 1].label;

/** How much of the moon is showing, from a thin crescent to full. */
const LIT: Record<Mood, number> = { 1: 0.1, 2: 0.3, 3: 0.5, 4: 0.75, 5: 1 };

export function Moon({ mood, size = 24 }: { mood: Mood | null; size?: number }) {
  const lit = mood ? LIT[mood] : 0;
  const rx = Math.abs(1 - 2 * lit) * 10;
  // Right half of the disc, then back along the edge of the shadow.
  const path = `M12 2 A10 10 0 0 1 12 22 A${rx} 10 0 0 ${lit > 0.5 ? 1 : 0} 12 2 Z`;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="12" r="10" fill="var(--color-espresso)" stroke="var(--color-taupe)" strokeWidth="0.5" />
      {lit === 1 ? <circle cx="12" cy="12" r="10" fill="var(--color-ivory)" /> : lit > 0 && <path d={path} fill="var(--color-ivory)" />}
    </svg>
  );
}
