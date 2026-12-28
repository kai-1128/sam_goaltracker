import type { AppData } from "../types";
import { todayKey } from "../dates";
import { sanitise } from "./sanitise";

const APP = "sams-goal-tracker";

export function toBackup(data: AppData): File {
  const body = JSON.stringify({ app: APP, exportedAt: new Date().toISOString(), data }, null, 2);
  return new File([body], `sams-goal-tracker-${todayKey()}.json`, { type: "application/json" });
}

export function fromBackup(text: string): AppData | null {
  try {
    const raw = JSON.parse(text);
    return raw?.app === APP ? sanitise(raw.data) : null;
  } catch {
    return null;
  }
}

/** Returns false if she closed the share sheet without saving the file anywhere. */
export async function saveFile(file: File): Promise<boolean> {
  // The share sheet is the dependable way to save a file from an iPhone home screen app.
  const touch = window.matchMedia("(pointer: coarse)").matches;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (error) {
      if ((error as Error).name === "AbortError") return false;
    }
  }
  const url = URL.createObjectURL(file);
  const link = Object.assign(document.createElement("a"), { href: url, download: file.name });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return true;
}
