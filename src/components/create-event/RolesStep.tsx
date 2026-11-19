import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { roleTotal, type DraftRole, type Shift } from "@/lib/create-event/types";

let seq = 100;
const newShift = (): Shift => ({ id: `shift-${seq++}`, shiftRole: "Full Time", payrollAmountHourly: "", startTime: "", endTime: "", checkInMargin: "", checkOutMargin: "" });
const newRole = (): DraftRole => ({ id: `role-${seq++}`, name: "", male: 0, female: 0, uniformCode: "", shifts: [newShift()] });

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><Label className="text-xs text-neutral-muted">{label}</Label><div className="mt-1">{children}</div></div>;
}

export function RolesStep({
  roles, onChange, onBack, onNext,
}: { roles: DraftRole[]; onChange: (roles: DraftRole[]) => void; onBack: () => void; onNext: () => void }) {
  const update = (id: string, patch: Partial<DraftRole>) => onChange(roles.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  return (
    <div>
      <h2 className="text-lg font-semibold">Define Roles &amp; Shifts</h2>
      <p className="mt-1 text-sm text-neutral-muted">Define the staffing requirements and compensation for each role.</p>
      <div className="mt-6 flex flex-col gap-4">
        {roles.map((role) => <RoleCard key={role.id} role={role} onUpdate={(patch) => update(role.id, patch)} onRemove={() => onChange(roles.filter((r) => r.id !== role.id))} />)}
      </div>
      <Button variant="outline" className="mt-4" onClick={() => onChange([...roles, newRole()])}>
        <Plus />Add Another Role
      </Button>
      <div className="mt-8 flex items-center justify-between border-t border-border pt-5">
        <Button variant="outline" onClick={onBack}>Back</Button>
        <div className="flex gap-2">
          <Button variant="outline">Save As Draft</Button>
          <Button onClick={onNext} disabled={roles.length === 0 || roles.some((r) => !r.name.trim())}>Next Step: Zones &amp; Requirements</Button>
        </div>
      </div>
    </div>
  );
}

function RoleCard({ role, onUpdate, onRemove }: { role: DraftRole; onUpdate: (patch: Partial<DraftRole>) => void; onRemove: () => void }) {
  const [activeShift, setActiveShift] = useState(role.shifts[0]?.id);
  const shift = role.shifts.find((s) => s.id === activeShift) ?? role.shifts[0];
  const updateShift = (patch: Partial<Shift>) => onUpdate({ shifts: role.shifts.map((s) => (s.id === shift?.id ? { ...s, ...patch } : s)) });

  return (
    <div className="rounded-card border border-border bg-card p-5">
      <div className="flex items-start gap-3">
        <div className="grid flex-1 gap-4 sm:grid-cols-3">
          <Field label="Role Name"><Input value={role.name} placeholder="e.g. Usher" onChange={(e) => onUpdate({ name: e.target.value })} /></Field>
          <Field label="Num. Of Males"><Input type="number" min={0} value={role.male} onChange={(e) => onUpdate({ male: Math.max(0, Number(e.target.value) || 0) })} /></Field>
          <Field label="Num. Of Females"><Input type="number" min={0} value={role.female} onChange={(e) => onUpdate({ female: Math.max(0, Number(e.target.value) || 0) })} /></Field>
        </div>
        <button type="button" aria-label={`Remove ${role.name || "role"}`} onClick={onRemove} className="mt-6 rounded-lg p-2 text-neutral-subtle transition-colors hover:bg-muted hover:text-destructive">
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-3 max-w-xs">
        <Field label="Uniform Code (optional)"><Input value={role.uniformCode} onChange={(e) => onUpdate({ uniformCode: e.target.value })} /></Field>
      </div>
      <p className="mt-3 text-xs text-neutral-subtle">Total: {roleTotal(role)}</p>

      <div className="mt-5 border-t border-border pt-4">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wide text-neutral-muted">Shift Configuration</p>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-1">
          {role.shifts.map((s, i) => (
            <button key={s.id} type="button" onClick={() => setActiveShift(s.id)} className={cn("rounded-lg px-3 py-1.5 text-xs font-medium", s.id === activeShift ? "bg-primary text-primary-foreground" : "bg-muted text-neutral-muted hover:text-foreground")}>
              Shift {i + 1}
            </button>
          ))}
          <button type="button" onClick={() => { const s = newShift(); onUpdate({ shifts: [...role.shifts, s] }); setActiveShift(s.id); }} className="rounded-lg px-3 py-1.5 text-xs font-medium text-primary hover:underline">+ Add Shift</button>
        </div>
        {shift && (
          <div className="mt-3 grid gap-4 rounded-lg bg-muted/50 p-4 sm:grid-cols-2">
            <Field label="Shift Role"><Input value={shift.shiftRole} onChange={(e) => updateShift({ shiftRole: e.target.value })} /></Field>
            <Field label="Payroll Amount Hourly"><Input value={shift.payrollAmountHourly} placeholder="3.00" onChange={(e) => updateShift({ payrollAmountHourly: e.target.value })} /></Field>
            <Field label="Start Time"><Input type="time" value={shift.startTime} onChange={(e) => updateShift({ startTime: e.target.value })} /></Field>
            <Field label="End Time"><Input type="time" value={shift.endTime} onChange={(e) => updateShift({ endTime: e.target.value })} /></Field>
            <Field label="Check-in Time Margin"><Input value={shift.checkInMargin} placeholder="minutes" onChange={(e) => updateShift({ checkInMargin: e.target.value })} /></Field>
            <Field label="Check-out Time Margin"><Input value={shift.checkOutMargin} placeholder="minutes" onChange={(e) => updateShift({ checkOutMargin: e.target.value })} /></Field>
          </div>
        )}
      </div>
    </div>
  );
}
