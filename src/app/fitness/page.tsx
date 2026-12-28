"use client";

import { useState } from "react";
import { One } from "@/components/art/one";
import { WorkoutSheet } from "@/components/forms/workout-form";
import { TrendChart } from "@/components/trend-chart";
import { Tick } from "@/components/ui/fields";
import { Empty, LogRow, SectionTitle } from "@/components/ui/page-parts";
import { ShowMore } from "@/components/ui/show-more";
import { useToday } from "@/components/use-today";
import { mediumDate, relativeDate, shortDate } from "@/lib/dates";
import {
  EXERCISES,
  bestPullUps,
  describeExercise,
  exerciseName,
  firstPullUp,
  fitnessProgress,
  ladder,
  personalRecords,
  trends,
} from "@/lib/fitness";
import { duration, percent, plural, weight } from "@/lib/format";
import { useData } from "@/lib/store";
import type { Workout } from "@/lib/types";

export default function Fitness() {
  const { workouts, settings } = useData();
  const today = useToday();
  const [editing, setEditing] = useState<Workout | "new" | null>(null);
  const done = firstPullUp(workouts);
  const progress = fitnessProgress(workouts);
  const rungs = ladder(workouts);
  const best = bestPullUps(workouts);
  const records = personalRecords(workouts, settings.unit);
  const history = [...workouts].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));

  return (
    <div className="page">
      <div className="grid grid-cols-12 pt-4 md:pt-10">
        <div className="col-span-12 md:col-span-7">
          <h1 className="display text-[clamp(3.4rem,16vw,5rem)] md:text-[min(9.5vw,8.5rem)]">
            The first
            <br />
            <em className="pl-[0.6em]">pull-up.</em>
          </h1>
          <p className="mt-7 max-w-sm text-sand">
            {done
              ? `You did it on ${mediumDate(done)}. Everything from here is showing off.`
              : "One. Proper, unassisted. Everything below is just how you get there."}
          </p>
          <button className="solid mt-8 w-full sm:w-auto" onClick={() => setEditing("new")}>Log a workout</button>

          <dl className="mt-14 grid max-w-md grid-cols-2 gap-6 md:mt-24">
            <div className="flex flex-col-reverse justify-end">
              <dt className="mt-2 text-[0.8125rem] text-sand">Best unassisted pull-ups</dt>
              <dd className="display text-6xl">{best}</dd>
            </div>
            <div className="flex flex-col-reverse justify-end">
              <dt className="mt-2 text-[0.8125rem] text-sand">{workouts.length === 1 ? "Workout" : "Workouts"} completed</dt>
              <dd className="display text-6xl">{workouts.length}</dd>
            </div>
          </dl>
        </div>
        <div className="hidden md:col-span-4 md:col-start-9 md:block">
          <One progress={progress} className="w-full" />
        </div>
      </div>

      <section className="mt-20 md:mt-32">
        <SectionTitle aside={<span className="figure text-lg">{percent(progress)}</span>}>The way up</SectionTitle>
        <ol className="flex flex-col-reverse">
          {rungs.map((rung) => {
            const last = rung.type === "pullup";
            return (
              <li key={rung.type} className="grid grid-cols-[1fr_auto] items-center gap-x-4 border-b border-line py-4 md:grid-cols-[14rem_1fr_4rem]">
                <h3 className={`serif ${last ? "text-3xl italic" : "text-xl"}`}>{rung.title}</h3>
                <p className="col-start-1 text-[0.8125rem] text-sand md:col-start-2">{rung.target}</p>
                <span className="figure col-start-2 row-span-2 row-start-1 justify-self-end md:col-start-3 md:row-span-1">
                  {rung.fraction >= 1 ? <Tick size={20} /> : percent(rung.fraction)}
                  {rung.fraction >= 1 && <span className="sr-only">Done</span>}
                </span>
              </li>
            );
          })}
        </ol>
        <p className="mt-4 max-w-md text-[0.8125rem] text-sand">
          Each step is a fifth of the way and goes by your best single effort. Only a real pull-up finishes it.
        </p>
      </section>

      {workouts.length > 0 && <Trends workouts={workouts} unit={settings.unit} />}

      <div className="mt-20 gap-x-6 md:mt-28 md:grid md:grid-cols-12">
        <section className="md:col-span-7">
          <SectionTitle>Workouts</SectionTitle>
          {history.length ? (
            <ShowMore
              items={history}
              render={(w) => (
                <LogRow
                  key={w.id}
                  date={relativeDate(w.date, today)}
                  title={w.exercises.map((e) => (
                    <span key={e.id} className="flex flex-wrap justify-between gap-x-4">
                      <span className="min-w-0 break-words">{exerciseName(e)}</span>
                      <span className="figure text-sm text-sand">{describeExercise(e, settings.unit)}</span>
                    </span>
                  ))}
                  note={w.notes}
                  onOpen={() => setEditing(w)}
                />
              )}
            />
          ) : (
            <Empty title="The bar is waiting.">Anything counts as a first workout, even a ten-second hang.</Empty>
          )}
        </section>

        <section className="mt-20 md:col-span-4 md:col-start-9 md:mt-0">
          <SectionTitle>Personal records</SectionTitle>
          <dl>
            {[...EXERCISES.map((e) => ({ key: e.type as string, name: e.plural })), ...records.filter((r) => r.key.startsWith("other:"))].map(({ key, name }) => {
              const record = records.find((r) => r.key === key);
              return (
                <div key={key} className="flex items-baseline justify-between gap-4 border-b border-line py-3.5">
                  <dt className="min-w-0 break-words">
                    {name}
                    {record && <span className="block text-[0.8125rem] text-sand">{record.detail}, {shortDate(record.date)}</span>}
                  </dt>
                  <dd className={`figure text-lg whitespace-nowrap ${record ? "" : "text-taupe"}`}>{record?.value ?? <span aria-label="None yet">–</span>}</dd>
                </div>
              );
            })}
          </dl>
        </section>
      </div>

      <WorkoutSheet open={editing !== null} onClose={() => setEditing(null)} workout={editing === "new" ? null : editing} />
    </div>
  );
}

function Trends({ workouts, unit }: { workouts: Workout[]; unit: "kg" | "lb" }) {
  const options = trends(workouts);
  const [chosen, setChosen] = useState<string | null>(null);
  if (!options.length) return null;
  const current = options.find((o) => o.key === chosen) ?? options.reduce((a, b) => (b.points.length > a.points.length ? b : a));
  const format = (v: number) =>
    current.measure === "seconds" ? duration(v) : current.measure === "weightKg" ? weight(v, unit) : plural(v, "rep");

  return (
    <section className="mt-20 md:mt-28">
      <SectionTitle aside={<span className="pb-1 text-[0.8125rem] text-sand">{current.label}</span>}>Getting stronger</SectionTitle>
      <div className="mt-4 mb-5 -ml-1 flex flex-wrap gap-x-6">
        {options.map((o) => (
          <button
            key={o.key}
            aria-pressed={o.key === current.key}
            onClick={() => setChosen(o.key)}
            className="min-h-11 border-b border-transparent px-1 text-sm text-sand transition-colors hover:text-ivory aria-pressed:border-champagne aria-pressed:text-ivory"
          >
            {o.name}
          </button>
        ))}
      </div>
      <TrendChart key={current.key} points={current.points} label={`${current.name}, ${current.label.toLowerCase()}`} format={format} />
      {current.points.length === 1 && <p className="mt-2 text-[0.8125rem] text-sand">One point so far. The line starts with the next one.</p>}
    </section>
  );
}
