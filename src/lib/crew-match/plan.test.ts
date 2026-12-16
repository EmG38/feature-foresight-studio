import { describe, expect, it } from "vitest";
import { MOCK_PENDING, isLowScore, pendingOpen, cutLine, type MovedEntry } from "./data";
import {
  cellKey,
  draftPlan,
  fillPlan,
  publishPlan,
  putIn,
  rejectInPlan,
  swapOutFor,
  takeOut,
  viewPlan,
} from "./plan";
import { READY_SCORE, scoreFactors } from "./score";
import { scenariosFor, scenarioData, type ScenarioId } from "./scenarios";

const now = new Date("2026-12-16T09:12:00");
const IDS = [
  ...new Set(
    ([1, 3] as const).flatMap((p) =>
      (["Pending", "Joined", "Rejected", "Removed"] as const).flatMap((t) =>
        scenariosFor(p, t).map((s) => s.id),
      ),
    ),
  ),
] as ScenarioId[];
const everyone = (id: ScenarioId) => {
  const d = scenarioData(id);
  return [
    ...d.pending.flatMap((p) => p.candidates),
    ...[...d.joined, ...d.placed, ...d.rejected, ...d.removed].map((e) => e.candidate),
  ];
};

describe("sample people", () => {
  it("nobody shares a name, an id or a staff id with someone else, in any scenario", () => {
    for (const id of IDS) {
      const all = everyone(id);
      for (const key of ["name", "id", "staffId"] as const)
        expect(new Set(all.map((c) => c[key])).size, `${id} ${key}`).toBe(all.length);
    }
  });
  it("Ready means a score of 75 or more with nothing to check", () => {
    for (const c of everyone("normal"))
      expect(c.tier === "ready", c.name).toBe(c.score! >= READY_SCORE && !c.headsUp);
  });
});

describe("why this score", () => {
  it("the points always add up to the score, and stay within the weights", () => {
    for (let score = 20; score <= 100; score++)
      for (let i = 0; i < 40; i++) {
        const f = scoreFactors(`g${i}`, score);
        const pts = Object.values(f.points);
        expect(pts.reduce((a, b) => a + b, 0)).toBe(score);
        expect(pts.every((n) => n >= 0 && n <= 25)).toBe(true);
        expect(f.attendance).toBeLessThanOrEqual(100);
        expect(f.rating).toBeLessThanOrEqual(5);
      }
  });
});

describe("cut line", () => {
  it("suggests the best N, N being the open places, and ranks the rest", () => {
    for (const pg of MOCK_PENDING) {
      const { suggested, backups } = cutLine(pg);
      expect(suggested.length).toBe(Math.min(pendingOpen(pg), pg.candidates.length));
      expect(suggested.length + backups.length).toBe(pg.candidates.length);
      const scores = [...suggested, ...backups].map((c) => c.score!);
      expect(scores).toEqual([...scores].sort((a, b) => b - a));
    }
  });
});

describe("staffing plan", () => {
  it("fills every place exactly when there are enough people, counting those already joined", () => {
    for (const id of ["normal", "oneZone"] as const) {
      const d = scenarioData(id);
      const v = viewPlan(d, draftPlan(d));
      expect([...v.cells.values()].every((c) => c.status === "full" && c.total === c.quota)).toBe(
        true,
      );
      expect(v.zoned).toBe(d.joined.length);
      expect(v.shortRoles).toEqual([]);
    }
  });
  it("a role without enough applicants is red and needs a review", () => {
    const d = scenarioData("notEnough");
    const v = viewPlan(d, draftPlan(d));
    expect(v.shortRoles.length).toBeGreaterThan(0);
    const item = v.review.find((i) => i.kind === "short")!;
    expect(item).toMatchObject({ canFill: false });
    expect([...v.cells.values()].filter((c) => c.gap > 0).every((c) => c.status === "short")).toBe(
      true,
    );
  });
  it("a full event with nobody waiting has nothing to review", () => {
    const d = scenarioData("fullNoOneWaiting");
    const v = viewPlan(d, draftPlan(d));
    expect(v.review).toEqual([]);
    expect(v.filled).toBe(v.quota);
  });

  const d = scenarioData("normal");
  const draft = draftPlan(d);
  const key = cellKey("z1-main", "Security");

  it("someone taken out leaves an open place, and filling again never brings them back", () => {
    const cell = viewPlan(d, draft).cells.get(key)!;
    const who = cell.people.find((p) => !p.joined)!;
    const out = takeOut(draft, [who.c.id]);
    const v = viewPlan(d, out);
    expect(v.cells.get(key)).toMatchObject({ gap: 1, status: "partial" });
    expect(v.review.some((i) => i.kind === "short" && i.canFill)).toBe(true);
    const again = viewPlan(d, fillPlan(d, out, "Security")).cells.get(key)!;
    expect(again.gap).toBe(0);
    expect(again.people.some((p) => p.c.id === who.c.id)).toBe(false);
  });
  it("a swap replaces the lowest score that isn't locked", () => {
    const v = viewPlan(d, draft);
    const cell = v.cells.get(key)!;
    const low = swapOutFor(draft, cell);
    if (typeof low === "string") throw new Error("expected a person");
    const next = swapOutFor({ ...draft, locked: [low.c.id] }, cell);
    expect(next).not.toEqual(low);
    expect(swapOutFor({ ...draft, locked: cell.people.map((p) => p.c.id) }, cell)).toBe("locked");
    const b = v.backups.find((p) => p.role === "Security")!;
    const after = viewPlan(d, putIn(draft, key, b.c.id, low.c.id)).cells.get(key)!;
    expect(after.total).toBe(cell.total);
    expect(after.people.map((p) => p.c.id)).toContain(b.c.id);
  });
  it("locked people stay when the plan is filled again", () => {
    const b = viewPlan(d, draft).backups.find((p) => p.role === "Security")!;
    const low = swapOutFor(draft, viewPlan(d, draft).cells.get(key)!);
    if (typeof low === "string") throw new Error("expected a person");
    const p = putIn(draft, key, b.c.id, low.c.id);
    const redrawn = draftPlan(d, { ...p, locked: [b.c.id] });
    expect(redrawn.cells[key]).toContain(b.c.id);
  });
  it("publishing moves everyone once: accepted, rejected, or still waiting", () => {
    const low = viewPlan(d, draft).backups.filter((p) => isLowScore(p.c));
    const plan = rejectInPlan(
      draft,
      low.map((p) => p.c.id),
    );
    const v = viewPlan(d, plan);
    const after = publishPlan(d, plan, now);
    const count = (x: typeof d) => x.pending.reduce((n, pg) => n + pg.candidates.length, 0);
    expect(after.placed).toHaveLength(v.accepted + v.zoned);
    expect(after.rejected).toHaveLength(d.rejected.length + low.length);
    expect(count(after)).toBe(count(d) - v.accepted - low.length);
    expect(after.joined).toEqual([]);
    expect(after.groups.every((g) => g.roles.every((r) => r.filled === r.quota))).toBe(true);
    expect(after.placed.every((e: MovedEntry) => e.contract && e.accepted)).toBe(true);
  });
  it("the declines scenario starts published, with many declined and backups left", () => {
    const m = scenarioData("manyDeclines");
    expect(m.placed.filter((e) => e.contract === "declined").length).toBeGreaterThan(20);
    expect(m.pending.flatMap((p) => p.candidates).length).toBeGreaterThan(20);
  });
});
