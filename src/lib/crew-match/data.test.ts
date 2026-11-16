import { describe, expect, it } from "vitest";
import { MOCK_GROUPS, coverage, sortByCoverage } from "./data";

describe("crew match ordering", () => {
  it("puts the worst-covered zone first", () => {
    expect(sortByCoverage(MOCK_GROUPS).map((g) => g.id)).toEqual(["z3-vip", "z1-main"]);
  });
  it("coverage is ready candidates over open slots", () => {
    expect(coverage(MOCK_GROUPS.find((g) => g.id === "z3-vip")!)).toBe(0.5);
  });
});
