import { describe, it, expect } from "vitest";
import { AHMED_FACTORS, DEFAULT_WEIGHTS, FACTORS, clampWeight, scoreWith, totalOf } from "./weights";

describe("matching weights", () => {
  it("defaults sum to 100 across the 4 RS factors", () => {
    expect(FACTORS.map((f) => f.id).sort()).toEqual(["attendance", "pastEventType", "pastRole", "rating"].sort());
    expect(totalOf(DEFAULT_WEIGHTS)).toBe(100);
  });
  it("scores the weighted sum with one decimal", () => {
    expect(scoreWith(DEFAULT_WEIGHTS, AHMED_FACTORS)).toBe(96.5);
  });
  it("clampWeight keeps whole numbers in 0–100", () => {
    expect(clampWeight(-5)).toBe(0);
    expect(clampWeight(150)).toBe(100);
    expect(clampWeight(42.6)).toBe(43);
  });
});
