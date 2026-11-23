/** Fixed staffing roles used across the whole product. */
export const ROLES = ["Traffic", "Usher", "Security", "Host", "Cleaner", "Photographer", "Supervisor", "Guard"] as const;
export type Role = (typeof ROLES)[number];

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
  /** Set when an admin overrode a hard-filter exclusion; holds the role they originally applied for. */
  overriddenFrom?: Role;
}

/** Who took someone out of consideration: the matching engine's hard filters or a person. */
export type RejectionSource = "ai" | "admin" | "superAdmin";
export const SOURCE_LABEL: Record<RejectionSource, string> = {
  ai: "Excluded by AI", admin: "Rejected by Admin", superAdmin: "Rejected by Super Admin",
};
/** Mock logged-in role used for every new manual rejection. */
export const CURRENT_ROLE: RejectionSource = "superAdmin";

/** One role inside a zone, with its own quota, fill count and queue. */
export interface RoleGroup {
  id: string;
  role: Role;
  quota: number;
  filled: number;
  candidates: Candidate[];
}

export interface ZoneGroup {
  id: string;
  zone: string;
  /** Short location label shown in Crew Match, e.g. "Main Entrance". */
  area: string;
  shift: string;
  roles: RoleGroup[];
}

/** Someone who has left the Queue: placed, rejected (never placed), or removed after placement. */
export interface MovedEntry {
  candidate: Candidate;
  zone: string;
  role: string;
  shift: string;
  date: Date;
  reason?: string;
  source?: RejectionSource;
  /** Set when an admin placed them into a different role than they applied for. */
  appliedRole?: Role;
  /** Set when placed into a different zone than the one they applied to. */
  appliedZone?: string;
}

const role = (zoneId: string, r: Role, quota: number, candidates: Candidate[] = [], filled = 0): RoleGroup => ({
  id: `${zoneId}:${r}`, role: r, quota, filled, candidates,
});

