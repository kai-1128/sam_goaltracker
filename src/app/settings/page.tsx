"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { SavingsSetupSheet } from "@/components/forms/savings-setup";
import { Actions } from "@/components/ui/fields";
import { Sheet, useSheet } from "@/components/ui/sheet";
import { useToast } from "@/components/ui/toast";
import { useToday } from "@/components/use-today";
import { achievements } from "@/lib/achievements";
import { mediumDate, toKey } from "@/lib/dates";
import { money, plural } from "@/lib/format";
import { fromBackup, saveFile, toBackup } from "@/lib/storage/backup";
import { store, useData } from "@/lib/store";
import type { AppData } from "@/lib/types";

export default function Settings() {
  const data = useData();
  const { settings } = data;
  const today = useToday();
  const toast = useToast();
  const file = useRef<HTMLInputElement>(null);
  const [setup, setSetup] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [incoming, setIncoming] = useState<AppData | null>(null);

  async function download() {
    const saved = await saveFile(toBackup(data));
    if (saved) store.configure({ lastBackupAt: new Date().toISOString() });
  }

  async function read(input: HTMLInputElement) {
    const chosen = input.files?.[0];
    input.value = "";
    if (!chosen) return;
    const backup = fromBackup(await chosen.text());
    if (backup) setIncoming(backup);
    else toast({ title: "That file isn't a backup from here." });
  }

  function restore(backup: AppData) {
    // What was already unlocked in the backup should not be celebrated again.
    const unlocked = achievements(backup, today).filter((a) => a.unlocked).map((a) => a.id);
    store.replace({ ...backup, celebrated: unlocked });
    toast({ title: "Everything is back." });
  }

  return (
    <div className="page">
      <h1 className="display pt-4 text-[clamp(3.4rem,16vw,5rem)] md:pt-10 md:text-[min(9vw,8rem)]">Settings</h1>
      <div className="mt-14 max-w-4xl border-t border-line md:mt-24">
        <InstallTip />

        <Row title="Savings goal" text={<>Starting from <span className="figure text-ivory">{money(settings.startingCents)}</span>, aiming for <span className="figure text-ivory">{money(settings.targetCents)}</span>.</>}>
          <button className="quiet" onClick={() => setSetup(true)}>Edit</button>
        </Row>

        <Row title="Weights" text="Used for assistance and pulldowns. Switching converts what you've already logged.">
          <div className="flex gap-6">
            {(["kg", "lb"] as const).map((unit) => (
              <button
                key={unit}
                aria-pressed={settings.unit === unit}
                onClick={() => store.configure({ unit })}
                className="min-h-11 min-w-9 border-b border-transparent text-sand aria-pressed:border-champagne aria-pressed:text-ivory"
              >
                {unit}
              </button>
            ))}
          </div>
        </Row>

        <Row
          title="Backup"
          text={
            <>
              Everything lives on this device only. Save a copy now and then, especially before changing phones.{" "}
              {settings.lastBackupAt ? `Last saved ${mediumDate(toKey(new Date(settings.lastBackupAt)))}.` : "No backup saved yet."}
            </>
          }
        >
          <div className="flex flex-wrap gap-x-8">
            <button className="quiet" onClick={download}>Save a backup</button>
            <button className="quiet" onClick={() => file.current?.click()}>Restore from a file</button>
          </div>
          <input ref={file} type="file" accept="application/json,.json" aria-label="Backup file" className="hidden" onChange={(e) => read(e.currentTarget)} />
        </Row>

        <Row title="Start over" text="Erases every entry on this device. A backup is the only way back.">
          <button className="quiet" onClick={() => setResetting(true)}>Erase everything</button>
        </Row>
      </div>

      <SavingsSetupSheet open={setup} onClose={() => setSetup(false)} />
      <Sheet open={incoming !== null} onClose={() => setIncoming(null)} title="Restore this backup?">
        {incoming && <Restore backup={incoming} onConfirm={() => restore(incoming)} />}
      </Sheet>
      <Sheet open={resetting} onClose={() => setResetting(false)} title="Erase everything?">
        <Reset onSave={download} />
      </Sheet>
    </div>
  );
}

function Row({ title, text, children }: { title: string; text: ReactNode; children?: ReactNode }) {
  return (
    <section className="border-b border-line py-7 md:grid md:grid-cols-[1fr_1.4fr] md:gap-10">
      <h2 className="serif text-2xl">{title}</h2>
      <div>
        <p className="mt-2 max-w-md text-sand md:mt-1">{text}</p>
        {children && <div className="mt-2">{children}</div>}
      </div>
    </section>
  );
}

/** On an iPhone, Safari and the home screen app keep separate data, so this is worth saying early. */
function InstallTip() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    setShow(ios && !window.matchMedia("(display-mode: standalone)").matches);
  }, []);
  if (!show) return null;
  return (
    <Row
      title="Put it on your home screen"
      text="In Safari, tap Share, then Add to Home Screen. Open it from there from then on: the home screen app keeps its own entries, separate from this tab. If you've already logged things here, save a backup and restore it in the app."
    />
  );
}

function Restore({ backup, onConfirm }: { backup: AppData; onConfirm: () => void }) {
  const { close } = useSheet();
  return (
    <form
      className="flex grow flex-col"
      onSubmit={(e) => {
        e.preventDefault();
        onConfirm();
        close();
      }}
    >
      <p className="text-sand">This replaces everything on this device with:</p>
      <ul className="serif mt-4 text-xl leading-loose">
        <li>{plural(backup.workouts.length, "workout")}</li>
        <li>{plural(backup.meals.length, "meal")}</li>
        <li>{plural(backup.transactions.length, "transaction")}</li>
        <li>{plural(backup.journal.length, "journal page")}</li>
        <li>{plural(backup.checkIns.length, "check-in")}</li>
      </ul>
      <Actions save="Replace with this backup" />
    </form>
  );
}

function Reset({ onSave }: { onSave: () => Promise<void> }) {
  const { close } = useSheet();
  const toast = useToast();
  const [sure, setSure] = useState(false);
  return (
    <form
      className="flex grow flex-col"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!sure) return;
        await store.reset();
        toast({ title: "A clean page." });
        close();
      }}
    >
      <p className="text-sand">Workouts, meals, savings, check-ins and every journal page will be gone from this device. This can&apos;t be undone.</p>
      <button type="button" className="quiet mt-4 self-start" onClick={onSave}>Save a backup first</button>
      <label className="mt-8 flex min-h-14 cursor-pointer items-center gap-4 border-y border-line">
        <input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} className="size-5 accent-champagne" />
        Yes, erase all of it
      </label>
      <div className="mt-auto pt-9">
        <button type="submit" disabled={!sure} className="solid w-full disabled:cursor-not-allowed disabled:opacity-30">Erase everything</button>
      </div>
    </form>
  );
}
