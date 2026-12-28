"use client";

import { useState } from "react";
import { longDate } from "@/lib/dates";
import { store } from "@/lib/store";
import type { CheckIn, DayKey, Mood } from "@/lib/types";
import { MOODS, Moon } from "../art/moon";
import { Actions, NotesField, Tick } from "../ui/fields";
import { Sheet, useSheet } from "../ui/sheet";
import { useToast } from "../ui/toast";
import { useToday } from "../use-today";

interface Props {
  open: boolean;
  onClose: () => void;
  checkIn?: CheckIn | null;
}

export function CheckInSheet({ open, onClose, checkIn }: Props) {
  const today = useToday();
  const day = checkIn?.date ?? today;
  return (
    <Sheet open={open} onClose={onClose} title={day === today ? "How was today?" : longDate(day)}>
      <Form checkIn={checkIn ?? undefined} day={day} />
    </Sheet>
  );
}

function Form({ checkIn, day }: { checkIn?: CheckIn; day: DayKey }) {
  const { close, setDirty } = useSheet();
  const toast = useToast();
  const [moved, setMoved] = useState(checkIn?.moved ?? null);
  const [balanced, setBalanced] = useState(checkIn?.balanced ?? null);
  const [saved, setSaved] = useState(checkIn?.saved ?? null);
  const [mood, setMood] = useState<Mood | null>(checkIn?.mood ?? null);
  const [notes, setNotes] = useState(checkIn?.notes ?? "");
  const [error, setError] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (moved === null && balanced === null && saved === null && mood === null && !notes.trim()) return setError(true);
    store.put("checkIns", { id: checkIn?.id, date: day, moved, balanced, saved, mood, notes: notes.trim() });
    close();
  }

  function remove() {
    const undo = store.remove("checkIns", checkIn!.id);
    toast({ title: "Check-in removed.", action: { label: "Undo", run: undo } });
    close();
  }

  return (
    <form
      onSubmit={submit}
      onChange={() => {
        setDirty(true);
        setError(false);
      }}
      noValidate
      className="flex grow flex-col gap-7"
    >
      <fieldset>
        <legend className="text-[0.8125rem] text-sand">How are you feeling today?</legend>
        <div className="mt-3 grid grid-cols-5">
          {MOODS.map((m) => (
            <label
              key={m.value}
              className="flex cursor-pointer flex-col items-center gap-2.5 py-3 text-[0.8125rem] text-sand opacity-60 transition-opacity hover:opacity-100 has-checked:text-ivory has-checked:opacity-100 has-focus-visible:outline has-focus-visible:outline-champagne"
            >
              <input type="radio" name="mood" className="peer sr-only" checked={mood === m.value} onChange={() => setMood(m.value)} />
              <span className="transition-transform duration-500 ease-quiet peer-checked:scale-120">
                <Moon mood={m.value} size={34} />
              </span>
              {m.label}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <YesNo question="Did you move your body today?" value={moved} onChange={setMoved} />
        <YesNo question="Did you maintain your 80/20 balance?" value={balanced} onChange={setBalanced} />
        <YesNo question="Did you make progress towards your savings goal?" value={saved} onChange={setSaved} />
      </div>
      <NotesField value={notes} onChange={(e) => setNotes(e.target.value)} />
      <p role={error ? "alert" : undefined} className="text-[0.8125rem] text-sand">
        {error ? "Answer any one of these to save it." : "Skip whatever you don't feel like answering."}
      </p>
      <Actions save={checkIn ? "Save changes" : "Done"} onDelete={checkIn && remove} />
    </form>
  );
}

function YesNo({ question, value, onChange }: { question: string; value: boolean | null; onChange: (v: boolean) => void }) {
  return (
    <fieldset className="flex min-h-16 items-center justify-between gap-4 border-b border-line py-2">
      <legend className="sr-only">{question}</legend>
      <span aria-hidden className="serif max-w-[15rem] text-lg leading-snug">{question}</span>
      <div className="flex shrink-0">
        {([[true, "Yes"], [false, "Not today"]] as const).map(([v, text]) => (
          <label
            key={text}
            className="flex min-h-11 cursor-pointer items-center gap-1.5 px-2.5 text-sm text-taupe transition-colors hover:text-ivory has-checked:text-ivory has-focus-visible:outline has-focus-visible:outline-champagne"
          >
            <input type="radio" name={question} className="sr-only" checked={value === v} onChange={() => onChange(v)} />
            {value === v && v && <Tick size={15} />}
            <span className={value === v ? "border-b border-champagne" : ""}>{text}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
