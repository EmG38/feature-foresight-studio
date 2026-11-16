import { describe, expect, it } from "vitest";
import { MOCK_GROUPS, canPass, coverage, formatScoredAgo, readyIds, removePlaced, sortByCoverage, type MovedEntry } from "./data";

describe("scored-ago label", () => {
  it("reads as minutes for anything under an hour", () => {
    expect(formatScoredAgo(2)).toBe("Scored 2 min ago");
    expect(formatScoredAgo(59)).toBe("Scored 59 min ago");
  });
  it("switches to hours at 60 minutes and days at 24 hours", () => {
    expect(formatScoredAgo(0)).toBe("Scored just now");
    expect(formatScoredAgo(60)).toBe("Scored 1 hr ago");
    expect(formatScoredAgo(150)).toBe("Scored 2 hr ago");
    expect(formatScoredAgo(1440)).toBe("Scored 1 day ago");
    expect(formatScoredAgo(2880)).toBe("Scored 2 days ago");
  });
  it("gives every mock candidate a scoring time", () => {
    for (const g of MOCK_GROUPS) for (const c of g.candidates) expect(c.scoredMinutesAgo).toBeGreaterThanOrEqual(0);
  });
});

describe("crew match ordering", () => {
  it("puts the worst-covered zone first", () => {
    expect(sortByCoverage(MOCK_GROUPS).map((g) => g.id)).toEqual(["z3-vip", "z1-main"]);
  });
  it("coverage is ready candidates over open slots", () => {
    expect(coverage(MOCK_GROUPS.find((g) => g.id === "z3-vip")!)).toBe(0.5);
  });
});

const placedNoura = (): MovedEntry => ({
  candidate: {
    id: "c2",
    staffId: "#114117",
    nationality: "Saudi Arabia",
    name: "Noura Al-Shammari",
    tier: "review",
    score: 74,
    reason: "Strong discipline (92%), no prior VIP-gate experience, nearest zone match by distance",
    scoredMinutesAgo: 4,
  },
  zone: "Zone 3",
  role: "VIP Gate",
  shift: "Evening · 18:00–02:00",
  date: new Date("2026-11-16T09:00:00Z"),
});

describe("removing a placed person", () => {
  it("moves them out of Placed and into Removed with the typed reason", () => {
    const res = removePlaced([placedNoura()], [], MOCK_GROUPS, "c2", "No-show on day 1", new Date("2026-11-16T10:30:00Z"));

    expect(res.placed).toEqual([]);
    expect(res.removed).toHaveLength(1);
    expect(res.removed[0]!.candidate.id).toBe("c2");
    expect(res.removed[0]!.reason).toBe("No-show on day 1");
    expect(res.removed[0]!.date).toEqual(new Date("2026-11-16T10:30:00Z"));
  });

  it("keeps the zone and role from the placement", () => {
    const res = removePlaced([placedNoura()], [], MOCK_GROUPS, "c2", "Policy issue", new Date("2026-11-16T10:30:00Z"));

    expect(res.removed[0]).toMatchObject({ zone: "Zone 3", role: "VIP Gate" });
  });

  it("shows the removal reason, not the original match reason", () => {
    const res = removePlaced([placedNoura()], [], MOCK_GROUPS, "c2", "No-show on day 1", new Date("2026-11-16T10:30:00Z"));

    expect(res.removed[0]!.reason).toBe("No-show on day 1");
    expect(res.removed[0]!.candidate.reason).toContain("no prior VIP-gate experience");
  });

  it("prepends the newest removal and leaves older ones below it", () => {
    const earlier: MovedEntry = { ...placedNoura(), candidate: { ...placedNoura().candidate, id: "c7", name: "Lama Al-Otaibi" } };
    const res = removePlaced([placedNoura()], [earlier], MOCK_GROUPS, "c2", "No-show on day 1", new Date("2026-11-16T10:30:00Z"));

    expect(res.removed.map((m) => m.candidate.id)).toEqual(["c2", "c7"]);
  });

  it("changes nothing when the person is not in Placed", () => {
    const placed = [placedNoura()];
    const removed: MovedEntry[] = [];
    const res = removePlaced(placed, removed, MOCK_GROUPS, "c8", "No-show on day 1", new Date("2026-11-16T10:30:00Z"));

    expect(res.placed).toBe(placed);
    expect(res.removed).toBe(removed);
  });
});

describe("removal reopens the slot", () => {
  it("increments that zone's open count by one", () => {
    const res = removePlaced([placedNoura()], [], MOCK_GROUPS, "c2", "No-show on day 1", new Date("2026-11-16T10:30:00Z"));

    expect(res.groups.find((g) => g.id === "z3-vip")!.openSlots).toBe(3);
  });

  it("leaves other zones' open counts untouched", () => {
    const res = removePlaced([placedNoura()], [], MOCK_GROUPS, "c2", "No-show on day 1", new Date("2026-11-16T10:30:00Z"));

    expect(res.groups.find((g) => g.id === "z1-main")!.openSlots).toBe(5);
  });
});

import { sortByOpenSlots as _sortOpen } from "./data";
describe("sortByOpenSlots", () => {
  it("puts the zone with the most open slots first", () => {
    const out = _sortOpen(MOCK_GROUPS);
    expect(out.map((g) => g.id)).toEqual(["z1-main", "z3-vip"]);
  });
  it("reorders when open counts change", () => {
    const gs = MOCK_GROUPS.map((g) => (g.id === "z1-main" ? { ...g, openSlots: 1 } : g));
    expect(_sortOpen(gs)[0]!.id).toBe("z3-vip");
  });
});

describe("passing a Ready candidate by hand", () => {
  const tier = (id: string) => MOCK_GROUPS.flatMap((g) => g.candidates).find((c) => c.id === id)!;

  it("lets the admin pass a Ready candidate individually", () => {
    expect(tier("c1").tier).toBe("ready");
    expect(canPass(tier("c1"))).toBe(true);
  });

  it("still lets Review candidates be passed", () => {
    expect(canPass(tier("c2"))).toBe(true);
  });

  it("never offers a pass on an Excluded candidate", () => {
    expect(canPass(tier("c3"))).toBe(false);
  });
});

describe("bulk Place All Ready", () => {
  const vip = () => MOCK_GROUPS.find((g) => g.id === "z3-vip")!;

  it("covers exactly the Ready candidates in the group", () => {
    expect(readyIds(vip())).toEqual(["c1"]);
  });

  it("drops a Ready candidate the admin passed, so the bulk total shrinks", () => {
    const afterPass = { ...vip(), candidates: vip().candidates.filter((c) => c.id !== "c1") };
    expect(readyIds(afterPass)).toEqual([]);
    expect(readyIds(vip())).toHaveLength(1);
  });

  it("ignores Review and Excluded candidates", () => {
    expect(readyIds(vip())).not.toContain("c2");
    expect(readyIds(vip())).not.toContain("c3");
  });
});
