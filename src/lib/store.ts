"use client";

import { useSyncExternalStore } from "react";
import { localRepository } from "./storage/local";
import type { Repository } from "./storage/repository";
import { emptyData, type AppData, type Collections } from "./types";

type Item<K extends keyof Collections> = Collections[K][number];
type New<T> = Omit<T, "id" | "createdAt" | "updatedAt"> & { id?: string };

export const newId = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

function createStore(repository: Repository) {
  let data: AppData | null = null;
  let saveFailed = false;
  let started = false;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());

  function set(next: AppData) {
    data = next;
    emit();
    repository.save(next).then(
      () => {
        if (saveFailed) {
          saveFailed = false;
          emit();
        }
      },
      () => {
        saveFailed = true;
        emit();
      },
    );
  }

  const current = () => data ?? emptyData();

  function start() {
    if (started) return;
    started = true;
    repository
      .load()
      .catch(() => null)
      .then((loaded) => {
        data = loaded ?? emptyData();
        emit();
      });
    repository.subscribe((next) => {
      data = next ?? emptyData();
      emit();
    });
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      start();
      return () => void listeners.delete(listener);
    },
    get: () => data,
    saveFailed: () => saveFailed,

    /** Adds an entry, or updates the one with the same id. */
    put<K extends keyof Collections>(key: K, input: New<Item<K>>) {
      const now = new Date().toISOString();
      const items = current()[key] as Item<K>[];
      const existing = items.find((i) => i.id === input.id);
      const item = {
        ...input,
        id: input.id ?? newId(),
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      } as Item<K>;
      const next = existing ? items.map((i) => (i.id === item.id ? item : i)) : [...items, item];
      set({ ...current(), [key]: next });
    },

    /** Removes an entry and returns a function that puts it back. */
    remove<K extends keyof Collections>(key: K, id: string): () => void {
      const items = current()[key] as Item<K>[];
      const removed = items.find((i) => i.id === id);
      set({ ...current(), [key]: items.filter((i) => i.id !== id) });
      return () => {
        const latest = current()[key] as Item<K>[];
        if (removed && !latest.some((i) => i.id === id)) set({ ...current(), [key]: [...latest, removed] });
      };
    },

    patch: (partial: Partial<AppData>) => set({ ...current(), ...partial }),
    configure: (partial: Partial<AppData["settings"]>) =>
      set({ ...current(), settings: { ...current().settings, ...partial } }),
    replace: (next: AppData) => set(next),
    async reset() {
      await repository.clear();
      data = emptyData();
      emit();
    },
  };
}

// To sync through Supabase, write a Repository for it and pass it here.
export const store = createStore(localRepository);

/** Null only for the instant before saved data has been read. */
export const useMaybeData = () => useSyncExternalStore(store.subscribe, store.get, () => null);

export function useData(): AppData {
  const data = useMaybeData();
  if (!data) throw new Error("useData must be used inside the app shell");
  return data;
}

export const useSaveFailed = () => useSyncExternalStore(store.subscribe, store.saveFailed, () => false);
