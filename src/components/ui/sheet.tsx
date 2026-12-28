"use client";

import { X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";

interface SheetControls {
  close: () => void;
  setDirty: (dirty: boolean) => void;
}

const Context = createContext<SheetControls>({ close: () => {}, setDirty: () => {} });
export const useSheet = () => useContext(Context);

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

/** Slides up on a phone, in from the side on a larger screen. */
export function Sheet(props: Props) {
  // Mounted only while open, so every form starts fresh.
  return props.open ? <OpenSheet {...props} /> : null;
}

function OpenSheet({ onClose, title, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const dirty = useRef(false);
  const [closing, setClosing] = useState(false);
  const [asking, setAsking] = useState(false);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current!;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);

  useEffect(() => {
    if (!closing) return;
    const timer = setTimeout(onClose, 240);
    return () => clearTimeout(timer);
  }, [closing, onClose]);

  const close = useCallback(() => setClosing(true), []);
  const setDirty = useCallback((value: boolean) => {
    dirty.current = value;
  }, []);
  const attempt = () => (dirty.current ? setAsking(true) : close());

  return (
    <dialog
      ref={ref}
      className="sheet"
      data-closing={closing || undefined}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        attempt();
      }}
      onMouseDown={(e) => e.target === e.currentTarget && attempt()}
    >
      <div className="flex min-h-full flex-col px-6 pt-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] md:px-10 md:pt-8 md:pb-10">
        <div className="mb-7 flex items-start justify-between gap-4">
          <h2 id={titleId} tabIndex={-1} autoFocus className="serif pt-1 text-[1.75rem] outline-none">
            {title}
          </h2>
          <button onClick={attempt} aria-label="Close" className="-mt-0.5 -mr-3 grid size-11 shrink-0 place-items-center text-sand hover:text-ivory">
            <X size={20} strokeWidth={1.25} />
          </button>
        </div>
        <Context.Provider value={{ close, setDirty }}>{children}</Context.Provider>
      </div>
      {asking && (
        <div role="alertdialog" aria-label="Unsaved changes" className="sticky bottom-0 border-t border-line bg-espresso px-6 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:px-10">
          <p className="serif text-lg">Leave without saving?</p>
          <div className="flex gap-8">
            <button className="quiet" autoFocus onClick={() => setAsking(false)}>Keep editing</button>
            <button className="quiet text-sand" onClick={close}>Discard</button>
          </div>
        </div>
      )}
    </dialog>
  );
}
