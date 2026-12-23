import { describe, expect, it } from "vitest";
import { forgetIntros, introSeen, markIntroSeen } from "./intro";

describe("AI walkthrough", () => {
  it("is remembered in memory only, never in the browser", () => {
    localStorage.clear();
    expect(introSeen("pending")).toBe(false);
    markIntroSeen("pending");
    expect(introSeen("pending")).toBe(true);
    expect(introSeen("joined")).toBe(false);
    expect(localStorage.length).toBe(0);
    forgetIntros();
    expect(introSeen("pending")).toBe(false);
  });
});
