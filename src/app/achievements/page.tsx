"use client";

import { useToday } from "@/components/use-today";
import { Tick } from "@/components/ui/fields";
import { achievements } from "@/lib/achievements";
import { mediumDate } from "@/lib/dates";
import { useData } from "@/lib/store";

const GROUPS = ["Fitness", "Nutrition", "Savings"] as const;

export default function Achievements() {
  const today = useToday();
  const all = achievements(useData(), today);
  const count = all.filter((a) => a.unlocked).length;

  return (
    <div className="page">
      <div className="pt-4 md:flex md:items-end md:justify-between md:pt-10">
        <h1 className="display text-[clamp(3rem,13.6vw,5rem)] md:text-[min(9vw,8rem)]">Achievements</h1>
        <p className="mt-5 text-sand md:mt-0 md:pb-2">
          <span className="text-ivory">{count} of {all.length}</span> unlocked. {count ? "They all count." : "Every one has to be earned."}
        </p>
      </div>

      <div className="mt-16 grid gap-16 md:mt-28 lg:grid-cols-3 lg:gap-12">
        {GROUPS.map((group) => (
          <section key={group}>
            <h2 className="border-b border-line pb-4 text-sand">{group}</h2>
            <ul>
              {all.filter((a) => a.group === group).map((a) => (
                <li key={a.id} className="flex min-h-26 items-start justify-between gap-5 border-b border-line py-5">
                  <div>
                    <h3 className={`serif text-2xl ${a.unlocked ? "" : "text-taupe"}`}>{a.title}</h3>
                    <p className={`mt-1 text-[0.8125rem] ${a.unlocked ? "text-sand" : "text-taupe"}`}>{a.detail}</p>
                    {a.unlocked && <p className="mt-2 text-[0.8125rem]">{a.date ? mediumDate(a.date) : "Already true when you started"}</p>}
                  </div>
                  {a.unlocked ? <Tick size={20} /> : <span className="mt-3 h-px w-4 shrink-0 bg-line" aria-hidden />}
                  <span className="sr-only">{a.unlocked ? "Unlocked" : "Locked"}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
