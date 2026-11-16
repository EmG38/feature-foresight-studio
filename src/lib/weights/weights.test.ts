import { describe, it, expect } from "vitest";
import { DEFAULT_WEIGHTS, AHMED_FACTORS, rebalance, scoreWith, totalOf } from "./weights";

describe("matching weights", () => {
  it("defaults sum to 100 and give Ahmed 96", () => {
    expect(totalOf(DEFAULT_WEIGHTS)).toBe(100);
    expect(scoreWith(DEFAULT_WEIGHTS, AHMED_FACTORS)).toBe(96);
  });
  it("dragging one slider keeps total at 100", () => {
    const w = rebalance(DEFAULT_WEIGHTS, "attendance", 60);
    expect(w.attendance).toBe(60);
    expect(totalOf(w)).toBe(100);
  });
  it("others scale proportionally", () => {
    const w = rebalance(DEFAULT_WEIGHTS, "attendance", 0);
    expect(w.experience).toBeGreaterThan(w.proximity);
    expect(w.proximity).toBeGreaterThan(w.supervisor);
  });
  it("setting 100 zeroes the rest", () => {
    const w = rebalance(DEFAULT_WEIGHTS, "supervisor", 100);
    expect(w.attendance + w.experience + w.proximity + w.certification).toBe(0);
  });
});
