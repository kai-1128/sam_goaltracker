"use client";

import { useEffect, useRef, useState } from "react";
import { achievements, type Achievement } from "@/lib/achievements";
import { mediumDate } from "@/lib/dates";
import { money } from "@/lib/format";
import { store, useData } from "@/lib/store";
import { useToast } from "./ui/toast";
import { useToday } from "./use-today";

const GRAND = ["pullup-1", "saved-100"];

/** Notices newly earned achievements, whichever page they were earned on. */
export function Celebrations() {
  const data = useData();
  const today = useToday();
  const toast = useToast();
  const [grand, setGrand] = useState<Achievement[]>([]);

  useEffect(() => {
    const unlocked = achievements(data, today).filter((a) => a.unlocked);
    const ids = unlocked.map((a) => a.id);
    const fresh = unlocked.filter((a) => !data.celebrated.includes(a.id));
    // An achievement whose entries were deleted can be earned, and enjoyed, again.
    if (!fresh.length && data.celebrated.every((id) => ids.includes(id))) return;
    store.patch({ celebrated: ids });

    // Things that were already true on day one are not news.
    const earned = fresh.filter((a) => a.date !== null);
    const big = earned.filter((a) => GRAND.includes(a.id));
    const small = earned.filter((a) => !GRAND.includes(a.id));
    if (big.length) setGrand((g) => [...g, ...big]);
    if (small.length) {
      toast({
        title: small.map((a) => a.title).join(", "),
        detail: small.length === 1 ? `Unlocked. ${small[0].detail}` : "All unlocked at once. Well then.",
      });
    }
  }, [data, today, toast]);

  if (!grand.length) return null;
  return <Grand key={grand[0].id} achievement={grand[0]} target={money(data.settings.targetCents)} onClose={() => setGrand((g) => g.slice(1))} />;
}

function Grand({ achievement, target, onClose }: { achievement: Achievement; target: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [closing, setClosing] = useState(false);
  const pullUp = achievement.id === "pullup-1";
  const lines = pullUp ? ["First", "pull-up", "unlocked"] : [`${target}.`, "You did it."];

  useEffect(() => {
    const dialog = ref.current!;
    // Waits for the form's sheet to slide away first.
    const timer = setTimeout(() => !dialog.open && dialog.showModal(), 450);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!closing) return;
    const timer = setTimeout(onClose, 480);
    return () => clearTimeout(timer);
  }, [closing, onClose]);

  return (
    <dialog
      ref={ref}
      aria-label={lines.join(" ")}
      onCancel={(e) => {
        e.preventDefault();
        setClosing(true);
      }}
      className={`fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-night text-ivory transition-opacity duration-500 backdrop:bg-black ${closing ? "opacity-0" : ""}`}
    >
      {/* A door opens: a line of light, then the room. */}
      <div className="absolute inset-0 animate-[open-slit_1.9s_var(--ease-quiet)_backwards] bg-[radial-gradient(ellipse_90%_60%_at_60%_35%,#4a3b2b,#241f1b_45%,#090909_85%)]">
        <div className="absolute inset-0 bg-[url(/light.webp)] bg-cover bg-center opacity-60 mix-blend-screen" aria-hidden />
      </div>
      <Dust />
      <div className="page relative flex h-full flex-col justify-end pb-[calc(3rem+env(safe-area-inset-bottom))] md:pb-20">
        <h2 className="display text-[min(16.4vw,11rem)] uppercase">
          {lines.map((line, i) => (
            <span key={line} className="block overflow-hidden pt-[0.08em] pb-[0.04em]">
              <span className="block animate-[rise_1.3s_var(--ease-quiet)_backwards] whitespace-nowrap" style={{ animationDelay: `${1 + i * 0.18}s` }}>{line}</span>
            </span>
          ))}
        </h2>
        <div className="arrive mt-8 flex flex-wrap items-end justify-between gap-6" style={{ animationDelay: "2.1s" }}>
          <p className="max-w-xs">
            {pullUp ? "One, unassisted, all you." : "Every dollar of it, by you."}
            <span className="mt-1 block text-sand">{mediumDate(achievement.date!)}</span>
          </p>
          <button className="solid" onClick={() => setClosing(true)}>{pullUp ? "Down from the bar" : "Take a bow"}</button>
        </div>
      </div>
    </dialog>
  );
}

/** Motes drifting through the light. Deliberately few. */
function Dust() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const ratio = Math.min(2, window.devicePixelRatio);
    const [w, h] = [window.innerWidth, window.innerHeight];
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    ctx.scale(ratio, ratio);
    const motes = Array.from({ length: 46 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.5 + Math.random() * 1.3,
      drift: (Math.random() - 0.5) * 9,
      lift: 5 + Math.random() * 15,
      phase: Math.random() * 6.28,
    }));
    let frame = 0;
    const began = performance.now();
    let last = began;
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = (now - began) / 1000;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#eae5dc";
      for (const m of motes) {
        m.y -= m.lift * dt;
        m.x += (m.drift + Math.sin(t * 0.6 + m.phase) * 6) * dt;
        if (m.y < -4) m.y = h + 4;
        ctx.globalAlpha = Math.min(1, Math.max(0, t - 1.2)) * (0.18 + 0.4 * (0.5 + 0.5 * Math.sin(t * 1.1 + m.phase)));
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, 6.283);
        ctx.fill();
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);
  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 size-full" />;
}
