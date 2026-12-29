/** Who Accept all / Assign all takes, picked in their pop-ups. */
export interface Scope {
  key: string;
  label: string;
  /** Short name for the closed field: "Zone 2", "Usher". */
  short: string;
  /** How many people it takes. None: listed, but off. */
  n: number;
  /** The group of people with no place, listed last after a line. */
  apart?: boolean;
}

/** "All suggested": everyone with a suggested place. */
export const ALL = "all";

/** Who an open Accept all / Assign all pop-up takes: picked in its field. */
export interface Scopes {
  /** ALL, or any of the other keys. None: nobody yet. */
  picked: string[];
  list: Scope[];
  onPick: (keys: string[]) => void;
  /** Assign all: people with no suggested zone, who it never takes. */
  left?: number;
}

/** How many people the picked scopes take. */
export const pickedCount = (s: Scopes) =>
  s.list.filter((x) => s.picked.includes(x.key)).reduce((n, x) => n + x.n, 0);
