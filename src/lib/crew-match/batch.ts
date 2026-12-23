/** The AI suggests at most this many people per role at a time. */
export const BATCH = 50;

/** Who a role's table shows: each person with the batch they came in. */
export interface BatchState {
  /** id → the batch number they were suggested in. */
  of: Map<string, number>;
  /** The latest batch number. */
  n: number;
}

/** The first batch: the first 50 suggestions. */
export const startBatch = (ids: string[]): BatchState => ({
  of: new Map(ids.slice(0, BATCH).map((id) => [id, 1])),
  n: 1,
});

/**
 * "Suggest next 50": adds the next ones to the same table. Whoever is still waiting from an earlier
 * batch stays in it.
 */
export const addBatch = (ids: string[], st: BatchState): BatchState => {
  const n = st.n + 1;
  const of = new Map(st.of);
  for (const id of ids.filter((x) => !of.has(x)).slice(0, BATCH)) of.set(id, n);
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
