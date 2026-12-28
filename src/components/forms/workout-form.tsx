"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { EXERCISES, FIELDS, exerciseName, lastEffort } from "@/lib/fitness";
import { fromKg, toKg } from "@/lib/format";
import { newId, store, useData } from "@/lib/store";
import type { Exercise, ExerciseType, Workout } from "@/lib/types";
import { Actions, DateField, NotesField, Stepper } from "../ui/fields";
import { Sheet, useSheet } from "../ui/sheet";
import { useToast } from "../ui/toast";
import { useToday } from "../use-today";

interface Row {
  id: string;
  type: ExerciseType;
  sets: string;
  reps: string;
  weight: string;
  seconds: string;
}

const DEFAULTS: Record<ExerciseType, Pick<Row, "sets" | "reps" | "seconds">> = {
  hang: { sets: "3", reps: "", seconds: "15" },
  pulldown: { sets: "3", reps: "8", seconds: "" },
  negative: { sets: "3", reps: "3", seconds: "" },
  assisted: { sets: "3", reps: "5", seconds: "" },
  pullup: { sets: "1", reps: "1", seconds: "" },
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

  const toRow = (e: Exercise): Row => ({
    id: e.id,
    type: e.type,
    sets: String(e.sets),
    reps: e.reps === null ? "" : String(e.reps),
    weight: e.weightKg === null ? "" : String(fromKg(e.weightKg, unit)),
    seconds: e.seconds === null ? "" : String(e.seconds),
  });

  const [date, setDate] = useState(workout?.date ?? today);
  const [notes, setNotes] = useState(workout?.notes ?? "");
  const [rows, setRows] = useState<Row[]>(workout?.exercises.map(toRow) ?? []);
  const [error, setError] = useState<string | null>(null);

  const touch = () => {
    setDirty(true);
    setError(null);
  };
  const edit = (id: string, change: Partial<Row>) => {
    touch();
    setRows((r) => r.map((row) => (row.id === id ? { ...row, ...change } : row)));
  };
  const add = (type: ExerciseType) => {
    touch();
    const last = lastEffort(workouts, type);
    const row = last ? toRow(last) : { type, weight: "", ...DEFAULTS[type] };
    setRows((r) => [...r, { ...row, id: newId() }]);
  };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!rows.length) return setError("Pick at least one exercise first.");
    const exercises: Exercise[] = [];
    for (const row of rows) {
      const fields = FIELDS[row.type];
      const name = exerciseName(row.type);
      const sets = Number(row.sets);
      const reps = fields.reps ? Number(row.reps) : null;
      const seconds = fields.seconds && row.seconds ? Number(row.seconds) : null;
      const load = fields.weight && row.weight ? Number(row.weight) : null;
      if (!(sets >= 1 && sets <= 99)) return setError(`${name}: sets should be between 1 and 99.`);
      if (reps !== null && !(reps >= 1 && reps <= 999)) return setError(`${name}: add at least one rep.`);
      if (row.type === "hang" && !seconds) return setError(`${name}: add how long you held on.`);
      if (seconds !== null && !(seconds >= 0 && seconds <= 3600)) return setError(`${name}: that's over an hour. Check the seconds.`);
      if (load !== null && !(load >= 0 && toKg(load, unit) <= 1000)) return setError(`${name}: check the weight.`);
      const before = workout?.exercises.find((x) => x.id === row.id);
      // An untouched weight keeps its exact stored value, whichever unit is showing.
      const same = before && before.weightKg !== null && load === fromKg(before.weightKg, unit);
      exercises.push({
        id: row.id,
        type: row.type,
        sets,
        reps,
        seconds: seconds || null,
        weightKg: load === null ? null : same ? before.weightKg : toKg(load, unit),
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

  return (
    <form onSubmit={submit} noValidate className="flex grow flex-col gap-7">
      {rows.map((row) => {
        const fields = FIELDS[row.type];
        return (
          <section key={row.id} aria-label={exerciseName(row.type)} className="arrive bg-stone px-4 pt-3 pb-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="serif text-xl">{exerciseName(row.type)}</h3>
              <button
                type="button"
                aria-label={`Remove ${exerciseName(row.type)}`}
                className="-mr-2 grid size-11 place-items-center text-sand hover:text-ivory"
                onClick={() => {
                  touch();
                  setRows((r) => r.filter((x) => x.id !== row.id));
                }}
              >
                <X size={16} strokeWidth={1.25} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-4">
              <Stepper label="Sets" value={row.sets} onChange={(sets) => edit(row.id, { sets })} />
              {fields.reps && <Stepper label="Reps per set" value={row.reps} onChange={(reps) => edit(row.id, { reps })} />}
              {fields.seconds && (
                <Stepper
                  label={fields.reps ? `${fields.seconds} (optional)` : fields.seconds}
                  value={row.seconds}
                  step={fields.reps ? 1 : 5}
                  optional={fields.reps}
                  onChange={(seconds) => edit(row.id, { seconds })}
                />
              )}
              {fields.weight && (
                <Stepper
                  label={`${fields.weight} in ${unit} (optional)`}
                  value={row.weight}
                  step={unit === "lb" ? 5 : 2.5}
                  decimal
                  optional
                  onChange={(weight) => edit(row.id, { weight })}
                />
              )}
            </div>
            {row.type === "pullup" && (
              <p className="mt-4 text-[0.8125rem] text-sand">From a full hang to chin over the bar. No band, no jump, no help.</p>
            )}
          </section>
        );
      })}

      <fieldset>
        <legend className="text-[0.8125rem] text-sand">{rows.length ? "Add another" : "What did you do?"}</legend>
        <div className="mt-1">
          {EXERCISES.map((e) => (
            <button
              key={e.type}
              type="button"
              onClick={() => add(e.type)}
              className={`group flex w-full items-center justify-between border-b border-line text-left transition-colors hover:text-ivory ${rows.length ? "min-h-11 text-sm text-sand" : "serif min-h-14 text-xl"}`}
            >
              {e.plural}
              <span aria-hidden className="text-champagne transition-transform duration-300 ease-quiet group-hover:rotate-90">+</span>
            </button>
          ))}
        </div>
      </fieldset>

      <DateField value={date} onChange={(d) => (touch(), setDate(d))} />
      <NotesField value={notes} onChange={(e) => (touch(), setNotes(e.target.value))} placeholder="How it felt" />
      {error && <p role="alert">{error}</p>}
      <Actions save={workout ? "Save changes" : "Save workout"} onDelete={workout && remove} />
    </form>
  );
}
