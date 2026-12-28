import { exerciseName } from "./fitness";
import { money } from "./format";
import { CATEGORIES } from "./nutrition";
import type { AppData, DayKey } from "./types";

export interface Activity {
  id: string;
  date: DayKey;
  createdAt: string;
  title: string;
  detail: string;
  href: string;
}

export function recentActivity(data: AppData, limit: number): Activity[] {
  const base = ({ id, date, createdAt }: { id: string; date: DayKey; createdAt: string }) => ({ id, date, createdAt });
  return [
    ...data.workouts.map((w) => ({
      ...base(w),
      title: "Workout",
      detail: [...new Set(w.exercises.map((e) => exerciseName(e.type)))].join(", "),
      href: "/fitness",
    })),
    ...data.meals.map((m) => ({
      ...base(m),
      title: m.name,
      detail: CATEGORIES.find((c) => c.value === m.category)!.short,
      href: "/nutrition",
    })),
    ...data.transactions.map((t) => ({
      ...base(t),
      title: `${t.type === "deposit" ? "Saved" : "Took out"} ${money(t.cents)}`,
      detail: t.description,
      href: "/savings",
    })),
    // Journal entries stay private: only the fact that she wrote is shown.
    ...data.journal.map((j) => ({ ...base(j), title: "Midnight thoughts", detail: "A new page", href: "/journal" })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit);
}