/** Small hand-written fixture (kept for tests); the app uses the expanded MOCK_GROUPS. */
export const BASE_GROUPS: ZoneGroup[] = [
  {
    id: "z1-main", zone: "Zone 1", area: "Main Entrance", shift: "Day · 14:00–22:00",
    roles: [
      // Usher's quota (3) is already fully met — the 4 Ready/Review people below weren't
      // selected, and this is the FIRST role encountered (z1-main is zone 1, Usher is its first
      // role), so it's also the first group shown in Unassigned.
      role("z1-main", "Usher", 3, [
        { id: "c4", staffId: "#114135", nationality: "Saudi Arabia", name: "Faisal Al-Qahtani", tier: "ready", score: 93, reason: "94% attendance, 15 prior entrance shifts, crowd-control cert valid until Aug 2027", scoredMinutesAgo: 3 },
        { id: "c5", staffId: "#114142", nationality: "Saudi Arabia", name: "Reem Al-Dosari", tier: "ready", score: 90, reason: "Consistent on-time record, 7 main-entrance shifts this year, lives 4 km from venue", scoredMinutesAgo: 6 },
        { id: "c6", staffId: "#114158", nationality: "Saudi Arabia", name: "Omar Al-Zahrani", tier: "ready", score: 88, reason: "Rated 4.8 by last three supervisors, ticket-scanner trained, available full event", scoredMinutesAgo: 11 },
        { id: "c7", staffId: "#114163", nationality: "Saudi Arabia", name: "Lama Al-Otaibi", tier: "review", score: 68, reason: "Good ratings but two late arrivals last month, availability ends one day early", scoredMinutesAgo: 18 },
        { id: "c8", staffId: "#114171", nationality: "Saudi Arabia", name: "Khalid Al-Mutairi", tier: "excluded", score: 71, reason: "Work permit expired before the event start date", scoredMinutesAgo: 26 },
      ], 3),
      role("z1-main", "Cleaner", 5),
      // Supervisor's other zone (z4-media) is already full too — both stuck, so every Supervisor
      // applicant below genuinely has nowhere to go until a zone opens a slot via Edit Event.
      role("z1-main", "Supervisor", 1, [
        { id: "c14", staffId: "#114212", nationality: "Saudi Arabia", name: "Yazan Al-Harbi", tier: "ready", score: 95, reason: "12 years supervising large venues, zero incident reports, fluent in English", scoredMinutesAgo: 4 },
        { id: "c15", staffId: "#114219", nationality: "Saudi Arabia", name: "Lujain Al-Otaibi", tier: "ready", score: 92, reason: "Rated 4.9 by event managers, led teams of 20+, available full event", scoredMinutesAgo: 9 },
        { id: "c16", staffId: "#114226", nationality: "Saudi Arabia", name: "Saad Al-Ghamdi", tier: "ready", score: 90, reason: "8 prior supervisor shifts this year, strong incident-report record", scoredMinutesAgo: 13 },
        { id: "c17", staffId: "#114233", nationality: "Saudi Arabia", name: "Haya Al-Sulaiman", tier: "ready", score: 87, reason: "First-aid certified, bilingual, lives 5 km from venue", scoredMinutesAgo: 17 },
        { id: "c18", staffId: "#114240", nationality: "Saudi Arabia", name: "Bandar Al-Rashidi", tier: "ready", score: 84, reason: "Consistent attendance, trained new ushers at last 2 events", scoredMinutesAgo: 22 },
        { id: "c19", staffId: "#114247", nationality: "Saudi Arabia", name: "Alanoud Al-Mansour", tier: "ready", score: 79, reason: "Good standing, 3 prior festival-scale events, available evenings only", scoredMinutesAgo: 28 },
        { id: "c20", staffId: "#114254", nationality: "Saudi Arabia", name: "Fahad Al-Dossari", tier: "ready", score: 75, reason: "Reliable record, first time at this venue, radio-trained", scoredMinutesAgo: 34 },
        { id: "c21", staffId: "#114261", nationality: "Saudi Arabia", name: "Shahad Al-Qurashi", tier: "review", score: 65, reason: "Decent ratings but one no-show last quarter, needs closer review", scoredMinutesAgo: 19 },
        { id: "c22", staffId: "#114268", nationality: "Saudi Arabia", name: "Nasser Al-Amri", tier: "review", score: 61, reason: "New to supervisor roles, strong usher record, no incident history", scoredMinutesAgo: 25 },
        { id: "c23", staffId: "#114275", nationality: "Saudi Arabia", name: "Jawaher Al-Subaie", tier: "review", score: 57, reason: "Limited availability, certificates valid but expiring in 2 months", scoredMinutesAgo: 31 },
      ], 1),
    ],
  },
  {
    id: "z2-logistics", zone: "Zone 2", area: "Loading Dock", shift: "Day · 08:00–16:00",
    roles: [
      role("z2-logistics", "Traffic", 2, [
        { id: "c24", staffId: "#114282", nationality: "Saudi Arabia", name: "Talal Al-Harbi", tier: "ready", score: 92, reason: "Strong attendance record, prior shifts in this role, certificates valid", scoredMinutesAgo: 7 },
        { id: "c25", staffId: "#114289", nationality: "Saudi Arabia", name: "Munira Al-Otaibi", tier: "ready", score: 88, reason: "Rated 4.7+ by recent supervisors, available full event", scoredMinutesAgo: 12 },
        { id: "c26", staffId: "#114296", nationality: "Egypt", name: "Karim Abdelaziz", tier: "review", score: 66, reason: "Good ratings but limited experience in this role", scoredMinutesAgo: 20 },
      ]),
      role("z2-logistics", "Guard", 2, [
        { id: "c27", staffId: "#114303", nationality: "Saudi Arabia", name: "Salem Al-Dossari", tier: "ready", score: 90, reason: "Lives close to venue, consistent on-time arrivals", scoredMinutesAgo: 9 },
        { id: "c28", staffId: "#114310", nationality: "Jordan", name: "Omar Nasser", tier: "ready", score: 85, reason: "Strong attendance record, prior shifts in this role, certificates valid", scoredMinutesAgo: 15 },
      ]),
    ],
  },
  {
    id: "z3-vip", zone: "Zone 3", area: "VIP Gate", shift: "Evening · 18:00–02:00",
    roles: [
      role("z3-vip", "Security", 2, [
        { id: "c1", staffId: "#114102", nationality: "Saudi Arabia", name: "Ahmed Al-Saud", tier: "ready", score: 96, reason: "96% attendance over 12 months, 9 prior VIP gate shifts, protocol cert valid until Mar 2027", scoredMinutesAgo: 2 },
        { id: "c2", staffId: "#114117", nationality: "Saudi Arabia", name: "Noura Al-Shammari", tier: "review", score: 74, reason: "Strong discipline (92%), no prior VIP-gate experience, nearest zone match by distance", scoredMinutesAgo: 4 },
        { id: "c3", staffId: "#114126", nationality: "Saudi Arabia", name: "Turki Al-Harbi", tier: "excluded", score: 82, reason: "Protocol certificate expired 14 days ago", scoredMinutesAgo: 9 },
      ]),
      role("z3-vip", "Host", 1),
    ],
  },
  {
    id: "z4-media", zone: "Zone 4", area: "Media Pit", shift: "Evening · 17:00–23:00",
    roles: [
      // Photographer only exists in this one zone, and it's already full — anyone scored here is stuck until a zone adds capacity.
      role("z4-media", "Photographer", 2, [
        { id: "c12", staffId: "#114203", nationality: "Saudi Arabia", name: "Nawaf Al-Rashid", tier: "ready", score: 89, reason: "Covered 6 past events, owns gear, portfolio includes 3 prior festivals", scoredMinutesAgo: 7 },
        { id: "c13", staffId: "#114210", nationality: "Saudi Arabia", name: "Rania Al-Fahad", tier: "review", score: 70, reason: "Strong portfolio, no prior festival-scale event experience", scoredMinutesAgo: 20 },
      ], 2),
      role("z4-media", "Supervisor", 1, [], 1),
    ],
  },
  {
    id: "z5-food", zone: "Zone 5", area: "Food Court", shift: "Day · 12:00–22:00",
    roles: [role("z5-food", "Cleaner", 4, [
      { id: "c29", staffId: "#114317", nationality: "Saudi Arabia", name: "Noura Al-Qahtani", tier: "ready", score: 89, reason: "Rated 4.7+ by recent supervisors, available full event", scoredMinutesAgo: 6 },
      { id: "c30", staffId: "#114324", nationality: "Yemen", name: "Ahmed Saleh", tier: "ready", score: 84, reason: "Lives close to venue, consistent on-time arrivals", scoredMinutesAgo: 13 },
    ], 1), role("z5-food", "Host", 2, [
      { id: "c31", staffId: "#114331", nationality: "Saudi Arabia", name: "Dana Al-Shehri", tier: "ready", score: 91, reason: "Strong attendance record, prior shifts in this role, certificates valid", scoredMinutesAgo: 4 },
      { id: "c32", staffId: "#114338", nationality: "Saudi Arabia", name: "Lina Al-Malki", tier: "ready", score: 87, reason: "Rated 4.7+ by recent supervisors, available full event", scoredMinutesAgo: 10 },
      { id: "c33", staffId: "#114345", nationality: "Egypt", name: "Mona Hassan", tier: "review", score: 63, reason: "New applicant, solid references, needs a closer look", scoredMinutesAgo: 18 },
    ]), role("z5-food", "Usher", 1, [
      { id: "c9", staffId: "#114184", nationality: "Saudi Arabia", name: "Yousef Al-Ghamdi", tier: "ready", score: 91, reason: "11 food-court shifts, food-safety cert valid until Jan 2027, 95% attendance", scoredMinutesAgo: 5 },
      { id: "c10", staffId: "#114190", nationality: "Saudi Arabia", name: "Hessa Al-Anazi", tier: "ready", score: 86, reason: "Guest-service rating 4.7, bilingual Arabic/English, lives 6 km from venue", scoredMinutesAgo: 8 },
      { id: "c11", staffId: "#114197", nationality: "Saudi Arabia", name: "Majed Al-Subaie", tier: "review", score: 72, reason: "Reliable record but only one prior festival shift, available evenings only", scoredMinutesAgo: 14 },
    ])],
  },
];

