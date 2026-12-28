import { describe, expect, it } from "vitest";
import { achievements } from "@/lib/achievements";
import { addMonths, endOfMonth, isDayKey, startOfWeek } from "@/lib/dates";
import { bestPullUps, describeExercise, firstPullUp, fitnessProgress, fromName, ladder, lastEfforts, personalRecords, trends } from "@/lib/fitness";
import { money, parseMoney, percent } from "@/lib/format";
import { balance, isBalanced, nutritionProgress, sharePercents } from "@/lib/nutrition";
import { overview } from "@/lib/progress";
import { estimate, milestoneCents, reachedAt, summarise } from "@/lib/savings";
import { sanitise } from "@/lib/storage/sanitise";
import { emptyData, type Exercise, type Meal, type MealCategory, type Transaction, type Workout } from "@/lib/types";

const TODAY = "2027-03-10"; // a Wednesday
let n = 0;
const base = (date: string) => ({ id: `t${++n}`, date, createdAt: `${date}T10:00:00Z`, updatedAt: `${date}T10:00:00Z` });
const ex = (type: Exercise["type"], over: Partial<Exercise> = {}): Exercise => ({
  id: `e${++n}`, type, name: null, sets: 3, reps: type === "hang" ? null : 5, weightKg: null, seconds: null, ...over,
});
const workout = (date: string, ...exercises: Exercise[]): Workout => ({ ...base(date), exercises, notes: "" });
const meal = (date: string, category: MealCategory): Meal => ({ ...base(date), name: "x", category, notes: "" });
const meals = (date: string, h: number, o: number, t = 0) => [
  ...Array.from({ length: h }, () => meal(date, "healthy")),
  ...Array.from({ length: o }, () => meal(date, "out")),
  ...Array.from({ length: t }, () => meal(date, "treat")),
];
const tx = (date: string, dollars: number): Transaction => ({
  ...base(date), type: dollars > 0 ? "deposit" : "withdrawal", cents: Math.round(Math.abs(dollars) * 100), description: "",
});
const settings = { ...emptyData().settings, savingsReady: true };

describe("dates and money", () => {
  it("handles week, month and leap boundaries", () => {
    expect(startOfWeek(TODAY)).toBe("2027-03-08");
    expect(startOfWeek("2027-01-03")).toBe("2026-12-28");
    expect(endOfMonth("2028-02-05")).toBe("2028-02-29");
    expect(addMonths("2027-01-31", 1)).toBe("2027-02-01");
    expect(isDayKey("2027-02-30")).toBe(false);
  });
  it("parses money exactly", () => {
    expect(parseMoney("$1,250.5")).toBe(125050);
    expect(parseMoney("0.29")).toBe(29);
    expect(parseMoney(".5")).toBe(50);
    for (const bad of ["", ".", "-5", "1.234", "abc", "1e5"]) expect(parseMoney(bad)).toBeNull();
    expect(money(2266600)).toBe("$22,666");
    expect(money(1050)).toBe("$10.50");
  });
  it("never rounds up to 100%", () => {
    expect(percent(0.999)).toBe("99%");
    expect(percent(0.29)).toBe("29%");
    expect(percent(0.001)).toBe("<1%");
    expect(percent(1.204)).toBe("120%");
  });
});

describe("fitness", () => {
  it("does not let volume complete the goal", () => {
    const lots = Array.from({ length: 200 }, () =>
      workout("2027-01-01", ex("hang", { seconds: 600 }), ex("pulldown", { reps: 50 }), ex("negative", { reps: 50 }), ex("assisted", { reps: 50 })));
    expect(fitnessProgress(lots)).toBeCloseTo(0.8);
    expect(firstPullUp(lots)).toBeNull();
    expect(bestPullUps(lots)).toBe(0);
  });
  it("completes on one unassisted rep, dated to the earliest", () => {
    const w = [workout("2027-02-02", ex("pullup", { reps: 2 })), workout("2027-02-01", ex("pullup", { sets: 1, reps: 1 }))];
    expect(fitnessProgress(w)).toBe(1);
    expect(firstPullUp(w)).toBe("2027-02-01");
    expect(bestPullUps(w)).toBe(2);
  });
  it("climbs the ladder by best effort", () => {
    const l = ladder([workout("2027-02-01", ex("hang", { seconds: 15 }), ex("negative", { reps: 1 }))]);
    expect(l.map((r) => r.fraction)).toEqual([0.5, 0, 0.2, 0, 0]);
  });
  it("ranks less assistance as the better record", () => {
    const r = personalRecords([
      workout("2027-02-01", ex("assisted", { weightKg: 30, reps: 10 })),
      workout("2027-02-05", ex("assisted", { weightKg: 20, reps: 4 })),
      workout("2027-02-06", ex("assisted", { reps: 12 })),
    ], "kg");
    expect(r[0]).toMatchObject({ value: "20 kg", date: "2027-02-05" });
  });
});

