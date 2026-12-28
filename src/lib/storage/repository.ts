import type { AppData } from "../types";

/**
 * Everything the app needs from a place to keep data. Local storage implements
 * it today. A Supabase version implements the same four methods and is swapped
 * in at the bottom of `store.ts`; no screen has to change.
 */
export interface Repository {
  /** Null when nothing has been saved yet. */
  load(): Promise<AppData | null>;
  save(data: AppData): Promise<void>;
  clear(): Promise<void>;
  /** Called when the data changes somewhere else, such as another tab. */
  subscribe(onChange: (data: AppData | null) => void): () => void;
}
