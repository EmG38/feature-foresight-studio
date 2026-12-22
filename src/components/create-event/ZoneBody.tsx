import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { RoleName } from "@/components/admin/ai/RoleName";
import { cn } from "@/lib/utils";
import {
  availableZoneRoles,
  setZoneRoleCount,
  type DraftZone,
  type RoleCapacity,
  type ZoneRoleNeed,
} from "@/lib/create-event/types";
import { DashedAdd, Field, RemoveButton, Select } from "./ui";

type ZoneFields = Pick<DraftZone, "name" | "zoneManager" | "roles">;

/**
 * The inside of a zone card, the same in the Zones tab, Edit event and Create event:
 * Zone Name, Supervisor Name, then one card per role with how many males and females.
 */
export function ZoneBody({
  zone,
  onChange,
  capacity,
  usedElsewhere,
}: {
  zone: ZoneFields;
  onChange: (patch: Partial<ZoneFields>) => void;
  /** The roles from Roles & Shifts and how many of each the event has. */
  capacity: RoleCapacity[];
  /** How many of a role the other zones already take. */
  usedElsewhere: (role: string) => { male: number; female: number };
}) {
  const options = capacity.map((c) => c.name);
  const free = availableZoneRoles(zone.roles, undefined, options);
  const setAt = (i: number, next: ZoneRoleNeed) =>
    onChange({ roles: zone.roles.map((r, j) => (j === i ? next : r)) });
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Zone Name" required>
          <Input
            value={zone.name}
            placeholder="e.g. Main Entrance"
            onChange={(e) => onChange({ name: e.target.value })}
          />
        </Field>
        <Field label="Supervisor Name (optional)">
          <Input
            value={zone.zoneManager}
            placeholder="Enter supervisor name"
            onChange={(e) => onChange({ zoneManager: e.target.value })}
          />
          <p className="mt-1 flex items-center gap-1 text-xs text-neutral-muted">
            <RoleName role="Supervisor" /> · one per zone
          </p>
        </Field>
      </div>
      <div>
        <p className="text-[13px] font-medium">
          Roles &amp; Headcount<span className="text-destructive"> *</span>
        </p>
        <p className="mt-1 text-[13px] text-neutral-muted">
          Add the roles this zone needs from Roles &amp; Shifts, then set how many males and
          females.
        </p>
        <div className="mt-3 flex flex-col gap-3">
          {zone.roles.map((r, i) => (
            <RoleCard
              key={i}
              index={i}
              need={r}
              options={availableZoneRoles(zone.roles, r.role, options)}
              cap={capacity.find((c) => c.name === r.role)}
              used={usedElsewhere(r.role)}
              onChange={(next) => setAt(i, next)}
              onRemove={() => onChange({ roles: zone.roles.filter((_, j) => j !== i) })}
              removeOff={zone.roles.length === 1 ? "A zone needs at least one role" : undefined}
            />
          ))}
          <DashedAdd
            off={
              free.length === 0
                ? options.length === 0
                  ? "Add roles in Roles & Shifts first"
                  : "Every role is already in this zone"
                : undefined
            }
            onClick={() => onChange({ roles: [...zone.roles, { role: "", male: 0, female: 0 }] })}
          >
            Add Another Role
          </DashedAdd>
        </div>
      </div>
    </div>
  );
}

function RoleCard({
  index,
  need,
  options,
  cap,
  used,
  onChange,
  onRemove,
  removeOff,
}: {
  index: number;
  need: ZoneRoleNeed;
  options: string[];
  cap: RoleCapacity | undefined;
  used: { male: number; female: number };
  onChange: (next: ZoneRoleNeed) => void;
  onRemove: () => void;
  removeOff: string | undefined;
}) {
  const [open, setOpen] = useState(true);
  const left = (g: "male" | "female") =>
    cap ? Math.max(cap[g] - used[g] - need[g], 0) : undefined;
  const label = need.role || "New role";
  return (
    <section className="rounded-card border border-border bg-card">
      <div className="flex items-center gap-3 rounded-t-card bg-muted/60 px-4 py-2.5">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-background text-xs font-medium text-primary">
          R{index + 1}
        </span>
        <p className="min-w-0 flex-1 truncate text-sm font-medium">{label}</p>
        <RemoveButton onClick={onRemove} off={removeOff}>
          Remove Role
        </RemoveButton>
        <button
          type="button"
          aria-label={open ? `Collapse ${label}` : `Expand ${label}`}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="rounded-lg p-1 text-neutral-muted hover:bg-background"
        >
          <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
        </button>
      </div>
      {open && (
        <div className="grid gap-4 border-t border-border p-4 sm:grid-cols-[2fr_1fr_1fr]">
          <Field label="Role" required>
            <Select
              label="Role"
              value={need.role}
              placeholder="Select a role from Roles & Shifts"
              options={options}
              onChange={(role) => onChange({ ...need, role })}
            />
          </Field>
          {(["male", "female"] as const).map((g) => {
            const l = left(g);
            return (
              <Field key={g} label={g === "male" ? "Num. Of Males" : "Num. Of Females"} required>
                <Input
                  aria-label={`${label} ${g === "male" ? "males" : "females"}`}
                  type="number"
                  min={0}
                  value={need[g] || ""}
                  placeholder="0"
                  onChange={(e) => onChange(setZoneRoleCount(need, g, Number(e.target.value)))}
                />
                <p
                  className={cn(
                    "mt-1 text-xs",
                    cap && cap[g] - used[g] - need[g] < 0
                      ? "text-destructive"
                      : "text-neutral-muted",
                  )}
                >
                  {l === undefined
                    ? "Pick a role first"
                    : cap && cap[g] - used[g] - need[g] < 0
                      ? `${need[g] - (cap[g] - used[g])} over Roles & Shifts`
                      : `${l} left`}
                </p>
              </Field>
            );
          })}
        </div>
      )}
    </section>
  );
}
