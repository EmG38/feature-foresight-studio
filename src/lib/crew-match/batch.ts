import { firstBatch, newNeed } from "./newcomers";

/** The AI suggests at most this many people per role at a time. */
export const BATCH = 50;

/** Who a role's table shows: each person with the batch they came in. */
export interface BatchState {
  /** id → the batch number they were suggested in. */
  of: Map<string, number>;
  /** The latest batch number. */
  n: number;
}

/**
 * The first batch: the first 50 suggestions. With newFor (a role's open places), at least 15% of
 * those places go to new applicants (fewer than 5 events) when there are any.
 */
export const startBatch = (ids: string[], newFor?: number): BatchState => ({
  of: new Map(
    (newFor === undefined
      ? ids.slice(0, BATCH)
      : firstBatch(ids, BATCH, newNeed(newFor, BATCH))
    ).map((id) => [id, 1]),
  ),
  n: 1,
});

/**
 * "Suggest next 50": adds the next ones to the same table. Whoever is still waiting from an earlier
 * batch stays in it.
 */
export const addBatch = (ids: string[], st: BatchState, size = BATCH): BatchState => {
  const n = st.n + 1;
  const of = new Map(st.of);
  for (const id of ids.filter((x) => !of.has(x)).slice(0, size)) of.set(id, n);
  return { of, n };
};

/** Reshuffle a role: the people still waiting change places with suggestions not shown yet. */
export const swapBatch = (ids: string[], st: BatchState): BatchState => {
  const waiting = ids.filter((x) => st.of.has(x));
  const others = ids.filter((x) => !st.of.has(x));
  const of = new Map(st.of);
  waiting.slice(0, others.length).forEach((id, i) => {
    of.set(others[i]!, of.get(id) ?? st.n);
    of.delete(id);
  });
  return { of, n: st.n };
};

/**
 * What the table shows now: earlier batches first. `of` counts the batches still to come;
 * `after` is how many suggestions aren't shown yet.
 */
export function batchView<T>(all: T[], id: (t: T) => string, st: BatchState) {
  const rows = all
    .map((t, i) => ({ t, i, b: st.of.get(id(t)) }))
    .filter((x) => x.b !== undefined)
    .sort((a, b) => a.b! - b.b! || a.i - b.i)
    .map((x) => x.t);
  const after = all.length - rows.length;
  return { rows, n: st.n, of: st.n + Math.ceil(after / BATCH), after, more: after > 0 };
}

/**
 * How many "Suggest next" brings: never more than 50, than the places still open after the
 * people waiting, or than the applicants left. Rejected people free their places again.
 */
export const nextSize = ({
  open,
  waiting,
  available,
}: {
  /** The role's places still to fill: needed minus accepted. */
  open: number;
  /** Suggested and still waiting for a decision. */
  waiting: number;
  /** Matching applicants not suggested yet. */
  available: number;
}) => Math.max(0, Math.min(BATCH, open - waiting, available));

/** Why "Suggest next" is off, if it is. */
export const nextOff = (p: { open: number; waiting: number; available: number }) =>
  p.open <= 0
    ? "Role is full"
    : p.waiting > 0
      ? "Decide on this batch first"
      : p.available <= 0
        ? "No more applicants"
        : undefined;

/** The batch count, counted live: this one plus what the open places still need. */
export const batchesOf = (n: number, open: number, waiting: number) =>
  n + Math.ceil(Math.max(open - waiting, 0) / BATCH);

/** Adds the next applicants for one place to a plan (person id → where the AI put them). */
export const topUp = (
  plan: ReadonlyMap<string, string>,
  pool: string[],
  to: string,
  n: number,
): Map<string, string> => {
  const next = new Map(plan);
  for (const id of pool.filter((x) => !plan.has(x)).slice(0, n)) next.set(id, to);
  return next;
};
