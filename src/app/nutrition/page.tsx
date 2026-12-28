"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState } from "react";
import { Split } from "@/components/art/split";
import { MealSheet } from "@/components/forms/meal-form";
import { Empty, LogRow, SectionTitle } from "@/components/ui/page-parts";
import { ShowMore } from "@/components/ui/show-more";
import { useToast } from "@/components/ui/toast";
import { useToday } from "@/components/use-today";
import {
  addDays,
  addMonths,
  endOfMonth,
  longDate,
  monthYear,
  range,
  relativeDate,
  shortDate,
  startOfMonth,
  startOfWeek,
  weekdayInitial,
} from "@/lib/dates";
import { plural } from "@/lib/format";
import { CATEGORIES, balance, between, isBalanced, type Balance } from "@/lib/nutrition";
import { store, useData } from "@/lib/store";
import type { DayKey, Meal, MealCategory } from "@/lib/types";

type View = "week" | "month";

export default function Nutrition() {
  const { meals } = useData();
  const today = useToday();
  const [view, setView] = useState<View>("week");
  const [back, setBack] = useState(0);
  const [editing, setEditing] = useState<Meal | "new" | null>(null);

  const start = view === "week" ? addDays(startOfWeek(today), -7 * back) : addMonths(today, -back);
  const end = view === "week" ? addDays(start, 6) : endOfMonth(start);
  const shown = between(meals, start, end);
  const b = balance(shown);
  const history = [...meals].sort((a, c) => c.date.localeCompare(a.date) || c.createdAt.localeCompare(a.createdAt));
  const name =
    back === 0
      ? view === "week" ? "This week" : "This month"
      : view === "week" ? `${shortDate(start, today)} to ${shortDate(end, today)}` : monthYear(start);

  return (
    <div className="page">
      <div className="pt-4 md:grid md:grid-cols-12 md:items-end md:pt-10">
        <h1 className="display text-[clamp(3.4rem,16vw,5rem)] md:col-span-7 md:text-[min(9.5vw,8.5rem)]">
          The 80/20
          <br />
          <em className="pl-[0.35em]">lifestyle.</em>
        </h1>
        <p className="mt-7 max-w-sm text-sand md:col-span-4 md:col-start-9 md:mt-0">
          Eat well most of the time, go out the rest of it. Balance, not perfection.
        </p>
      </div>

      <QuickAdd onMore={() => setEditing("new")} />

      <section className="mt-20 md:mt-28">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
          <div className="flex gap-6">
            {(["week", "month"] as const).map((v) => (
              <button
                key={v}
                aria-pressed={view === v}
                onClick={() => (setView(v), setBack(0))}
                className="serif min-h-11 border-b border-transparent text-2xl text-taupe transition-colors hover:text-ivory aria-pressed:border-champagne aria-pressed:text-ivory"
              >
                {v === "week" ? "Weekly" : "Monthly"}
              </button>
            ))}
          </div>
          <div className="-mr-3 ml-auto flex items-center">
            <button aria-label={`Previous ${view}`} className="grid size-11 place-items-center text-sand hover:text-ivory" onClick={() => setBack(back + 1)}>
              <ChevronLeft size={18} strokeWidth={1.25} />
            </button>
            <span aria-live="polite" className="min-w-28 text-center text-sm text-sand">{name}</span>
            <button aria-label={`Next ${view}`} disabled={back === 0} className="grid size-11 place-items-center text-sand hover:text-ivory disabled:opacity-25" onClick={() => setBack(back - 1)}>
              <ChevronRight size={18} strokeWidth={1.25} />
            </button>
          </div>
        </div>

        <Split balance={b} tall />
        <Summary b={b} current={back === 0} />

        {view === "week" ? <WeekGrid start={start} meals={shown} today={today} /> : <MonthRows start={start} end={end} meals={shown} />}
      </section>

      <section className="mt-20 max-w-3xl md:mt-28">
        <SectionTitle>Recent meals</SectionTitle>
        {history.length ? (
          <ShowMore
            items={history}
            initial={8}
            render={(m) => (
              <LogRow
                key={m.id}
                date={relativeDate(m.date, today)}
                title={m.name}
                detail={<span className="inline-flex items-center gap-2"><Mark category={m.category} />{CATEGORIES.find((c) => c.value === m.category)!.short}</span>}
                note={m.notes}
                onOpen={() => setEditing(m)}
              />
            )}
          />
        ) : (
          <Empty title="Nothing on the table yet.">Start with whatever you last ate. No judgement either way.</Empty>
        )}
      </section>

      <MealSheet open={editing !== null} onClose={() => setEditing(null)} meal={editing === "new" ? null : editing} />
    </div>
  );
}

