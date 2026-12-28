"use client";

import { useEffect, useRef, useState } from "react";
import { shortDate } from "@/lib/dates";
import type { TrendPoint } from "@/lib/fitness";

const HEIGHT = 200;
const PAD = { top: 34, right: 14, bottom: 30, left: 14 };

/** One hairline per exercise: her best on each day, first to latest. */
export function TrendChart({ points, label, format }: { points: TrendPoint[]; label: string; format: (value: number) => string }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  const time = (p: TrendPoint) => Date.parse(p.date);
  const [t0, t1] = [time(points[0]), time(points.at(-1)!)];
  const max = Math.max(...points.map((p) => p.value));
  const x = (p: TrendPoint) =>
    t1 === t0 ? width / 2 : PAD.left + ((time(p) - t0) / (t1 - t0)) * (width - PAD.left - PAD.right);
  const y = (p: TrendPoint) => HEIGHT - PAD.bottom - (max ? p.value / max : 0) * (HEIGHT - PAD.top - PAD.bottom);

  const active = Math.min(picked ?? points.length - 1, points.length - 1);
  const current = points[active];
  const edge = width ? Math.min(Math.max(x(current), 46), width - 46) : 0;

  const pick = (clientX: number) => {
    const at = clientX - box.current!.getBoundingClientRect().left;
    setPicked(points.reduce((best, p, i) => (Math.abs(x(p) - at) < Math.abs(x(points[best]) - at) ? i : best), 0));
  };

  return (
    <div
      ref={box}
      tabIndex={0}
      role="img"
      aria-label={`${label}: ${points.map((p) => `${shortDate(p.date)}, ${format(p.value)}`).join("; ")}`}
      className="relative touch-pan-y"
      style={{ height: HEIGHT }}
      onPointerMove={(e) => pick(e.clientX)}
      onPointerDown={(e) => pick(e.clientX)}
      onPointerLeave={() => setPicked(null)}
      onBlur={() => setPicked(null)}
      onKeyDown={(e) => {
        const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (step) setPicked(Math.min(points.length - 1, Math.max(0, active + step)));
      }}
    >
      {width > 0 && (
        <svg width={width} height={HEIGHT} aria-hidden className="block">
          <line x1="0" x2={width} y1={HEIGHT - PAD.bottom} y2={HEIGHT - PAD.bottom} stroke="var(--color-line)" />
          {picked !== null && <line x1={x(current)} x2={x(current)} y1={PAD.top - 8} y2={HEIGHT - PAD.bottom} stroke="var(--color-line)" />}
          <polyline points={points.map((p) => `${x(p)},${y(p)}`).join(" ")} fill="none" stroke="var(--color-champagne)" strokeWidth="1.5" strokeLinejoin="round" />
          {points.map((p, i) =>
            points.length <= 24 || i === active ? (
              <circle key={p.date} cx={x(p)} cy={y(p)} r={i === active ? 4.5 : 2.5} fill={i === active ? "var(--color-ivory)" : "var(--color-champagne)"} stroke="var(--color-night)" strokeWidth="2" />
            ) : null,
          )}
          <text className="figure" x={edge} y={y(current) - 14} textAnchor="middle" fill="var(--color-ivory)" fontSize="13">{format(current.value)}</text>
          <text x={edge} y={HEIGHT - 8} textAnchor="middle" fill="var(--color-sand)" fontSize="12">{shortDate(current.date)}</text>
        </svg>
      )}
    </div>
  );
}
