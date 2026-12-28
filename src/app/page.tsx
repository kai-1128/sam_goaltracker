"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { LitAmount } from "@/components/art/lit-amount";
import { Moon, moodLabel } from "@/components/art/moon";
import { One } from "@/components/art/one";
import { SavingsLine } from "@/components/art/savings-line";
import { Split } from "@/components/art/split";
import { CheckInSheet } from "@/components/forms/check-in-form";
import { MealSheet } from "@/components/forms/meal-form";
import { SavingsSetupSheet } from "@/components/forms/savings-setup";
import { TransactionSheet } from "@/components/forms/transaction-form";
import { WorkoutSheet } from "@/components/forms/workout-form";
import { useLit } from "@/components/ui/use-lit";
import { useToday } from "@/components/use-today";
import { achievements } from "@/lib/achievements";
import { recentActivity } from "@/lib/activity";
import { longDate, relativeDate, startOfMonth } from "@/lib/dates";
import { bestPullUps, firstPullUp, ladder } from "@/lib/fitness";
import { money, percent, plural } from "@/lib/format";
import { messageFor } from "@/lib/messages";
import { balance, between, sharePercents } from "@/lib/nutrition";
import { overview } from "@/lib/progress";
import { summarise } from "@/lib/savings";
import { useData } from "@/lib/store";

type Open = "checkin" | "workout" | "meal" | "savings" | "setup" | null;

export default function Home() {
  const [open, setOpen] = useState<Open>(null);
  const today = useToday();
  const data = useData();
  const close = () => setOpen(null);
  const checkIn = data.checkIns.find((c) => c.date === today) ?? null;

  return (
    <>
      <Cover onCheckIn={() => setOpen("checkin")} />
      <Missions onOpen={setOpen} />
      <BiggerPicture />
      <footer className="page mt-28 flex justify-end md:mt-40">
        <p className="font-hand -rotate-2 pr-1 text-[0.9375rem] text-taupe">merry christmas sam -kai</p>
      </footer>

      <CheckInSheet open={open === "checkin"} onClose={close} checkIn={checkIn} />
      <WorkoutSheet open={open === "workout"} onClose={close} />
      <MealSheet open={open === "meal"} onClose={close} />
      <TransactionSheet open={open === "savings"} onClose={close} />
      <SavingsSetupSheet open={open === "setup"} onClose={close} />
    </>
  );
}

