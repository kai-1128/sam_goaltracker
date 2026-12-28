"use client";

import { useState } from "react";
import { centsToInput, money, parseMoney } from "@/lib/format";
import { summarise } from "@/lib/savings";
import { store, useData } from "@/lib/store";
import type { Transaction } from "@/lib/types";
import { Actions, DateField, Field } from "../ui/fields";
import { Sheet, useSheet } from "../ui/sheet";
import { useToast } from "../ui/toast";
import { useToday } from "../use-today";

interface Props {
  open: boolean;
  onClose: () => void;
  transaction?: Transaction | null;
  type?: Transaction["type"];
}

export function TransactionSheet({ open, onClose, transaction, type = "deposit" }: Props) {
  const title = transaction ? "Edit transaction" : type === "deposit" ? "Add savings" : "Record a withdrawal";
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <Form transaction={transaction ?? undefined} initialType={type} />
    </Sheet>
  );
}

const TYPES = [
  { value: "deposit", label: "Deposit" },
  { value: "withdrawal", label: "Withdrawal" },
] as const;

function Form({ transaction, initialType }: { transaction?: Transaction; initialType: Transaction["type"] }) {
  const { transactions, settings } = useData();
  const today = useToday();
  const { close, setDirty } = useSheet();
  const toast = useToast();
  const [type, setType] = useState(transaction?.type ?? initialType);
  const [amount, setAmount] = useState(transaction ? centsToInput(transaction.cents) : "");
  const [date, setDate] = useState(transaction?.date ?? today);
  const [description, setDescription] = useState(transaction?.description ?? "");
  const [error, setError] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const cents = parseMoney(amount);
    if (!cents) return setError("Enter an amount above zero, like 250 or 42.50.");
    const others = transactions.filter((t) => t.id !== transaction?.id);
    const available = summarise(others, settings).balance;
    if (type === "withdrawal" && cents > available) {
      return setError(`That's more than the ${money(Math.max(0, available))} you have saved.`);
    }
    store.put("transactions", { id: transaction?.id, type, cents, date, description: description.trim() });
    close();
  }

  function remove() {
    const undo = store.remove("transactions", transaction!.id);
    toast({ title: "Transaction removed.", action: { label: "Undo", run: undo } });
    close();
  }

  return (
    <form onSubmit={submit} onChange={() => (setDirty(true), setError(null))} noValidate className="flex grow flex-col gap-7">
      <fieldset className="flex gap-7">
        <legend className="sr-only">Type</legend>
        {TYPES.map((t) => (
          <label
            key={t.value}
            className="flex min-h-11 cursor-pointer items-center border-b border-transparent text-sand transition-colors has-checked:border-champagne has-checked:text-ivory has-focus-visible:outline has-focus-visible:outline-champagne"
          >
            <input type="radio" name="type" className="sr-only" checked={type === t.value} onChange={() => setType(t.value)} />
            {t.label}
          </label>
        ))}
      </fieldset>
      <Field label="Amount" error={error}>
        {(p) => (
          <div className="flex items-baseline gap-2 border-b border-line focus-within:border-champagne">
            <span aria-hidden className="display text-4xl text-taupe">$</span>
            <input
              {...p}
              className="display h-20 w-full min-w-0 bg-transparent text-6xl outline-none placeholder:text-line"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
        )}
      </Field>
      <Field label="Description, if you like">
        {(p) => (
          <input {...p} className="field" value={description} maxLength={120} autoComplete="off" onChange={(e) => setDescription(e.target.value)} />
        )}
      </Field>
      <DateField value={date} onChange={setDate} />
      <Actions save={transaction ? "Save changes" : type === "deposit" ? "Add to savings" : "Record withdrawal"} onDelete={transaction && remove} />
    </form>
  );
}
