import { duration, plural, weight } from "./format";
import type { DayKey, Exercise, ExerciseType, Settings, Workout } from "./types";

export const EXERCISES: { type: ExerciseType; name: string; plural: string }[] = [
  { type: "hang", name: "Dead hang", plural: "Dead hangs" },
  { type: "pulldown", name: "Lat pulldown", plural: "Lat pulldowns" },
  { type: "negative", name: "Negative pull-up", plural: "Negative pull-ups" },
  { type: "assisted", name: "Assisted pull-up", plural: "Assisted pull-ups" },
  { type: "pullup", name: "Unassisted pull-up", plural: "Unassisted pull-ups" },
];

export const exerciseName = (type: ExerciseType) => EXERCISES.find((e) => e.type === type)!.plural;

/** Which measurements each exercise asks for. */
export const FIELDS: Record<ExerciseType, { reps: boolean; seconds?: string; weight?: string }> = {
  hang: { reps: false, seconds: "Seconds held" },
  pulldown: { reps: true, weight: "Weight" },
  negative: { reps: true, seconds: "Seconds lowering" },
  assisted: { reps: true, weight: "Assistance" },
  pullup: { reps: true },
};

export function describeExercise(e: Exercise, unit: Settings["unit"]): string {
  const size = e.type === "hang" ? duration(e.seconds ?? 0) : String(e.reps ?? 0);
  const parts = [`${e.sets} × ${size}`];
  if (e.weightKg !== null) parts.push(e.type === "assisted" ? `${weight(e.weightKg, unit)} help` : weight(e.weightKg, unit));
  if (e.type === "negative" && e.seconds !== null) parts.push(`${duration(e.seconds)} down`);
  return parts.join(", ");
}

type Dated = Exercise & { date: DayKey; createdAt: string };

function flatten(workouts: Workout[]): Dated[] {
  return [...workouts]
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt))
    .flatMap((w) => w.exercises.map((e) => ({ ...e, date: w.date, createdAt: w.createdAt })));
}

/** The day the goal was met: the first unassisted rep, whatever else was logged. */
export function firstPullUp(workouts: Workout[]): DayKey | null {
  return flatten(workouts).find((e) => e.type === "pullup" && (e.reps ?? 0) >= 1)?.date ?? null;
}

export function bestPullUps(workouts: Workout[]): number {
  return Math.max(0, ...flatten(workouts).filter((e) => e.type === "pullup").map((e) => e.reps ?? 0));
}

export interface PersonalRecord {
  type: ExerciseType;
  value: string;
  detail: string;
  date: DayKey;
}

/** Best single effort per exercise. The earliest day wins a tie. */
export function personalRecords(workouts: Workout[], unit: Settings["unit"]): PersonalRecord[] {
  const all = flatten(workouts);
  const best = (type: ExerciseType, score: (e: Dated) => number) =>
    all.filter((e) => e.type === type).reduce<Dated | null>((top, e) => (!top || score(e) > score(top) ? e : top), null);

  const records: PersonalRecord[] = [];
  const add = (e: Dated | null, value: (e: Dated) => string, detail: (e: Dated) => string) => {
    if (e) records.push({ type: e.type, value: value(e), detail: detail(e), date: e.date });
  };
  const reps = (e: Dated) => plural(e.reps ?? 0, "rep");

  add(best("hang", (e) => e.seconds ?? 0), (e) => duration(e.seconds ?? 0), () => "longest hold");
  add(
    best("pulldown", (e) => (e.weightKg ?? 0) * 1000 + (e.reps ?? 0)),
    (e) => (e.weightKg !== null ? weight(e.weightKg, unit) : reps(e)),
    (e) => (e.weightKg !== null ? `heaviest, for ${reps(e)}` : "in one set"),
  );
  add(best("negative", (e) => (e.reps ?? 0) * 10_000 + (e.seconds ?? 0)), reps, () => "in one set");
  // Less help is better. Sets with no assistance recorded rank below any that have it.
  add(
    best("assisted", (e) => (e.weightKg !== null ? 1_000_000 - e.weightKg * 1000 : 0) + (e.reps ?? 0)),
    (e) => (e.weightKg !== null ? weight(e.weightKg, unit) : reps(e)),
    (e) => (e.weightKg !== null ? `least help, for ${reps(e)}` : "in one set"),
  );
  add(best("pullup", (e) => e.reps ?? 0), reps, () => "no help at all");
  return records;
}

export interface Rung {
  type: ExerciseType;
  title: string;
  target: string;
  fraction: number;
}

/**
 * The way up. Four rungs of strength, then the pull-up itself, a fifth each.
 * Every rung measures the best single effort, never accumulated volume, and
 * only a real unassisted rep can complete the goal.
 */
export function ladder(workouts: Workout[]): Rung[] {
  const all = flatten(workouts);
  const best = (type: ExerciseType, score: (e: Dated) => number) =>
    Math.min(1, Math.max(0, ...all.filter((e) => e.type === type).map(score)));
  const reps = (goal: number) => (e: Dated) => (e.reps ?? 0) / goal;

  return [
    { type: "hang", title: "Hang", target: "Hold on for 30 seconds", fraction: best("hang", (e) => (e.seconds ?? 0) / 30) },
    {
      type: "pulldown",
      title: "Pull",
      target: "3 sets of 8 lat pulldowns",
      fraction: best("pulldown", (e) => (Math.min(e.sets, 3) * Math.min(e.reps ?? 0, 8)) / 24),
    },
    { type: "negative", title: "Lower", target: "5 negatives in one set", fraction: best("negative", reps(5)) },
    { type: "assisted", title: "Rise", target: "5 assisted in one set", fraction: best("assisted", reps(5)) },
    { type: "pullup", title: "The one", target: "One pull-up, no help", fraction: best("pullup", reps(1)) },
  ];
}

export function fitnessProgress(workouts: Workout[]): number {
  if (firstPullUp(workouts)) return 1;
  return ladder(workouts).reduce((sum, r) => sum + r.fraction, 0) / 5;
}

export interface TrendPoint {
  date: DayKey;
  value: number;
}

export const TREND_LABEL: Record<ExerciseType, string> = {
  hang: "Longest hold",
  pulldown: "Heaviest set",
  negative: "Most reps in a set",
  assisted: "Most reps in a set",
  pullup: "Most reps in a set",
};

/** The best effort on each day the exercise was done. */
export function trend(workouts: Workout[], type: ExerciseType): TrendPoint[] {
  const byDay = new Map<DayKey, number>();
  for (const e of flatten(workouts)) {
    if (e.type !== type) continue;
    const value = type === "hang" ? e.seconds : type === "pulldown" ? e.weightKg : e.reps;
    if (value === null) continue;
    byDay.set(e.date, Math.max(byDay.get(e.date) ?? 0, value));
  }
  return [...byDay].map(([date, value]) => ({ date, value }));
}

/** What was entered last time for this exercise, so logging again is quick. */
export function lastEffort(workouts: Workout[], type: ExerciseType): Exercise | null {
  return flatten(workouts).filter((e) => e.type === type).at(-1) ?? null;
}
