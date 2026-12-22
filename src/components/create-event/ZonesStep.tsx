import { Button } from "@/components/ui/button";
import { useState } from "react";
import { ChevronDown, CloudUpload, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { capacityOf, emptyZoneRoles, usedOutside, zoneErrors, type DraftRole, type DraftZone, type LogisticalRequirement, type RoleCapacity } from "@/lib/create-event/types";
import { DashedAdd, RemoveButton, scrollToFirstError, StepFooter, StepHeading, TextInput } from "./ui";
import { ZoneBody, type SupervisorChoice } from "./ZoneBody";
import { supervisorChoices } from "@/lib/create-event/from-crew";

let seq = 100;
const newZone = (): DraftZone => ({ id: `zone-${seq++}`, name: "", zoneManager: "", managerEmail: "", managerPhone: "", roles: emptyZoneRoles() });
const newRequirement = (): LogisticalRequirement => ({ id: `req-${seq++}`, name: "", quantity: "", explanation: "" });

export function ZonesStep({
  zones, requirements, roles, onZonesChange, onRequirementsChange, onBack, nextLabel, onNext, secondary, supervisors = [],
}: {
  /** Accepted supervisors; none for an event that isn't running yet. */
  supervisors?: Omit<SupervisorChoice, "takenBy">[];
  zones: DraftZone[]; requirements: LogisticalRequirement[]; roles: DraftRole[];
  onZonesChange: (zones: DraftZone[]) => void; onRequirementsChange: (reqs: LogisticalRequirement[]) => void;
  onBack: () => void; nextLabel: string; onNext: () => void;
  /** Create event: Save As Draft. Edit event: Cancel Editing. */
  secondary?: { label: string; onClick?: () => void };
}) {
  const updateZone = (id: string, patch: Partial<DraftZone>) => onZonesChange(zones.map((z) => (z.id === id ? { ...z, ...patch } : z)));
  const updateReq = (id: string, patch: Partial<LogisticalRequirement>) => onRequirementsChange(requirements.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const addZone = () => onZonesChange([...zones, newZone()]);
  const addReq = () => onRequirementsChange([...requirements, newRequirement()]);
  const capacity = capacityOf(roles);
  const [showAll, setShowAll] = useState(false);
  const ctxFor = (z: DraftZone) => ({ otherNames: zones.filter((x) => x.id !== z.id).map((x) => x.name), capacity, usedElsewhere: usedOutside(zones, z.id) });
  const bad = zones.map((z, i) => ({ i, why: zoneErrors(z, ctxFor(z)).first })).find((x) => x.why);
  const nextOff = zones.length === 0 ? "Add at least one zone" : bad ? `Zone ${String(bad.i + 1).padStart(2, "0")}: ${bad.why}` : undefined;

  return (
    <div>
      <StepHeading title="Zones & Logistical Requirements" subtitle="Finalize the operational locations and material needs for your event." />

      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Zone Management</h3>
        <Button variant="brand-text" size="ds-sm" type="button" onClick={addZone}>+ Add New Zone</Button>
      </div>
      <div className="mt-3 flex flex-col gap-3">
        {zones.map((zone, i) => (
          <ZoneCard key={zone.id} zone={zone} index={i} defaultOpen={i === 0}
            capacity={capacity} usedElsewhere={usedOutside(zones, zone.id)} showAll={showAll}
            otherNames={ctxFor(zone).otherNames} supervisors={supervisorChoices(supervisors, zones, zone.id)}
            onUpdate={(patch) => updateZone(zone.id, patch)}
            onRemove={() => onZonesChange(zones.filter((z) => z.id !== zone.id))}
            removeOff={zones.length === 1 ? "An event needs at least one zone" : undefined}
          />
        ))}
        <DashedAdd onClick={addZone}>Add Another Zone</DashedAdd>
      </div>

      <h3 className="mt-8 text-sm font-semibold">Zone Map</h3>
      <label className="mt-3 flex h-28 w-full max-w-md cursor-pointer flex-col items-center justify-center gap-1.5 rounded-card border border-dashed border-neutral-border bg-card text-center transition-colors hover:border-primary">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-neutral-muted"><CloudUpload className="h-4 w-4" /></span>
        <p className="text-xs text-neutral-muted">Click to upload or drag and drop Zone layout map Image</p>
        <p className="text-xs text-neutral-muted">PNG, JPG or PDF</p>
        <input type="file" accept=".png,.jpg,.jpeg,.pdf" className="hidden" />
      </label>

      <div className="mt-8 flex items-center justify-between">
        <h3 className="text-sm font-semibold">Logistical Requirements</h3>
        <Button variant="brand-text" size="ds-sm" type="button" onClick={addReq}>+ Add Item</Button>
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
                <td className="px-4 py-3"><TextInput value={r.name} placeholder="Item name" onChange={(e) => updateReq(r.id, { name: e.target.value })} className="h-8 text-xs" /></td>
                <td className="px-4 py-3"><TextInput value={r.quantity} placeholder="0" onChange={(e) => updateReq(r.id, { quantity: e.target.value })} className="h-8 w-20 text-xs" /></td>
                <td className="px-4 py-3"><TextInput value={r.explanation} placeholder="Notes" onChange={(e) => updateReq(r.id, { explanation: e.target.value })} className="h-8 text-xs" /></td>
                <td className="px-4 py-3 text-right">
                  <Button variant="neutral-ghost" size="icon-sm" type="button" aria-label="Remove requirement" onClick={() => onRequirementsChange(requirements.filter((x) => x.id !== r.id))}><Trash2 className="h-4 w-4" /></Button>
                </td>
              </tr>
            ))}
            <tr className="border-t border-border">
              <td colSpan={4} className="py-3 text-center">
                <Button variant="brand-text" size="ds-sm" type="button" onClick={addReq}>+ Add New Requirements</Button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <StepFooter onBack={onBack} nextLabel={nextLabel} onNext={onNext} nextOff={nextOff} {...(secondary && { secondary })}
        onTry={() => { setShowAll(true); scrollToFirstError(); }} />
    </div>
  );
}

