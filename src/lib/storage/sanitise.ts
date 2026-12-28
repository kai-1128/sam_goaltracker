import { isDayKey } from "../dates";
import {
  emptyData,
  type AppData,
  type CheckIn,
  type Exercise,
  type ExerciseType,
  type JournalEntry,
  type Meal,
  type Mood,
  type Transaction,
  type Workout,
} from "../types";

type Raw = Record<string, unknown>;

const isObject = (v: unknown): v is Raw => typeof v === "object" && v !== null && !Array.isArray(v);
const text = (v: unknown, max = 20_000) => (typeof v === "string" ? v.slice(0, max) : "");
const oneOf = <T,>(v: unknown, options: readonly T[]): v is T => options.includes(v as T);
const amount = (v: unknown, min: number, max: number) =>
  typeof v === "number" && Number.isFinite(v) && v >= min && v <= max ? v : null;
const whole = (v: unknown, min: number, max: number) => (Number.isInteger(v) ? amount(v, min, max) : null);
const answer = (v: unknown) => (typeof v === "boolean" ? v : null);

function entry(r: Raw) {
  if (typeof r.id !== "string" || !r.id || !isDayKey(r.date)) return null;
  const stamp = (v: unknown) => (typeof v === "string" && !Number.isNaN(Date.parse(v)) ? v : `${r.date}T12:00:00.000Z`);
  return { id: r.id, date: r.date, createdAt: stamp(r.createdAt), updatedAt: stamp(r.updatedAt) };
}

/** Keeps the valid records in a list and quietly leaves out the rest. */
function list<T extends { id: string }>(value: unknown, read: (r: Raw) => T | null): T[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  return value.flatMap((item) => {
    const record = isObject(item) ? read(item) : null;
    if (!record || seen.has(record.id)) return [];
    seen.add(record.id);
    return [record];
  });
}

function exercise(r: Raw): Exercise | null {
  const types: ExerciseType[] = ["assisted", "negative", "hang", "pulldown", "pullup", "other"];
  const name = r.type === "other" ? text(r.name, 80).trim() : null;
  const sets = whole(r.sets, 1, 99);
  if (typeof r.id !== "string" || !oneOf(r.type, types) || sets === null) return null;
  const reps = whole(r.reps, 1, 999);
  const seconds = whole(r.seconds, 1, 86_400);
  if (r.type === "other" ? !name : r.type === "hang" ? seconds === null : reps === null) return null;
  return { id: r.id, type: r.type, name, sets, reps, seconds, weightKg: amount(r.weightKg, 0, 1000) };
}

function workout(r: Raw): Workout | null {
  const base = entry(r);
  const exercises = list(r.exercises, exercise);
  return base && exercises.length ? { ...base, exercises, notes: text(r.notes) } : null;
}

function meal(r: Raw): Meal | null {
  const base = entry(r);
  const name = text(r.name, 200).trim();
  if (!base || !name || !oneOf(r.category, ["healthy", "out", "treat"] as const)) return null;
  return { ...base, name, category: r.category, notes: text(r.notes) };
}

function transaction(r: Raw): Transaction | null {
  const base = entry(r);
  const cents = whole(r.cents, 1, 99_999_999_99);
  if (!base || cents === null || !oneOf(r.type, ["deposit", "withdrawal"] as const)) return null;
  return { ...base, cents, type: r.type, description: text(r.description, 300) };
}

function checkIn(r: Raw): CheckIn | null {
  const base = entry(r);
  if (!base) return null;
  return {
    ...base,
    moved: answer(r.moved),
    balanced: answer(r.balanced),
    saved: answer(r.saved),
    mood: whole(r.mood, 1, 5) as Mood | null,
    notes: text(r.notes),
  };
}

const pages = (r: Raw) => ({ body: text(r.body), proud: text(r.proud), improve: text(r.improve), notes: text(r.notes) });

function journalEntry(r: Raw): JournalEntry | null {
  const base = entry(r);
  return base ? { ...base, ...pages(r) } : null;
}

/** Turns anything read from storage or a backup file into data the app can trust. */
export function sanitise(raw: unknown): AppData | null {
  if (!isObject(raw) || raw.version !== 1 || !isObject(raw.settings)) return null;
  const d = emptyData();
  const s = raw.settings;
  return {
    version: 1,
    settings: {
      startingCents: whole(s.startingCents, 0, 99_999_999_99) ?? 0,
      targetCents: whole(s.targetCents, 1, 99_999_999_99) ?? d.settings.targetCents,
      savingsReady: s.savingsReady === true,
      unit: s.unit === "lb" ? "lb" : "kg",
      lastBackupAt: typeof s.lastBackupAt === "string" ? s.lastBackupAt : null,
    },
    workouts: list(raw.workouts, workout),
    meals: list(raw.meals, meal),
    transactions: list(raw.transactions, transaction),
    checkIns: list(raw.checkIns, checkIn),
    journal: list(raw.journal, journalEntry),
    draft: isObject(raw.draft) ? pages(raw.draft) : null,
    celebrated: Array.isArray(raw.celebrated) ? raw.celebrated.filter((x): x is string => typeof x === "string") : [],
  };
}
