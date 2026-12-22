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

  it("Accept from Rejected and Reactivate from Removed bring people back to Joined without a zone", () => {
    const { result, rerender } = renderHook(() => useCrewMatch(), { wrapper: CrewMatchProvider });
    act(() => result.current.bringBack("rejected", ["r1"]));
    rerender();
    act(() => result.current.bringBack("removed", ["x1"]));
    rerender();
    expect(result.current.rejected.some((e) => e.candidate.id === "r1")).toBe(false);
    expect(result.current.removed.some((e) => e.candidate.id === "x1")).toBe(false);
    const back = result.current.joined.filter((j) => ["r1", "x1"].includes(j.candidate.id));
    expect(back.map((j) => j.role).sort()).toEqual(["Usher", "Usher"]);
  });

  it("Edit reason replaces the reason of the picked people only", () => {
    const { result, rerender } = renderHook(() => useCrewMatch(), { wrapper: CrewMatchProvider });
    act(() => result.current.editReason("rejected", ["r2"], "Late twice"));
    rerender();
    expect(result.current.rejected.find((e) => e.candidate.id === "r2")!.reason).toBe("Late twice");
    expect(result.current.rejected.find((e) => e.candidate.id === "r1")!.reason).toBe(
      "Declined two shift confirmations",
    );
  });

  it("Saving zones sets the AI quotas, renames zones and places the picked supervisor", () => {
    const { result, rerender } = renderHook(() => useCrewMatch(), { wrapper: CrewMatchProvider });
    const g = result.current.groups[0]!;
    const sup = [...result.current.joined, ...result.current.placed].find(
      (e) => e.role === "Supervisor" && !("zone" in e && e.zone === g.zone),
    )!;
    act(() =>
      result.current.syncZones([
        {
          id: g.id,
          name: "Main Gate",
          area: g.area,
          roles: [
            { role: "Usher", count: 4 },
            { role: "Usher", count: 2 },
          ],
          supervisorId: sup.candidate.id,
        },
      ]),
    );
    rerender();
    const [only] = result.current.groups;
    expect(result.current.groups).toHaveLength(1);
    expect(only!.zone).toBe("Main Gate");
    expect(only!.roles.find((r) => r.role === "Usher")!.quota).toBe(6);
    expect(only!.roles.find((r) => r.role === "Supervisor")).toMatchObject({ quota: 1, filled: 1 });
    expect(result.current.placed.find((m) => m.candidate.id === sup.candidate.id)!.zone).toBe(
      "Main Gate",
    );
    // Nobody is left in a zone that's gone.
    expect(result.current.placed.every((m) => m.zone === "Main Gate")).toBe(true);
  });
});
