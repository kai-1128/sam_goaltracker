import { Pencil } from "lucide-react";
import type { ReactNode } from "react";

export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-2 flex min-h-11 items-end justify-between gap-6 border-b border-line pb-3">
      <h2 className="serif text-2xl md:text-[1.75rem]">{children}</h2>
      {aside}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="max-w-md py-6">
      <p className="serif text-2xl text-sand italic">{title}</p>
      <div className="mt-3 text-sand">{children}</div>
    </div>
  );
}

/** A log line that opens for editing. */
export function LogRow({
  date,
  title,
  detail,
  note,
  value,
  onOpen,
}: {
  date: string;
  title: ReactNode;
  detail?: ReactNode;
  note?: string;
  value?: ReactNode;
  onOpen: () => void;
}) {
  return (
    <li className="border-b border-line">
      <button
        onClick={onOpen}
        className="group grid w-full grid-cols-[4.75rem_1fr_auto] items-baseline gap-x-3 py-4 text-left md:grid-cols-[7.5rem_1fr_auto_1.5rem]"
      >
        <span className="text-[0.8125rem] text-taupe">{date}</span>
        <span className="min-w-0">
          <span className="block break-words">{title}</span>
          {detail && <span className="mt-0.5 block text-[0.8125rem] text-sand">{detail}</span>}
          {note && <span className="serif mt-1.5 block text-[0.9375rem] break-words text-sand italic">{note}</span>}
        </span>
        <span className="figure text-[0.9375rem]">{value}</span>
        <Pencil size={14} strokeWidth={1.25} aria-hidden className="hidden self-center text-champagne opacity-0 transition-opacity group-hover:opacity-100 md:block" />
        <span className="sr-only">Edit</span>
      </button>
    </li>
  );
}