/** Extra roles per zone so every zone has 5+ roles. */
const EXTRA_ROLES: Record<string, Role[]> = {
  "z1-main": ["Security", "Host"],
  "z2-logistics": ["Cleaner", "Security", "Usher"],
  "z3-vip": ["Usher", "Guard", "Photographer"],
  "z4-media": ["Host", "Security", "Usher"],
  "z5-food": ["Security", "Traffic"],
};
const FIRST = ["Abdullah", "Sara", "Mohammed", "Maha", "Ali", "Dana", "Hamad", "Nouf", "Sultan", "Rawan", "Ibrahim", "Ghada", "Mansour", "Lina", "Waleed", "Asma", "Ziyad", "Hind", "Majid", "Reema"];
const LAST = ["Al-Harbi", "Al-Otaibi", "Al-Qahtani", "Al-Shehri", "Al-Malki", "Al-Zahrani", "Al-Juhani", "Al-Enezi", "Al-Balawi", "Al-Shammari"];
const NAT = ["Saudi Arabia", "Saudi Arabia", "Saudi Arabia", "Yemen", "Egypt", "Jordan"];
const REASONS: Record<Candidate["tier"], string[]> = {
  ready: ["Strong attendance record, prior shifts in this role, certificates valid", "Rated 4.7+ by recent supervisors, available full event", "Lives close to venue, consistent on-time arrivals"],
  review: ["Good ratings but limited experience in this role", "One late arrival last month, availability ends early", "New applicant, solid references, needs a closer look"],
  excluded: ["Residency permit (Iqama) expired before the event dates", "Required certificate expired", "Below minimum age for this role"],
};
const TOTAL_QUEUE = 120;

