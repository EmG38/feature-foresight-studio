import {
  joinedByZone,
  openSlots,
  shiftOfEntry,
  slotOf,
  slotShift,
  suggestForJoined,
  type JoinedEntry,
  type MovedEntry,
  type ZoneGroup,
} from "./data";

/** Split into zones: fill only the empty places, or also move crew to balance the zones. */
export type SplitMode = "fill" | "rebalance";

/** Someone already in a zone that Rebalance moves to another zone's empty place. */
export interface Move {
  entry: MovedEntry;
  /** The zone they come from, by name ("Zone 3"). */
  from: string;
  toGroupId: string;
}

const waitingOf = (joined: JoinedEntry[]) => joined.filter((j) => !j.keptWithoutZone);

/** Fill empty places only: is there anyone without a zone that an open place can take? */
export const hasPlacesToFill = (groups: ZoneGroup[], joined: JoinedEntry[]) =>
  suggestForJoined(groups, waitingOf(joined)).size > 0;

/**
 * Rebalance all zones. First, crew without a zone fill what they can, as in "Fill empty places
 * only". Then each place that is still empty takes someone in the same role and shift from the
 * fullest zone for that role and shift, one person at a time, as long as that zone stays at least
 * as full (in %) as the one it gives to. Supervisors never move. No move means the zones are
 * already balanced.
 */
export function rebalanceMoves(
  groups: ZoneGroup[],
  joined: JoinedEntry[],
  placed: MovedEntry[],
): Move[] {
  const waiting = waitingOf(joined);
  const fill = joinedByZone(groups, waiting, suggestForJoined(groups, waiting)).placed;
  // How full each place (zone role in one shift) is now, counting who the fill brings in.
  type Slot = { g: ZoneGroup; id: string; role: string; shift?: string; quota: number; n: number };
  const slots: Slot[] = groups.flatMap((g) =>
    g.roles.map((r) => {
      const shift = slotShift(r, g);
      const incoming = fill.filter(
        (p) => p.groupId === g.id && slotOf(g, p.entry.role, shiftOfEntry(p.entry))?.id === r.id,
      ).length;
      return {
        g,
        id: r.id,
        role: r.role,
        ...(shift ? { shift } : {}),
        quota: r.quota,
        n: r.filled + Math.min(incoming, openSlots(r)),
      };
    }),
  );
  const sameKind = (a: Slot, b: Slot) => a.role === b.role && a.shift === b.shift;
  const ratio = (s: Slot, add: number) => (s.n + add) / Math.max(s.quota, 1);
  // Who can move out of each place: crew placed there, best score kept, lowest moves first.
  const people = new Map<string, MovedEntry[]>(
    slots.map((s) => [
      s.id,
      placed
        .filter(
          (m) =>
            m.zone === s.g.zone && m.role === s.role && slotOf(s.g, m.role, m.shift)?.id === s.id,
        )
        .sort((a, b) => (a.candidate.score ?? 0) - (b.candidate.score ?? 0)),
    ]),
  );
  const moves: Move[] = [];
  for (;;) {
    let best: { from: Slot; to: Slot } | undefined;
    for (const to of slots) {
      if (to.role === "Supervisor" || to.n >= to.quota) continue;
      const from = slots
        .filter((s) => s !== to && sameKind(s, to) && (people.get(s.id)?.length ?? 0) > 0)
        .sort((a, b) => ratio(b, 0) - ratio(a, 0))[0];
      if (!from || ratio(from, -1) < ratio(to, 1)) continue;
      // The emptiest place goes first.
      if (!best || ratio(to, 0) < ratio(best.to, 0)) best = { from, to };
    }
    if (!best) return moves;
    const entry = people.get(best.from.id)!.shift()!;
    best.from.n -= 1;
    best.to.n += 1;
    moves.push({ entry, from: best.from.g.zone, toGroupId: best.to.g.id });
  }
}
