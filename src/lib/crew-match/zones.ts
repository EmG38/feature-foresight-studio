import {
  isZoneFull,
  openSlots,
  zoneFilled,
  zoneOpen,
  zoneQuota,
  type JoinedEntry,
  type MovedEntry,
  type ZoneGroup,
} from "./data";

export interface ZoneDetails {
  id: string;
  badge: string;
  name: string;
  type: string;
  supervisor?: string;
}

export const ZONES: ZoneDetails[] = [
  { id: "z1-main", badge: "Z1", name: "Zone 1", type: "Primary Operations" },
  { id: "z2-logistics", badge: "Z2", name: "Zone 2", type: "Logistics Area" },
  { id: "z3-vip", badge: "Z3", name: "Zone 3", type: "VIP Entrance" },
  { id: "z4-media", badge: "Z4", name: "Zone 4", type: "Press & Media" },
  { id: "z5-food", badge: "Z5", name: "Zone 5", type: "Hospitality Area" },
];

// Gender is illustrative profile data for this prototype, not inferred at runtime.
const FEMALE_IDS = new Set(["c2", "c5", "c7"]);

/** How many of the Joined-no-zone pool could fill this zone's open roles right now — what Split into zones would act on. */
function readyForZone(group: ZoneGroup | undefined, joined: JoinedEntry[]): number {
  if (!group) return 0;
  return group.roles.reduce((n, r) => {
    const open = openSlots(r);
    if (open <= 0) return n;
    return n + Math.min(joined.filter((j) => j.role === r.role).length, open);
  }, 0);
}

export function zoneSummary(
  zone: ZoneDetails,
  groups: ZoneGroup[],
  moved: MovedEntry[],
  joined: JoinedEntry[] = [],
) {
  const group = groups.find((item) => item.id === zone.id);
  const applicants = moved
    .filter((entry) => entry.zone === zone.name)
    .map((entry) => entry.candidate);
  const female = applicants.filter((candidate) => FEMALE_IDS.has(candidate.id)).length;
  return {
    applicants,
    female,
    male: applicants.length - female,
    openSlots: group ? zoneOpen(group) : 0,
    totalStaff: group ? zoneFilled(group) : 0,
    quota: group ? zoneQuota(group) : 0,
    readyCount: readyForZone(group, joined),
    actionable: readyForZone(group, joined) > 0,
    full: group ? isZoneFull(group) : false,
    roles: group?.roles ?? [],
  };
}

/**
 * Zones Split into zones could act on right now sort first (most waiting-to-split people among
 * those first); zones with nothing to split sort last regardless of open slots — an empty zone
 * isn't "actionable", it's just nothing to do yet.
 */
export function sortZones(
  zones: ZoneDetails[],
  groups: ZoneGroup[],
  joined: JoinedEntry[] = [],
): ZoneDetails[] {
  const group = (zone: ZoneDetails) => groups.find((g) => g.id === zone.id);
  return [...zones].sort((a, b) => {
    const ga = group(a),
      gb = group(b);
    const ra = readyForZone(ga, joined),
      rb = readyForZone(gb, joined);
    if (ra > 0 !== rb > 0) return ra > 0 ? -1 : 1;
    if (ra !== rb) return rb - ra;
    const openDiff = (gb ? zoneOpen(gb) : 0) - (ga ? zoneOpen(ga) : 0);
    return openDiff !== 0 ? openDiff : a.name.localeCompare(b.name);
  });
}
