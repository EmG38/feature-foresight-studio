import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CrewMatchProvider } from "./store";
import { useCrewMatch } from "./context";

afterEach(cleanup);

describe("Crew Match shared context", () => {
  it("Suggest by role moves someone from Pending to Joined, no zone attached", () => {
    const { result, rerender } = renderHook(() => useCrewMatch(), { wrapper: CrewMatchProvider });

    const placedBefore = result.current.placed;
    const security = result.current.pending.find((p) => p.role === "Security")!;
    const c1 = security.candidates.find((c) => c.id === "c1")!;
    expect(c1).toBeTruthy();

    act(() => result.current.acceptByRole(["c1"]));
    rerender();

    expect(result.current.joined.map((j) => j.candidate.id)).toContain("c1");
    expect(
      result.current.pending
        .find((p) => p.role === "Security")!
        .candidates.some((c) => c.id === "c1"),
    ).toBe(false);
    expect(result.current.placed).toEqual(placedBefore); // still no zone — that's Split into zones' job
  });

  it("Split into zones moves Joined people into an actual zone, and is safe to re-run", () => {
    const { result, rerender } = renderHook(() => useCrewMatch(), { wrapper: CrewMatchProvider });

    act(() => result.current.acceptByRole(["c1"]));
    rerender();
    act(() => result.current.splitIntoZones("Security"));
    rerender();

    expect(result.current.joined.some((j) => j.candidate.id === "c1")).toBe(false);
    const placedEntry = result.current.placed.find((p) => p.candidate.id === "c1");
    expect(placedEntry?.zone).toBeTruthy();

    const filledBefore = result.current.groups
      .find((g) => g.zone === placedEntry!.zone)!
      .roles.find((r) => r.role === "Security")!.filled;
    act(() => result.current.splitIntoZones("Security")); // nothing new joined — must be a no-op on the already-placed entry
    rerender();
    const filledAfter = result.current.groups
      .find((g) => g.zone === placedEntry!.zone)!
      .roles.find((r) => r.role === "Security")!.filled;
    expect(filledAfter).toBe(filledBefore);
    expect(result.current.placed.filter((p) => p.candidate.id === "c1")).toHaveLength(1);
  });

  it("acceptAndSplit does both steps in one action", () => {
    const { result, rerender } = renderHook(() => useCrewMatch(), { wrapper: CrewMatchProvider });

    act(() => result.current.acceptAndSplit("Security", ["c1"]));
    rerender();

    expect(result.current.joined.some((j) => j.candidate.id === "c1")).toBe(false);
    expect(result.current.placed.some((p) => p.candidate.id === "c1" && !!p.zone)).toBe(true);
  });
});
