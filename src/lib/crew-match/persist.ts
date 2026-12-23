import type { ScenarioDataId, ScenarioId } from "./scenarios";

/** What the prototype keeps between visits, so a reload doesn't undo accepted or placed people. */
export const SAVE_KEY = "proline-demo-data:v2";

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

export interface Saved<T> {
  scenario: ScenarioId;
  data: ScenarioDataId;
  state: T;
}

export function loadSaved<T>(): Saved<T> | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    // Dates went in as ISO strings: bring them back as dates.
    return JSON.parse(raw, (_k, v: unknown) =>
      typeof v === "string" && ISO.test(v) ? new Date(v) : v,
    ) as Saved<T>;
  } catch {
    return null;
  }
}

export function save<T>(value: Saved<T>) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(value));
  } catch {
    // Full or private storage: the prototype still works, it just won't remember.
  }
}

export function clearSaved() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // Nothing saved to clear.
  }
}
