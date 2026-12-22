import { useSyncExternalStore } from "react";

/** A table column the admin can show or hide. The name column is locked: always shown. */
export interface ColumnDef {
  key: string;
  label: string;
  locked?: boolean;
  /** Hidden until the admin checks it. */
  hiddenByDefault?: boolean;
}

// Per table, for the session: switching tabs or proposals keeps the choice.
const hiddenByTable = new Map<string, Set<string>>();
const listeners = new Set<() => void>();
const EMPTY = new Set<string>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

/** Which columns of a table are hidden, and a way to flip one. */
export function useColumns(table: string, columns: ColumnDef[]) {
  if (!hiddenByTable.has(table))
    hiddenByTable.set(table, new Set(columns.filter((c) => c.hiddenByDefault).map((c) => c.key)));
  const hidden = useSyncExternalStore(
    subscribe,
    () => hiddenByTable.get(table) ?? EMPTY,
    () => hiddenByTable.get(table) ?? EMPTY,
  );
  const toggle = (key: string) => {
    const next = new Set(hidden);
    if (!next.delete(key)) next.add(key);
    hiddenByTable.set(table, next);
    listeners.forEach((l) => l());
  };
  return { hidden, show: (key: string) => !hidden.has(key), toggle };
}
