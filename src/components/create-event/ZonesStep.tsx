import { useState } from "react";
import { MapPin, Plus, Sparkles, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { applySpread, hasBlockingOverflow, knownZones, overMessages, underMessages, unknownZones, validateNeeds } from "@/lib/create-event/spread";
import { roleTotal, type DraftRole, type DraftZone } from "@/lib/create-event/types";
import { SpreadDialog } from "./SpreadDialog";

let seq = 100;
const newZone = (n: number): DraftZone => ({ id: `zone-${seq++}`, name: `Zone ${n}`, supervisor: "", needs: {} });

export function ZonesStep({
  zones, roles, onChange, onBack, onNext,
}: { zones: DraftZone[]; roles: DraftRole[]; onChange: (zones: DraftZone[]) => void; onBack: () => void; onNext: () => void }) {
  const [spreadOpen, setSpreadOpen] = useState(false);
  const [spreadFilled, setSpreadFilled] = useState<Set<string>>(new Set());
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);

  const unknown = unknownZones(zones);
  const known = knownZones(zones);
  const unknownKey = unknown.map((z) => z.id).sort().join(",");
  const showHint = zones.length > 0 && roles.length > 0 && unknown.length > 0 && dismissedKey !== unknownKey;
  const noneKnown = known.length === 0;

  const checks = validateNeeds(zones, roles);
  const blocked = hasBlockingOverflow(checks);
  const under = underMessages(checks);
  const over = overMessages(checks);

  const setNeed = (roleId: string, zoneId: string, value: number | undefined) => {
    setSpreadFilled((prev) => { const n = new Set(prev); n.delete(`${roleId}:${zoneId}`); return n; });
    onChange(zones.map((z) => (z.id === zoneId ? { ...z, needs: { ...z.needs, [roleId]: value } } : z)));
  };

  const applyTicks = (ticks: Record<string, Set<string>>) => {
    const next = applySpread(zones, roles, ticks);
    // Every unknown zone gets touched by Spread (ticked zones get a split count, unticked get an explicit 0) — mark all of them.
    const filled = new Set<string>();
    for (const role of roles) for (const z of unknown) filled.add(`${role.id}:${z.id}`);
    setSpreadFilled(filled);
    onChange(next);
  };

  return (
    <div className="max-w-3xl">
      <h2 className="text-lg font-semibold">Zones & Logistical Requirements</h2>
      <p className="mt-1 text-sm text-neutral-muted">Create each zone, then tell the AI how many of each role it needs.</p>

      <div className="mt-6">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Zone Management</h3>
          <button type="button" onClick={() => onChange([...zones, newZone(zones.length + 1)])} className="text-sm font-medium text-primary hover:underline">+ Add New Zone</button>
        </div>
        <div className="mt-3 flex flex-col gap-3">
          {zones.map((zone) => (
            <div key={zone.id} className="flex flex-wrap items-end gap-3 rounded-card border border-border bg-card p-3.5">
              <div className="flex-1 basis-48">
                <Label htmlFor={`zone-name-${zone.id}`} className="text-xs text-neutral-muted">Zone Name</Label>
                <Input id={`zone-name-${zone.id}`} value={zone.name} onChange={(e) => onChange(zones.map((z) => (z.id === zone.id ? { ...z, name: e.target.value } : z)))} className="mt-1" />
              </div>
              <div className="flex-1 basis-48">
                <Label htmlFor={`zone-sup-${zone.id}`} className="text-xs text-neutral-muted">Supervisor Name (optional)</Label>
                <Input id={`zone-sup-${zone.id}`} value={zone.supervisor} placeholder="Not assigned yet" onChange={(e) => onChange(zones.map((z) => (z.id === zone.id ? { ...z, supervisor: e.target.value } : z)))} className="mt-1" />
              </div>
              <button type="button" aria-label={`Remove ${zone.name}`} onClick={() => onChange(zones.filter((z) => z.id !== zone.id))} className="rounded-lg p-2 text-neutral-subtle transition-colors hover:bg-muted hover:text-destructive">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          {zones.length === 0 && <p className="text-sm text-neutral-subtle">No zones yet — add one to start assigning staffing needs.</p>}
        </div>

        <div className="mt-3 flex h-28 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border text-neutral-subtle">
          <MapPin className="h-5 w-5" /><p className="text-sm">Click to drop zone pins on the map (coming soon)</p>
        </div>
      </div>

      {zones.length > 0 && roles.length > 0 && (
        <div className="mt-8">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold">Staffing Needs</h3>
            <span className="inline-flex items-center gap-1 rounded-pill bg-primary-subtle px-2 py-0.5 text-xs font-medium text-primary-hover"><Sparkles className="h-3 w-3" />Drives Suggest with AI</span>
          </div>
          <p className="mt-1 text-xs text-neutral-subtle">Optional. Leave a zone blank to decide later — the AI won't place anyone into a role with no needs set anywhere.</p>

          {showHint && (
            <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-primary-soft bg-primary-subtle px-4 py-3 text-sm">
              <p className="flex-1 font-medium text-primary-hover">
                {noneKnown
                  ? `No zones have staffing needs yet — spread every role equally across all ${zones.length} zones?`
                  : `${unknown.length} zone${unknown.length === 1 ? "" : "s"} don't have staffing needs yet — spread the remaining places across them?`}
              </p>
              <Button size="sm" onClick={() => setSpreadOpen(true)}>{noneKnown ? "Spread equally" : "Spread remaining places"}</Button>
              <Button size="sm" variant="ghost" onClick={() => setDismissedKey(unknownKey)}>Not now</Button>
            </div>
          )}

          <div className="mt-3 overflow-x-auto rounded-card border border-border bg-card">
            <table className="w-full min-w-[480px] border-collapse text-sm">
              <thead>
                <tr>
                  <th className="border-b border-border px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-neutral-muted">Role</th>
                  {zones.map((z) => <th key={z.id} className="border-b border-border px-3 py-2.5 text-center text-xs font-semibold uppercase tracking-wide text-neutral-muted">{z.name}</th>)}
                  <th className="border-b border-border px-3 py-2.5 text-right text-xs font-semibold uppercase tracking-wide text-neutral-muted">Assigned</th>
                </tr>
              </thead>
              <tbody>
                {roles.map((role) => {
                  const check = checks.find((c) => c.role.id === role.id)!;
                  return (
                    <tr key={role.id}>
                      <td className="border-b border-border px-3 py-2 font-medium">{role.name || "Untitled role"}</td>
                      {zones.map((z) => {
                        const val = z.needs[role.id];
                        const filled = spreadFilled.has(`${role.id}:${z.id}`);
                        return (
                          <td key={z.id} className="border-b border-border px-2 py-2 text-center">
                            <Input
                              type="number" min={0} value={val ?? ""} placeholder="—"
                              onChange={(e) => setNeed(role.id, z.id, e.target.value === "" ? undefined : Math.max(0, Number(e.target.value) || 0))}
                              className={cn("mx-auto h-8 w-16 text-center", filled && "border-primary-soft bg-primary-subtle font-semibold text-primary-hover")}
                            />
                          </td>
                        );
                      })}
                      <td className={cn(
                        "border-b border-border px-3 py-2 text-right text-xs font-semibold",
                        check.status === "exact" && "text-success", check.status === "under" && "text-warning", check.status === "over" && "text-destructive",
                      )}>
                        {check.assigned}/{roleTotal(role)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {under.length > 0 && !blocked && (
            <div className="mt-3 rounded-lg border border-warning/30 bg-warning-subtle px-4 py-3 text-sm text-warning">
              {under.map((m) => <p key={m}>{m}</p>)}
              <p className="mt-1 text-xs">You can still save — these places just won't be split across zones yet.</p>
            </div>
          )}
          {blocked && (
            <div className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {over.map((m) => <p key={m}>{m}</p>)}
              <p className="mt-1 text-xs">Lower a zone's number for that role to continue.</p>
            </div>
          )}
        </div>
      )}

      <div className="mt-8 flex items-center justify-between border-t border-border pt-5">
        <Button variant="outline" onClick={onBack}>Back</Button>
        <div className="flex items-center gap-2">
          <Button variant="outline">Save as Draft</Button>
          <Button onClick={onNext} disabled={blocked}>Next Step: Publish & Pay</Button>
        </div>
      </div>

      <SpreadDialog open={spreadOpen} onOpenChange={setSpreadOpen} roles={roles} zones={zones} onApply={applyTicks} />
    </div>
  );
}
