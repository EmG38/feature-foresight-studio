import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CrewMatchProvider } from "./store";
import { useCrewMatch } from "./context";
import { waitingForZone, type JoinedEntry } from "./data";

afterEach(cleanup);

const entry = (id: string, kept?: boolean): JoinedEntry =>
  ({
    candidate: { id, name: id, staffId: id },
    role: "Usher",
    date: new Date(),
    ...(kept ? { keptWithoutZone: true } : {}),
  }) as JoinedEntry;

describe("Split into zones: who gets a suggestion", () => {
  it("suggests zones only for people the admin hasn't set to No zone", () => {
    expect(waitingForZone([]).length).toBe(0);
    expect(
      waitingForZone([entry("a"), entry("b", true), entry("c")]).map((j) => j.candidate.id),
    ).toEqual(["a", "c"]);
    expect(waitingForZone([entry("b", true)]).length).toBe(0);
  });

  it("Keep without zone sets the flag; assigning a zone takes them out of Joined", () => {
    const { result, rerender } = renderHook(() => useCrewMatch(), { wrapper: CrewMatchProvider });
    act(() => result.current.acceptByRole(["c1"]));
    rerender();
    const before = waitingForZone(result.current.joined).length;
    act(() => result.current.keepWithoutZone(["c1"]));
    rerender();
    expect(result.current.joined.find((j) => j.candidate.id === "c1")?.keptWithoutZone).toBe(true);
    expect(waitingForZone(result.current.joined).length).toBe(before - 1);

    const role = result.current.joined.find((j) => j.candidate.id === "c1")!.role;
    const g = result.current.groups.find((x) =>
      x.roles.some((r) => r.role === role && r.quota > r.filled),
    )!;
    act(() => result.current.assignZone(["c1"], g.id, { quiet: true }));
    rerender();
    expect(result.current.joined.some((j) => j.candidate.id === "c1")).toBe(false);
    expect(result.current.placed.some((p) => p.candidate.id === "c1")).toBe(true);
  });
});
