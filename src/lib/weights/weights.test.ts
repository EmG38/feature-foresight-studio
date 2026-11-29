import { describe, it, expect } from "vitest";
import { AHMED_FACTORS, DEFAULT_WEIGHTS, FACTORS, rebalance, rebalanceEven, scoreWith, totalOf } from "./weights";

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
  it("increase takes the same amount from each other factor", () => {
    const w = rebalance(DEFAULT_WEIGHTS, "attendance", 31);
    expect(w).toEqual({ attendance: 31, rating: 23, pastRole: 23, pastEventType: 23 });
  });
  it("decrease gives the same amount back to each other factor", () => {
    const w = rebalance(DEFAULT_WEIGHTS, "attendance", 19);
    expect(w).toEqual({ attendance: 19, rating: 27, pastRole: 27, pastEventType: 27 });
  });
  it("factors at 0 are skipped and the increase is capped", () => {
    const start = { attendance: 90, rating: 10, pastRole: 0, pastEventType: 0 };
    const r = rebalanceEven(start, "pastRole", 30);
    expect(r.weights).toEqual({ attendance: 70, rating: 0, pastRole: 30, pastEventType: 0 });
    expect(totalOf(r.weights)).toBe(100);
    const capped = rebalanceEven({ attendance: 100, rating: 0, pastRole: 0, pastEventType: 0 }, "attendance", 100);
    expect(capped.applied).toBe(0);
  });
});