describe("her own exercises", () => {
  const own = (name: string, over: Partial<Exercise> = {}) => ex("other", { name, reps: null, ...over });

  it("recognises the built-in ones and keeps everything else as typed", () => {
    expect(fromName(" dead  Hang ")).toEqual({ type: "hang", name: null });
    expect(fromName("pull ups")).toEqual({ type: "pullup", name: null });
    expect(fromName("Bulgarian split squats")).toEqual({ type: "other", name: "Bulgarian split squats" });
    expect(fromName("Chin-ups")!.type).toBe("other");
    expect(fromName("  ")).toBeNull();
  });
  it("describes whatever was filled in", () => {
    expect(describeExercise(own("Squat", { reps: 8, weightKg: 60 }), "kg")).toBe("3 × 8, 60 kg");
    expect(describeExercise(own("Run", { sets: 1, seconds: 1800 }), "kg")).toBe("30:00");
    expect(describeExercise(own("Yoga", { sets: 1 }), "kg")).toBe("");
  });
  it("keeps records and trends by weight, reps or time, ignoring capitals", () => {
    const w = [
      workout("2027-02-01", own("Hip thrust", { reps: 10, weightKg: 60 }), own("Run", { sets: 1, seconds: 900 }), own("Yoga", { sets: 1 })),
      workout("2027-02-08", own("hip Thrust", { reps: 8, weightKg: 60 }), own("hip thrust", { reps: 3, weightKg: 80 }), own("Push-ups", { reps: 12 })),
    ];
    expect(personalRecords(w, "kg").map((r) => [r.key, r.value]).sort()).toEqual([
      ["other:hip thrust", "80 kg"], ["other:push-ups", "12 reps"], ["other:run", "15:00"],
    ]);
    expect(trends(w).find((t) => t.key === "other:hip thrust")!.points.map((p) => p.value)).toEqual([60, 80]);
    expect(lastEfforts(w, { type: "other", name: "Hip Thrust" })).toHaveLength(2);
  });
  it("never moves the pull-up goal", () => {
    expect(fitnessProgress([workout("2027-02-01", own("Deadlift", { reps: 5, weightKg: 200 }))])).toBe(0);
  });
});

describe("nutrition", () => {
  it("leaves treats out of the denominator", () => {
    const b = balance(meals(TODAY, 8, 2, 30));
    expect(b.counted).toBe(10);
    expect(b.healthyShare).toBe(0.8);
    expect(b.treat).toBe(30);
    expect(isBalanced(b)).toBe(true);
    expect(balance(meals(TODAY, 0, 0, 3)).healthyShare).toBeNull();
  });
  it("keeps percentages adding to 100", () => {
    expect(sharePercents(balance(meals(TODAY, 1, 2)))).toEqual({ healthy: 33, out: 67 });
  });
  it("eases in and ignores meals older than 30 days", () => {
    expect(nutritionProgress(meals(TODAY, 1, 0), TODAY)).toBeCloseTo(0.05);
    expect(nutritionProgress(meals(TODAY, 16, 4), TODAY)).toBe(1);
    expect(nutritionProgress(meals("2027-01-01", 16, 4), TODAY)).toBe(0);
  });
});

