"use client";

import { useState, type ReactNode } from "react";

/** Long histories open a stretch at a time. */
export function ShowMore<T>({ items, initial = 6, render }: { items: T[]; initial?: number; render: (item: T) => ReactNode }) {
  const [count, setCount] = useState(initial);
  return (
    <>
      <ul>{items.slice(0, count).map(render)}</ul>
      {items.length > count && (
        <button className="quiet mt-3" onClick={() => setCount(count + 20)}>
          Show earlier
        </button>
      )}
    </>
  );
}
