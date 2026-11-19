import { MapPin, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import type { DraftZone, LogisticalRequirement } from "@/lib/create-event/types";

let seq = 100;
const newZone = (n: number): DraftZone => ({ id: `zone-${seq++}`, name: `Zone ${n}`, zoneManager: "", managerEmail: "", managerPhone: "" });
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
      <p className="mt-1 text-sm text-neutral-muted">Create the supervisor and logistical requirements for your event.</p>

      <div className="mt-6">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Zone Management</h3>
          <button type="button" onClick={() => onZonesChange([...zones, newZone(zones.length + 1)])} className="text-sm font-medium text-primary hover:underline">+ Add New Zone</button>
        </div>
        <div className="mt-3 flex flex-col gap-3">
          {zones.map((zone) => (
            <div key={zone.id} className="rounded-card border border-border bg-card p-4">
              <div className="flex items-start gap-3">
                <div className="flex-1"><Field label="Zone Name"><Input value={zone.name} onChange={(e) => updateZone(zone.id, { name: e.target.value })} /></Field></div>
                <button type="button" aria-label={`Remove ${zone.name}`} onClick={() => onZonesChange(zones.filter((z) => z.id !== zone.id))} className="mt-6 rounded-lg p-2 text-neutral-subtle transition-colors hover:bg-muted hover:text-destructive">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-4 border-t border-border pt-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-neutral-muted">Manager Information</p>
                <div className="mt-2 grid gap-3 sm:grid-cols-3">
                  <Field label="Zone Manager"><Input value={zone.zoneManager} onChange={(e) => updateZone(zone.id, { zoneManager: e.target.value })} /></Field>
                  <Field label="Manager Email"><Input type="email" value={zone.managerEmail} onChange={(e) => updateZone(zone.id, { managerEmail: e.target.value })} /></Field>
                  <Field label="Manager Phone"><Input value={zone.managerPhone} onChange={(e) => updateZone(zone.id, { managerPhone: e.target.value })} /></Field>
                </div>
              </div>
            </div>
          ))}
          {zones.length === 0 && <p className="text-sm text-neutral-subtle">No zones yet.</p>}
        </div>
      </div>

      <div className="mt-6">
        <h3 className="text-sm font-semibold">Zone Map</h3>
        <div className="mt-3 flex h-40 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border text-neutral-subtle">
          <MapPin className="h-5 w-5" /><p className="text-sm">Click to indicate zones / drop pins on your map (coming soon)</p>
        </div>
      </div>

      <div className="mt-6">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Logistical Requirements</h3>
          <button type="button" onClick={() => onRequirementsChange([...requirements, newRequirement()])} className="text-sm font-medium text-primary hover:underline">+ Add New Requirement</button>
        </div>
        <div className="mt-3 overflow-x-auto rounded-card border border-border bg-card">
          <table className="w-full min-w-[480px] border-collapse text-sm">
            <thead>
              <tr>
                <th className="border-b border-border px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-neutral-muted">Requirement Name</th>
                <th className="border-b border-border px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-neutral-muted">Quantity</th>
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
