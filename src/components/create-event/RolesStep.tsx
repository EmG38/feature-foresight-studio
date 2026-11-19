import { Plus, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { roleTotal, type DraftRole } from "@/lib/create-event/types";

let seq = 100;
const newRole = (): DraftRole => ({ id: `role-${seq++}`, name: "", male: 0, female: 0 });

export function RolesStep({
  roles, onChange, onBack, onNext,
}: { roles: DraftRole[]; onChange: (roles: DraftRole[]) => void; onBack: () => void; onNext: () => void }) {
  const update = (id: string, patch: Partial<DraftRole>) =>
    onChange(roles.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  return (
    <div className="max-w-2xl">
      <h2 className="text-lg font-semibold">Define Roles & Shifts</h2>
      <p className="mt-1 text-sm text-neutral-muted">Define the staffing requirements for each role. Zones & Requirements (next step) assigns these totals across zones.</p>
      <div className="mt-6 flex flex-col gap-4">
        {roles.map((role) => (
          <div key={role.id} className="rounded-card border border-border bg-card p-4">
            <div className="flex items-start gap-3">
              <div className="flex-1">
                <Label htmlFor={`role-name-${role.id}`} className="text-xs text-neutral-muted">Role Name</Label>
                <Input id={`role-name-${role.id}`} value={role.name} placeholder="e.g. Usher" onChange={(e) => update(role.id, { name: e.target.value })} className="mt-1" />
              </div>
              <button
                type="button"
                aria-label={`Remove ${role.name || "role"}`}
                onClick={() => onChange(roles.filter((r) => r.id !== role.id))}
                className="mt-6 rounded-lg p-2 text-neutral-subtle transition-colors hover:bg-muted hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-3">
              <div>
                <Label htmlFor={`role-male-${role.id}`} className="text-xs text-neutral-muted">Num. of Males</Label>
                <Input id={`role-male-${role.id}`} type="number" min={0} value={role.male} onChange={(e) => update(role.id, { male: Math.max(0, Number(e.target.value) || 0) })} className="mt-1" />
              </div>
              <div>
                <Label htmlFor={`role-female-${role.id}`} className="text-xs text-neutral-muted">Num. of Females</Label>
                <Input id={`role-female-${role.id}`} type="number" min={0} value={role.female} onChange={(e) => update(role.id, { female: Math.max(0, Number(e.target.value) || 0) })} className="mt-1" />
              </div>
              <div>
                <Label className="text-xs text-neutral-muted">Total</Label>
                <div className="mt-1 flex h-9 items-center rounded-md border border-border bg-muted px-3 text-sm font-semibold">{roleTotal(role)}</div>
              </div>
            </div>
          </div>
        ))}
      </div>
      <Button variant="outline" className="mt-4" onClick={() => onChange([...roles, newRole()])}>
        <Plus />Add Another Role
      </Button>
      <div className="mt-8 flex items-center justify-between border-t border-border pt-5">
        <Button variant="outline" onClick={onBack}>Back</Button>
        <Button onClick={onNext} disabled={roles.length === 0 || roles.some((r) => !r.name.trim())}>Next Step: Zones & Requirements</Button>
      </div>
    </div>
  );
}
