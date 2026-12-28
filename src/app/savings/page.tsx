"use client";

import { useState } from "react";
import { LitAmount } from "@/components/art/lit-amount";
import { SavingsLine } from "@/components/art/savings-line";
import { SavingsSetupSheet } from "@/components/forms/savings-setup";
import { TransactionSheet } from "@/components/forms/transaction-form";
import { Tick } from "@/components/ui/fields";
import { Empty, LogRow, SectionTitle } from "@/components/ui/page-parts";
import { ShowMore } from "@/components/ui/show-more";
import { useToday } from "@/components/use-today";
import { mediumDate, monthYear, relativeDate, shortDate } from "@/lib/dates";
import { money, percent } from "@/lib/format";
import { MILESTONES, estimate, milestoneCents, reachedAt, summarise, type Estimate } from "@/lib/savings";
import { useData } from "@/lib/store";
import type { Transaction } from "@/lib/types";

type Open = { kind: "new"; type: Transaction["type"] } | { kind: "edit"; transaction: Transaction } | { kind: "setup" } | null;

export default function Savings() {
  const { transactions, settings } = useData();
  const today = useToday();
  const [open, setOpen] = useState<Open>(null);
  const s = summarise(transactions, settings);
  const history = [...transactions].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  const target = money(settings.targetCents);

  return (
    <div className="page">
      <h1 className="pt-6 md:pt-10">
        <LitAmount fraction={s.barFraction}>{target}</LitAmount>
        <span className="sr-only"> savings goal</span>
      </h1>
      <div className="mt-3 md:mt-8"><SavingsLine fraction={s.barFraction} marks /></div>

      <div className="mt-12 md:mt-20 md:grid md:grid-cols-12">
        <div className="md:col-span-6">
          <p className="text-sand">Saved so far</p>
          <p className="display mt-2 text-6xl tracking-[-0.02em] break-words md:text-8xl">{money(s.balance)}</p>
          <p className="mt-4 text-sand">
            <span className="figure text-ivory">{percent(s.fraction)}</span> of the way
            {s.over ? <>, and <span className="figure text-ivory">{money(s.over)}</span> past it.</> : s.remaining ? <>, <span className="figure text-ivory">{money(s.remaining)}</span> to go.</> : ". Exactly there."}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-2">
            <button className="solid grow sm:grow-0" onClick={() => setOpen({ kind: "new", type: "deposit" })}>Add savings</button>
            <button className="quiet" onClick={() => setOpen({ kind: "new", type: "withdrawal" })}>Record a withdrawal</button>
          </div>
          {!settings.savingsReady && (
            <div className="mt-10 border-l border-champagne pl-5">
              <p className="serif text-xl">Already have something put away?</p>
              <button className="quiet" onClick={() => setOpen({ kind: "setup" })}>Set your starting point</button>
            </div>
          )}
        </div>

        <dl className="mt-14 md:col-span-5 md:col-start-8 md:mt-0">
          <Line name="Contributions" value={money(s.deposits)} />
          <Line name="Withdrawals" value={money(s.withdrawals)} />
          <Line
            name={
              <>
                Starting balance
                <button className="ml-3 min-h-11 text-[0.8125rem] text-champagne underline underline-offset-4" onClick={() => setOpen({ kind: "setup" })}>
                  Edit<span className="sr-only"> starting balance and target</span>
                </button>
              </>
            }
            value={money(settings.startingCents)}
          />
          <div className="pt-6">
            <dt className="text-sand">At this pace</dt>
            <dd className="mt-1"><Pace e={estimate(transactions, settings, today)} /></dd>
          </div>
        </dl>
      </div>

      <div className="mt-20 md:mt-32 md:grid md:grid-cols-12">
        <section className="md:col-span-7">
          <SectionTitle>Transactions</SectionTitle>
          {history.length ? (
            <ShowMore
              items={history}
              initial={8}
              render={(t) => (
                <LogRow
                  key={t.id}
                  date={relativeDate(t.date, today)}
                  title={t.description || (t.type === "deposit" ? "Deposit" : "Withdrawal")}
                  detail={t.description ? (t.type === "deposit" ? "Deposit" : "Withdrawal") : undefined}
                  value={<span className={t.type === "deposit" ? "" : "text-sand"}>{t.type === "deposit" ? "+" : "−"}{money(t.cents)}</span>}
                  onOpen={() => setOpen({ kind: "edit", transaction: t })}
                />
              )}
            />
          ) : (
            <Empty title="Quiet, for now.">Whatever you put away first, however small, goes here.</Empty>
          )}
        </section>

        <section className="mt-20 md:col-span-4 md:col-start-9 md:mt-0">
          <SectionTitle>Milestones</SectionTitle>
          <ol>
            {MILESTONES.map((m) => {
              const cents = milestoneCents(settings, m);
              const reached = reachedAt(transactions, settings, cents);
              return (
                <li key={m} className={`flex min-h-14 items-center justify-between gap-4 border-b border-line ${reached ? "" : "text-taupe"}`}>
                  <span className="flex items-baseline gap-4">
                    <span className="serif w-16 text-2xl">{m}%</span>
                    <span className="figure text-sm">{money(cents)}</span>
                  </span>
                  {reached && (
                    <span className="flex items-center gap-2 text-[0.8125rem] text-sand">
                      {reached.date ? shortDate(reached.date) : "From the start"}
                      <Tick size={16} />
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      </div>

      <TransactionSheet
        open={open?.kind === "new" || open?.kind === "edit"}
        onClose={() => setOpen(null)}
        type={open?.kind === "new" ? open.type : undefined}
        transaction={open?.kind === "edit" ? open.transaction : null}
      />
      <SavingsSetupSheet open={open?.kind === "setup"} onClose={() => setOpen(null)} />
    </div>
  );
}

const Line = ({ name, value }: { name: React.ReactNode; value: string }) => (
  <div className="flex min-h-14 items-center justify-between gap-4 border-b border-line">
    <dt className="text-sand">{name}</dt>
    <dd className="figure text-lg">{value}</dd>
  </div>
);

function Pace({ e }: { e: Estimate }) {
  if (e.kind === "done") return <span className="serif text-2xl italic">You&apos;re already there.</span>;
  if (e.kind === "date" || e.kind === "far") {
    return (
      <>
        <span className="serif block text-3xl">{e.kind === "date" ? monthYear(e.date) : "A long way off"}</span>
        <span className="mt-1 block text-[0.8125rem] text-sand" title={e.kind === "date" ? mediumDate(e.date) : undefined}>
          Going by <span className="figure">{money(Math.round(e.perMonth / 100) * 100)}</span> a month lately. It moves when you do.
        </span>
      </>
    );
  }
  return (
    <span className="block max-w-xs text-[0.9375rem]">
      {e.kind === "early"
        ? "An estimate appears after two transactions and two weeks of history."
        : "Nothing net saved lately, so there's no date to give. That's allowed."}
    </span>
  );
}
