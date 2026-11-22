import { useState } from "react";
import { ChevronDown, ImageUp, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { availableZoneRoles, changeZoneRole, emptyZoneRoles, setZoneRoleCount, zoneRoleCap, type DraftZone, type LogisticalRequirement, type ZoneRoleName, type ZoneRoleNeed } from "@/lib/create-event/types";
import { Field, RemoveButton, StepFooter, StepHeading } from "./ui";

let seq = 100;
const newZone = (n: number): DraftZone => ({ id: `zone-${seq++}`, name: `Zone ${String(n).padStart(2, "0")}`, zoneManager: "", managerEmail: "", managerPhone: "", roles: emptyZoneRoles() });
const newRequirement = (): LogisticalRequirement => ({ id: `req-${seq++}`, name: "", quantity: "", explanation: "" });

export function ZonesStep({
  zones, requirements, onZonesChange, onRequirementsChange, onBack, onNext,
}: {
  zones: DraftZone[]; requirements: LogisticalRequirement[];
  onZonesChange: (zones: DraftZone[]) => void; onRequirementsChange: (reqs: LogisticalRequirement[]) => void;
  onBack: () => void; onNext: () => void;
}) {
  const updateZone = (id: string, patch: Partial<DraftZone>) => onZonesChange(zones.map((z) => (z.id === id ? { ...z, ...patch } : z)));
  const updateReq = (id: string, patch: Partial<LogisticalRequirement>) => onRequirementsChange(requirements.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const addZone = () => onZonesChange([...zones, newZone(zones.length + 1)]);
  const addReq = () => onRequirementsChange([...requirements, newRequirement()]);

  return (
    <div>
      <StepHeading title="Zones & Logistical Requirements" subtitle="Finalize the operational locations and material needs for your event." />

      <div className="flex items-center justify-between">
        <h3 className="text-xs font-medium">Zone Management</h3>
        <button type="button" onClick={addZone} className="text-xs text-primary hover:underline">+ Add New Zone</button>
      </div>
      <div className="mt-3 flex flex-col gap-3">
        {zones.map((zone, i) => (
          <ZoneCard key={zone.id} zone={zone} index={i} defaultOpen={i === 0}
            onUpdate={(patch) => updateZone(zone.id, patch)}
            onRemove={() => onZonesChange(zones.filter((z) => z.id !== zone.id))}
          />
        ))}
        <button type="button" onClick={addZone} className="w-full rounded-card border border-border bg-card py-4 text-xs text-primary hover:border-primary-soft">
          + Add Another Zone
        </button>
      </div>

      <h3 className="mt-8 text-xs font-medium">Zone Map</h3>
      <label className="mt-3 flex h-40 w-full max-w-md cursor-pointer flex-col items-center justify-center gap-2 rounded-card border border-border bg-card text-center transition-colors hover:border-primary">
        <span className="flex h-8 w-8 items-center justify-center rounded-pill bg-muted text-neutral-muted"><ImageUp className="h-4 w-4" /></span>
        <p className="text-xs">Click to upload or drag and drop Zone layout map image</p>
        <p className="text-xs">PNG, JPG or PDF</p>
        <input type="file" accept=".png,.jpg,.jpeg,.pdf" className="hidden" />
      </label>

      <div className="mt-8 flex items-center justify-between">
        <h3 className="text-xs font-medium">Logistical Requirements</h3>
        <button type="button" onClick={addReq} className="text-xs text-primary hover:underline">+ Add Item</button>
      </div>
      <div className="mt-3 overflow-x-auto rounded-card border border-border bg-card">
        <table className="w-full min-w-[560px] border-collapse text-sm">
          <thead>
            <tr className="bg-muted">
              <th className="px-4 py-3 text-left text-xs font-medium">Requirement Name <span className="text-destructive">*</span></th>
              <th className="px-4 py-3 text-left text-xs font-medium">Quantity <span className="text-destructive">*</span></th>
              <th className="px-4 py-3 text-left text-xs font-medium">Explanation / Notes</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {requirements.map((r) => (
              <tr key={r.id} className="border-t border-border">
                <td className="px-4 py-3"><Input value={r.name} placeholder="Item name" onChange={(e) => updateReq(r.id, { name: e.target.value })} className="h-8 text-xs" /></td>
                <td className="px-4 py-3"><Input value={r.quantity} placeholder="0" onChange={(e) => updateReq(r.id, { quantity: e.target.value })} className="h-8 w-20 text-xs" /></td>
                <td className="px-4 py-3"><Input value={r.explanation} placeholder="Notes" onChange={(e) => updateReq(r.id, { explanation: e.target.value })} className="h-8 text-xs" /></td>
                <td className="px-4 py-3 text-right">
                  <button type="button" aria-label="Remove requirement" onClick={() => onRequirementsChange(requirements.filter((x) => x.id !== r.id))} className="text-neutral-subtle hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
                </td>
              </tr>
            ))}
            <tr className="border-t border-border">
              <td colSpan={4} className="py-3 text-center">
                <button type="button" onClick={addReq} className="text-xs text-primary hover:underline">+ Add New Requirements</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <StepFooter onBack={onBack} nextLabel="Next Step: Publish & Pay" onNext={onNext} />
    </div>
  );
}

function ZoneCard({ zone, index, defaultOpen, onUpdate, onRemove }: { zone: DraftZone; index: number; defaultOpen: boolean; onUpdate: (patch: Partial<DraftZone>) => void; onRemove: () => void }) {
  const [open, setOpen] = useState(defaultOpen);
  const label = `Zone ${String(index + 1).padStart(2, "0")}`;
  return (
    <div className="rounded-card border border-border bg-card">
      <div className="flex items-center gap-3 px-5 py-3">
        <span className="h-1.5 w-1.5 shrink-0 rounded-pill bg-primary" />
        <p className="flex-1 text-xs font-medium">{label}</p>
        <RemoveButton onClick={onRemove}>Remove Zone</RemoveButton>
        <button type="button" aria-label={open ? `Collapse ${label}` : `Expand ${label}`} aria-expanded={open} onClick={() => setOpen(!open)} className="rounded-lg p-1 text-neutral-muted hover:bg-muted">
          <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
        </button>
      </div>
      {open && (
        <div className="grid gap-4 border-t border-border px-5 py-5 sm:grid-cols-2">
          <Field label="Zone Name" required><Input value={zone.name} placeholder="e.g. Main Entrance" onChange={(e) => onUpdate({ name: e.target.value })} /></Field>
          <Field label="Supervisor Name (optional)"><Input value={zone.zoneManager} placeholder="Enter supervisor name" onChange={(e) => onUpdate({ zoneManager: e.target.value })} /></Field>
          <ZoneRoles roles={zone.roles ?? emptyZoneRoles()} onChange={(roles) => onUpdate({ roles })} />
        </div>
      )}
    </div>
  );
}

function ZoneRoles({ roles, onChange }: { roles: ZoneRoleNeed[]; onChange: (roles: ZoneRoleNeed[]) => void }) {
  const setAt = (i: number, next: ZoneRoleNeed) => onChange(roles.map((r, j) => (j === i ? next : r)));
  const total = roles.reduce((n, r) => n + r.male + r.female, 0);
  const free = availableZoneRoles(roles);
  const addRow = () => { const role = free[0]; if (role) onChange([...roles, { role, male: 0, female: 0 }]); };
  return (
    <div className="sm:col-span-2">
      <div className="flex items-center justify-between">
        <p className="text-xs">Roles Needed in this Zone</p>
        <span className="text-[11px] text-neutral-muted">Total staff: <span className="font-medium text-foreground">{total}</span></span>
      </div>
      <div className="mt-2 overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[480px] text-xs">
          <thead>
            <tr className="bg-muted">
              <th className="px-3 py-2 text-left font-medium">Role</th>
              <th className="px-3 py-2 text-left font-medium">Male</th>
              <th className="px-3 py-2 text-left font-medium">Female</th>
              <th className="px-3 py-2 text-left font-medium">Total</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {roles.map((r, i) => {
              const cap = zoneRoleCap(r.role);
              return (
                <tr key={`${r.role}-${i}`} className="border-t border-border">
                  <td className="px-3 py-2">
                    <div className="relative w-40">
                      <select
                        aria-label="Role" value={r.role}
                        onChange={(e) => setAt(i, changeZoneRole(r, e.target.value as ZoneRoleName))}
                        className="h-8 w-full appearance-none rounded-lg border border-input bg-background px-2.5 pr-7 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {availableZoneRoles(roles, r.role).map((o) => <option key={o} value={o}>{o}</option>)}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-subtle" />
                    </div>
                    {cap !== undefined && <p className="mt-1 text-[10px] text-neutral-muted">Only {cap} per zone</p>}
                  </td>
                  <td className="px-3 py-2"><Input aria-label={`${r.role} male`} type="number" min={0} max={cap} value={r.male || ""} placeholder="0" onChange={(e) => setAt(i, setZoneRoleCount(r, "male", Number(e.target.value)))} className="h-8 w-20 text-xs" /></td>
                  <td className="px-3 py-2"><Input aria-label={`${r.role} female`} type="number" min={0} max={cap} value={r.female || ""} placeholder="0" onChange={(e) => setAt(i, setZoneRoleCount(r, "female", Number(e.target.value)))} className="h-8 w-20 text-xs" /></td>
                  <td className="px-3 py-2 font-medium">{r.male + r.female}</td>
                  <td className="px-3 py-2 text-right">
                    <button type="button" aria-label={`Remove ${r.role}`} onClick={() => onChange(roles.filter((_, j) => j !== i))} className="text-neutral-subtle hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
                  </td>
                </tr>
              );
            })}
            <tr className="border-t border-border">
              <td colSpan={5} className="py-2.5 text-center">
                <button type="button" onClick={addRow} disabled={!free.length} className="text-xs text-primary hover:underline disabled:text-neutral-subtle disabled:no-underline">
                  {free.length ? "+ Add Role" : "All roles added"}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
