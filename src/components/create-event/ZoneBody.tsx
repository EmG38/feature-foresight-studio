import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { RoleName } from "@/components/admin/ai/RoleName";
import { PopupModal } from "@/components/ui/popup-modal";
import { cn } from "@/lib/utils";
import {
  needLabel,
  newZoneRole,
  pairTaken,
  setZoneRoleCount,
  zoneErrors,
  type Counts,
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

const NONE: Counts = { male: 0, female: 0 };
const people = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
export const ROLE_LOCKED = "Role can not be removed after assigning applicants to it";

/**
 * The inside of a zone card, the same in the Zones tab, Edit event and Create event:
 * Zone Name, Supervisor, then one card per role + shift with how many males and females.
 * Errors show under a field once it was touched, or everywhere once `showAll` is set.
 */
export function ZoneBody({
  zone,
  onChange,
  capacity,
  usedElsewhere,
  assigned = () => NONE,
  otherNames,
  supervisors,
  showAll = false,
}: {
  zone: ZoneFields;
  onChange: (patch: Partial<ZoneFields>) => void;
  /** The roles from Roles & Shifts, their shifts, and how many of each the event has. */
  capacity: RoleCapacity[];
  /** How many of a role + shift the other zones already take. */
  usedElsewhere: (role: string, shiftId: string) => Counts;
  /** How many applicants of a role + shift are already assigned to this zone. */
  assigned?: (role: string, shiftId: string) => Counts;
  /** The other zones' names: a name is used once per event. */
  otherNames: string[];
  /** Accepted crew with the Supervisor role. */
  supervisors: SupervisorChoice[];
  showAll?: boolean;
}) {
  const [touched, setTouched] = useState<Set<string>>(new Set());
  const [removing, setRemoving] = useState<number | null>(null);
  const touch = (key: string) => setTouched((t) => (t.has(key) ? t : new Set(t).add(key)));
  const seen = (key: string) => showAll || touched.has(key);
  const { errors } = zoneErrors(zone, { otherNames, capacity, usedElsewhere, assigned });
  const pairs = capacity.flatMap((c) => c.shifts.map((s) => [c.name, s.id] as const));
  const allUsed = pairs.length > 0 && pairs.every(([r, s]) => pairTaken(zone.roles, r, s));
  const setAt = (i: number, next: ZoneRoleNeed) =>
    onChange({ roles: zone.roles.map((r, j) => (j === i ? next : r)) });
  const supervisor = supervisors.find((s) => s.id === zone.supervisorId);
  const gone = removing === null ? undefined : zone.roles[removing];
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
          Add the roles this zone needs from Roles &amp; Shifts, pick the shift, then set how many
          males and females.
        </p>
        {errors.roles && (seen("roles") || showAll) && (
          <p role="alert" className="mt-2 text-xs text-destructive">
            {errors.roles}
          </p>
        )}
        <div className="mt-3 flex flex-col gap-3">
          {zone.roles.map((r, i) => {
            const cap = capacity.find((c) => c.name === r.role);
            const here = r.role && r.shiftId ? assigned(r.role, r.shiftId) : NONE;
            return (
              <RoleCard
                key={i}
                index={i}
                need={r}
                label={needLabel(r, capacity)}
                errors={errors.perRole[i] ?? {}}
                seen={(k) => seen(`r${i}.${k}`)}
                touch={(k) => touch(`r${i}.${k}`)}
                roleOptions={capacity.map((c) => ({
                  value: c.name,
                  label: c.name,
                  off:
                    c.name !== r.role &&
                    c.shifts.length > 0 &&
                    c.shifts.every((s) => pairTaken(zone.roles, c.name, s.id, i))
                      ? "Already in this zone"
                      : undefined,
                }))}
                shiftOptions={(cap?.shifts ?? []).map((s) => {
                  const used = usedElsewhere(r.role, s.id);
                  const mine = s.id === r.shiftId ? r.male + r.female : 0;
                  const left = (cap?.male ?? 0) + (cap?.female ?? 0) - used.male - used.female - mine;
                  return {
                    value: s.id,
                    label: [s.label, s.slot, `${Math.max(left, 0)} left`].filter(Boolean).join(" · "),
                    off: pairTaken(zone.roles, r.role, s.id, i) ? "Already in this zone" : undefined,
                  };
                })}
                cap={cap}
                used={r.role && r.shiftId ? usedElsewhere(r.role, r.shiftId) : NONE}
                assigned={here}
                onChange={(next) => setAt(i, next)}
                onRemove={() => setRemoving(i)}
              />
            );
          })}
          <DashedAdd
            off={
              capacity.length === 0
                ? "Add roles in Roles & Shifts first"
                : allUsed
                  ? "Every role and shift is already in this zone"
                  : undefined
            }
            onClick={() => onChange({ roles: [...zone.roles, newZoneRole()] })}
          >
            {zone.roles.length === 0 ? "Add Role" : "Add Another Role"}
          </DashedAdd>
        </div>
      </div>
      <PopupModal
        open={!!gone}
        onClose={() => setRemoving(null)}
        tone="danger"
        title="Remove Role"
        description={
          gone?.role
            ? `Remove ${needLabel(gone, capacity)} from this zone? Its ${people(gone.male, "male")} and ${people(gone.female, "female")} go back to unplaced.`
            : "Remove this role card from this zone?"
        }
        confirmLabel="Remove Role"
        onConfirm={() => {
          touch("roles");
          onChange({ roles: zone.roles.filter((_, j) => j !== removing) });
          setRemoving(null);
        }}
      />
    </div>
  );
}

