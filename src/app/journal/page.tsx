"use client";

import { useEffect, useMemo, useState } from "react";
import { Moon, moodLabel } from "@/components/art/moon";
import { CheckInSheet } from "@/components/forms/check-in-form";
import { Actions, DateField } from "@/components/ui/fields";
import { Empty, SectionTitle } from "@/components/ui/page-parts";
import { Sheet, useSheet } from "@/components/ui/sheet";
import { useToast } from "@/components/ui/toast";
import { useToday } from "@/components/use-today";
import { longDate, monthYear, shortDate, startOfMonth } from "@/lib/dates";
import { store, useData } from "@/lib/store";
import type { CheckIn, JournalDraft, JournalEntry } from "@/lib/types";

const BLANK: JournalDraft = { body: "", proud: "", improve: "", notes: "" };

const PROMPTS: { key: keyof JournalDraft; title: string; hint: string }[] = [
  { key: "proud", title: "Proud of", hint: "Say it plainly. Nobody else is reading." },
  { key: "improve", title: "Want to improve", hint: "Kindly, please." },
  { key: "notes", title: "Anything else", hint: "Lists, names, half-thoughts" },
];

const isBlank = (d: JournalDraft) => !Object.values(d).some((v) => v.trim());
const trimmed = (d: JournalDraft): JournalDraft => ({
  body: d.body.trim(),
  proud: d.proud.trim(),
  improve: d.improve.trim(),
  notes: d.notes.trim(),
});

