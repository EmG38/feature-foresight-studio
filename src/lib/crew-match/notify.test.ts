import { describe, expect, it } from "vitest";
import { NOTIFY_AFTER_MS, notifyingIn } from "./notify";

describe("rejections are told after 3 hours", () => {
  const at = new Date("2026-12-23T10:00:00Z");
  it("counts down in hours and minutes", () => {
    expect(notifyingIn(at, at.getTime() + 20 * 60000)).toBe("2h 40m");
    expect(notifyingIn(at, at.getTime() + 2 * 3600000 + 30 * 60000)).toBe("30m");
  });
  it("is gone once they've been told", () => {
    expect(notifyingIn(at, at.getTime() + NOTIFY_AFTER_MS)).toBeNull();
  });
});
