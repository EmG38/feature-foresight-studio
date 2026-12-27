import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ChevronDown, MapPin, Plus } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { EventHeader } from "@/components/event/EventHeader";
import { ZoneBody } from "@/components/create-event/ZoneBody";
import { RemoveZone } from "@/components/create-event/RemoveZone";
import { ZoneApplicants } from "@/components/zones/ZoneApplicants";
import { Button } from "@/components/ui/button";
import { ActionButton } from "@/components/ui/why-off";
import { dsToast } from "@/components/ui/ds-toast";
import { PopupModal } from "@/components/ui/popup-modal";
import { scrollToFirstError } from "@/lib/create-event/scroll";
import { supervisorChoices } from "@/lib/create-event/from-crew";
import { useZonePlan, type PlanZone } from "@/lib/zone-plan/context";
import { assignedIn, zoneCrew } from "@/lib/zone-plan/crew";
import {
  capacityOf,
  emptyZoneRoles,
  usedOutside,
  zoneHeadcount,
  zoneErrors,
} from "@/lib/create-event/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/zones")({
  head: () => ({
    meta: [
      { title: "Zones · Proline" },
      {
        name: "description",
        content: "Add and edit the event's zones and the roles each zone needs.",
      },
      { property: "og:title", content: "Zones · Proline" },
      {
        property: "og:description",
        content: "Add and edit the event's zones and the roles each zone needs.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  // list: the zone whose applicant list is open. add: open the new-zone form (from "Create New
  // Zone" in a pop-up with no zone to pick).
  validateSearch: (search: Record<string, unknown>): { list?: string; add?: "zone" } => ({
    ...(typeof search["list"] === "string" ? { list: search["list"] } : {}),
    ...(search["add"] === "zone" ? { add: "zone" as const } : {}),
  }),
  component: ZonesPage,
});

type Zone = PlanZone;
type Editing = { mode: "edit" | "add"; draft: Zone } | null;

const same = (a: Zone, b: Zone) => JSON.stringify(a) === JSON.stringify(b);
/** A just-opened new zone: nothing typed yet. */
const blank = (z: Zone): Zone => ({
  ...z,
  name: "",
  zoneManager: "",
  supervisorId: undefined,
  roles: emptyZoneRoles(),
});

/** The Zones tab, as in Figma: one card per zone; open one to edit it, or add a new one. */
function ZonesPage() {
  const { zones, setZones, roles, crew, supervisors: pool } = useZonePlan();
  const { list, add: addFromLink } = Route.useSearch();
  const navigate = Route.useNavigate();
  const listed = zones.find((z) => z.id === list);
  const [editing, setEditing] = useState<Editing>(null);
  const [showAll, setShowAll] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const capacity = capacityOf(roles);
  const isLocked = (z: Zone) => !!z.supervisorId || zoneCrew(crew, z.id).length > 0;
  const original =
    editing?.mode === "edit" ? zones.find((z) => z.id === editing.draft.id) : undefined;
  const dirty = editing ? (original ? !same(original, editing.draft) : true) : false;
  const busy =
    editing && dirty
      ? `Save or cancel ${editing.mode === "add" ? "the new zone" : editing.draft.name || "this zone"} first`
      : undefined;
  const all = editing?.mode === "add" ? [editing.draft, ...zones] : zones;
  const usedElsewhere = (id: string) =>
    usedOutside(
      all.map((z) => (editing && z.id === editing.draft.id ? editing.draft : z)),
      id,
    );

  const open = (z: Zone) => {
    if (editing?.draft.id === z.id) return setEditing(null);
    if (busy) return dsToast("info", busy);
    setEditing({ mode: "edit", draft: z });
  };
  const add = () => {
    const n = zones.length + 1;
    setEditing({
      mode: "add",
      draft: {
        id: `z${n}-${Date.now()}`,
        badge: `Z${n}`,
        type: "New zone",
        name: "",
        zoneManager: "",
        managerEmail: "",
        managerPhone: "",
        roles: emptyZoneRoles(),
      },
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  // Came from "Create New Zone": open the form once, then drop it from the address.
  useEffect(() => {
    if (addFromLink !== "zone") return;
    add();
    void navigate({ search: {}, replace: true });
    // Only when the link asks for it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addFromLink]);
  const save = () => {
    if (!editing) return;
    const z = editing.draft;
    if (editing.mode === "add") {
      setZones((list) => [...list, z]);
      dsToast("success", `${z.name} added`, { description: `${zoneHeadcount(z)} staff needed` });
    } else {
      setZones((list) => list.map((x) => (x.id === z.id ? z : x)));
      dsToast("success", `${z.name} saved`);
    }
    close();
  };
  const others = editing ? zones.filter((z) => z.id !== editing.draft.id) : zones;
  const problem = editing
    ? zoneErrors(editing.draft, {
        otherNames: others.map((z) => z.name),
        capacity,
        usedElsewhere: usedElsewhere(editing.draft.id),
        assigned: assignedIn(crew, editing.draft.id),
      }).first
    : undefined;
  const close = () => {
    setEditing(null);
    setShowAll(false);
    setDiscarding(false);
  };

  return (
    <AdminShell active="events">
      <EventHeader active="Zones" zone={listed?.name} />
      {listed ? (
        <section className="px-8 pb-8 pt-6">
          <ZoneApplicants zone={listed} />
        </section>
      ) : (
        <section className="px-8 pt-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-[22px] font-semibold leading-8">Event Zones</h2>
            <ActionButton variant="neutral" size="ds-md" off={busy} onClick={add}>
              <Plus /> Add Zone
            </ActionButton>
          </div>
          <div className="mt-5 flex flex-col gap-3">
            {all.map((zone) => {
              const isOpen = editing?.draft.id === zone.id;
              const shown = isOpen ? editing.draft : zone;
              const isNew = isOpen && editing.mode === "add";
              return (
                <section
                  key={zone.id}
                  className="overflow-hidden rounded-card border border-border bg-card shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
                >
                  <div
                    className={cn(
                      "flex items-center gap-3 bg-muted/60 px-5 py-3",
                      isOpen && "border-b border-border",
                    )}
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => !isNew && open(zone)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-background text-xs font-medium text-primary">
                        {shown.badge}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">
                          {isNew ? `Zone ${zones.length + 1}` : shown.name || "Untitled zone"}
                        </span>
                        <span className="block truncate text-xs text-neutral-muted">
                          {shown.type}
                        </span>
                      </span>
                    </button>
                    {!isOpen && (
                      <span className="rounded-lg bg-muted px-2.5 py-1 text-xs text-neutral-muted">
                        Total Staff: {String(zoneHeadcount(zone)).padStart(2, "0")}
                      </span>
                    )}
                    {!isNew && (
                      <Button
                        variant="neutral"
                        size="ds-xs"
                        type="button"
                        onClick={() =>
                          busy ? dsToast("info", busy) : navigate({ search: { list: zone.id } })
                        }
                      >
                        View Applicants List
                      </Button>
                    )}
                    {isOpen && !isNew && (
                      <RemoveZone
                        locked={isLocked(zone)}
                        last={zones.length === 1}
                        onRemove={() => {
                          setZones((x) => x.filter((z) => z.id !== zone.id));
                          close();
                          dsToast("success", `${zone.name} removed`);
                        }}
                      />
                    )}
                    {!isNew && (
                      <button
                        type="button"
                        aria-label={isOpen ? `Close ${zone.name}` : `Edit ${zone.name}`}
                        onClick={() => open(zone)}
                        className="rounded-lg p-1 text-neutral-muted hover:bg-background"
                      >
                        <ChevronDown
                          className={cn("h-4 w-4 transition-transform", isOpen && "rotate-180")}
                        />
                      </button>
                    )}
                  </div>
                  {isOpen && (
                    <div className="px-5 py-6">
                      <ZoneBody
                        zone={editing.draft}
                        capacity={capacity}
                        usedElsewhere={usedElsewhere(zone.id)}
                        assigned={assignedIn(crew, zone.id)}
                        otherNames={others.map((z) => z.name)}
                        supervisors={supervisorChoices(pool, [...others, editing.draft], zone.id)}
                        showAll={showAll}
                        onChange={(patch) =>
                          setEditing((e) => (e ? { ...e, draft: { ...e.draft, ...patch } } : e))
                        }
                      />
                    </div>
                  )}
                </section>
              );
            })}
          </div>
          <section className="mt-6 max-w-xl overflow-hidden rounded-card border border-border bg-card">
            <h3 className="px-5 py-3.5 text-sm font-semibold">Zone Map</h3>
            <div className="relative h-64 border-t border-border bg-[linear-gradient(#eef0f4_1px,transparent_1px),linear-gradient(90deg,#eef0f4_1px,transparent_1px)] bg-[size:28px_28px]">
              <span className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-pill bg-destructive text-white shadow">
                <MapPin className="h-4 w-4" />
              </span>
            </div>
          </section>
          {editing ? (
            <div className="sticky bottom-0 z-10 -mx-8 mt-8 flex items-center justify-between gap-4 border-t border-border bg-background px-8 py-3">
              <div>
                <p className="text-sm font-medium">
                  {editing.mode === "add"
                    ? `Adding Zone ${zones.length + 1}`
                    : `Editing ${original?.name ?? editing.draft.name}`}
                </p>
                {(editing.mode === "add" || dirty) && (
                  <span className="mt-1 inline-block rounded-pill bg-warning-0 px-3 py-0.5 text-xs font-medium text-warning-500">
                    {editing.mode === "add" ? "New zone" : "Unsaved changes"}
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <Button
                  variant="neutral"
                  size="ds-md"
                  className="px-5"
                  type="button"
                  onClick={() =>
                    (dirty && editing.mode === "edit") ||
                    (editing.mode === "add" && !same(editing.draft, blank(editing.draft)))
                      ? setDiscarding(true)
                      : close()
                  }
                >
                  Cancel
                </Button>
                <div
                  onClick={
                    problem
                      ? () => {
                          setShowAll(true);
                          scrollToFirstError();
                        }
                      : undefined
                  }
                >
                  <ActionButton
                    variant="brand"
                    size="ds-md"
                    className="px-5"
                    off={problem ?? (dirty ? undefined : "No changes yet")}
                    onClick={save}
                  >
                    {editing.mode === "add" ? "Add Zone" : "Save Changes"}
                  </ActionButton>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-8" />
          )}
        </section>
      )}
      <PopupModal
        open={discarding}
        onClose={() => setDiscarding(false)}
        tone="danger"
        title="Discard changes?"
        description={
          editing?.mode === "add"
            ? "The new zone won't be added."
            : "Your changes to this zone will be lost."
        }
        cancelLabel="Keep editing"
        confirmLabel="Discard"
        onConfirm={close}
      />
    </AdminShell>
  );
}
