"use client";

import { Check, Minus, Plus } from "lucide-react";
import { useId, type ComponentProps, type ReactNode } from "react";
import { useToday } from "../use-today";

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string | null;
  children: (props: { id: string; "aria-invalid"?: boolean; "aria-describedby"?: string }) => ReactNode;
}) {
  const id = useId();
  const note = error || hint;
  return (
    <div>
      <label htmlFor={id} className="text-[0.8125rem] text-sand">{label}</label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": note ? `${id}-note` : undefined })}
      {note && (
        <p id={`${id}-note`} role={error ? "alert" : undefined} className={`mt-2 text-[0.8125rem] ${error ? "text-ivory" : "text-taupe"}`}>
          {note}
        </p>
      )}
    </div>
  );
}

export function DateField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const today = useToday();
  return (
    <Field label="Date">
      {(p) => (
        <input {...p} type="date" className="field" value={value} max={today} required onChange={(e) => e.target.value && onChange(e.target.value)} />
      )}
    </Field>
  );
}

export function NotesField({ label = "Notes, if you like", ...props }: { label?: string } & ComponentProps<"textarea">) {
  return (
    <Field label={label}>{(p) => <textarea {...p} rows={2} maxLength={5000} className="field resize-none [field-sizing:content]" {...props} />}</Field>
  );
}

/** Type a number or nudge it with a thumb. */
export function Stepper({
  label,
  value,
  onChange,
  step = 1,
  decimal = false,
  optional = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  step?: number;
  decimal?: boolean;
  optional?: boolean;
}) {
  const id = useId();
  const nudge = (by: number) => {
    const next = Math.max(optional ? 0 : 1, Math.round(((Number(value) || 0) + by) * 10) / 10);
    onChange(String(next));
  };
  const button = "grid size-12 shrink-0 place-items-center text-sand transition-colors hover:text-ivory active:bg-espresso";
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="text-[0.8125rem] text-sand">{label}</label>
      <div className="mt-1.5 flex items-center border border-line focus-within:border-champagne">
        <button type="button" className={button} aria-label={`Less: ${label}`} onClick={() => nudge(-step)}>
          <Minus size={15} strokeWidth={1.25} />
        </button>
        <input
          id={id}
          className="figure h-12 w-full min-w-0 bg-transparent text-center text-lg outline-none placeholder:text-taupe"
          inputMode={decimal ? "decimal" : "numeric"}
          autoComplete="off"
          placeholder="–"
          value={value}
          onFocus={(e) => e.target.select()}
          onChange={(e) => onChange(e.target.value.replace(",", ".").replace(decimal ? /[^\d.]/g : /\D/g, ""))}
        />
        <button type="button" className={button} aria-label={`More: ${label}`} onClick={() => nudge(step)}>
          <Plus size={15} strokeWidth={1.25} />
        </button>
      </div>
    </div>
  );
}

export function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
  hideLabel = false,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T | null;
  onChange: (value: T) => void;
  hideLabel?: boolean;
}) {
  const name = useId();
  return (
    <fieldset>
      <legend className={hideLabel ? "sr-only" : "text-[0.8125rem] text-sand"}>{label}</legend>
      <div className={hideLabel ? "" : "mt-1"}>
        {options.map((o) => (
          <label
            key={o.value}
            className="group flex min-h-13 cursor-pointer items-center justify-between border-b border-line text-sand transition-colors has-checked:text-ivory has-focus-visible:outline has-focus-visible:outline-champagne"
          >
            <input type="radio" name={name} className="sr-only" checked={value === o.value} onChange={() => onChange(o.value)} />
            <span className="serif text-xl">{o.label}</span>
            {value === o.value && <Tick />}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** A check mark that draws itself. */
export function Tick({ size = 18 }: { size?: number }) {
  return (
    <Check
      size={size}
      strokeWidth={1.25}
      aria-hidden
      className="text-champagne [&_path]:animate-[draw_0.5s_var(--ease-quiet)] [&_path]:[stroke-dasharray:1]"
      // Lucide draws a single path; pathLength makes the dash maths independent of its size.
      ref={(svg) => svg?.querySelector("path")?.setAttribute("pathLength", "1")}
    />
  );
}

export function Actions({ save, onDelete }: { save: string; onDelete?: () => void }) {
  return (
    <div className="mt-auto flex items-center gap-7 pt-9">
      <button type="submit" className="solid grow">{save}</button>
      {onDelete && <button type="button" className="quiet text-sand" onClick={onDelete}>Delete</button>}
    </div>
  );
}
