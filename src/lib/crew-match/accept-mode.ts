import { applicants } from "./copy";

/**
 * In the zone flows (Proposal 1 by zone, Proposal 2) accepting has two outcomes, picked inside the
 * pop-up: "Accept and assign to zones" joins people with their zone; "Accept only" joins them
 * without one, so their zone places stay open and they wait for a zone in Joined. The buttons say
 * plain "Accept" either way.
 */
export type AcceptMode = "assign" | "accept";

export interface AcceptWho {
  id: string;
  /** The zone the AI suggested them for. */
  groupId?: string | undefined;
  /** The shift of that zone role. */
  shift?: string | undefined;
  /** No zone has a place for them. */
  noZone?: boolean | undefined;
}

/**
 * Where everyone goes. zone: the zone picked in the pop-up, null for "No zone yet", undefined to
 * keep each person's own suggested zone. A zone id puts them in it; null keeps them without one
 * (they don't wait for a zone); leaving them out means they wait for a zone in Joined.
 */
export function acceptPlacement(
  going: AcceptWho[],
  zone: string | null | undefined,
  mode: AcceptMode,
  roleChanged: boolean,
) {
  const zoneOf: Record<string, string | null> = {};
  const shiftOf: Record<string, string> = {};
  if (mode === "accept") return { zoneOf, shiftOf };
  for (const t of going) {
    if (t.shift && zone === undefined) shiftOf[t.id] = t.shift;
    const to = zone === undefined ? t.groupId : zone;
    if (to) zoneOf[t.id] = to;
    // No zone has a place for them: they count as kept without one. Everyone else, also after a
    // role change, waits for a zone.
    else if (t.noZone && !roleChanged) zoneOf[t.id] = null;
  }
  return { zoneOf, shiftOf };
}

/**
 * The words for each mode: its headline and the success title. Every accepting button says plain
 * "Accept" in both modes; the choice inside the pop-up says whether they also get a zone.
 */
export const acceptWords = (mode: AcceptMode, n: number) =>
  mode === "assign"
    ? {
        verb: "Accept",
        headline: `${applicants(n)} will be accepted and assigned`,
        done: `${applicants(n)} accepted and assigned to zones`,
        none: "Select at least one zone",
      }
    : {
        verb: "Accept",
        headline: `${applicants(n)} will be accepted`,
        done: `${applicants(n)} accepted`,
        none: "Select at least one role",
      };
