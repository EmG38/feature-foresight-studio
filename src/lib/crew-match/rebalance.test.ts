import { describe, expect, it } from "vitest";
import type { Candidate, JoinedEntry, MovedEntry, ZoneGroup } from "./data";
import { hasPlacesToFill, rebalanceMoves } from "./rebalance";
import { SCENARIO_LABEL, scenarioData, type ScenarioId } from "./scenarios";

const now = new Date("2026-12-29T10:00:00Z");
const person = (id: string, score = 50): Candidate =>
  ({ id, name: `P ${id}`, staffId: `#${id}`, score, shift: "Morning" }) as Candidate;
const inZone = (id: string, zone: string, role = "Usher", score = 50): MovedEntry => ({
  candidate: person(id, score),
  zone,
  role,
  shift: "Morning",
  date: now,
});
const zone = (n: number, usher: [number, number], sup?: [number, number]): ZoneGroup => ({
  id: `z${n}`,
  zone: `Zone ${n}`,
  area: `Area ${n}`,
  shift: "Morning",
  roles: [
    { id: `z${n}:Usher`, role: "Usher", quota: usher[0], filled: usher[1] },
    ...(sup
      ? [{ id: `z${n}:Supervisor`, role: "Supervisor" as const, quota: sup[0], filled: sup[1] }]
      : []),
  ],
});
const waiting = (id: string, role = "Usher"): JoinedEntry =>
  ({ candidate: person(id), role, date: now, shift: "Morning" }) as JoinedEntry;

describe("Split into zones: fill empty places only", () => {
  it("has nothing to fill when nobody is waiting, or no place is open for them", () => {
    expect(hasPlacesToFill([zone(1, [4, 2])], [])).toBe(false);
    expect(hasPlacesToFill([zone(1, [4, 4])], [waiting("a")])).toBe(false);
    expect(hasPlacesToFill([zone(1, [4, 2])], [waiting("a")])).toBe(true);
  });
  it("ignores people kept without a zone", () => {
    expect(hasPlacesToFill([zone(1, [4, 2])], [{ ...waiting("a"), keptWithoutZone: true }])).toBe(
      false,
    );
  });
});

describe("Split into zones: rebalance all zones", () => {
  it("moves people from the fullest zone to empty places in the same role and shift", () => {
    const groups = [zone(1, [4, 4]), zone(2, [4, 0])];
    const placed = ["a", "b", "c", "d"].map((id, i) => inZone(id, "Zone 1", "Usher", 60 + i));
    const moves = rebalanceMoves(groups, [], placed);
    // 4 / 0 becomes 2 / 2: the two lowest scores move, the best stay.
    expect(moves.map((m) => [m.entry.candidate.id, m.from, m.toGroupId])).toEqual([
      ["a", "Zone 1", "z2"],
      ["b", "Zone 1", "z2"],
    ]);
  });

  it("is already balanced when no move would help", () => {
    const placed = [inZone("a", "Zone 1"), inZone("b", "Zone 2")];
    expect(rebalanceMoves([zone(1, [2, 1]), zone(2, [2, 1])], [], placed)).toEqual([]);
    expect(rebalanceMoves([zone(1, [2, 2]), zone(2, [2, 2])], [], placed)).toEqual([]);
  });

  it("fills with people waiting first, and moves nobody for a place they take", () => {
    const groups = [zone(1, [2, 2]), zone(2, [2, 0])];
    const placed = [inZone("a", "Zone 1"), inZone("b", "Zone 1")];
    expect(rebalanceMoves(groups, [waiting("w1"), waiting("w2")], placed)).toEqual([]);
    expect(rebalanceMoves(groups, [waiting("w1")], placed)).toEqual([]);
  });

  it("never moves a supervisor", () => {
    const groups = [zone(1, [1, 1], [1, 1]), zone(2, [1, 1], [1, 0])];
    const placed = [inZone("s", "Zone 1", "Supervisor")];
    expect(rebalanceMoves(groups, [], placed)).toEqual([]);
  });

  it("only people who move are listed, so only they get a From line", () => {
    const groups = [zone(1, [4, 4]), zone(2, [4, 0])];
    const placed = ["a", "b", "c", "d"].map((id) => inZone(id, "Zone 1"));
    const moved = new Set(rebalanceMoves(groups, [], placed).map((m) => m.entry.candidate.id));
    expect(moved.size).toBe(2);
    // Who stays in Zone 1 is never listed, and nobody waiting is a move.
    expect(placed.filter((p) => !moved.has(p.candidate.id))).toHaveLength(2);
    const withWaiting = rebalanceMoves(groups, [waiting("w")], placed);
    expect(withWaiting.some((m) => m.entry.candidate.id === "w")).toBe(false);
    expect(
      withWaiting.every((m) => m.from !== groups.find((g) => g.id === m.toGroupId)!.zone),
    ).toBe(true);
  });

  it("each scenario either has a move or is balanced, without errors", () => {
    for (const id of Object.keys(SCENARIO_LABEL) as ScenarioId[]) {
      const d = scenarioData(id);
      const moves = rebalanceMoves(d.groups, d.joined, d.placed);
      for (const m of moves) expect(m.entry.role).not.toBe("Supervisor");
    }
  });
});