/** Name it, tap the kind, done. */
function QuickAdd({ onMore }: { onMore: () => void }) {
  const today = useToday();
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [missing, setMissing] = useState(false);

  function add(category: MealCategory) {
    if (!name.trim()) {
      setMissing(true);
      input.current?.focus();
      return;
    }
    store.put("meals", { name: name.trim(), category, date: today, notes: "" });
    toast({ title: `${name.trim()}, logged.` });
    setName("");
    input.current?.blur();
  }

  return (
    <section aria-label="Log a meal" className="mt-12 bg-stone p-5 md:mt-20 md:grid md:grid-cols-12 md:items-end md:gap-6 md:p-8">
      <div className="md:col-span-5">
        <label htmlFor="quick-meal" className="text-[0.8125rem] text-sand">What did you have?</label>
        <input
          ref={input}
          id="quick-meal"
          className="field serif h-14 text-2xl"
          value={name}
          maxLength={120}
          autoComplete="off"
          enterKeyHint="done"
          aria-invalid={missing || undefined}
          aria-describedby="quick-meal-note"
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          onChange={(e) => (setName(e.target.value), setMissing(false))}
        />
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 md:col-span-7 md:mt-0">
        {CATEGORIES.map((c) => (
          <button
            key={c.value}
            onClick={() => add(c.value)}
            className="flex min-h-24 md:min-h-19 flex-col items-start justify-between border border-line p-3 text-left text-[0.8125rem] leading-tight transition-colors hover:border-champagne active:bg-espresso"
          >
            <Mark category={c.value} />
            {c.label}
          </button>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-between gap-4 md:col-span-12 md:mt-0">
        <p id="quick-meal-note" role={missing ? "alert" : undefined} className={`text-[0.8125rem] ${missing ? "text-ivory" : "text-sand"}`}>
          {missing ? "Name it first, then tap the kind." : "Tap a kind to log it for today."}
        </p>
        <button className="quiet shrink-0" onClick={onMore}>Add a date or note</button>
      </div>
    </section>
  );
}

/** Shape and colour both carry the category. */
function Mark({ category }: { category: MealCategory }) {
  const style = { healthy: "bg-ivory", out: "bg-champagne", treat: "border border-sand rounded-full" }[category];
  return <span aria-hidden className={`inline-block size-2.5 shrink-0 ${style}`} />;
}

function Summary({ b, current }: { b: Balance; current: boolean }) {
  const parts = [
    { category: "healthy" as const, text: `${b.healthy} healthy` },
    { category: "out" as const, text: `${b.out} eating out` },
    { category: "treat" as const, text: plural(b.treat, "treat") },
  ];
  return (
    <div className="mt-4 md:flex md:items-start md:justify-between md:gap-10">
      <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        {parts.map((p) => (
          <li key={p.category} className="flex items-center gap-2"><Mark category={p.category} />{p.text}</li>
        ))}
      </ul>
      <p className="mt-3 max-w-sm text-sm text-sand md:mt-0 md:text-right">
        {!b.counted
          ? current ? "Log a meal and this fills in." : "Nothing logged here, and that's fine."
          : isBalanced(b)
            ? "Right where you want it."
            : "A little more eating out than usual. It evens out."}
        {b.treat > 0 && " Treats sit outside the ratio."}
      </p>
    </div>
  );
}

function WeekGrid({ start, meals, today }: { start: DayKey; meals: Meal[]; today: DayKey }) {
  return (
    <ol className="mt-10 grid grid-cols-7 border-t border-line" aria-label="Meals by day">
      {range(start, addDays(start, 6)).map((day) => {
        const list = meals.filter((m) => m.date === day).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        const d = balance(list);
        return (
          <li key={day} className="flex min-h-32 flex-col justify-between border-l border-line px-2 py-3 first:border-l-0 md:px-4">
            <span className="sr-only">{longDate(day)}: {d.healthy} healthy, {d.out} eating out, {d.treat} treats</span>
            <span aria-hidden className={`text-[0.8125rem] ${day === today ? "text-ivory" : "text-taupe"}`}>{weekdayInitial(day)}</span>
            <span aria-hidden className="flex flex-wrap content-end gap-1.5">
              {list.map((m) => <span key={m.id} title={m.name} className="arrive flex"><Mark category={m.category} /></span>)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function MonthRows({ start, end, meals }: { start: DayKey; end: DayKey; meals: Meal[] }) {
  const weeks: { from: DayKey; to: DayKey }[] = [];
  for (let from = start; from <= end; ) {
    const sunday = addDays(startOfWeek(from), 6);
    const to = sunday < end ? sunday : end;
    weeks.push({ from, to });
    from = addDays(to, 1);
  }
  const rows = weeks.map((w) => ({ ...w, b: balance(between(meals, w.from, w.to)) }));
  const most = Math.max(1, ...rows.map((r) => r.b.counted));
  return (
    <ol className="mt-10 border-t border-line" aria-label="Meals by week">
      {rows.map(({ from, to, b }) => (
        <li key={from} className="grid grid-cols-[6.5rem_1fr_auto] items-center gap-4 border-b border-line py-4 md:grid-cols-[10rem_1fr_9rem]">
          <span className="text-[0.8125rem] text-sand">{shortDate(from)}{from !== to && ` – ${shortDate(to).replace(/^\w+ /, from.slice(0, 7) === to.slice(0, 7) ? "" : "$&")}`}</span>
          <span aria-hidden className="flex h-2.5 gap-0.5">
            <span className="bg-ivory transition-[width] duration-700 ease-quiet" style={{ width: `${(b.healthy / most) * 100}%` }} />
            <span className="bg-champagne transition-[width] duration-700 ease-quiet" style={{ width: `${(b.out / most) * 100}%` }} />
          </span>
          <span className="figure text-right text-sm">
            <span className="sr-only">Healthy, eating out: </span>
            {b.counted ? `${b.healthy} / ${b.out}` : <span className="text-taupe">–</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}
