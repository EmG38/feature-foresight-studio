import { useMemo, useState, type ReactNode } from "react";
import { useCrewMatch } from "@/lib/crew-match/context";
import { ZONES } from "@/lib/crew-match/zones";
import { supervisorPool } from "@/lib/create-event/from-crew";
import type { DraftRole } from "@/lib/create-event/types";
import { ZonePlanContext, type PlanZone } from "./context";
import { crewOf, seedPlan } from "./crew";

/** Holds the zones of the running event. A new prototype scenario starts it over. */
export function ZonePlanProvider({ children }: { children: ReactNode }) {
  const { scenario } = useCrewMatch();
  return <Plan key={scenario}>{children}</Plan>;
}

function Plan({ children }: { children: ReactNode }) {
  const { groups, placed, joined } = useCrewMatch();
  const [seed] = useState(() => seedPlan(groups, placed));
  const [roles, setRoles] = useState<DraftRole[]>(seed.roles);
  const [zones, setZones] = useState<PlanZone[]>(() =>
    seed.zones.map((z, i) => {
      const meta = ZONES.find((m) => m.id === z.id);
      return { ...z, name: groups[i]?.zone ?? z.name, badge: meta?.badge ?? `Z${i + 1}`, type: meta?.type ?? z.name };
    }),
  );
  /** Assignments made in the Zones tab: a zone id, or null for "taken out of their zone". */
  const [moves, setMoves] = useState<Record<string, string | null>>({});

  const crew = useMemo(() => {
    const idOfZone = new Map(groups.map((g) => [g.zone, g.id]));
    return crewOf(placed, joined, roles, zones, seed.profiles, (id, storeZone) => {
      const moved = moves[id];
      const zoneId = moved !== undefined ? (moved ?? undefined) : storeZone ? idOfZone.get(storeZone) : undefined;
      return zones.some((z) => z.id === zoneId) ? zoneId : undefined;
    });
  }, [groups, placed, joined, roles, zones, moves, seed.profiles]);
  const supervisors = useMemo(() => supervisorPool(joined, placed), [joined, placed]);

  const set = (ids: string[], zoneId: string | null) =>
    setMoves((m) => ({ ...m, ...Object.fromEntries(ids.map((id) => [id, zoneId])) }));

  return (
    <ZonePlanContext.Provider
      value={{
        roles,
        setRoles,
        zones,
        setZones,
        crew,
        supervisors,
        assign: (ids, zoneId) => set(ids, zoneId),
        unassign: (ids) => set(ids, null),
      }}
    >
      {children}
    </ZonePlanContext.Provider>
  );
}
