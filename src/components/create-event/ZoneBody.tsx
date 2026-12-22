import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { RoleName } from "@/components/admin/ai/RoleName";
import { cn } from "@/lib/utils";
import {
  setZoneRoleCount,
  zoneErrors,
  type DraftZone,
  type RoleCapacity,
  type RoleErrors,
  type ZoneRoleNeed,
} from "@/lib/create-event/types";
import { DashedAdd, Field, RemoveButton, Select, TextInput } from "./ui";

type ZoneFields = Pick<DraftZone, "name" | "zoneManager" | "supervisorId" | "roles">;

/** An accepted crew member with the Supervisor role, and the zone they already lead, if any. */
export interface SupervisorChoice {
  id: string;
  name: string;
  staffId: string;
  takenBy?: string | undefined;
}

/**
 * The inside of a zone card, the same in the Zones tab, Edit event and Create event:
 * Zone Name, Supervisor, then one card per role with how many males and females.
 * Errors show under a field once it was touched, or everywhere once `showAll` is set.
 */
export function ZoneBody({
  zone,
  onChange,
  capacity,
  usedElsewhere,
  otherNames,
  supervisors,
  showAll = false,
}: {
  zone: ZoneFields;
  onChange: (patch: Partial<ZoneFields>) => void;
  /** The roles from Roles & Shifts and how many of each the event has. */
  capacity: RoleCapacity[];
  /** How many of a role the other zones already take. */
  usedElsewhere: (role: string) => { male: number; female: number };
  /** The other zones' names: a name is used once per event. */
  otherNames: string[];
  /** Accepted crew with the Supervisor role. */
  supervisors: SupervisorChoice[];
  showAll?: boolean;
}) {
  const [touched, setTouched] = useState<Set<string>>(new Set());
  const touch = (key: string) => setTouched((t) => (t.has(key) ? t : new Set(t).add(key)));
  const seen = (key: string) => showAll || touched.has(key);
  const { errors } = zoneErrors(zone, { otherNames, capacity, usedElsewhere });
  const names = capacity.map((c) => c.name);
  const allUsed = names.length > 0 && names.every((n) => zone.roles.some((r) => r.role === n));
  const setAt = (i: number, next: ZoneRoleNeed) =>
    onChange({ roles: zone.roles.map((r, j) => (j === i ? next : r)) });
  const supervisor = supervisors.find((s) => s.id === zone.supervisorId);
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Zone Name" required error={seen("name") ? errors.name : undefined}>
          <TextInput
            value={zone.name}
            placeholder="e.g. Main Entrance"
            invalid={seen("name") && !!errors.name}
            onBlur={() => touch("name")}
            onChange={(e) => onChange({ name: e.target.value })}
          />
        </Field>
        <div>
          <p className="flex items-center gap-1 text-[13px] text-foreground">
            <RoleName role="Supervisor" /> <span className="text-neutral-muted">(optional)</span>
          </p>
          <div className="mt-1.5">
            <Select
              label="Supervisor"
              value={zone.supervisorId ?? ""}
              placeholder="Select an accepted supervisor"
              empty="No accepted supervisors yet"
              options={
                supervisors.length === 0
                  ? []
                  : [
                      { value: "", label: "None" },
                      ...supervisors.map((s) => ({
                        value: s.id,
                        label: `${s.name} · ${s.staffId}`,
                        off: s.takenBy ? `Supervisor of ${s.takenBy}` : undefined,
                      })),
                    ]
              }
              onChange={(id) =>
                onChange({
                  supervisorId: id || undefined,
                  zoneManager: supervisors.find((s) => s.id === id)?.name ?? "",
                })
              }
            />
          </div>
          <p className="mt-1 text-xs text-neutral-muted">
            {supervisor ? "Takes this zone's one Supervisor place." : "One supervisor per zone."}
          </p>
        </div>
      </div>
      <div>
        <p className="text-[13px] font-medium">
          Roles &amp; Headcount<span className="text-destructive"> *</span>
        </p>
        <p className="mt-1 text-[13px] text-neutral-muted">
          Add the roles this zone needs from Roles &amp; Shifts, then set how many males and
          females.
        </p>
        {errors.roles && (seen("roles") || showAll) && (
          <p role="alert" className="mt-2 text-xs text-destructive">
            {errors.roles}
          </p>
        )}
        <div className="mt-3 flex flex-col gap-3">
          {zone.roles.map((r, i) => (
            <RoleCard
              key={i}
              index={i}
              need={r}
              errors={errors.perRole[i] ?? {}}
              seen={(k) => seen(`r${i}.${k}`)}
              touch={(k) => touch(`r${i}.${k}`)}
              options={names.map((n) => ({
                value: n,
                label: n,
                off:
                  n !== r.role && zone.roles.some((x) => x.role === n)
                    ? "Already in this zone"
                    : undefined,
              }))}
              cap={capacity.find((c) => c.name === r.role)}
              used={usedElsewhere(r.role)}
              onChange={(next) => setAt(i, next)}
              onRemove={() => {
                touch("roles");
                onChange({ roles: zone.roles.filter((_, j) => j !== i) });
              }}
            />
          ))}
          <DashedAdd
            off={
              names.length === 0
                ? "Add roles in Roles & Shifts first"
                : allUsed
                  ? "Every role is already in this zone"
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
  errors,
  seen,
  touch,
  options,
  cap,
  used,
  onChange,
  onRemove,
}: {
  index: number;
  need: ZoneRoleNeed;
  errors: RoleErrors;
  seen: (key: string) => boolean;
  touch: (key: string) => void;
  options: { value: string; label: string; off?: string | undefined }[];
  cap: RoleCapacity | undefined;
  used: { male: number; female: number };
  onChange: (next: ZoneRoleNeed) => void;
  onRemove: () => void;
}) {
  const [open, setOpen] = useState(true);
  const label = need.role || "New role";
  const totalSeen = seen("male") && seen("female");
  return (
    <section className="rounded-card border border-border bg-card">
      <div className="flex items-center gap-3 rounded-t-card bg-muted/60 px-4 py-2.5">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-background text-xs font-medium text-primary">
          R{index + 1}
        </span>
        <p className="min-w-0 flex-1 truncate text-sm font-medium">{label}</p>
        <RemoveButton onClick={onRemove}>Remove Role</RemoveButton>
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
      {/* Hidden, not unmounted, so a collapsed card still keeps its errors for the scroll. */}
      <div className={cn("border-t border-border p-4", !open && "hidden")}>
        <div className="grid gap-4 sm:grid-cols-[2fr_1fr_1fr]">
          <Field label="Role" required error={seen("role") ? errors.role : undefined}>
            <Select
              label="Role"
              value={need.role}
              placeholder="Select a role from Roles & Shifts"
              empty="Add roles in Roles & Shifts first"
              options={options}
              invalid={seen("role") && !!errors.role}
              onBlur={() => touch("role")}
              onChange={(role) => onChange({ ...need, role })}
            />
          </Field>
          {(["male", "female"] as const).map((g) => {
            const left = cap ? cap[g] - used[g] - need[g] : undefined;
            const err = seen(g) ? errors[g] : undefined;
            return (
              <Field
                key={g}
                label={g === "male" ? "Num. Of Males" : "Num. Of Females"}
                required
                error={err}
              >
                <TextInput
                  aria-label={`${label} ${g === "male" ? "males" : "females"}`}
                  type="number"
                  min={0}
                  step={1}
                  value={need[g] || ""}
                  placeholder="0"
                  invalid={!!err || (totalSeen && !!errors.total)}
                  onBlur={() => touch(g)}
                  onChange={(e) => onChange(setZoneRoleCount(need, g, Number(e.target.value)))}
                />
                {!err && (
                  <p
                    className={cn(
                      "mt-1 text-xs",
                      left !== undefined && left < 0 ? "text-destructive" : "text-neutral-muted",
                    )}
                  >
                    {left === undefined ? "Pick a role first" : `${left} left`}
                  </p>
                )}
              </Field>
            );
          })}
        </div>
        {totalSeen && errors.total && (
          <p role="alert" className="mt-2 text-xs text-destructive">
            {errors.total}
          </p>
        )}
      </div>
    </section>
  );
}