function ZoneCard({ zone, index, defaultOpen, capacity, usedElsewhere, otherNames, supervisors, showAll, onUpdate, onRemove, removeOff }: {
  zone: DraftZone; index: number; defaultOpen: boolean; capacity: RoleCapacity[];
  usedElsewhere: (role: string) => { male: number; female: number };
  otherNames: string[]; supervisors: SupervisorChoice[]; showAll: boolean;
  onUpdate: (patch: Partial<DraftZone>) => void; onRemove: () => void; removeOff: string | undefined;
}) {
  const [open, setOpen] = useState(defaultOpen);
  // A blocked save opens every zone, so its errors can be seen.
  const shown = open || showAll;
  const label = `Zone ${String(index + 1).padStart(2, "0")}`;
  return (
    <div className="rounded-card border border-border bg-card">
      <div className={cn("flex items-center gap-3 rounded-t-card bg-muted/60 px-5 py-3", !open && "rounded-b-card")}>
        <span className="h-1.5 w-1.5 shrink-0 rounded-pill bg-primary" />
        <p className="flex-1 text-sm font-medium">{label}{zone.name.trim() && <span className="font-normal text-neutral-muted"> · {zone.name}</span>}</p>
        <RemoveButton onClick={onRemove} off={removeOff}>Remove Zone</RemoveButton>
        <button type="button" aria-label={open ? `Collapse ${label}` : `Expand ${label}`} aria-expanded={open} onClick={() => setOpen(!open)} className="rounded-lg p-1 text-neutral-muted hover:bg-background">
          <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
        </button>
      </div>
      {shown && (
        <div className="border-t border-border px-5 py-5">
          <ZoneBody zone={zone} onChange={onUpdate} capacity={capacity} usedElsewhere={usedElsewhere} otherNames={otherNames} supervisors={supervisors} showAll={showAll} />
        </div>
      )}
    </div>
  );
}