function expand(base: ZoneGroup[]): ZoneGroup[] {
  const groups = base.map((g) => ({ ...g, roles: [...g.roles.map((r) => ({ ...r })), ...(EXTRA_ROLES[g.id] ?? []).map((r) => role(g.id, r, 0))] }));
  const all = groups.flatMap((g) => g.roles);
  // Quotas 5–8 for every role; keep a few pre-filled for variety.
  all.forEach((r, i) => { r.quota = 5 + (i % 4); r.filled = Math.min(r.filled, r.quota); });
  let n = all.reduce((k, r) => k + r.candidates.length, 0);
  let i = 0;
  while (n < TOTAL_QUEUE) {
    const r = all[i % all.length]!;
    const t = i % 7 === 6 ? "excluded" : i % 3 === 2 ? "review" : "ready";
    const score = t === "ready" ? 80 + (i * 7) % 18 : t === "review" ? 55 + (i * 5) % 20 : 40 + (i * 3) % 40;
    r.candidates = [...r.candidates, {
      id: `g${i}`, staffId: `#${115000 + i * 7}`, nationality: NAT[i % NAT.length]!,
      name: `${FIRST[i % FIRST.length]} ${LAST[(i * 3) % LAST.length]}`, tier: t, score,
      reason: REASONS[t][i % 3]!, scoredMinutesAgo: 1 + (i * 11) % 240,
    }];
    n++; i++;
  }
  // Top up Ready applicants so "Accept All Ready" nearly fills each zone: only 2 slots per zone stay open.
  groups.forEach((g) => { let shortLeft = 2; g.roles.forEach((r) => {
    const open = Math.max(r.quota - r.filled, 0);
    let ready = r.candidates.filter((c) => c.tier === "ready").length;
    const leaveShort = shortLeft > 0 && ready < open;
    if (leaveShort) shortLeft--;
    const target = leaveShort ? open - 1 : open;
    while (ready < target) {
      r.candidates = [...r.candidates, {
        id: `g${i}`, staffId: `#${115000 + i * 7}`, nationality: NAT[i % NAT.length]!,
        name: `${FIRST[(i * 7) % FIRST.length]} ${LAST[(i * 3 + 1) % LAST.length]}`, tier: "ready", score: 80 + (i * 7) % 18,
        reason: REASONS.ready[i % 3]!, scoredMinutesAgo: 1 + (i * 11) % 240,
      }];
      ready++; i++;
    }
  }); });
  all.forEach((r) => r.candidates.sort((a, b) => (b.score ?? 0) - (a.score ?? 0)));
  return groups;
}

