import type { Settings } from "./types";

export function money(cents: number): string {
  const hasCents = cents % 100 !== 0;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  }).format(cents / 100);
}

/** Reads "1,250.50" or "$40" as cents. Null when it is not a clean amount. */
export function parseMoney(input: string): number | null {
  const clean = input.replace(/[$,\s]/g, "");
  if (!/^(\d+(\.\d{0,2})?|\.\d{1,2})$/.test(clean)) return null;
  const [whole, fraction = ""] = clean.split(".");
  const cents = Number(whole || 0) * 100 + Number(fraction.padEnd(2, "0"));
  return cents <= 99_999_999_99 ? cents : null;
}

export const centsToInput = (cents: number) => (cents % 100 ? (cents / 100).toFixed(2) : String(cents / 100));

/** Never rounds up to 100% before the goal is actually met. */
export function percent(fraction: number): string {
  const p = fraction * 100;
  if (p > 0 && p < 1) return "<1%";
  return `${p >= 100 ? Math.round(p) : Math.floor(p + 1e-9)}%`;
}

export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

const LB = 0.45359237;
export const toKg = (value: number, unit: Settings["unit"]) => (unit === "lb" ? value * LB : value);
export const fromKg = (kg: number, unit: Settings["unit"]) =>
  Math.round((unit === "lb" ? kg / LB : kg) * 10) / 10;
export const weight = (kg: number, unit: Settings["unit"]) => `${fromKg(kg, unit)} ${unit}`;

export function duration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
