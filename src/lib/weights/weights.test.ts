import { describe, it, expect } from "vitest";
import { AHMED_FACTORS, DEFAULT_WEIGHTS, FACTORS, rebalance, scoreWith, totalOf } from "./weights";

describe("matching weights", () => {
  it("defaults sum to 100 across the 4 RS factors", () => {
    expect(FACTORS.map((f) => f.id).sort()).toEqual(["attendance", "pastEventType", "pastRole", "rating"].sort());
    expect(totalOf(DEFAULT_WEIGHTS)).toBe(100);
  });
  it("scores the weighted sum", () => {
    expect(scoreWith(DEFAULT_WEIGHTS, AHMED_FACTORS)).toBe(97);
  });
  it("dragging one slider keeps total at 100", () => {
    const w = rebalance(DEFAULT_WEIGHTS, "attendance", 60);
    expect(w.attendance).toBe(60);
    expect(totalOf(w)).toBe(100);
  });
  it("others absorb the dropped weight, keeping total 100", () => {
    const w = rebalance(DEFAULT_WEIGHTS, "attendance", 0);
    expect(w.attendance).toBe(0);
    expect(totalOf(w)).toBe(100);
  });
  it("setting 100 zeroes the rest", () => {
    const w = rebalance(DEFAULT_WEIGHTS, "pastEventType", 100);
    expect(w.attendance + w.rating + w.pastRole).toBe(0);
  });
});
