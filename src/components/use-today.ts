"use client";

import { useSyncExternalStore } from "react";
import { todayKey } from "@/lib/dates";

function subscribe(onChange: () => void) {
  const timer = setInterval(onChange, 20_000);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", onChange);
  };
}

/** Rolls over at midnight, and when the app is reopened on a new day. */
export const useToday = () => useSyncExternalStore(subscribe, todayKey, todayKey);
