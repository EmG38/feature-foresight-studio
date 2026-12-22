import { useMemo, useState, type ReactNode, type SetStateAction } from "react";
import { useCrewMatch } from "@/lib/crew-match/context";
import { ZONES } from "@/lib/crew-match/zones";
import { supervisorPool } from "@/lib/create-event/from-crew";
import type { DraftRole } from "@/lib/create-event/types";
import { ZonePlanContext, type PlanZone } from "./context";
import { crewOf, seedPlan } from "./crew";

/**
 * Holds the zones of the running event. A new prototype scenario starts it over, without
 * remounting the page (that would close the AI view and go back to the Pending tab).
 */
export function ZonePlanProvider({ children }: { children: ReactNode }) {
  const { scenario, groups, placed, joined, assignZone, unassignZone, syncZones } = useCrewMatch();
  const start = () => {
    const seed = seedPlan(groups, placed);
    const zones = seed.zones.map((z, i): PlanZone => {
      const meta = ZONES.find((m) => m.id === z.id);
      return {
        ...z,
        name: groups[i]?.zone ?? z.name,
        badge: meta?.badge ?? `Z${i + 1}`,
        type: meta?.type ?? z.name,
      };
    });
    return { scenario, seed, roles: seed.roles, zones };
  };
  const [state, setState] = useState(start);
  // The scenario changed: start the plan over from its data (React's reset-on-change pattern).
  if (state.scenario !== scenario) setState(start());
  const { seed, roles, zones } = state;
  const setRoles = (next: SetStateAction<DraftRole[]>) =>
    setState((s) => ({ ...s, roles: typeof next === "function" ? next(s.roles) : next }));
  const setZoneState = (list: PlanZone[]) => setState((s) => ({ ...s, zones: list }));
  /** Saving zones here also saves them in the crew store, so Joined and the AI see the same zones. */
  const setZones = (next: SetStateAction<PlanZone[]>) => {
    const list = typeof next === "function" ? next(zones) : next;
    setZoneState(list);
    syncZones(
      list.map((z) => ({
        id: z.id,
        name: z.name,
        area: z.type,
        roles: z.roles.map((r) => ({ role: r.role, count: r.male + r.female })),
        supervisorId: z.supervisorId,
      })),
    );
  };

  const crew = useMemo(() => {
    const idOfZone = new Map(groups.map((g) => [g.zone, g.id]));
    return crewOf(placed, joined, roles, zones, seed.profiles, (_id, storeZone) => {
      const zoneId = storeZone ? idOfZone.get(storeZone) : undefined;
      return zones.some((z) => z.id === zoneId) ? zoneId : undefined;
    });
  }, [groups, placed, joined, roles, zones, seed.profiles]);
  const supervisors = useMemo(() => supervisorPool(joined, placed), [joined, placed]);

  return (
    <ZonePlanContext.Provider
      value={{
        roles,
        setRoles,
        zones,
        setZones,
        crew,
        supervisors,
        // The zone list shows its own Figma toasts.
        assign: (ids, zoneId) => assignZone(ids, zoneId, { quiet: true }),
        unassign: (ids) => unassignZone(ids, { quiet: true }),
      }}
    >
      {children}
    </ZonePlanContext.Provider>
  );
}
