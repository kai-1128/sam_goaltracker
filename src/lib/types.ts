/** A calendar day in Sam's own timezone, as YYYY-MM-DD. */
export type DayKey = string;

interface Entry {
  id: string;
  date: DayKey;
  createdAt: string;
  updatedAt: string;
}

export type ExerciseType = "assisted" | "negative" | "hang" | "pulldown" | "pullup" | "other";

export interface Exercise {
  id: string;
  type: ExerciseType;
  /** What Sam called it. Only set when the type is "other". */
  name: string | null;
  sets: number;
  /** Repetitions per set. Null for dead hangs, optional for her own exercises. */
  reps: number | null;
  /** Kilograms: help given for assisted pull-ups, load for everything else. */
  weightKg: number | null;
  /** Seconds: time held for hangs, time lowering for negatives, duration otherwise. */
  seconds: number | null;
}

export interface Workout extends Entry {
  exercises: Exercise[];
  notes: string;
}

export type MealCategory = "healthy" | "out" | "treat";

export interface Meal extends Entry {
  name: string;
  category: MealCategory;
  notes: string;
}

export interface Transaction extends Entry {
  type: "deposit" | "withdrawal";
  /** Always positive, in cents, so sums are exact. */
  cents: number;
  description: string;
}

export type Mood = 1 | 2 | 3 | 4 | 5;

export interface CheckIn extends Entry {
  moved: boolean | null;
  balanced: boolean | null;
  saved: boolean | null;
  mood: Mood | null;
  notes: string;
}

export interface JournalEntry extends Entry {
  body: string;
  proud: string;
  improve: string;
  notes: string;
}

export type JournalDraft = Pick<JournalEntry, "body" | "proud" | "improve" | "notes">;

export interface Settings {
  startingCents: number;
  targetCents: number;
  /** False until Sam has confirmed where she is starting from. */
  savingsReady: boolean;
  unit: "kg" | "lb";
  lastBackupAt: string | null;
}

/** Each list maps onto one table when this moves to Supabase. */
export interface Collections {
  workouts: Workout[];
  meals: Meal[];
  transactions: Transaction[];
  checkIns: CheckIn[];
  journal: JournalEntry[];
}

export interface AppData extends Collections {
  version: 1;
  settings: Settings;
  draft: JournalDraft | null;
  /** Achievements whose unlocking has already been shown. */
  celebrated: string[];
}

export const DEFAULT_TARGET_CENTS = 2_266_600;

export function emptyData(): AppData {
  return {
    version: 1,
    settings: {
      startingCents: 0,
      targetCents: DEFAULT_TARGET_CENTS,
      savingsReady: false,
      unit: "kg",
      lastBackupAt: null,
    },
    workouts: [],
    meals: [],
    transactions: [],
    checkIns: [],
    journal: [],
    draft: null,
    celebrated: [],
  };
}
