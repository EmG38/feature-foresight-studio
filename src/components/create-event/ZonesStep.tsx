import { useState } from "react";
import { ChevronDown, MapPin, Plus, Trash2, Upload } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { DraftZone, LogisticalRequirement } from "@/lib/create-event/types";

let seq = 100;
const newZone = (n: number): DraftZone => ({ id: `zone-${seq++}`, name: `Zone ${String(n).padStart(2, "0")}`, zoneManager: "", managerEmail: "", managerPhone: "" });
const newRequirement = (): LogisticalRequirement => ({ id: `req-${seq++}`, name: "", quantity: "", explanation: "" });

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><Label className="text-xs text-neutral-muted">{label}</Label><div className="mt-1">{children}</div></div>;
}

export function ZonesStep({
  zones, requirements, onZonesChange, onRequirementsChange, onBack, onNext,
}: {
  zones: DraftZone[]; requirements: LogisticalRequirement[];
  onZonesChange: (zones: DraftZone[]) => void; onRequirementsChange: (reqs: LogisticalRequirement[]) => void;
  onBack: () => void; onNext: () => void;
}) {
  const updateZone = (id: string, patch: Partial<DraftZone>) => onZonesChange(zones.map((z) => (z.id === id ? { ...z, ...patch } : z)));
  const updateReq = (id: string, patch: Partial<LogisticalRequirement>) => onRequirementsChange(requirements.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  return (
    <div>
      <h2 className="text-lg font-semibold">Zones &amp; Logistical Requirements</h2>
      <p className="mt-1 text-sm text-neutral-muted">Finalize the operational structure and material needs for your event.</p>

      <div className="mt-6">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Zone Management</h3>
          <button type="button" onClick={() => onZonesChange([...zones, newZone(zones.length + 1)])} className="text-sm font-medium text-primary hover:underline">+ Add New Zone</button>
        </div>
        <div className="mt-3 flex flex-col gap-3">
          {zones.map((zone) => (
            <ZoneCard
              key={zone.id}
              zone={zone}
              onUpdate={(patch) => updateZone(zone.id, patch)}
              onRemove={() => onZonesChange(zones.filter((z) => z.id !== zone.id))}
            />
          ))}
          {zones.length === 0 && <p className="text-sm text-neutral-subtle">No zones yet.</p>}
        </div>
        <button type="button" onClick={() => onZonesChange([...zones, newZone(zones.length + 1)])} className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-card border border-dashed border-primary-soft py-3 text-sm font-medium text-primary transition-colors hover:border-primary">
          <Plus className="h-4 w-4" /> Add Another Zone
        </button>
      </div>

      <div className="mt-6">
        <h3 className="text-sm font-semibold">Zone Map</h3>
        <label className="mt-3 flex h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border text-neutral-subtle transition-colors hover:border-primary hover:text-primary">
          <Upload className="h-5 w-5" />
          <p className="text-sm">Click to upload or drag and drop Zone layout map image</p>
          <p className="text-xs">PNG, JPG or PDF</p>
          <input type="file" accept=".png,.jpg,.jpeg,.pdf" className="hidden" />
        </label>
      </div>

      <div className="mt-6">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Logistical Requirements</h3>
          <button type="button" onClick={() => onRequirementsChange([...requirements, newRequirement()])} className="text-sm font-medium text-primary hover:underline">+ Add New Requirements</button>
        </div>
        <div className="mt-3 overflow-x-auto rounded-card border border-border bg-card">
          <table className="w-full min-w-[480px] border-collapse text-sm">
            <thead>
              <tr>
                <th className="border-b border-border px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-neutral-muted">Requirement Name *</th>
                <th className="border-b border-border px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-neutral-muted">Quantity *</th>
                <th className="border-b border-border px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-neutral-muted">Explanation / Notes</th>
                <th className="border-b border-border px-3 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {requirements.map((r) => (
                <tr key={r.id}>
                  <td className="border-b border-border px-3 py-2"><Input value={r.name} onChange={(e) => updateReq(r.id, { name: e.target.value })} className="h-8" /></td>
                  <td className="border-b border-border px-3 py-2"><Input value={r.quantity} onChange={(e) => updateReq(r.id, { quantity: e.target.value })} className="h-8 w-20" /></td>
                  <td className="border-b border-border px-3 py-2"><Input value={r.explanation} onChange={(e) => updateReq(r.id, { explanation: e.target.value })} className="h-8" /></td>
                  <td className="border-b border-border px-2 py-2 text-right">
                    <button type="button" aria-label="Remove requirement" onClick={() => onRequirementsChange(requirements.filter((x) => x.id !== r.id))} className="text-neutral-subtle hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
                  </td>
                </tr>
              ))}
              {requirements.length === 0 && (
                <tr><td colSpan={4} className="px-3 py-4 text-center text-sm text-neutral-subtle">No requirements added yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-8 flex items-center justify-between border-t border-border pt-5">
        <Button variant="outline" onClick={onBack}>Back</Button>
        <div className="flex gap-2">
          <Button variant="outline">Save As Draft</Button>
          <Button onClick={onNext}>Next Step: Publish &amp; Pay</Button>
        </div>
      </div>
    </div>
  );
}

function ZoneCard({ zone, onUpdate, onRemove }: { zone: DraftZone; onUpdate: (patch: Partial<DraftZone>) => void; onRemove: () => void }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="rounded-card border border-border bg-card">
      <div className="flex items-center gap-3 px-4 py-3">
        <MapPin className="h-4 w-4 shrink-0 text-primary" />
        <p className="flex-1 text-sm font-semibold">{zone.name || "Untitled zone"}</p>
        <button type="button" onClick={onRemove} className="text-xs font-medium text-destructive hover:underline">Remove Zone</button>
        <button type="button" aria-label={open ? `Collapse ${zone.name}` : `Expand ${zone.name}`} aria-expanded={open} onClick={() => setOpen(!open)} className="rounded-lg p-1 text-neutral-muted hover:bg-muted">
          <ChevronDown className={cn("h-4 w-4 transition-transform", !open && "-rotate-90")} />
        </button>
      </div>
      {open && (
        <div className="border-t border-border px-4 py-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Zone Name *"><Input value={zone.name} placeholder="e.g. Main Entrance" onChange={(e) => onUpdate({ name: e.target.value })} /></Field>
            <Field label="Supervisor Name (optional)"><Input value={zone.zoneManager} placeholder="Enter a supervisor name" onChange={(e) => onUpdate({ zoneManager: e.target.value })} /></Field>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Manager Email"><Input type="email" value={zone.managerEmail} onChange={(e) => onUpdate({ managerEmail: e.target.value })} /></Field>
            <Field label="Manager Phone"><Input value={zone.managerPhone} onChange={(e) => onUpdate({ managerPhone: e.target.value })} /></Field>
          </div>
        </div>
      )}
    </div>
  );
}
