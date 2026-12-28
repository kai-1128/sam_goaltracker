import type { DayKey } from "./types";

const pad = (n: number) => String(n).padStart(2, "0");

export function toKey(d: Date): DayKey {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const todayKey = () => toKey(new Date());

/** Noon, so daylight saving changes never move an entry to another day. */
export function fromKey(key: DayKey): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
}

export function isDayKey(value: unknown): value is DayKey {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && toKey(fromKey(value)) === value;
}

export function addDays(key: DayKey, n: number): DayKey {
  const d = fromKey(key);
  d.setDate(d.getDate() + n);
  return toKey(d);
}

export function daysBetween(a: DayKey, b: DayKey): number {
  return Math.round((fromKey(b).getTime() - fromKey(a).getTime()) / 86_400_000);
}

/** Weeks run Monday to Sunday. */
export function startOfWeek(key: DayKey): DayKey {
  return addDays(key, -((fromKey(key).getDay() + 6) % 7));
}

export const startOfMonth = (key: DayKey): DayKey => `${key.slice(0, 7)}-01`;

export function addMonths(key: DayKey, n: number): DayKey {
  const d = fromKey(startOfMonth(key));
  d.setMonth(d.getMonth() + n);
  return toKey(d);
}

export const endOfMonth = (key: DayKey): DayKey => addDays(addMonths(key, 1), -1);

export function range(start: DayKey, end: DayKey): DayKey[] {
  return Array.from({ length: Math.max(0, daysBetween(start, end) + 1) }, (_, i) => addDays(start, i));
}

const format = (key: DayKey, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", options).format(fromKey(key));

export const longDate = (key: DayKey) => format(key, { weekday: "long", month: "long", day: "numeric" });
export const mediumDate = (key: DayKey) => format(key, { month: "long", day: "numeric", year: "numeric" });
export const monthYear = (key: DayKey) => format(key, { month: "long", year: "numeric" });
export const weekdayInitial = (key: DayKey) => format(key, { weekday: "narrow" });
export const weekday = (key: DayKey) => format(key, { weekday: "long" });

export function shortDate(key: DayKey, today = todayKey()): string {
  const sameYear = key.slice(0, 4) === today.slice(0, 4);
  return format(key, { month: "short", day: "numeric", ...(sameYear ? {} : { year: "numeric" }) });
}

export function relativeDate(key: DayKey, today: DayKey): string {
  if (key === today) return "Today";
  if (key === addDays(today, -1)) return "Yesterday";
  return shortDate(key, today);
}
