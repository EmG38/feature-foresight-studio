import { describe, expect, it } from "vitest";
import { forgetIntros, introHidden, setIntroHidden } from "./intro";

describe("AI walkthrough", () => {
  it("shows every time until Don't show again is ticked; Reset demo data shows it again", () => {
    localStorage.clear();
    expect(introHidden("pending")).toBe(false);
    setIntroHidden("pending", true);
    expect(introHidden("pending")).toBe(true);
    expect(introHidden("joined")).toBe(false);
    setIntroHidden("pending", false);
    expect(introHidden("pending")).toBe(false);
    setIntroHidden("joined", true);
    forgetIntros();
    expect(introHidden("joined")).toBe(false);
  });
});
