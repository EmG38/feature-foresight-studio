import { describe, expect, it } from "vitest";
import { SAVE_KEY, seedPrint } from "./persist";

describe("saved demo data", () => {
  it("is keyed by the demo event, so an older version's data never loads over a new one", () => {
    expect(SAVE_KEY).toBe(`proline-demo-data:v3-${seedPrint()}`);
    expect(SAVE_KEY).not.toBe("proline-demo-data:v2");
    expect(seedPrint()).toBe(seedPrint());
  });
});