function Cover({ onCheckIn }: { onCheckIn: () => void }) {
  const today = useToday();
  const { checkIns } = useData();
  const checkIn = checkIns.find((c) => c.date === today);
  const message = messageFor(today);
  return (
    <section className="relative -mt-[calc(3.5rem+env(safe-area-inset-top))] overflow-hidden pt-[calc(3.5rem+env(safe-area-inset-top))] md:-mt-20 md:pt-20">
      {/* Light from a window, falling across a dark wall. */}
      <div
        aria-hidden
        className="absolute -top-10 -right-28 h-[36rem] w-[29rem] bg-[url(/light.webp)] bg-cover opacity-70 [mask-image:radial-gradient(closest-side,#000_62%,transparent)] md:-top-32 md:right-0 md:h-[50rem] md:w-[40rem] md:opacity-80"
      />
      <div className="page relative">
        <h1 className="display pt-2 text-[clamp(2.75rem,17.4vw,5.6rem)] md:pt-10 md:text-[min(11.2vw,10.4rem)]">
          <span className="block md:inline">sam&apos;s </span>
          <span className="block whitespace-nowrap md:inline">goal tracker</span>
        </h1>
        <p className="mt-4 text-sm text-sand md:mt-6 md:text-base">a little corner of the internet</p>

        <div className="mt-24 md:mt-44 md:grid md:grid-cols-12 md:items-end">
          <div className="md:col-span-7">
            <p className="label">{longDate(today)}</p>
            <p className="serif mt-4 text-[2.5rem] leading-none italic md:text-6xl">Hello, Sam.</p>
            <p className="mt-4 text-sand">Small steps, little by little.</p>
          </div>
          <div className="mt-9 md:col-span-4 md:col-start-9 md:mt-0">
            {message && <p className="serif mb-4 max-w-72 text-xl text-sand italic">{message}</p>}
            <button onClick={onCheckIn} className="group flex min-h-16 w-full items-center gap-4 border-y border-line text-left">
              <Moon mood={checkIn?.mood ?? null} size={26} />
              <span className="grow">
                <span className="block">{checkIn ? "Checked in" : "How was today?"}</span>
                <span className="block text-[0.8125rem] text-sand">
                  {checkIn ? (checkIn.mood ? `Feeling ${moodLabel(checkIn.mood).toLowerCase()}` : "Noted for today") : "A quick check-in, if you feel like it"}
                </span>
              </span>
              <span className="text-[0.8125rem] text-champagne transition-transform duration-500 ease-quiet group-hover:-translate-x-1">{checkIn ? "Edit" : "Begin"}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function Missions({ onOpen }: { onOpen: (o: Open) => void }) {
  const { workouts, meals, transactions, settings } = useData();
  const today = useToday();
  const { fitness } = overview(useData(), today);
  const done = firstPullUp(workouts);
  const next = ladder(workouts).find((r) => r.fraction < 1);
  const month = balance(between(meals, startOfMonth(today), today));
  const shares = sharePercents(month);
  const savings = summarise(transactions, settings);

  return (
    <section className="page mt-24 md:mt-44">
      <h2 className="serif max-w-xl text-[2rem] leading-[1.05] md:text-5xl">the three little missions</h2>

      <div className="mt-14 md:mt-24 md:grid md:grid-cols-12">
        <article className="md:col-span-5">
          <Link href="/fitness" className="group block" aria-label="The first pull-up">
            <One progress={fitness} className="w-[72%] md:w-full" />
          </Link>
          <div className="mt-6 pl-[28%] md:pl-0">
            <MissionTitle href="/fitness">The first pull-up</MissionTitle>
            <p className="mt-2 max-w-72 text-sand">
              {done
                ? `Done, on ${longDate(done)}. Best so far: ${bestPullUps(workouts)}.`
                : workouts.length
                  ? `${percent(fitness)} of the way up. Next: ${next!.target.charAt(0).toLowerCase()}${next!.target.slice(1)}.`
                  : "Just one. Proper, unassisted, yours."}
            </p>
            <button className="quiet mt-3" onClick={() => onOpen("workout")}>Log a workout</button>
          </div>
        </article>

        <article className="mt-24 md:col-span-6 md:col-start-7 md:mt-56">
          <Split balance={month} />
          <div className="mt-5">
            <MissionTitle href="/nutrition">The 80/20 lifestyle</MissionTitle>
            <p className="mt-2 max-w-sm text-sand">
              {month.counted
                ? `${shares!.healthy}% healthy and ${shares!.out}% eating out this month, over ${plural(month.counted, "meal")}.`
                : "Eat well most of the time. Go out the rest of it."}
            </p>
            <button className="quiet mt-3" onClick={() => onOpen("meal")}>Add a meal</button>
          </div>
        </article>
      </div>

      <article className="mt-28 md:mt-44">
        <Link href="/savings" className="block" aria-label={`Savings goal: ${money(settings.targetCents)}`}>
          <LitAmount fraction={savings.barFraction}>{money(settings.targetCents)}</LitAmount>
        </Link>
        <div className="mt-3 md:mt-6"><SavingsLine fraction={savings.barFraction} /></div>
        <div className="mt-6 md:flex md:items-start md:justify-between">
          <div>
            <MissionTitle href="/savings">The savings goal</MissionTitle>
            <p className="mt-2 text-sand">
              {!settings.savingsReady && !transactions.length
                ? "Every dollar from here counts towards it."
                : savings.remaining
                  ? <><span className="figure text-ivory">{money(savings.balance)}</span> saved, <span className="figure text-ivory">{money(savings.remaining)}</span> to go.</>
                  : <><span className="figure text-ivory">{money(savings.balance)}</span> saved. You did it.</>}
            </p>
          </div>
          <div className="mt-3 flex gap-8 md:mt-0">
            {!settings.savingsReady && <button className="quiet" onClick={() => onOpen("setup")}>Set your starting point</button>}
            <button className="quiet" onClick={() => onOpen("savings")}>Add savings</button>
          </div>
        </div>
      </article>
    </section>
  );
}

const MissionTitle = ({ href, children }: { href: string; children: ReactNode }) => (
  <h3 className="serif text-[1.75rem] md:text-4xl">
    <Link href={href} className="transition-colors hover:text-champagne">{children}</Link>
  </h3>
);

function BiggerPicture() {
  const data = useData();
  const today = useToday();
  const progress = overview(data, today);
  const unlocked = achievements(data, today).filter((a) => a.unlocked);
  const total = achievements(data, today).length;
  const activity = recentActivity(data, 5);
  const latest = [...unlocked].sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "")).slice(0, 3);

  return (
    <section className="mt-28 border-t border-line bg-soot py-16 md:mt-48 md:py-28">
      <div className="page md:grid md:grid-cols-12">
        <div className="md:col-span-5">
          <h2 className="serif text-[2rem] md:text-5xl">the bigger picture</h2>
          <p className="display mt-10 text-[7.5rem] md:mt-20 md:text-[13rem]">{percent(progress.overall)}</p>
          <p className="mt-4 max-w-64 text-sand">of everything, with all three missions counted equally.</p>
        </div>

        <div className="mt-14 md:col-span-6 md:col-start-7 md:mt-0">
          <GoalLine href="/fitness" name="The first pull-up" value={progress.fitness} />
          <GoalLine href="/nutrition" name="80/20, last 30 days" value={progress.nutrition} />
          <GoalLine href="/savings" name="Savings" value={progress.savings} />

          <h3 className="serif mt-14 text-2xl">Lately</h3>
          {activity.length ? (
            <ul className="mt-3">
              {activity.map((a) => (
                <li key={a.id}>
                  <Link href={a.href} className="grid grid-cols-[4.75rem_1fr] gap-x-3 py-2.5 transition-colors hover:text-champagne md:grid-cols-[6rem_1fr]">
                    <span className="text-[0.8125rem] leading-6 text-taupe">{relativeDate(a.date, today)}</span>
                    <span className="min-w-0 break-words">
                      {a.title}
                      {a.detail && <span className="text-sand"> · {a.detail}</span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 max-w-sm text-sand">Nothing yet. The first thing you log will show up here.</p>
          )}

          <h3 className="serif mt-14 text-2xl">Achievements</h3>
          <p className="mt-3 text-sand">
            {latest.length ? latest.map((a) => a.title).join(", ") : "All still waiting for you"}.{" "}
            {unlocked.length} of {total} unlocked.
          </p>
          <Link href="/achievements" className="quiet mt-2">See them all</Link>
        </div>
      </div>
    </section>
  );
}

function GoalLine({ href, name, value }: { href: string; name: string; value: number }) {
  const lit = useLit(value);
  return (
    <Link href={href} className="group block py-4">
      <span className="flex items-baseline justify-between">
        <span className="transition-colors group-hover:text-champagne">{name}</span>
        <span className="figure text-lg">{percent(value)}</span>
      </span>
      <span className="mt-3 block h-px bg-line">
        <span className="block h-0.5 origin-left bg-champagne transition-transform duration-[1400ms] ease-quiet" style={{ transform: `scaleX(${lit})` }} />
      </span>
    </Link>
  );
}
