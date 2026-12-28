"use client";

import { useState } from "react";
import { centsToInput, parseMoney } from "@/lib/format";
import { store, useData } from "@/lib/store";
import { Actions, Field } from "../ui/fields";
import { Sheet, useSheet } from "../ui/sheet";

export function SavingsSetupSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Where you're starting from">
      <Form />
    </Sheet>
  );
}

function Form() {
  const { settings } = useData();
  const { close, setDirty } = useSheet();
  const [starting, setStarting] = useState(settings.savingsReady ? centsToInput(settings.startingCents) : "");
  const [target, setTarget] = useState(centsToInput(settings.targetCents));
  const [tried, setTried] = useState(false);
  const startingCents = parseMoney(starting || "0");
  const targetCents = parseMoney(target);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    if (startingCents === null || !targetCents) return;
    store.configure({ startingCents, targetCents, savingsReady: true });
    close();
  }

  return (
    <form onSubmit={submit} onChange={() => setDirty(true)} noValidate className="flex grow flex-col gap-8">
      <Field
        label="Already saved, in dollars"
        hint="Leave it at zero if this is a fresh start. You can change it any time."
        error={tried && startingCents === null ? "Enter an amount, like 1200 or 0." : null}
      >
        {(p) => <input {...p} className="field figure" inputMode="decimal" autoComplete="off" placeholder="0" value={starting} onChange={(e) => setStarting(e.target.value)} />}
      </Field>
      <Field label="Target, in dollars" error={tried && !targetCents ? "Enter a target above zero." : null}>
        {(p) => <input {...p} className="field figure" inputMode="decimal" autoComplete="off" value={target} onChange={(e) => setTarget(e.target.value)} />}
      </Field>
      <Actions save="Save" />
    </form>
  );
}
