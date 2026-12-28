import { addDays, daysBetween } from "./dates";
import { clamp01 } from "./format";
import type { DayKey, Settings, Transaction } from "./types";

const signed = (t: Transaction) => (t.type === "deposit" ? t.cents : -t.cents);

const chronological = (list: Transaction[]) =>
  [...list].sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));

export interface SavingsSummary {
  balance: number;
  remaining: number;
  over: number;
  /** Can pass 1 once the target is exceeded. */
  fraction: number;
  /** Safe for drawing: always between 0 and 1. */
  barFraction: number;
  deposits: number;
  withdrawals: number;
}

export function summarise(transactions: Transaction[], settings: Settings): SavingsSummary {
  const total = (type: Transaction["type"]) =>
    transactions.filter((t) => t.type === type).reduce((sum, t) => sum + t.cents, 0);
  const deposits = total("deposit");
  const withdrawals = total("withdrawal");
  const balance = settings.startingCents + deposits - withdrawals;
  const fraction = Math.max(0, balance / settings.targetCents);
  return {
    balance,
    remaining: Math.max(0, settings.targetCents - balance),
    over: Math.max(0, balance - settings.targetCents),
    fraction,
    barFraction: clamp01(fraction),
    deposits,
    withdrawals,
  };
}

export type Reached = { date: DayKey | null } | null;

/** When the balance first reached an amount. A null date means it started there. */
export function reachedAt(transactions: Transaction[], settings: Settings, cents: number): Reached {
  let balance = settings.startingCents;
  if (balance >= cents) return { date: null };
  for (const t of chronological(transactions)) {
    balance += signed(t);
    if (balance >= cents) return { date: t.date };
  }
  return null;
}

export const MILESTONES = [10, 25, 50, 75, 100] as const;

export const milestoneCents = (settings: Settings, p: number) => Math.ceil((settings.targetCents * p) / 100);

export type Estimate =
  | { kind: "done" }
  | { kind: "early" }
  | { kind: "still" }
  | { kind: "far"; perMonth: number }
  | { kind: "date"; date: DayKey; perMonth: number };

const WINDOW = 90;
const MIN_DAYS = 14;

/** Projects the net pace of the last 90 days. Quiet until there is enough to go on. */
export function estimate(transactions: Transaction[], settings: Settings, today: DayKey): Estimate {
  const { remaining } = summarise(transactions, settings);
  if (remaining === 0) return { kind: "done" };
  const list = chronological(transactions);
  if (list.length < 2 || daysBetween(list[0].date, today) < MIN_DAYS) return { kind: "early" };

  const start = addDays(today, 1 - WINDOW);
  const from = list[0].date > start ? list[0].date : start;
  const net = list.filter((t) => t.date >= from && t.date <= today).reduce((sum, t) => sum + signed(t), 0);
  if (net <= 0) return { kind: "still" };

  const perDay = net / (daysBetween(from, today) + 1);
  const perMonth = Math.round(perDay * (365.25 / 12));
  const days = Math.ceil(remaining / perDay);
  if (days > 365 * 30) return { kind: "far", perMonth };
  return { kind: "date", date: addDays(today, days), perMonth };
}
