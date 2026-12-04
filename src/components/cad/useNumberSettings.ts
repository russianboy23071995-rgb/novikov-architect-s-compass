import { useSyncExternalStore } from "react";
import {
  DEFAULT_NUMBER_SETTINGS,
  parseNumberSettings,
  type NumberSettings,
} from "./number-settings";

const key = "novikov.numbers";
const listeners = new Set<() => void>();
let current: NumberSettings | null = null;

function read(): NumberSettings {
  if (current) return current;
  try {
    current = parseNumberSettings(JSON.parse(localStorage.getItem(key) ?? "null"));
  } catch {
    /* Storage unavailable: the default for this session. */
    current = DEFAULT_NUMBER_SETTINGS;
  }
  return current;
}

/**
 * „Zahlen und Rundung“ of this computer (docs/ZAHLEN_RUNDUNG.md): one shared value for every
 * view, kept in local storage. Presentation and drawing preference only; never a project change.
 */
export function useNumberSettings() {
  const settings = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    read,
    () => DEFAULT_NUMBER_SETTINGS,
  );
  const setNumbers = (value: NumberSettings) => {
    current = parseNumberSettings(value);
    try {
      localStorage.setItem(key, JSON.stringify(current));
    } catch {
      /* The session keeps the value. */
    }
    for (const listener of listeners) listener();
  };
  return { numbers: settings, setNumbers };
}
