import { describe, it, expect } from "vitest";
import { allocate, allocateAtEdge, AHMED_FACTORS, DEFAULT_WEIGHTS, FACTORS, scoreWith, totalOf, type FactorId, type Weights } from "./weights";

describe("linked matching allocation", () => {
  it("defaults to four 25% factors totaling 100", () => {
    expect(FACTORS.map((f) => f.id).sort()).toEqual(["attendance", "pastEventType", "pastRole", "rating"].sort());
    expect(DEFAULT_WEIGHTS).toEqual({ attendance: 25, rating: 25, pastRole: 25, pastEventType: 25 });
    expect(totalOf(DEFAULT_WEIGHTS)).toBe(100);
    expect(scoreWith(DEFAULT_WEIGHTS, AHMED_FACTORS)).toBe(97);
  });
  it("preserves unequal current ratios instead of equal steps", () => {
    expect(allocate({ attendance: 40, rating: 30, pastRole: 20, pastEventType: 10 }, "attendance", 70))
      .toEqual({ attendance: 70, rating: 15, pastRole: 10, pastEventType: 5 });
  });
  it("awards largest remainders in a three-way split", () => {
    expect(allocate({ attendance: 40, rating: 30, pastRole: 20, pastEventType: 10 }, "attendance", 51))
      .toEqual({ attendance: 51, rating: 25, pastRole: 16, pastEventType: 8 });
  });
  it("uses deterministic ties when three equal shares cannot divide evenly", () => {
    expect(allocate(DEFAULT_WEIGHTS, "attendance", 0))
      .toEqual({ attendance: 0, rating: 34, pastRole: 33, pastEventType: 33 });
  });
  it("does not give zero factors a share of later redistribution", () => {
    expect(allocate({ attendance: 50, rating: 50, pastRole: 0, pastEventType: 0 }, "attendance", 20))
      .toEqual({ attendance: 20, rating: 80, pastRole: 0, pastEventType: 0 });
  });
  it("can explicitly restore a zero factor by typing", () => {
    expect(allocate({ attendance: 50, rating: 50, pastRole: 0, pastEventType: 0 }, "pastRole", 20))
      .toEqual({ attendance: 40, rating: 40, pastRole: 20, pastEventType: 0 });
  });
  it("can assign 100% and recover by splitting an all-zero remainder evenly", () => {
    const full = allocate(DEFAULT_WEIGHTS, "attendance", 100);
    expect(full).toEqual({ attendance: 100, rating: 0, pastRole: 0, pastEventType: 0 });
    expect(allocate(full, "attendance", 0)).toEqual({ attendance: 0, rating: 34, pastRole: 33, pastEventType: 33 });
  });
  it("reserves locks and caps the edited factor at the available budget", () => {
    expect(allocate(DEFAULT_WEIGHTS, "attendance", 100, ["rating"]))
      .toEqual({ attendance: 75, rating: 25, pastRole: 0, pastEventType: 0 });
    expect(allocate(DEFAULT_WEIGHTS, "attendance", 40, ["rating"]))
      .toEqual({ attendance: 40, rating: 25, pastRole: 18, pastEventType: 17 });
  });
  it("cannot edit a pinned factor or change the only unpinned factor", () => {
    expect(allocate(DEFAULT_WEIGHTS, "rating", 50, ["rating"])).toEqual(DEFAULT_WEIGHTS);
    expect(allocate(DEFAULT_WEIGHTS, "attendance", 50, ["rating", "pastRole", "pastEventType"])).toEqual(DEFAULT_WEIGHTS);
  });
  it("clamps out-of-range input and keeps non-finite input unchanged", () => {
    expect(allocate(DEFAULT_WEIGHTS, "attendance", -10).attendance).toBe(0);
    expect(allocate(DEFAULT_WEIGHTS, "attendance", 150).attendance).toBe(100);
    expect(allocate(DEFAULT_WEIGHTS, "attendance", 40.6).attendance).toBe(41);
    for (const value of [NaN, Infinity, -Infinity]) expect(allocate(DEFAULT_WEIGHTS, "attendance", value)).toEqual(DEFAULT_WEIGHTS);
  });
  it("moves the visible edge to the pointer while preserving allocation ratios", () => {
    const result = allocateAtEdge(DEFAULT_WEIGHTS, "rating", 60);
    expect(result).toEqual({ attendance: 21, rating: 39, pastRole: 20, pastEventType: 20 });
    expect(result.attendance + result.rating).toBe(60);
    expect(allocateAtEdge(DEFAULT_WEIGHTS, "attendance", -10).attendance).toBe(0);
    expect(allocateAtEdge(DEFAULT_WEIGHTS, "attendance", 120).attendance).toBe(100);
  });
  it("keeps every integer allocation at exactly 100 across sequential edits and all lock combinations", () => {
    let current: Weights = DEFAULT_WEIGHTS;
    for (let mask = 0; mask < 16; mask++) {
      const locked: FactorId[] = FACTORS.filter((_, i) => (mask & (1 << i)) !== 0).map((f) => f.id);
      for (const { id } of FACTORS) {
        for (let value = 0; value <= 100; value++) {
          const before = current;
          current = allocate(current, id, value, locked);
          expect(totalOf(current)).toBe(100);
          for (const factor of FACTORS) {
            expect(Number.isInteger(current[factor.id])).toBe(true);
            expect(current[factor.id]).toBeGreaterThanOrEqual(0);
            expect(current[factor.id]).toBeLessThanOrEqual(100);
          }
          for (const pinned of locked) expect(current[pinned]).toBe(before[pinned]);
        }
      }
    }
  });
});
