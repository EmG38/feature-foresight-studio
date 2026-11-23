import { useState } from "react";
import { cn } from "@/lib/utils";
import { canPlaceInto, type Candidate, type RoleGroup, type ZoneGroup } from "@/lib/crew-match/data";

export type PlaceOption = { role: RoleGroup; zone: ZoneGroup };

/** Roles with room in every zone of the event: target zone (for suggestions) first, then own zone, then the rest. */
export function placeOptions(all: ZoneGroup[], zone: ZoneGroup, targetZone?: ZoneGroup): PlaceOption[] {
  const first = targetZone && targetZone.id !== zone.id ? [targetZone, zone] : [zone];
  const zones = [...first, ...all.filter((z) => !first.some((f) => f.id === z.id))];
  return zones.flatMap((z) => z.roles.filter(canPlaceInto).map((role) => ({ role, zone: z })));
}

export const optionLabel = (o: PlaceOption, own: ZoneGroup) => (o.zone.id === own.id ? o.role.role : `${o.role.role} · ${o.zone.zone}`);

function RoleSelect({ options, own, home, value, onChange, label }: { options: PlaceOption[]; own: ZoneGroup; home: RoleGroup; value: string; onChange: (v: string) => void; label: string }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn("h-8 rounded-lg border bg-background px-2 text-sm outline-none focus:border-primary", value !== home.id ? "border-warning text-warning" : "border-border text-foreground")}
    >
      {options.map((o) => <option key={o.role.id} value={o.role.id}>{optionLabel(o, own)}{o.role.role === home.role ? " (applied role)" : ""}</option>)}
    </select>
  );
}

/** The single reviewed Place step: choose the role (and zone), then confirm. Shared by Queue rows, Review-each, Unassigned, and search. */
export function PlacePanel({ all, c, zone, targetZone, home, initialTarget, onConfirm, onCancel }: { all: ZoneGroup[]; c: Candidate; zone: ZoneGroup; targetZone?: ZoneGroup | undefined; home: RoleGroup; initialTarget?: string | undefined; onConfirm: (roleId: string) => void; onCancel: () => void }) {
  const opts = placeOptions(all, zone, targetZone);
  const [target, setTarget] = useState(initialTarget && opts.some((o) => o.role.id === initialTarget) ? initialTarget : opts[0]?.role.id ?? home.id);
  const t = opts.find((o) => o.role.id === target);
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2.5 text-sm">
      <span>Accept {c.name.split(" ")[0]} as</span>
      <RoleSelect options={opts} own={zone} home={home} value={target} onChange={setTarget} label={`Role for ${c.name}`} />
      <div className="ml-auto flex items-center gap-2">
        <button type="button" onClick={() => onConfirm(target)} className="rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
          {`Accept as ${t ? optionLabel(t, zone) : home.role}`}
        </button>
        <button type="button" onClick={onCancel} className="px-2 text-sm text-neutral-muted hover:text-foreground">Cancel</button>
      </div>
    </div>
  );
}
