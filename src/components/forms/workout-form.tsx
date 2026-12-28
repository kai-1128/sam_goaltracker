"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { EXERCISES, FIELDS, exerciseKey, exerciseName, fromName, lastEfforts, ownExercises } from "@/lib/fitness";
import { fromKg, toKg } from "@/lib/format";
import { newId, store, useData } from "@/lib/store";
import type { Exercise, ExerciseType, Workout } from "@/lib/types";
import { Actions, DateField, NotesField, Stepper } from "../ui/fields";
import { Sheet, useSheet } from "../ui/sheet";
import { useToast } from "../ui/toast";
import { useToday } from "../use-today";

/** One or more sets done the same way. An exercise can have several of these. */
interface Row {
  id: string;
  type: ExerciseType;
  name: string | null;
  sets: string;
  reps: string;
  weight: string;
  minutes: string;
  seconds: string;
}

const DEFAULTS: Record<ExerciseType, Pick<Row, "sets" | "reps" | "seconds">> = {
  hang: { sets: "3", reps: "", seconds: "15" },
  pulldown: { sets: "3", reps: "8", seconds: "" },
  negative: { sets: "3", reps: "3", seconds: "" },
  assisted: { sets: "3", reps: "5", seconds: "" },
  pullup: { sets: "1", reps: "1", seconds: "" },
  other: { sets: "3", reps: "", seconds: "" },
};

export function WorkoutSheet({ open, onClose, workout }: { open: boolean; onClose: () => void; workout?: Workout | null }) {
  return (
    <Sheet open={open} onClose={onClose} title={workout ? "Edit workout" : "Log a workout"}>
      <Form workout={workout ?? undefined} />
    </Sheet>
  );
}

