"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

interface Toast {
  id: number;
  title: string;
  detail?: string;
  action?: { label: string; run: () => void };
}

const Context = createContext<(toast: Omit<Toast, "id">) => void>(() => {});
export const useToast = () => useContext(Context);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [queue, setQueue] = useState<Toast[]>([]);
  // Undo matters more than reading order, so a new action replaces an old one.
  const show = useCallback(
    (toast: Omit<Toast, "id">) =>
      setQueue((q) => [...q.filter((t) => !t.action), { ...toast, id: Date.now() + Math.random() }]),
    [],
  );
  const current = queue[0];

  useEffect(() => {
    if (!current) return;
    const timer = setTimeout(() => setQueue((q) => q.filter((t) => t.id !== current.id)), current.action ? 6500 : 5000);
    return () => clearTimeout(timer);
  }, [current]);

  return (
    <Context.Provider value={show}>
      {children}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 md:inset-x-auto md:right-14 md:bottom-10"
      >
        {current && (
          <div
            key={current.id}
            className="arrive pointer-events-auto flex min-h-14 items-center justify-between gap-6 border border-line bg-stone px-5 py-3 md:min-w-88"
          >
            <div>
              <p className={current.detail ? "serif text-lg" : "text-sm"}>{current.title}</p>
              {current.detail && <p className="text-[0.8125rem] text-sand">{current.detail}</p>}
            </div>
            {current.action && (
              <button
                className="quiet"
                onClick={() => {
                  current.action!.run();
                  setQueue((q) => q.filter((t) => t.id !== current.id));
                }}
              >
                {current.action.label}
              </button>
            )}
          </div>
        )}
      </div>
    </Context.Provider>
  );
}