export const MOCK_GROUPS: ZoneGroup[] = expand(BASE_GROUPS);

/** Earlier manual rejections so the Rejected tab starts with a mix of sources. */
export const MOCK_REJECTED: MovedEntry[] = [
  { candidate: { id: "r1", staffId: "#114089", nationality: "Egypt", name: "Hassan Mahmoud", tier: "review", score: 61, reason: "", scoredMinutesAgo: 95 },
    zone: "Zone 1", role: "Usher", shift: "Day · 14:00–22:00", date: new Date("2026-11-15T10:20:00Z"), reason: "Declined two shift confirmations", source: "admin" },
  { candidate: { id: "r2", staffId: "#114095", nationality: "Jordan", name: "Sara Haddad", tier: "review", score: 58, reason: "", scoredMinutesAgo: 140 },
    zone: "Zone 3", role: "Security", shift: "Evening · 18:00–02:00", date: new Date("2026-11-15T12:05:00Z"), reason: "No VIP clearance on file", source: "superAdmin" },
];

/** Hard-filtered candidates still sitting in the Queue, shown in Rejected as "Excluded by AI". */
export function excludedEntries(groups: ZoneGroup[]): MovedEntry[] {
  return groups.flatMap((g) => g.roles.flatMap((r) => r.candidates
    .filter((c) => c.tier === "excluded")
    .map((c) => ({ candidate: c, zone: g.zone, role: r.role, shift: g.shift, date: new Date(), reason: c.reason, source: "ai" as const }))));
}

/**
 * Override an exclusion: the candidate moves to Needs Review in the chosen role of ANY zone
 * (defaults to the role they applied for), never straight to placed.
 */
export function overrideExclusion(groups: ZoneGroup[], id: string, targetRoleId: string): ZoneGroup[] {
  const g = groups.find((z) => z.roles.some((r) => r.candidates.some((c) => c.id === id && c.tier === "excluded")));
  const source = g?.roles.find((r) => r.candidates.some((c) => c.id === id));
  const c = source?.candidates.find((x) => x.id === id);
  if (!g || !source || !c || !groups.some((z) => z.roles.some((r) => r.id === targetRoleId))) return groups;
  const moved: Candidate = { ...c, tier: "review", overriddenFrom: source.role };
  return groups.map((z) => ({
    ...z,
    roles: z.roles.map((r) => {
      const rest = r.candidates.filter((x) => x.id !== id);
      return r.id === targetRoleId ? { ...r, candidates: [...rest, moved] } : r.id === source.id ? { ...r, candidates: rest } : r;
    }),
  }));
}

export const openSlots = (r: RoleGroup) => Math.max(r.quota - r.filled, 0);
export const zoneOpen = (g: ZoneGroup) => g.roles.reduce((n, r) => n + openSlots(r), 0);
export const zoneQuota = (g: ZoneGroup) => g.roles.reduce((n, r) => n + r.quota, 0);
export const zoneFilled = (g: ZoneGroup) => g.roles.reduce((n, r) => n + Math.min(r.filled, r.quota), 0);
export const zoneCandidates = (g: ZoneGroup) => g.roles.flatMap((r) => r.candidates);
/** A zone is Full once every role has hit its quota. */
export const isZoneFull = (g: ZoneGroup) => g.roles.length > 0 && g.roles.every((r) => r.filled >= r.quota);
/** Ready/Review candidates waiting anywhere in a zone right now — the number Crew Match would act on. */
export const zoneReadyCount = (g: ZoneGroup) => zoneCandidates(g).filter(canPass).length;

