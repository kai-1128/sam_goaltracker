import { addDays, endOfMonth, startOfMonth, startOfWeek } from "./dates";
import type { DayKey, Meal, MealCategory } from "./types";

export const CATEGORIES: { value: MealCategory; label: string; short: string }[] = [
  { value: "healthy", label: "Healthy / home-cooked", short: "Healthy" },
  { value: "out", label: "Eating out", short: "Eating out" },
  { value: "treat", label: "Snacks / treats", short: "Treat" },
];

export const TARGET = 0.8;

export interface Balance {
  healthy: number;
  out: number;
  treat: number;
  /** Healthy plus eating out. Treats are never part of the ratio. */
  counted: number;
  healthyShare: number | null;
  outShare: number | null;
}

export function balance(meals: Meal[]): Balance {
  const count = (c: MealCategory) => meals.filter((m) => m.category === c).length;
  const healthy = count("healthy");
  const out = count("out");
  const counted = healthy + out;
  return {
    healthy,
    out,
    treat: count("treat"),
    counted,
    healthyShare: counted ? healthy / counted : null,
    outShare: counted ? out / counted : null,
  };
}

/** Whole percentages that always add up to 100. */
export function sharePercents(b: Balance): { healthy: number; out: number } | null {
  if (b.healthyShare === null) return null;
  const healthy = Math.round(b.healthyShare * 100);
  return { healthy, out: 100 - healthy };
}

export const between = (meals: Meal[], start: DayKey, end: DayKey) =>
  meals.filter((m) => m.date >= start && m.date <= end);

/** Exact comparison in whole meals, avoiding floating point at the 80% line. */
export const isBalanced = (b: Balance) => b.counted > 0 && b.healthy * 5 >= b.counted * 4;

const PROGRESS_DAYS = 30;
const PROGRESS_MEALS = 20;

/**
 * An ongoing goal, so it looks at the last 30 days: how close the healthy share
 * is to 80%, easing in over the first 20 meals so one salad is not "100%".
 */
export function nutritionProgress(meals: Meal[], today: DayKey): number {
  const b = balance(between(meals, addDays(today, 1 - PROGRESS_DAYS), today));
  if (b.healthyShare === null) return 0;
  return Math.min(1, b.healthyShare / TARGET) * Math.min(1, b.counted / PROGRESS_MEALS);
}

export const WEEK_MIN = 7;
export const MONTH_MIN = 20;

/** Last day of the first finished period that held the balance, or null. */
function firstBalanced(
  meals: Meal[],
  today: DayKey,
  start: (d: DayKey) => DayKey,
  end: (s: DayKey) => DayKey,
  minimum: number,
): DayKey | null {
  const starts = [...new Set(meals.map((m) => start(m.date)))].sort();
  for (const s of starts) {
    const e = end(s);
    if (e >= today) continue;
    const b = balance(between(meals, s, e));
    if (b.counted >= minimum && isBalanced(b)) return e;
  }
  return null;
}

export const firstBalancedWeek = (meals: Meal[], today: DayKey) =>
  firstBalanced(meals, today, startOfWeek, (s) => addDays(s, 6), WEEK_MIN);

export const firstBalancedMonth = (meals: Meal[], today: DayKey) =>
  firstBalanced(meals, today, startOfMonth, endOfMonth, MONTH_MIN);

/** The day a seventh distinct day was logged. Days need not be in a row. */
export function firstWeekTracked(meals: Meal[]): DayKey | null {
  return [...new Set(meals.map((m) => m.date))].sort()[6] ?? null;
}
