import { fitnessProgress } from "./fitness";
import { nutritionProgress } from "./nutrition";
import { summarise } from "./savings";
import type { AppData, DayKey } from "./types";

/** The three goals count equally. */
export function overview(data: AppData, today: DayKey) {
  const fitness = fitnessProgress(data.workouts);
  const nutrition = nutritionProgress(data.meals, today);
  const savings = summarise(data.transactions, data.settings).barFraction;
  return { fitness, nutrition, savings, overall: (fitness + nutrition + savings) / 3 };
}
