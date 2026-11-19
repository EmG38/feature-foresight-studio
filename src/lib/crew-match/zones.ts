import { coverage, isActionable, isZoneFull, zoneCandidates, zoneFilled, zoneOpen, zoneQuota, zoneReadyCount, type MovedEntry, type ZoneGroup } from "./data";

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

export function zoneSummary(zone: ZoneDetails, groups: ZoneGroup[], moved: MovedEntry[]) {
  const group = groups.find((item) => item.id === zone.id);
  const candidates = [
    ...(group ? zoneCandidates(group) : []),
    ...moved.filter((entry) => entry.zone === zone.name).map((entry) => entry.candidate),
  ];
  const applicants = [...new Map(candidates.map((candidate) => [candidate.id, candidate])).values()];
  const female = applicants.filter((candidate) => FEMALE_IDS.has(candidate.id)).length;
  return {
    applicants,
    female,
    male: applicants.length - female,
    openSlots: group ? zoneOpen(group) : 0,
    totalStaff: group ? zoneFilled(group) : 0,
    quota: group ? zoneQuota(group) : 0,
    readyCount: group ? zoneReadyCount(group) : 0,
    actionable: group ? isActionable(group) : false,
    full: group ? isZoneFull(group) : false,
    roles: group?.roles ?? [],
  };
}

/**
 * Same ranking as the Queue (zones with a real pending decision first, worst-covered among
 * those first, empty zones last) so this page and Crew Match never disagree on zone order.
 */
export function sortZones(zones: ZoneDetails[], groups: ZoneGroup[]): ZoneDetails[] {
  const group = (zone: ZoneDetails) => groups.find((g) => g.id === zone.id);
  return [...zones].sort((a, b) => {
    const ga = group(a), gb = group(b);
    const aActionable = ga ? isActionable(ga) : false, bActionable = gb ? isActionable(gb) : false;
    if (aActionable !== bActionable) return aActionable ? -1 : 1;
    const covDiff = (ga ? coverage(ga) : 1) - (gb ? coverage(gb) : 1);
    if (covDiff !== 0) return covDiff;
    const openDiff = (gb ? zoneOpen(gb) : 0) - (ga ? zoneOpen(ga) : 0);
    return openDiff !== 0 ? openDiff : a.name.localeCompare(b.name);
  });
}