/** Share of a zone's open slots that Ready candidates would fill (capped per role). */
export function coverage(g: ZoneGroup): number {
  const open = zoneOpen(g);
  if (open <= 0) return 1;
  const ready = g.roles.reduce((n, r) => n + Math.min(r.candidates.filter((c) => c.tier === "ready").length, openSlots(r)), 0);
  return ready / open;
}

/** Reject is offered on scored rows; Excluded rows never entered scoring. */
export function canPass(c: Candidate): boolean {
  return c.tier === "ready" || c.tier === "review";
}

/** A zone has real work waiting when at least one of its roles has a Ready or Review applicant. */
export const isActionable = (g: ZoneGroup) => zoneCandidates(g).some(canPass);

/**
 * Zones with a real pending decision first (worst-covered among those first); zones with
 * nobody to review right now sort last regardless of how many slots they have open — an
 * empty zone isn't "worst covered", it's just nothing to act on yet.
 */
export function sortByCoverage(groups: ZoneGroup[]): ZoneGroup[] {
  return [...groups].sort((a, b) => {
    const aActionable = isActionable(a), bActionable = isActionable(b);
    if (aActionable !== bActionable) return aActionable ? -1 : 1;
    return coverage(a) - coverage(b) || zoneOpen(b) - zoneOpen(a);
  });
}

/** Whether new people can still be placed into this role. */
export const canPlaceInto = (r: RoleGroup) => openSlots(r) > 0;

/** This zone's role slot is filled — whoever wasn't selected moves to the Unassigned list. */
export function isRoleStuck(_all: ZoneGroup[], r: RoleGroup): boolean {
  return !canPlaceInto(r);
}

export interface UnassignedGroup {
  role: Role;
  waiting: { candidate: Candidate; from: RoleGroup; zone: ZoneGroup }[];
}

/**
 * Ready/Review candidates who wouldn't be selected right now, grouped by role: Review
 * candidates are never auto-placed, and Ready candidates beyond the role's open slots
 * lose the slot to a higher score. They stay visible here until an admin acts on them.
 */
export function unassignedByRole(all: ZoneGroup[]): UnassignedGroup[] {
  const byRole = new Map<Role, UnassignedGroup>();
  for (const zone of all) {
    for (const r of zone.roles) {
      const selected = new Set(readyIds(r));
      const group = byRole.get(r.role) ?? { role: r.role, waiting: [] };
      for (const candidate of r.candidates) if (canPass(candidate) && !selected.has(candidate.id)) group.waiting.push({ candidate, from: r, zone });
      byRole.set(r.role, group);
    }
  }
  return [...byRole.values()].filter((g) => g.waiting.length > 0);
}

/**
 * Ids this role's "Place All Ready" touches: whoever is still Ready right now,
 * best score first, capped at the role's open slots so it never overfills.
 */
export function readyIds(r: RoleGroup): string[] {
  return r.candidates
    .filter((c) => c.tier === "ready")
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
    .slice(0, openSlots(r))
    .map((c) => c.id);
}

/** Place candidates into their roles; anyone beyond a role's open slots stays queued. */
export function placeCandidates(groups: ZoneGroup[], ids: string[], now: Date): { groups: ZoneGroup[]; moved: MovedEntry[] } {
  const moved: MovedEntry[] = [];
  const next = groups.map((g) => ({
    ...g,
    roles: g.roles.map((r) => {
      let room = openSlots(r);
      const taken = new Set<string>();
      for (const c of r.candidates) {
        if (room > 0 && ids.includes(c.id)) {
          taken.add(c.id); room--;
          moved.push({ candidate: c, zone: g.zone, role: r.role, shift: g.shift, date: now });
        }
      }
      return taken.size ? { ...r, filled: r.filled + taken.size, candidates: r.candidates.filter((c) => !taken.has(c.id)) } : r;
    }),
  }));
  return { groups: next, moved };
}

/**
 * Manually place one queued candidate into any role in ANY zone of the event (role/zone override).
 * The target zone/role's slot is used; the zone/role they applied for is untouched. Never called automatically.
 */
