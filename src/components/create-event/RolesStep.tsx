import { useState } from "react";
import { ChevronDown, Plus, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { roleTotal, type DraftRole, type Shift } from "@/lib/create-event/types";

let seq = 100;
const newShift = (): Shift => ({ id: `shift-${seq++}`, shiftRole: "Full Time", payrollAmountHourly: "", payrollPerDay: "", startTime: "", endTime: "", checkInMargin: "", checkOutMargin: "" });
const newRole = (): DraftRole => ({ id: `role-${seq++}`, name: "", male: 0, female: 0, uniformCode: "", shifts: [newShift()] });

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><Label className="text-xs text-neutral-muted">{label}</Label><div className="mt-1">{children}</div></div>;
}

export function RolesStep({
  roles, onChange, onBack, onNext,
}: { roles: DraftRole[]; onChange: (roles: DraftRole[]) => void; onBack: () => void; onNext: () => void }) {
  const [activeId, setActiveId] = useState<string | undefined>(roles[0]?.id);
  const role = roles.find((r) => r.id === activeId) ?? roles[0];
  const totalStaff = roles.reduce((n, r) => n + roleTotal(r), 0);
  const update = (id: string, patch: Partial<DraftRole>) => onChange(roles.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const addRole = () => {
    const r = newRole();
    onChange([...roles, r]);
    setActiveId(r.id);
  };

  return (
    <div>
      <h2 className="text-lg font-semibold">Define Roles &amp; Shifts</h2>
      <p className="mt-1 text-sm text-neutral-muted">Structure the staffing requirements and compensation for each role.</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[260px_1fr]">
        {/* Roles Navigation — master list, matches the Figma left panel. */}
        <aside className="flex flex-col gap-3">
          <div className="rounded-card border border-border bg-card p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-neutral-muted">Roles Navigation</p>
            <p className="mt-2 text-sm font-medium">Total Applicants <span className="text-neutral-muted">{totalStaff} / 75 · Medium</span></p>
          </div>
          <div className="flex flex-col gap-2">
            {roles.map((r, i) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setActiveId(r.id)}
                className={cn(
                  "rounded-card border p-3 text-left transition-colors",
                  r.id === role?.id ? "border-primary bg-primary-subtle" : "border-border bg-card hover:bg-muted",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold">{r.name || `Role ${i + 1}`}</p>
                  <span className="rounded-pill bg-muted px-2 py-0.5 text-[11px] font-medium text-neutral-muted">R{i + 1}</span>
                </div>
                <p className="mt-1 text-xs text-neutral-muted">Capacity <span className="font-medium text-foreground">{roleTotal(r)}</span></p>
                <p className="mt-0.5 text-xs text-neutral-subtle">{r.shifts.length} shift{r.shifts.length === 1 ? "" : "s"} · {roleTotal(r)} staff</p>
              </button>
            ))}
            <button type="button" onClick={addRole} className="flex items-center justify-center gap-1.5 rounded-card border border-dashed border-border py-2.5 text-sm font-medium text-primary transition-colors hover:border-primary">
              <Plus className="h-4 w-4" /> Add Role
            </button>
          </div>
        </aside>

        {/* Editor for the selected role. */}
        <div>
          {role ? (
            <RoleEditor
              key={role.id}
              role={role}
              index={roles.findIndex((r) => r.id === role.id)}
              onUpdate={(patch) => update(role.id, patch)}
              onRemove={() => {
                const next = roles.filter((r) => r.id !== role.id);
                onChange(next);
                setActiveId(next[0]?.id);
              }}
            />
          ) : (
            <div className="flex h-40 items-center justify-center rounded-card border border-dashed border-border text-sm text-neutral-subtle">
              Add a role to start defining shifts.
            </div>
          )}
          <button type="button" onClick={addRole} className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-card border border-dashed border-primary-soft py-3 text-sm font-medium text-primary transition-colors hover:border-primary">
            <Plus className="h-4 w-4" /> Add Another Role
          </button>
        </div>
      </div>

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

function RoleEditor({ role, index, onUpdate, onRemove }: { role: DraftRole; index: number; onUpdate: (patch: Partial<DraftRole>) => void; onRemove: () => void }) {
  const [activeShift, setActiveShift] = useState(role.shifts[0]?.id);
  const [paidTraining, setPaidTraining] = useState(false);
  const shift = role.shifts.find((s) => s.id === activeShift) ?? role.shifts[0];
  const updateShift = (patch: Partial<Shift>) => onUpdate({ shifts: role.shifts.map((s) => (s.id === shift?.id ? { ...s, ...patch } : s)) });

  return (
    <div className="rounded-card border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold"><span className="text-neutral-muted">R{index + 1}</span> · {role.name || "Untitled role"}</p>
        <button type="button" onClick={onRemove} className="text-xs font-medium text-destructive hover:underline">Remove Role</button>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Role Name *"><Input value={role.name} placeholder="e.g. Supervisor" onChange={(e) => onUpdate({ name: e.target.value })} /></Field>
        <Field label="Num. Of Males *"><Input type="number" min={0} value={role.male} onChange={(e) => onUpdate({ male: Math.max(0, Number(e.target.value) || 0) })} /></Field>
        <Field label="Num. Of Females *"><Input type="number" min={0} value={role.female} onChange={(e) => onUpdate({ female: Math.max(0, Number(e.target.value) || 0) })} /></Field>
        <Field label="Uniform Code (optional)"><Input value={role.uniformCode} placeholder="e.g. BLU-CRS-01" onChange={(e) => onUpdate({ uniformCode: e.target.value })} /></Field>
      </div>

      <div className="mt-5 border-t border-border pt-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-neutral-muted">Shift Configuration</p>
        <div className="mt-2 flex flex-wrap items-center gap-1">
          {role.shifts.map((s, i) => (
            <button key={s.id} type="button" onClick={() => setActiveShift(s.id)} className={cn("rounded-lg px-3 py-1.5 text-xs font-medium", s.id === shift?.id ? "bg-primary text-primary-foreground" : "bg-muted text-neutral-muted hover:text-foreground")}>
              Shift {i + 1}
            </button>
          ))}
          <button type="button" onClick={() => { const s = newShift(); onUpdate({ shifts: [...role.shifts, s] }); setActiveShift(s.id); }} className="rounded-lg px-3 py-1.5 text-xs font-medium text-primary hover:underline">+ Add Shift</button>
        </div>

        {shift && (
          <div className="mt-3 rounded-lg bg-muted/50 p-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Shift Slot *"><Input value={shift.shiftRole} placeholder="Full Time" onChange={(e) => updateShift({ shiftRole: e.target.value })} /></Field>
              <Field label="Payroll Amount (Hourly) *"><Input value={shift.payrollAmountHourly} placeholder="0.00" onChange={(e) => updateShift({ payrollAmountHourly: e.target.value })} /></Field>
              <Field label="Payroll Per Day (SAR)"><Input value={shift.payrollPerDay} placeholder="SAR 0.00" onChange={(e) => updateShift({ payrollPerDay: e.target.value })} /></Field>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Start Time"><Input type="time" value={shift.startTime} onChange={(e) => updateShift({ startTime: e.target.value })} /></Field>
              <Field label="End Time"><Input type="time" value={shift.endTime} onChange={(e) => updateShift({ endTime: e.target.value })} /></Field>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-success/30 bg-success-subtle p-3">
                <p className="text-xs font-medium text-success-hover">Check-in Time Margin</p>
                <p className="text-[11px] text-success-hover/80">Before / After Working Time (Minutes)</p>
                <Input value={shift.checkInMargin} placeholder="30" onChange={(e) => updateShift({ checkInMargin: e.target.value })} className="mt-2 h-8 bg-background" />
              </div>
              <div className="rounded-lg border border-success/30 bg-success-subtle p-3">
                <p className="text-xs font-medium text-success-hover">Check-out Time Margin</p>
                <p className="text-[11px] text-success-hover/80">Before / After Working Time (Minutes)</p>
                <Input value={shift.checkOutMargin} placeholder="30" onChange={(e) => updateShift({ checkOutMargin: e.target.value })} className="mt-2 h-8 bg-background" />
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-sm">
                <button
                  type="button" role="switch" aria-checked={paidTraining}
                  onClick={() => setPaidTraining(!paidTraining)}
                  className={cn("relative h-5 w-9 rounded-pill transition-colors", paidTraining ? "bg-primary" : "bg-neutral-border")}
                >
                  <span className={cn("absolute top-0.5 h-4 w-4 rounded-pill bg-white transition-transform", paidTraining ? "translate-x-[18px]" : "translate-x-0.5")} />
                </button>
                <span>Paid Training Session <span className="block text-xs text-neutral-muted">Enable to include Mandatory Paid Preparation</span></span>
              </label>
              {role.shifts.length > 1 && (
                <button type="button" onClick={() => { const next = role.shifts.filter((s) => s.id !== shift.id); onUpdate({ shifts: next }); setActiveShift(next[0]?.id); }} className="flex items-center gap-1 text-xs font-medium text-warning hover:underline">
                  <Trash2 className="h-3.5 w-3.5" /> Remove Shift
                </button>
              )}
            </div>
          </div>
        )}
      </div>
      <div className="mt-3 flex items-center gap-1 text-xs text-neutral-subtle">
        <ChevronDown className="h-3.5 w-3.5" /> Total for this role: {roleTotal(role)} staff
      </div>
    </div>
  );
}
