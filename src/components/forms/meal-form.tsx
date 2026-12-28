"use client";

import { useState } from "react";
import { CATEGORIES } from "@/lib/nutrition";
import { store } from "@/lib/store";
import type { Meal, MealCategory } from "@/lib/types";
import { Actions, Choice, DateField, Field, NotesField } from "../ui/fields";
import { Sheet, useSheet } from "../ui/sheet";
import { useToast } from "../ui/toast";
import { useToday } from "../use-today";

interface Props {
  open: boolean;
  onClose: () => void;
  meal?: Meal | null;
}

export function MealSheet({ open, onClose, meal }: Props) {
  return (
    <Sheet open={open} onClose={onClose} title={meal ? "Edit meal" : "Add a meal"}>
      <Form meal={meal ?? undefined} />
    </Sheet>
  );
}

function Form({ meal }: { meal?: Meal }) {
  const today = useToday();
  const { close, setDirty } = useSheet();
  const toast = useToast();
  const [name, setName] = useState(meal?.name ?? "");
  const [category, setCategory] = useState<MealCategory | null>(meal?.category ?? null);
  const [date, setDate] = useState(meal?.date ?? today);
  const [notes, setNotes] = useState(meal?.notes ?? "");
  const [tried, setTried] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    if (!name.trim() || !category) return;
    store.put("meals", { id: meal?.id, name: name.trim(), category, date, notes: notes.trim() });
    close();
  }

  function remove() {
    const undo = store.remove("meals", meal!.id);
    toast({ title: "Meal removed.", action: { label: "Undo", run: undo } });
    close();
  }

  return (
    <form onSubmit={submit} onChange={() => setDirty(true)} noValidate className="flex grow flex-col gap-7">
      <Field label="What did you have?" error={tried && !name.trim() ? "Give it a name. \"Lunch\" is fine." : null}>
        {(p) => (
          <input {...p} className="field" value={name} maxLength={120} autoComplete="off" enterKeyHint="done" onChange={(e) => setName(e.target.value)} />
        )}
      </Field>
      <div>
        <Choice label="Which kind?" options={CATEGORIES} value={category} onChange={setCategory} />
        {tried && !category && <p role="alert" className="mt-2 text-[0.8125rem]">Pick one of the three.</p>}
      </div>
      <DateField value={date} onChange={setDate} />
      <NotesField value={notes} onChange={(e) => setNotes(e.target.value)} />
      <Actions save={meal ? "Save changes" : "Save meal"} onDelete={meal && remove} />
    </form>
  );
}
