import { duration, plural, weight } from "./format";
import type { DayKey, Exercise, ExerciseType, Settings, Workout } from "./types";

/** The five that lead to the pull-up. Anything else is logged under a name of her own. */
export type CoreType = Exclude<ExerciseType, "other">;

export const EXERCISES: { type: CoreType; name: string; plural: string }[] = [
  { type: "hang", name: "Dead hang", plural: "Dead hangs" },
  { type: "pulldown", name: "Lat pulldown", plural: "Lat pulldowns" },
  { type: "negative", name: "Negative pull-up", plural: "Negative pull-ups" },
  { type: "assisted", name: "Assisted pull-up", plural: "Assisted pull-ups" },
  { type: "pullup", name: "Unassisted pull-up", plural: "Unassisted pull-ups" },
];

type Named = Pick<Exercise, "type" | "name">;

export const exerciseName = (e: Named) =>
  e.type === "other" ? e.name! : EXERCISES.find((x) => x.type === e.type)!.plural;

/** Same exercise, same key: "Hip Thrust" and "hip thrust" share a history. */
export const exerciseKey = (e: Named) => (e.type === "other" ? `other:${e.name!.toLowerCase()}` : e.type);

/** Turns a typed name into an exercise, recognising the five built-in ones. */
export function fromName(input: string): Named | null {
  const name = input.trim().replace(/\s+/g, " ");
  if (!name) return null;
  const plain = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "").replace(/s$/, "");
  const core = plain(name) === "pullup" ? "pullup" : EXERCISES.find((e) => plain(e.name) === plain(name))?.type;
  return core ? { type: core, name: null } : { type: "other", name };
}

/** Which measurements each exercise asks for. Weight is always optional. */
export const FIELDS: Record<ExerciseType, { reps: boolean; seconds?: string; weight: string }> = {
  hang: { reps: false, seconds: "Seconds held", weight: "Added weight" },
  pulldown: { reps: true, weight: "Weight" },
  negative: { reps: true, seconds: "Seconds lowering", weight: "Added weight" },
  assisted: { reps: true, weight: "Assistance" },
  pullup: { reps: true, weight: "Added weight" },
  other: { reps: true, weight: "Weight" },
};

export function describeExercise(e: Exercise, unit: Settings["unit"]): string {
  const parts: string[] = [];
  if (e.type === "other") {
    const size = e.reps !== null ? String(e.reps) : e.seconds !== null ? duration(e.seconds) : null;
    if (size) parts.push(e.reps === null && e.sets === 1 ? size : `${e.sets} × ${size}`);
    else if (e.sets > 1) parts.push(`${e.sets} sets`);
    if (e.weightKg !== null) parts.push(weight(e.weightKg, unit));
    if (e.reps !== null && e.seconds !== null) parts.push(duration(e.seconds));
    return parts.join(", ");
  }
  parts.push(`${e.sets} × ${e.type === "hang" ? duration(e.seconds ?? 0) : (e.reps ?? 0)}`);
  if (e.weightKg !== null) {
    const load = weight(e.weightKg, unit);
    parts.push(e.type === "assisted" ? `${load} help` : e.type === "pulldown" ? load : `+${load}`);
  }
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

/** The names Sam has used herself, most recent first. */
export function ownExercises(workouts: Workout[]): string[] {
  const names = new Map<string, string>();
  for (const e of flatten(workouts).reverse()) {
    if (e.type === "other" && !names.has(exerciseKey(e))) names.set(exerciseKey(e), e.name!);
  }
  return [...names.values()];
}

export interface PersonalRecord {
  key: string;
  name: string;
  value: string;
  detail: string;
  date: DayKey;
}

type Measure = "weightKg" | "reps" | "seconds";

/** Her own exercises are judged by weight if they use any, then reps, then time. */
function ownMeasure(all: Dated[], key: string): Measure {
  const mine = all.filter((e) => exerciseKey(e) === key);
  return (["weightKg", "reps", "seconds"] as const).find((m) => mine.some((e) => e[m])) ?? "reps";
}

/** Best single effort per exercise. The earliest day wins a tie. */
export function personalRecords(workouts: Workout[], unit: Settings["unit"]): PersonalRecord[] {
  const all = flatten(workouts);
  const best = (type: ExerciseType, score: (e: Dated) => number) =>
    all.filter((e) => e.type === type).reduce<Dated | null>((top, e) => (!top || score(e) > score(top) ? e : top), null);

  const records: PersonalRecord[] = [];
  const add = (e: Dated | null, value: (e: Dated) => string, detail: (e: Dated) => string) => {
    if (e) records.push({ key: exerciseKey(e), name: exerciseName(e), value: value(e), detail: detail(e), date: e.date });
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

  for (const name of ownExercises(workouts)) {
    const key = exerciseKey({ type: "other", name });
    const measure = ownMeasure(all, key);
    const top = all
      .filter((e) => exerciseKey(e) === key)
      .reduce((a, b) => (((b[measure] ?? 0) - (a[measure] ?? 0) || (b.reps ?? 0) - (a.reps ?? 0)) > 0 ? b : a));
    if (top[measure] === null) continue;
    if (measure === "weightKg") add(top, (e) => weight(e.weightKg!, unit), (e) => (e.reps ? `heaviest, for ${reps(e)}` : "heaviest"));
    else if (measure === "reps") add(top, reps, () => "in one set");
    else add(top, (e) => duration(e.seconds!), () => "longest");
  }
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

export interface Trend {
  key: string;
  name: string;
  label: string;
  measure: Measure;
  points: TrendPoint[];
}

const CORE_MEASURE: Record<CoreType, Measure> = {
  hang: "seconds",
  pulldown: "weightKg",
  negative: "reps",
  assisted: "reps",
  pullup: "reps",
};
const MEASURE_LABEL: Record<Measure, string> = {
  weightKg: "Heaviest set",
  reps: "Most reps in a set",
  seconds: "Longest time",
};

/** The best effort on each day, for every exercise with something to show. */
export function trends(workouts: Workout[]): Trend[] {
  const all = flatten(workouts);
  const exercises: Named[] = [
    ...EXERCISES.map(({ type }) => ({ type, name: null })),
    ...ownExercises(workouts).map((name) => ({ type: "other" as const, name })),
  ];
  return exercises.flatMap((exercise) => {
    const key = exerciseKey(exercise);
    const measure = exercise.type === "other" ? ownMeasure(all, key) : CORE_MEASURE[exercise.type];
    const byDay = new Map<DayKey, number>();
    for (const e of all) {
      const value = e[measure];
      if (exerciseKey(e) === key && value !== null) byDay.set(e.date, Math.max(byDay.get(e.date) ?? 0, value));
    }
    const points = [...byDay].map(([date, value]) => ({ date, value }));
    return points.length ? [{ key, name: exerciseName(exercise), label: MEASURE_LABEL[measure], measure, points }] : [];
  });
}

/** Everything logged for this exercise the last time it was done, so repeating it is quick. */
export function lastEfforts(workouts: Workout[], exercise: Named): Exercise[] {
  const key = exerciseKey(exercise);
  const last = [...workouts]
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
    .find((w) => w.exercises.some((e) => exerciseKey(e) === key));
  return last?.exercises.filter((e) => exerciseKey(e) === key) ?? [];
}