export default function Journal() {
  const { journal, checkIns } = useData();
  const today = useToday();
  const [reading, setReading] = useState<JournalEntry | null>(null);
  const [day, setDay] = useState<CheckIn | null>(null);

  const months = useMemo(() => {
    const groups = new Map<string, JournalEntry[]>();
    [...journal]
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
      .forEach((e) => groups.set(startOfMonth(e.date), [...(groups.get(startOfMonth(e.date)) ?? []), e]));
    return [...groups];
  }, [journal]);
  const nights = [...checkIns].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="page">
      <div className="mx-auto max-w-3xl pt-4 md:pt-14">
        <h1 className="display text-[clamp(3.4rem,16vw,5rem)] italic md:text-[min(9vw,7.5rem)]">
          midnight
          <br />
          <span className="pl-[0.7em]">thoughts</span>
        </h1>
        <NewPage />

        <section className="mt-24 md:mt-32">
          <SectionTitle>Earlier pages</SectionTitle>
          {months.length ? (
            months.map(([month, entries]) => (
              <div key={month} className="mb-12">
                <h3 className="mt-5 mb-1 text-[0.8125rem] text-sand">{monthYear(month)}</h3>
                <ul>
                  {entries.map((e) => (
                    <li key={e.id} className="border-b border-line">
                      <button onClick={() => setReading(e)} className="group grid w-full grid-cols-[3.5rem_1fr] items-baseline gap-3 py-5 text-left md:grid-cols-[6rem_1fr]">
                        <span className="display text-4xl text-taupe transition-colors duration-500 group-hover:text-champagne">{Number(e.date.slice(8))}</span>
                        <span className="serif line-clamp-2 text-lg leading-normal break-words whitespace-pre-line">
                          {e.body || e.proud || e.improve || e.notes}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          ) : (
            <Empty title="Blank pages.">What you save stays on this device, and only here.</Empty>
          )}
        </section>

        {nights.length > 0 && (
          <section className="mt-20">
            <SectionTitle>Check-ins</SectionTitle>
            <ul className="-mx-2 flex flex-wrap">
              {nights.slice(0, 60).map((c) => (
                <li key={c.id}>
                  <button
                    onClick={() => setDay(c)}
                    className="flex min-w-16 flex-col items-center gap-2 px-2 py-3 text-xs text-sand transition-colors hover:text-ivory"
                    aria-label={`${longDate(c.date)}${c.mood ? `, feeling ${moodLabel(c.mood).toLowerCase()}` : ""}`}
                  >
                    <Moon mood={c.mood} size={28} />
                    {shortDate(c.date, today)}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <EntrySheet entry={reading} onClose={() => setReading(null)} />
      <CheckInSheet open={day !== null} onClose={() => setDay(null)} checkIn={day} />
    </div>
  );
}

function NewPage() {
  const { draft } = useData();
  const today = useToday();
  const toast = useToast();
  const [page, setPage] = useState<JournalDraft>(draft ?? BLANK);

  // Half-written pages are kept, even if the app is closed mid-sentence.
  useEffect(() => {
    const save = () => {
      const next = isBlank(page) ? null : page;
      if (JSON.stringify(next) !== JSON.stringify(store.get()?.draft ?? null)) store.patch({ draft: next });
    };
    const timer = setTimeout(save, 400);
    window.addEventListener("pagehide", save);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pagehide", save);
      if (!savedPages.has(page)) save();
    };
  }, [page]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (isBlank(page)) return toast({ title: "Write something first. Even one word." });
    savedPages.add(page);
    store.put("journal", { date: today, ...trimmed(page) });
    store.patch({ draft: null });
    setPage(BLANK);
    toast({ title: "Kept.", detail: "Sleep well." });
  }

  return (
    <form onSubmit={submit} className="mt-12 md:mt-20">
      <p className="text-[0.8125rem] text-sand">{longDate(today)}</p>
      <PageFields page={page} onChange={setPage} />
      <div className="mt-10 flex items-center gap-6">
        <button type="submit" className="solid">Keep this page</button>
        <p className="text-[0.8125rem] text-sand">{isBlank(page) ? "" : "Draft saved as you write"}</p>
      </div>
    </form>
  );
}

/** Pages already turned into entries, so their draft is not written back. */
const savedPages = new WeakSet<JournalDraft>();

function PageFields({ page, onChange }: { page: JournalDraft; onChange: (page: JournalDraft) => void }) {
  return (
    <>
      <textarea
        aria-label="Tonight"
        className="serif mt-3 block min-h-60 w-full resize-none bg-transparent text-[1.375rem] leading-[1.65] outline-none [field-sizing:content] placeholder:text-taupe placeholder:italic md:min-h-72 md:text-2xl md:leading-[1.65]"
        placeholder="What's on your mind?"
        value={page.body}
        maxLength={20000}
        onChange={(e) => onChange({ ...page, body: e.target.value })}
      />
      <div className="border-t border-line">
        {PROMPTS.map(({ key, title, hint }) => (
          <details key={key} open={page[key] !== "" || undefined} className="group border-b border-line">
            <summary className="flex min-h-14 list-none items-center justify-between [&::-webkit-details-marker]:hidden">
              <span className="serif text-xl text-sand transition-colors group-open:text-ivory group-hover:text-ivory">{title}</span>
              <span aria-hidden className="text-champagne transition-transform duration-500 ease-quiet group-open:rotate-45">+</span>
            </summary>
            <textarea
              aria-label={title}
              className="serif mb-5 block min-h-20 w-full resize-none bg-transparent text-lg leading-relaxed outline-none [field-sizing:content] placeholder:text-taupe placeholder:italic"
              placeholder={hint}
              value={page[key]}
              maxLength={20000}
              onChange={(e) => onChange({ ...page, [key]: e.target.value })}
            />
          </details>
        ))}
      </div>
    </>
  );
}

function EntrySheet({ entry, onClose }: { entry: JournalEntry | null; onClose: () => void }) {
  return (
    <Sheet open={entry !== null} onClose={onClose} title={entry ? longDate(entry.date) : ""}>
      {entry && <Entry entry={entry} />}
    </Sheet>
  );
}

function Entry({ entry }: { entry: JournalEntry }) {
  const { close, setDirty } = useSheet();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [date, setDate] = useState(entry.date);
  const [page, setPage] = useState<JournalDraft>(entry);
  const [empty, setEmpty] = useState(false);

  function remove() {
    const undo = store.remove("journal", entry.id);
    toast({ title: "Page removed.", action: { label: "Undo", run: undo } });
    close();
  }

  if (!editing) {
    return (
      <div className="flex grow flex-col">
        {entry.body && <p className="serif text-xl leading-[1.65] break-words whitespace-pre-wrap">{entry.body}</p>}
        {PROMPTS.filter(({ key }) => entry[key]).map(({ key, title }) => (
          <div key={key} className="mt-9 border-t border-line pt-4">
            <h3 className="text-[0.8125rem] text-sand">{title}</h3>
            <p className="serif mt-2 text-lg leading-relaxed break-words whitespace-pre-wrap">{entry[key]}</p>
          </div>
        ))}
        <div className="mt-auto flex gap-8 pt-10">
          <button className="quiet" onClick={() => setEditing(true)}>Edit</button>
          <button className="quiet text-sand" onClick={remove}>Delete</button>
        </div>
      </div>
    );
  }

  return (
    <form
      noValidate
      className="flex grow flex-col"
      onSubmit={(e) => {
        e.preventDefault();
        if (isBlank(page)) return setEmpty(true);
        store.put("journal", { id: entry.id, date, ...trimmed(page) });
        close();
      }}
    >
      <DateField value={date} onChange={(d) => (setDirty(true), setDate(d))} />
      <PageFields page={page} onChange={(p) => (setDirty(true), setEmpty(false), setPage(p))} />
      {empty && <p role="alert" className="mt-5">An empty page can&apos;t be saved. Delete it instead?</p>}
      <Actions save="Save changes" onDelete={remove} />
    </form>
  );
}