export function placeAs(groups: ZoneGroup[], id: string, targetRoleId: string, now: Date): { groups: ZoneGroup[]; moved: MovedEntry[] } {
  const g = groups.find((z) => z.roles.some((r) => r.candidates.some((c) => c.id === id)));
  const source = g?.roles.find((r) => r.candidates.some((c) => c.id === id));
  const tz = groups.find((z) => z.roles.some((r) => r.id === targetRoleId));
  const target = tz?.roles.find((r) => r.id === targetRoleId);
  const c = source?.candidates.find((x) => x.id === id);
  if (!g || !tz || !source || !target || !c || c.tier === "excluded" || !canPlaceInto(target)) return { groups, moved: [] };
  if (source.id === target.id) return placeCandidates(groups, [id], now);
  const moved: MovedEntry[] = [{ candidate: c, zone: tz.zone, role: target.role, shift: tz.shift, date: now, appliedRole: source.role, ...(g !== tz ? { appliedZone: g.zone } : {}) }];
  return {
    moved,
    groups: groups.map((z) => z !== g && z !== tz ? z : {
      ...z,
      roles: z.roles.map((r) =>
        r.id === source.id ? { ...r, candidates: r.candidates.filter((x) => x.id !== id) }
        : r.id === target.id ? { ...r, filled: r.filled + 1 } : r),
    }),
  };
}

/** Apply several manual placements in order (each one may use a different role in its zone). */
export function placeAsMany(groups: ZoneGroup[], picks: { id: string; roleId: string }[], now: Date): { groups: ZoneGroup[]; moved: MovedEntry[] } {
  return picks.reduce((acc, p) => { const r = placeAs(acc.groups, p.id, p.roleId, now); return { groups: r.groups, moved: [...acc.moved, ...r.moved] }; },
    { groups, moved: [] as MovedEntry[] });
}

/** Ready/Review candidates from every OTHER role in ANY zone of the event who could cover a short role, best score first. */
export function suggestionsFor(groups: ZoneGroup[], roleId: string): { candidate: Candidate; from: RoleGroup; fromZone: ZoneGroup }[] {
  return groups.flatMap((z) => z.roles.filter((r) => r.id !== roleId)
    .flatMap((r) => r.candidates.filter(canPass).map((candidate) => ({ candidate, from: r, fromZone: z }))))
    .sort((a, b) => (b.candidate.score ?? 0) - (a.candidate.score ?? 0));
}

/** Short, honest reason to show on a cross-role suggestion row — never implies they're a role match, just a candidate worth a look. */
export function suggestionReason(candidate: Candidate, from: RoleGroup): string {
  return candidate.tier === "ready"
    ? `Scored ${candidate.score} as ${from.role} — strong general record, no history in this specific role`
    : `Scored ${candidate.score} as ${from.role} — borderline even there, review closely before placing`;
}

/** A role is short with nobody of its own left to review: open slots but no Ready/Review applicants. */
export const isShortWithNoApplicants = (r: RoleGroup) => canPlaceInto(r) && !r.candidates.some(canPass);

/** Reject a queued candidate (never placed); slot counts are untouched. */
export function rejectCandidate(groups: ZoneGroup[], id: string, reason: string, now: Date): { groups: ZoneGroup[]; moved: MovedEntry[] } {
  const moved: MovedEntry[] = [];
  const next = groups.map((g) => ({
    ...g,
    roles: g.roles.map((r) => {
      const c = r.candidates.find((x) => x.id === id);
      if (!c) return r;
      moved.push({ candidate: c, zone: g.zone, role: r.role, shift: g.shift, date: now, reason, source: CURRENT_ROLE });
      return { ...r, candidates: r.candidates.filter((x) => x.id !== id) };
    }),
  }));
  return { groups: next, moved };
}

export function initials(name: string): string {
  return name.split(/[\s-]+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("");
}

/**
 * Take a placed person off the roster: they move to Removed with the typed reason,
 * and that zone role's slot reopens.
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
      g.zone !== target.zone ? g : {
        ...g,
        roles: g.roles.map((r) => (r.role === target.role ? { ...r, filled: Math.max(r.filled - 1, 0) } : r)),
      },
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
