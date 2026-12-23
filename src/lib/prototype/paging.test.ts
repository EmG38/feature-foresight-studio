import { describe, expect, it } from "vitest";
import { pageList, pageOf } from "./paging";

describe("pagination", () => {
  it("shows the first, last and nearby pages with gaps", () => {
    expect(pageList(3, 0)).toEqual([0, 1, 2]);
    const long = pageList(17, 8);
    expect(long[0]).toBe(0);
    expect(long.at(-1)).toBe(16);
    expect(long).toContain(8);
  });
  it("takes one page of rows", () => {
    expect(pageOf([1, 2, 3, 4, 5], 1, 2)).toEqual([3, 4]);
  });
});
