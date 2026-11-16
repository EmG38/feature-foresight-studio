export type Tier = "ready" | "review" | "excluded";

export interface Candidate {
  id: string;
  /** Display staff ID, e.g. "#114135". */
  staffId: string;
  name: string;
  nationality: string;
  tier: Tier;
  score?: number;
  reason: string;
  /** How long ago the matching engine scored this request, in whole minutes. */
  scoredMinutesAgo: number;
}

export interface ZoneGroup {
  id: string;
  zone: string;
  role: string;
  openSlots: number;
  /** Total slots for the zone; filled = totalSlots - openSlots. */
  totalSlots: number;
  shift: string;
  candidates: Candidate[];
}

/** Someone who has left the Queue: placed, rejected (never placed), or removed after placement. */
export interface MovedEntry {
  candidate: Candidate;
  zone: string;
  role: string;
  shift: string;
  date: Date;
  reason?: string;
}

export const MOCK_GROUPS: ZoneGroup[] = [
  {
    id: "z1-main",
    zone: "Zone 1",
    role: "Main Entrance",
    openSlots: 5,
    totalSlots: 5,
    shift: "Day · 14:00–22:00",
    candidates: [
      { id: "c4", staffId: "#114135", nationality: "Saudi Arabia", name: "Faisal Al-Qahtani", tier: "ready", score: 93, reason: "94% attendance, 15 prior entrance shifts, crowd-control cert valid until Aug 2027", scoredMinutesAgo: 3 },
      { id: "c5", staffId: "#114142", nationality: "Saudi Arabia", name: "Reem Al-Dosari", tier: "ready", score: 90, reason: "Consistent on-time record, 7 main-entrance shifts this year, lives 4 km from venue", scoredMinutesAgo: 6 },
      { id: "c6", staffId: "#114158", nationality: "Saudi Arabia", name: "Omar Al-Zahrani", tier: "ready", score: 88, reason: "Rated 4.8 by last three supervisors, ticket-scanner trained, available full event", scoredMinutesAgo: 11 },
      { id: "c7", staffId: "#114163", nationality: "Saudi Arabia", name: "Lama Al-Otaibi", tier: "review", score: 68, reason: "Good ratings but two late arrivals last month, availability ends one day early", scoredMinutesAgo: 18 },
      { id: "c8", staffId: "#114171", nationality: "Saudi Arabia", name: "Khalid Al-Mutairi", tier: "excluded", reason: "Already placed at another event on overlapping dates", scoredMinutesAgo: 26 },
    ],
  },
  {
    id: "z3-vip",
    zone: "Zone 3",
    role: "VIP Gate",
    openSlots: 2,
    totalSlots: 2,
    shift: "Evening · 18:00–02:00",
    candidates: [
      { id: "c1", staffId: "#114102", nationality: "Saudi Arabia", name: "Ahmed Al-Saud", tier: "ready", score: 96, reason: "96% attendance over 12 months, 9 prior VIP gate shifts, protocol cert valid until Mar 2027", scoredMinutesAgo: 2 },
      { id: "c2", staffId: "#114117", nationality: "Saudi Arabia", name: "Noura Al-Shammari", tier: "review", score: 74, reason: "Strong discipline (92%), no prior VIP-gate experience, nearest zone match by distance", scoredMinutesAgo: 4 },
      { id: "c3", staffId: "#114126", nationality: "Saudi Arabia", name: "Turki Al-Harbi", tier: "excluded", reason: "Protocol certificate expired 14 days ago", scoredMinutesAgo: 9 },
    ],
  },
];

/** Share of open slots that Ready candidates would fill (capped at 1). */
export function coverage(g: ZoneGroup): number {
  if (g.openSlots <= 0) return 1;
  const ready = g.candidates.filter((c) => c.tier === "ready").length;
  return Math.min(ready / g.openSlots, 1);
}

/** Worst-covered zone first; ties go to the group with more open slots. */
export function sortByCoverage(groups: ZoneGroup[]): ZoneGroup[] {
  return [...groups].sort((a, b) => coverage(a) - coverage(b) || b.openSlots - a.openSlots);
}

/**
 * Whether the admin may pass this candidate individually. Ready rows get a Pass
 * too, so the engine's verdict can be overridden by hand; Excluded rows stay
 * action-less because they never entered scoring.
 */
export function canPass(c: Candidate): boolean {
  return c.tier === "ready" || c.tier === "review";
}

/**
 * Ids the group's "Place All Ready" bulk action touches: whoever is still Ready
 * at the moment it is clicked, so an individual pass removes them from the bulk.
 */
export function readyIds(g: ZoneGroup): string[] {
  return g.candidates.filter((c) => c.tier === "ready").map((c) => c.id);
}

export function initials(name: string): string {
  return name.split(/[\s-]+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("");
}

/**
 * Take a placed person off the roster: they leave Placed and land in Removed with
 * the reason typed at removal time (no-show, policy issue, ...). The reason shown
 * under their name is that removal reason, never their original match reason.
 * Rejected is for people who were never placed, so the two lists stay separate.
 * The removal also reopens that zone's slot: the person isn't working the event,
 * so the group's open count goes back up by one.
 */
export function removePlaced(
  placed: MovedEntry[],
  removed: MovedEntry[],
  groups: ZoneGroup[],
  id: string,
  reason: string,
  now: Date,
): { placed: MovedEntry[]; removed: MovedEntry[]; groups: ZoneGroup[] } {
  const target = placed.find((m) => m.candidate.id === id);
  if (!target) return { placed, removed, groups };
  return {
    placed: placed.filter((m) => m.candidate.id !== id),
    removed: [{ ...target, reason, date: now }, ...removed],
    groups: groups.map((g) =>
      g.zone === target.zone && g.role === target.role ? { ...g, openSlots: g.openSlots + 1 } : g,
    ),
  };
}

/** Plain-English label for when the matching engine last scored a request. */
export function formatScoredAgo(minutes: number): string {
  if (minutes < 1) return "Scored just now";
  if (minutes < 60) return `Scored ${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Scored ${hours} hr ago`;
  const days = Math.floor(hours / 24);
  return `Scored ${days} ${days === 1 ? "day" : "days"} ago`;
}

/** Zones overview order: most open slots first; ties by lower fill ratio. */
export function sortByOpenSlots(groups: ZoneGroup[]): ZoneGroup[] {
  const fill = (g: ZoneGroup) => (g.totalSlots ? (g.totalSlots - g.openSlots) / g.totalSlots : 1);
  return [...groups].sort((a, b) => b.openSlots - a.openSlots || fill(a) - fill(b));
}
