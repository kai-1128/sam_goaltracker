import { firstPullUp } from "./fitness";
import { money } from "./format";
import { firstBalancedMonth, firstBalancedWeek, firstWeekTracked } from "./nutrition";
import { milestoneCents, reachedAt, type Reached } from "./savings";
import type { AppData, DayKey } from "./types";

export interface Achievement {
  id: string;
  group: "Fitness" | "Nutrition" | "Savings";
  title: string;
  detail: string;
  unlocked: boolean;
  /** Null when locked, or when Sam was already past it on day one. */
  date: DayKey | null;
}

/**
 * Worked out from the logs every time, never stored, so an achievement can only
 * exist if the entries behind it do.
 */
export function achievements(data: AppData, today: DayKey): Achievement[] {
  const { workouts, meals, transactions, settings } = data;
  const days = workouts.map((w) => w.date).sort();
  const on = (date: DayKey | null | undefined): Reached => (date ? { date } : null);
  const make = (
    id: string,
    group: Achievement["group"],
    title: string,
    detail: string,
    reached: Reached,
  ): Achievement => ({ id, group, title, detail, unlocked: reached !== null, date: reached?.date ?? null });

  const target = money(settings.targetCents);
  const savings = (id: string, title: string, detail: string, cents: number) =>
    make(id, "Savings", title, detail, settings.savingsReady || transactions.length ? reachedAt(transactions, settings, cents) : null);

  return [
    make("workout-1", "Fitness", "First workout", "You showed up.", on(days[0])),
    make("workout-5", "Fitness", "Five workouts", "Starting to look like a habit.", on(days[4])),
    make("workout-10", "Fitness", "Ten workouts", "Double digits.", on(days[9])),
    make("pullup-1", "Fitness", "First pull-up", "One, unassisted. The whole point.", on(firstPullUp(workouts))),

    make("meals-week", "Nutrition", "First week tracked", "Meals logged on seven different days.", on(firstWeekTracked(meals))),
    make("balance-week", "Nutrition", "A balanced week", "80/20, Monday to Sunday, over at least seven meals.", on(firstBalancedWeek(meals, today))),
    make("balance-month", "Nutrition", "A balanced month", "80/20 for a full month, over at least twenty meals.", on(firstBalancedMonth(meals, today))),

    savings("saved-1000", "First $1,000", "Four figures.", 100_000),
    savings("saved-10", "10% saved", `The first tenth of ${target}.`, milestoneCents(settings, 10)),
    savings("saved-25", "25% saved", "A quarter of the way.", milestoneCents(settings, 25)),
    savings("saved-50", "50% saved", "Closer to the end than the start.", milestoneCents(settings, 50)),
    savings("saved-75", "75% saved", "The home stretch.", milestoneCents(settings, 75)),
    savings("saved-100", `${target} saved`, "All of it.", milestoneCents(settings, 100)),
  ];
}
