import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { unknownZones } from "@/lib/create-event/spread";
import type { DraftRole, DraftZone } from "@/lib/create-event/types";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  roles: DraftRole[];
  zones: DraftZone[];
  onApply: (ticks: Record<string, Set<string>>) => void;
}

/** Tick-matrix: which of the not-yet-known zones need each role. All ticked by default — Spread fills the rest. */
export function SpreadDialog({ open, onOpenChange, roles, zones, onApply }: Props) {
  const targets = unknownZones(zones);
  const allTicked = () => Object.fromEntries(roles.map((r) => [r.id, new Set(targets.map((z) => z.id))]));
  const [ticks, setTicks] = useState<Record<string, Set<string>>>(allTicked);

  // Re-seed whenever the dialog opens fresh, so a previous session's unticks don't linger.
  const [wasOpen, setWasOpen] = useState(false);
  if (open && !wasOpen) { setWasOpen(true); setTicks(allTicked()); }
  if (!open && wasOpen) setWasOpen(false);

  const toggle = (roleId: string, zoneId: string) => {
    setTicks((prev) => {
      const next = new Set(prev[roleId]);
      next.has(zoneId) ? next.delete(zoneId) : next.add(zoneId);
      return { ...prev, [roleId]: next };
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogTitle>Spread remaining places</DialogTitle>
        <DialogDescription>Choose which zones need each role. We'll split the leftover places evenly across the ticked zones — every number stays editable before you save.</DialogDescription>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[420px] border-collapse text-sm">
            <thead>
              <tr>
                <th className="border-b border-border px-2 py-2 text-left text-xs font-semibold uppercase tracking-wide text-neutral-muted">Role</th>
                {targets.map((z) => (
                  <th key={z.id} className="border-b border-border px-2 py-2 text-center text-xs font-semibold uppercase tracking-wide text-neutral-muted">{z.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {roles.map((role) => (
                <tr key={role.id}>
                  <td className="border-b border-border px-2 py-2.5 font-medium">{role.name || "Untitled role"}</td>
                  {targets.map((z) => (
                    <td key={z.id} className="border-b border-border px-2 py-2.5 text-center">
                      <Checkbox checked={ticks[role.id]?.has(z.id) ?? false} onCheckedChange={() => toggle(role.id, z.id)} aria-label={`${role.name || "Role"} needed in ${z.name}`} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => { onApply(ticks); onOpenChange(false); }}>Apply to numbers</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
