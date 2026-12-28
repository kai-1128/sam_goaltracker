import type { AppData } from "../types";
import type { Repository } from "./repository";
import { sanitise } from "./sanitise";

const KEY = "sams-goal-tracker";

function parse(text: string): AppData | null {
  try {
    return sanitise(JSON.parse(text));
  } catch {
    return null;
  }
}

export const localRepository: Repository = {
  async load() {
    const text = localStorage.getItem(KEY);
    if (text === null) return null;
    const data = parse(text);
    // Unreadable data is set aside rather than overwritten by the next save.
    if (!data) localStorage.setItem(`${KEY}:unreadable`, text);
    return data;
  },
  async save(data) {
    localStorage.setItem(KEY, JSON.stringify(data));
  },
  async clear() {
    localStorage.removeItem(KEY);
    localStorage.removeItem(`${KEY}:unreadable`);
  },
  subscribe(onChange) {
    const listener = (e: StorageEvent) => {
      if (e.key === KEY) onChange(e.newValue ? parse(e.newValue) : null);
    };
    window.addEventListener("storage", listener);
    return () => window.removeEventListener("storage", listener);
  },
};
