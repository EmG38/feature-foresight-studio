/**
 * New applicants: every event must accept at least 15% people who worked fewer than 5 events.
 * 0 events: brand new, no score yet (they show "New"). 1–4 events: a score, plus an "N events" tag.
 * 5 or more: experienced. The demo gives each applicant a stable past-event count from their id.
 */
export const NEW_SHARE = 0.15;
/** Fewer events than this counts as new. Exactly 5 is experienced. */
export const NEW_UNDER = 5;

function hash(s: string) {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 13), 0x5bd1e995);
  return (h ^ (h >>> 15)) >>> 0;
}

/** Past events worked: about 15% have none, about 15% have 1–4, the rest 5 or more. */
export function pastEvents(id: string): number {
  const h = hash(`${id}:events`);
  const p = h % 100;
  if (p < 15) return 0;
  if (p < 30) return 1 + ((h >>> 8) % 4);
  return NEW_UNDER + ((h >>> 8) % 16);
}
/** No past events: no score yet. */
export const isBrandNew = (id: string) => pastEvents(id) === 0;
/** Fewer than 5 past events. */
export const isNewcomer = (id: string) => pastEvents(id) < NEW_UNDER;

/**
 * Reject by score: who scores below the cutoff. Brand new applicants have no score and are
 * skipped; newIn is how many new applicants (1–4 events) are still among those rejected.
 */
export function rejectBelow<T extends { id: string; score?: number | undefined }>(
  people: T[],
  cutoff: number,
) {
  const skipped = people.filter((c) => isBrandNew(c.id)).length;
  const ids = people
    .filter((c) => !isBrandNew(c.id) && c.score != null && c.score < cutoff)
    .map((c) => c.id);
  return { ids, skipped, newIn: ids.filter(isNewcomer).length };
}

/** New applicants a role's first batch takes: 15% of its open places, at most the batch. */
export const newNeed = (open: number, batch: number) =>
  Math.min(batch, Math.ceil(Math.max(open, 0) * NEW_SHARE));

/**
 * The first batch from a ranked list: the best `batch`, with the lowest-ranked experienced people
 * swapped for the best-ranked new ones not in it, until new applicants make up `need` (or none
 * are left). Everyone keeps their rank order.
 */
export function firstBatch(ids: string[], batch: number, need: number, isNew = isNewcomer) {
  const first = ids.slice(0, batch);
  let have = first.filter(isNew).length;
  const extra = ids.slice(batch).filter(isNew);
  const out = new Set(first);
  for (let i = first.length - 1; i >= 0 && have < need && extra.length > 0; i--) {
    if (isNew(first[i]!)) continue;
    out.delete(first[i]!);
    out.add(extra.shift()!);
    have++;
  }
  return ids.filter((id) => out.has(id));
}

/**
 * Where the event stands: how many new applicants it needs (15% of its places) and how many it has
 * among accepted people, counting `adding` as accepted. low: under 15% of everyone accepted.
 */
export function newShare(places: number, accepted: string[], adding: string[] = []) {
  const all = [...new Set([...accepted, ...adding])];
  const have = all.filter(isNewcomer).length;
  const need = Math.ceil(places * NEW_SHARE);
  return { have, need, total: all.length, low: all.length > 0 && have < all.length * NEW_SHARE };
}
