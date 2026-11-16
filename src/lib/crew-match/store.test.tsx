import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CrewMatchProvider } from "./store";
import { useCrewMatch } from "./context";

afterEach(cleanup);

describe("Crew Match shared context", () => {
  it("connects consumers to the provider and preserves decisions across rerenders", () => {
    const { result, rerender } = renderHook(() => useCrewMatch(), { wrapper: CrewMatchProvider });

    expect(result.current.groups.find((group) => group.id === "z3-vip")?.roles[0]?.filled).toBe(0);
    act(() => result.current.place(["c1"]));
    rerender();

    expect(result.current.placed.map((entry) => entry.candidate.id)).toEqual(["c1"]);
    expect(result.current.groups.find((group) => group.id === "z3-vip")?.roles[0]?.filled).toBe(1);
    expect(result.current.groups.flatMap((group) => group.roles.flatMap((r) => r.candidates)).some((candidate) => candidate.id === "c1")).toBe(false);
  });
});