type Option = { value: string; label: string; off?: string | undefined };

function RoleCard({
  index,
  need,
  label,
  errors,
  seen,
  touch,
  roleOptions,
  shiftOptions,
  cap,
  used,
  assigned,
  onChange,
  onRemove,
}: {
  index: number;
  need: ZoneRoleNeed;
  /** "Usher · Shift 1" once both are picked. */
  label: string;
  errors: RoleErrors;
  seen: (key: string) => boolean;
  touch: (key: string) => void;
  roleOptions: Option[];
  shiftOptions: Option[];
  cap: RoleCapacity | undefined;
  used: Counts;
  /** Applicants already assigned to this role + shift in this zone. */
  assigned: Counts;
  onChange: (next: ZoneRoleNeed) => void;
  onRemove: () => void;
}) {
  const [open, setOpen] = useState(true);
  const totalSeen = seen("male") && seen("female");
  const locked = assigned.male + assigned.female > 0;
  const picked = !!need.role && !!need.shiftId;
  return (
    <section className="rounded-card border border-border bg-card">
      <div className="flex items-center gap-3 rounded-t-card bg-muted/60 px-4 py-2.5">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-background text-xs font-medium text-primary">
          R{index + 1}
        </span>
        <p className="min-w-0 flex-1 truncate text-sm font-medium">{label}</p>
        <RemoveButton onClick={onRemove} off={locked ? ROLE_LOCKED : undefined}>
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
      {/* Hidden, not unmounted, so a collapsed card still keeps its errors for the scroll. */}
      <div className={cn("border-t border-border p-4", !open && "hidden")}>
        <div className="grid gap-4 sm:grid-cols-4">
          <Field label="Role" required error={seen("role") ? errors.role : undefined}>
            <Select
              label="Role"
              value={need.role}
              placeholder="Select a role"
              empty="Add roles in Roles & Shifts first"
              options={roleOptions}
              disabled={locked}
              invalid={seen("role") && !!errors.role}
              onBlur={() => touch("role")}
              onChange={(role) => role !== need.role && onChange({ ...need, role, shiftId: "" })}
            />
          </Field>
          <Field label="Shift" required error={need.role && seen("shift") ? errors.shift : undefined}>
            <Select
              label="Shift"
              value={need.shiftId}
              placeholder={need.role ? "Select a shift" : "Pick a role first"}
              empty="This role has no shifts yet"
              options={shiftOptions}
              disabled={!need.role || locked}
              invalid={!!need.role && seen("shift") && !!errors.shift}
              onBlur={() => touch("shift")}
              onChange={(shiftId) => onChange({ ...need, shiftId })}
            />
          </Field>
          {(["male", "female"] as const).map((g) => {
            const left = cap && picked ? cap[g] - used[g] - need[g] : undefined;
            const err = seen(g) || need[g] < assigned[g] ? errors[g] : undefined;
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
                  min={assigned[g]}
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
                    {left === undefined
                      ? need.role
                        ? "Pick a shift first"
                        : "Pick a role first"
                      : `${left} left${assigned[g] ? ` · ${assigned[g]} assigned` : ""}`}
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