function Form({ workout }: { workout?: Workout }) {
  const { workouts, settings } = useData();
  const { unit } = settings;
  const today = useToday();
  const { close, setDirty } = useSheet();
  const toast = useToast();

  const toRow = (e: Exercise): Row => {
    // Only her own exercises split time into minutes and seconds.
    const minutes = e.type === "other" ? Math.floor((e.seconds ?? 0) / 60) : 0;
    const seconds = (e.seconds ?? 0) - minutes * 60;
    return {
      id: e.id,
      type: e.type,
      name: e.name,
      sets: String(e.sets),
      reps: e.reps === null ? "" : String(e.reps),
      weight: e.weightKg === null ? "" : String(fromKg(e.weightKg, unit)),
      minutes: minutes ? String(minutes) : "",
      seconds: seconds ? String(seconds) : "",
    };
  };

  const [date, setDate] = useState(workout?.date ?? today);
  const [notes, setNotes] = useState(workout?.notes ?? "");
  const [rows, setRows] = useState<Row[]>(workout?.exercises.map(toRow) ?? []);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);

  const touch = () => {
    setDirty(true);
    setError(null);
  };
  const edit = (id: string, change: Partial<Row>) => {
    touch();
    setRows((r) => r.map((row) => (row.id === id ? { ...row, ...change } : row)));
  };

  const add = (exercise: Pick<Row, "type" | "name">) => {
    touch();
    const last = lastEfforts(workouts, exercise).map(toRow);
    const start = last.length ? last : [{ ...exercise, weight: "", minutes: "", ...DEFAULTS[exercise.type] }];
    setRows((r) => [...r, ...start.map((row) => ({ ...row, id: newId() }))]);
  };
  const addTyped = () => {
    const exercise = fromName(typed);
    if (!exercise) return;
    add(exercise);
    setTyped("");
  };
  const addSets = (after: Row) => {
    touch();
    setRows((r) => r.flatMap((row) => (row.id === after.id ? [row, { ...row, id: newId(), sets: "1" }] : [row])));
  };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    // A name typed but not yet added gets its card first, so nothing is saved that she hasn't seen.
    const pending = fromName(typed);
    if (pending) {
      addTyped();
      return setError(`${exerciseName(pending)} is added. Fill in what you did, then save.`);
    }
    if (!rows.length) return setError("Pick or type at least one exercise first.");
    const exercises: Exercise[] = [];
    for (const row of rows) {
      const fields = FIELDS[row.type];
      const own = row.type === "other";
      const name = exerciseName(row);
      const sets = own && !row.sets ? 1 : Number(row.sets);
      const reps = fields.reps && !(own && !Number(row.reps)) ? Number(row.reps) : null;
      const time = own || fields.seconds ? Number(row.minutes) * 60 + Number(row.seconds) : 0;
      const load = row.weight ? Number(row.weight) : null;
      if (!(sets >= 1 && sets <= 99)) return setError(`${name}: sets should be between 1 and 99.`);
      if (reps !== null && !(reps >= 1 && reps <= 999)) return setError(`${name}: reps should be between 1 and 999.`);
      if (row.type === "hang" && !time) return setError(`${name}: add how long you held on.`);
      if (time > 86_400) return setError(`${name}: that's over a day. Check the time.`);
      if (load !== null && !(load >= 0 && toKg(load, unit) <= 1000)) return setError(`${name}: check the weight.`);
      const before = workout?.exercises.find((x) => x.id === row.id);
      // An untouched weight keeps its exact stored value, whichever unit is showing.
      const same = before && before.weightKg !== null && load === fromKg(before.weightKg, unit);
      exercises.push({
        id: row.id,
        type: row.type,
        name: row.name,
        sets,
        reps,
        seconds: time || null,
        weightKg: load === null || (own && load === 0) ? null : same ? before.weightKg : toKg(load, unit),
      });
    }
    store.put("workouts", { id: workout?.id, date, notes: notes.trim(), exercises });
    close();
  }

  function remove() {
    const undo = store.remove("workouts", workout!.id);
    toast({ title: "Workout removed.", action: { label: "Undo", run: undo } });
    close();
  }

  const choices = [
    ...EXERCISES.map((e) => ({ type: e.type as ExerciseType, name: null as string | null })),
    ...ownExercises(workouts).map((name) => ({ type: "other" as const, name })),
  ];

  return (
    <form onSubmit={submit} noValidate className="flex grow flex-col gap-7">
      {rows.map((row, i) => {
        const fields = FIELDS[row.type];
        const own = row.type === "other";
        const name = exerciseName(row);
        const continues = i > 0 && exerciseKey(rows[i - 1]) === exerciseKey(row);
        const continued = i < rows.length - 1 && exerciseKey(rows[i + 1]) === exerciseKey(row);
        return (
          <section key={row.id} aria-label={name} className={`arrive bg-stone px-4 pt-3 ${continues ? "-mt-7 border-t border-line" : ""} ${continued ? "pb-5" : "pb-2"}`}>
            <div className={`flex items-center justify-between gap-3 ${continues ? "" : "mb-3"}`}>
              {continues ? <span className="text-[0.8125rem] text-sand">Then</span> : <h3 className="serif min-w-0 text-xl break-words">{name}</h3>}
              <button
                type="button"
                aria-label={`Remove ${name}`}
                className="-mr-2 grid size-11 shrink-0 place-items-center text-sand hover:text-ivory"
                onClick={() => {
                  touch();
                  setRows((r) => r.filter((x) => x.id !== row.id));
                }}
              >
                <X size={16} strokeWidth={1.25} />
              </button>
            </div>
            <div className="grid grid-cols-2 items-end gap-x-3 gap-y-4">
              <Stepper label="Sets" value={row.sets} onChange={(sets) => edit(row.id, { sets })} />
              {fields.reps && <Stepper label="Reps per set" value={row.reps} optional={own} onChange={(reps) => edit(row.id, { reps })} />}
              {fields.seconds && (
                <Stepper
                  label={fields.reps ? `${fields.seconds} (optional)` : fields.seconds}
                  value={row.seconds}
                  step={fields.reps ? 1 : 5}
                  optional={fields.reps}
                  onChange={(seconds) => edit(row.id, { seconds })}
                />
              )}
              <Stepper
                label={own ? `${fields.weight} in ${unit}` : `${fields.weight} in ${unit} (optional)`}
                value={row.weight}
                step={unit === "lb" ? 5 : 2.5}
                decimal
                optional
                onChange={(weight) => edit(row.id, { weight })}
              />
              {own && (
                <div className="grid grid-cols-2 gap-2">
                  {(["minutes", "seconds"] as const).map((part) => (
                    <label key={part} className="text-[0.8125rem] text-sand">
                      {part === "minutes" ? "Minutes" : "Seconds"}
                      <input
                        className="figure mt-1.5 h-12.5 w-full border border-line bg-transparent text-center text-lg text-ivory outline-none placeholder:text-taupe focus:border-champagne"
                        inputMode="numeric"
                        autoComplete="off"
                        placeholder="–"
                        maxLength={4}
                        value={row[part]}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => edit(row.id, { [part]: e.target.value.replace(/\D/g, "") })}
                      />
                    </label>
                  ))}
                </div>
              )}
            </div>
            {own && !continues && <p className="mt-4 text-[0.8125rem] text-sand">Fill in what applies and leave the rest.</p>}
            {row.type === "pullup" && !continues && (
              <p className="mt-4 text-[0.8125rem] text-sand">From a full hang to chin over the bar. No band, no jump, no help.</p>
            )}
            {!continued && (
              <button type="button" className="mt-2 min-h-11 text-[0.8125rem] text-champagne transition-colors hover:text-ivory" onClick={() => addSets(row)}>
                Add sets with a different weight or reps
              </button>
            )}
          </section>
        );
      })}

      <fieldset>
        <legend className="text-[0.8125rem] text-sand">{rows.length ? "Add another" : "What did you do?"}</legend>
        <div className="mt-1 flex items-center border-b border-line focus-within:border-champagne">
          <input
            aria-label="Any exercise"
            className={`serif w-full min-w-0 bg-transparent text-xl outline-none placeholder:text-taupe placeholder:italic ${rows.length ? "h-12" : "h-16"}`}
            placeholder="Type any exercise"
            value={typed}
            maxLength={80}
            autoComplete="off"
            enterKeyHint="done"
            onChange={(e) => (touch(), setTyped(e.target.value))}
            onKeyDown={(e) => {
              if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
              e.preventDefault();
              addTyped();
            }}
          />
          <button type="button" className="min-h-11 shrink-0 pl-4 text-sm text-champagne disabled:text-taupe" disabled={!typed.trim()} onClick={addTyped}>
            Add
          </button>
        </div>
        {choices.map((c) => (
          <button
            key={exerciseKey(c)}
            type="button"
            onClick={() => add(c)}
            className={`group flex w-full items-center justify-between gap-4 border-b border-line text-left transition-colors hover:text-ivory ${rows.length ? "min-h-11 text-sm text-sand" : "serif min-h-14 text-xl"}`}
          >
            <span className="min-w-0 break-words">{exerciseName(c)}</span>
            <span aria-hidden className="text-champagne transition-transform duration-300 ease-quiet group-hover:rotate-90">+</span>
          </button>
        ))}
      </fieldset>

      <DateField value={date} onChange={(d) => (touch(), setDate(d))} />
      <NotesField value={notes} onChange={(e) => (touch(), setNotes(e.target.value))} placeholder="How it felt" />
      {error && <p role="alert">{error}</p>}
      <Actions save={workout ? "Save changes" : "Save workout"} onDelete={workout && remove} />
    </form>
  );
}
