import { MOCK_GROUPS, MOCK_PENDING } from "./data";
import type { ScenarioDataId, ScenarioId } from "./scenarios";

/**
 * A short fingerprint of the demo event (zones, roles, places, applicants). When the demo data
 * changes, the key changes, so data saved by an older version is dropped and the new event loads
 * by itself, with no Reset needed.
 */
export const seedPrint = (): string => {
  const text = JSON.stringify([
    MOCK_GROUPS.map((g) => [g.id, g.roles.map((r) => [r.role, r.shift, r.quota])]),
    MOCK_PENDING.map((p) => [p.role, p.candidates.length]),
  ]);
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0;
  return h.toString(36);
};

const PREFIX = "proline-demo-data:";
/** What the prototype keeps between visits, so a reload doesn't undo accepted or placed people. */
export const SAVE_KEY = `${PREFIX}v3-${seedPrint()}`;

/** Data saved by an older version of the demo: never loaded, and cleared. */
function dropOld() {
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const k = localStorage.key(i);
    if (k?.startsWith(PREFIX) && k !== SAVE_KEY) localStorage.removeItem(k);
  }
}

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

export interface Saved<T> {
  scenario: ScenarioId;
  data: ScenarioDataId;
  state: T;
}

export function loadSaved<T>(): Saved<T> | null {
  try {
    dropOld();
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