describe("savings", () => {
  it("adds starting balance, deposits and withdrawals", () => {
    const s = summarise([tx("2027-01-01", 0.1), tx("2027-01-02", 0.2), tx("2027-01-03", -0.05)], { ...settings, startingCents: 1000 });
    expect(s).toMatchObject({ balance: 1025, remaining: 2265575, deposits: 30, withdrawals: 5 });
  });
  it("can pass the target without breaking the bar", () => {
    const s = summarise([tx("2027-01-01", 30000)], settings);
    expect(s.barFraction).toBe(1);
    expect(s.fraction).toBeGreaterThan(1);
    expect(s.over).toBe(733400);
    expect(s.remaining).toBe(0);
  });
  it("does not go below zero on the bar", () => {
    expect(summarise([tx("2027-01-01", -50)], settings).barFraction).toBe(0);
  });
  it("dates milestones by history, even after a withdrawal", () => {
    const list = [tx("2027-02-01", -500), tx("2027-01-01", 1200)];
    expect(reachedAt(list, settings, 100000)).toEqual({ date: "2027-01-01" });
    expect(reachedAt([], { ...settings, startingCents: 100000 }, 100000)).toEqual({ date: null });
    expect(milestoneCents(settings, 25)).toBe(566650);
  });
  it("estimates from recent net pace", () => {
    expect(estimate([tx("2027-03-09", 500)], settings, TODAY).kind).toBe("early");
    // $1,000 net over 50 days inclusive is $20 a day, so $21,666 takes 1,084 days.
    const e = estimate([tx("2027-01-20", 1200), tx("2027-02-20", -200)], settings, TODAY);
    expect(e).toMatchObject({ kind: "date", date: "2030-02-26" });
    expect(estimate([tx("2027-01-20", 100), tx("2027-02-20", -200)], { ...settings, startingCents: 50000 }, TODAY).kind).toBe("still");
    expect(estimate([tx("2027-01-20", 30000)], settings, TODAY).kind).toBe("done");
  });
});

describe("achievements", () => {
  const unlocked = (over: object) =>
    achievements({ ...emptyData(), settings, ...over }, TODAY).filter((a) => a.unlocked).map((a) => a.id);

  it("starts with none, at zero", () => {
    expect(unlocked({})).toEqual([]);
    expect(overview(emptyData(), TODAY)).toEqual({ fitness: 0, nutrition: 0, savings: 0, overall: 0 });
  });
  it("counts workouts", () => {
    const w = (count: number) => ({ workouts: Array.from({ length: count }, () => workout("2027-01-01", ex("negative"))) });
    expect(unlocked(w(4))).toEqual(["workout-1"]);
    expect(unlocked(w(5))).toEqual(["workout-1", "workout-5"]);
    expect(unlocked(w(10))).toContain("workout-10");
  });
  it("only judges a week or month once it is over", () => {
    expect(unlocked({ meals: meals("2027-03-08", 8, 2) })).toEqual([]);
    expect(unlocked({ meals: meals("2027-03-01", 8, 2) })).toEqual(["balance-week"]);
    expect(unlocked({ meals: meals("2027-03-01", 7, 3) })).toEqual([]);
    expect(unlocked({ meals: meals("2027-02-01", 16, 4) })).toEqual(["balance-week", "balance-month"]);
  });
  it("unlocks savings at the exact cent", () => {
    expect(unlocked({ transactions: [tx("2027-01-01", 22665.99)] })).not.toContain("saved-100");
    expect(unlocked({ transactions: [tx("2027-01-01", 22666)] })).toContain("saved-100");
  });
});

describe("reading stored data", () => {
  it("round-trips real data", () => {
    const d = { ...emptyData(), workouts: [workout(TODAY, ex("hang", { seconds: 20 }))], meals: meals(TODAY, 1, 1), transactions: [tx(TODAY, 5)] };
    expect(sanitise(JSON.parse(JSON.stringify(d)))).toEqual(d);
  });
  it("reads workouts saved before exercises had names", () => {
    const { name: _, ...old } = ex("negative");
    const d = sanitise({ ...emptyData(), workouts: [{ ...workout(TODAY), exercises: [old] }, workout(TODAY, ex("other", { name: "Squat", reps: null }), ex("other"))] });
    expect(d!.workouts.map((w) => w.exercises.map((e) => e.name))).toEqual([[null], ["Squat"]]);
  });
  it("drops broken records and refuses foreign files", () => {
    expect(sanitise({ hello: 1 })).toBeNull();
    const d = sanitise({ ...emptyData(), meals: [null, { id: "a" }, meal(TODAY, "out"), { ...meal(TODAY, "out"), date: "soon" }], transactions: [{ ...tx(TODAY, 5), cents: -3 }] });
    expect(d!.meals).toHaveLength(1);
    expect(d!.transactions).toHaveLength(0);
  });
});
