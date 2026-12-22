import { Button } from "@/components/ui/button";
import { useState } from "react";
import { ChevronDown, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { roleTotal, type DraftRole, type Shift } from "@/lib/create-event/types";
import { DashedAdd, Field, RemoveButton, Select, StepFooter, StepHeading, Toggle, TextInput } from "./ui";

const SHIFT_SLOTS = ["Morning", "Afternoon", "Night"] as const;

let seq = 100;
const newShift = (): Shift => ({ id: `shift-${seq++}`, shiftRole: "", payrollAmountHourly: "", payrollPerDay: "", startTime: "", endTime: "", checkInMargin: "", checkInAfter: "", checkOutMargin: "", checkOutAfter: "", paidTraining: false });
const newRole = (): DraftRole => ({ id: `role-${seq++}`, name: "", male: 0, female: 0, uniformCode: "", shifts: [newShift()] });

export function RolesStep({
  roles, onChange, onBack, onNext, crewSize = { limit: 75, name: "Medium" },
}: {
  roles: DraftRole[]; onChange: (roles: DraftRole[]) => void; onBack: () => void; onNext: () => void;
  /** The crew size the event pays for. */
  crewSize?: { limit: number; name: string };
}) {
  const [activeId, setActiveId] = useState<string | undefined>(roles[0]?.id);
  const [open, setOpen] = useState(true);
  const [shiftIdx, setShiftIdx] = useState(0);
  const role = roles.find((r) => r.id === activeId) ?? roles[0];
  const roleIndex = role ? roles.indexOf(role) : -1;
  const totalStaff = roles.reduce((n, r) => n + roleTotal(r), 0);
  const update = (id: string, patch: Partial<DraftRole>) => onChange(roles.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const select = (id: string) => { setActiveId(id); setShiftIdx(0); setOpen(true); };
  const addRole = () => { const r = newRole(); onChange([...roles, r]); select(r.id); };
  const removeRole = (id: string) => {
    const rest = roles.filter((r) => r.id !== id);
    onChange(rest);
    setActiveId(rest[0]?.id);
    setShiftIdx(0);
  };

  const shift = role?.shifts[Math.min(shiftIdx, role.shifts.length - 1)];
  const updateShift = (patch: Partial<Shift>) => {
    if (!role || !shift) return;
    update(role.id, { shifts: role.shifts.map((s) => (s.id === shift.id ? { ...s, ...patch } : s)) });
  };

  return (
    <div>
      <StepHeading title="Define Roles & Shifts" subtitle="Structure the staffing requirements and compensation for each role." />

      <div className="grid gap-6 lg:grid-cols-[210px_1fr]">
        <aside className="flex flex-col gap-3">
          <div className="rounded-card border border-border bg-card p-3">
            <p className="text-[11px] text-neutral-muted">Roles Navigation</p>
            <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
              <span className="border-b-2 border-primary pb-0.5 font-medium text-primary">Total Applicants</span>
              <span className={totalStaff > crewSize.limit ? "text-destructive" : "text-primary"}>{totalStaff} / {crewSize.limit} · {crewSize.name}</span>
            </div>
            <div className="mt-2 h-1 overflow-hidden rounded-pill bg-muted">
              <div className={cn("h-full rounded-pill", totalStaff > crewSize.limit ? "bg-destructive" : "bg-primary")} style={{ width: `${Math.min((totalStaff / crewSize.limit) * 100, 100)}%` }} />
            </div>
          </div>
          {totalStaff > crewSize.limit && (
            <p role="alert" className="rounded-card border border-warning-300 bg-warning-0 p-3 text-xs leading-5">
              You&apos;ve exceeded your crew size by {Math.round(((totalStaff - crewSize.limit) / crewSize.limit) * 100)}%. Request a crew size upgrade from the Crew tab if you need more capacity.
            </p>
          )}
          {roles.map((r, i) => {
            const active = r.id === role?.id;
            return (
              <button
                key={r.id} type="button" onClick={() => select(r.id)}
                className={cn("relative overflow-hidden rounded-card border bg-card p-3 text-left transition-colors", active ? "border-border" : "border-border hover:border-primary-soft")}
              >
                {active && <span className="absolute inset-y-0 left-0 w-1 bg-primary" />}
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold">{r.name || `Role ${i + 1}`}</p>
                  <span className="text-[10px] text-neutral-muted">R{i + 1}</span>
                </div>
                <div className="mt-1.5 flex items-center gap-2 text-[11px] text-neutral-muted">
                  Capacity
                  <span className="text-primary">♂ {r.male}</span>
                  <span className="text-destructive">♀ {r.female}</span>
                </div>
                <div className="mt-2 flex gap-1.5">
                  <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px]">{r.shifts.length} shift{r.shifts.length === 1 ? "" : "s"}</span>
                  {roleTotal(r) > 0 && <span className="rounded-md bg-success-subtle px-1.5 py-0.5 text-[10px] text-success-hover">{roleTotal(r)} staff</span>}
                </div>
              </button>
            );
          })}
          <Button variant="brand-outline" size="ds-md" type="button" onClick={addRole}>
            <Plus className="h-3.5 w-3.5" /> Add Role
          </Button>
        </aside>

        <div className="flex flex-col gap-4">
          {role && (
            <div className="rounded-card border border-border bg-card">
              <div className="flex items-center gap-3 border-b border-border px-5 py-3">
                <span className="text-xs text-primary">R{roleIndex + 1}</span>
                <span className="h-4 w-px bg-border" />
                <p className="flex-1 text-sm font-medium">{role.name || "New role"}</p>
                <RemoveButton onClick={() => removeRole(role.id)}>Remove Role</RemoveButton>
                <button type="button" aria-label={open ? "Collapse role" : "Expand role"} aria-expanded={open} onClick={() => setOpen(!open)} className="rounded-lg p-1 text-neutral-muted hover:bg-muted">
                  <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
                </button>
              </div>

              {open && (
                <div className="p-5">
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Field label="Role Name" required><TextInput value={role.name} placeholder="e.g. Supervisor" onChange={(e) => update(role.id, { name: e.target.value })} /></Field>
                    <Field label="Num. Of Males" required><TextInput type="number" min={0} placeholder="5" value={role.male || ""} onChange={(e) => update(role.id, { male: Math.max(0, Number(e.target.value) || 0) })} /></Field>
                    <Field label="Num. Of Females" required><TextInput type="number" min={0} placeholder="10" value={role.female || ""} onChange={(e) => update(role.id, { female: Math.max(0, Number(e.target.value) || 0) })} /></Field>
                    <Field label="Uniform Code (optional)"><TextInput value={role.uniformCode} placeholder="e.g. BLU-CRS-01" onChange={(e) => update(role.id, { uniformCode: e.target.value })} /></Field>
                  </div>

                  <p className="mt-8 text-sm font-medium">Shift Configuration</p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {role.shifts.map((s, i) => (
                      <button
                        key={s.id} type="button" onClick={() => setShiftIdx(i)}
                        className={cn("rounded-pill border px-4 py-1.5 text-xs transition-colors", shift?.id === s.id ? "border-primary bg-primary-subtle text-primary" : "border-border text-foreground hover:border-primary-soft")}
                      >
                        Shift {i + 1}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => { update(role.id, { shifts: [...role.shifts, newShift()] }); setShiftIdx(role.shifts.length); }}
                      className="rounded-pill border border-dashed border-neutral-border px-4 py-1.5 text-xs text-neutral-muted transition-colors hover:border-primary hover:text-primary"
                    >
                      + Add Shift
                    </button>
                  </div>

                  {shift && (
                    <div className="mt-4 rounded-card border border-border bg-muted p-4">
                      <div className="grid gap-4 sm:grid-cols-3">
                        <Field label="Shift Slot" required><Select label="Shift Slot" value={shift.shiftRole} placeholder="Select a shift" options={SHIFT_SLOTS} onChange={(v) => updateShift({ shiftRole: v })} /></Field>
                        <Field label="Payroll Amount (total)" required><TextInput className="bg-background" value={shift.payrollAmountHourly} placeholder="0.00" onChange={(e) => updateShift({ payrollAmountHourly: e.target.value })} /></Field>
                        <Field label="Payroll Per Day (auto)"><TextInput className="bg-background" value={shift.payrollPerDay} placeholder="SAR 0.00" disabled /></Field>
                      </div>

                      <p className="mt-4 text-xs font-medium">Shift Timing</p>
                      <div className="mt-2 grid gap-4 sm:grid-cols-2">
                        <Field label="Start Time"><TextInput className="bg-background" type="time" value={shift.startTime} onChange={(e) => updateShift({ startTime: e.target.value })} /></Field>
                        <Field label="End Time"><TextInput className="bg-background" type="time" value={shift.endTime} onChange={(e) => updateShift({ endTime: e.target.value })} /></Field>
                      </div>

                      <div className="mt-5 grid gap-4 sm:grid-cols-2">
                        <MarginBox
                          tone="in" title="Check-in Time Margin"
                          before={shift.checkInMargin} after={shift.checkInAfter ?? ""}
                          onBefore={(v) => updateShift({ checkInMargin: v })} onAfter={(v) => updateShift({ checkInAfter: v })}
                        />
                        <MarginBox
                          tone="out" title="Check-out Time Margin"
                          before={shift.checkOutMargin} after={shift.checkOutAfter ?? ""}
                          onBefore={(v) => updateShift({ checkOutMargin: v })} onAfter={(v) => updateShift({ checkOutAfter: v })}
                        />
                      </div>

                      <div className="mt-5 flex items-center justify-between gap-4">
                        <div>
                          <p className="text-xs font-medium">Paid Training Session</p>
                          <p className="text-[11px] text-neutral-muted">Enable To Include Mandatory Paid Preparation</p>
                        </div>
                        <Toggle checked={shift.paidTraining ?? false} onChange={(v) => updateShift({ paidTraining: v })} label="Paid Training Session" />
                      </div>

                      <div className="mt-5 flex justify-center">
                        <RemoveButton off={role.shifts.length === 1 ? "A role needs at least one shift" : undefined} onClick={() => { update(role.id, { shifts: role.shifts.filter((s) => s.id !== shift.id) }); setShiftIdx(0); }}>Remove Shift</RemoveButton>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <DashedAdd onClick={addRole}>Add Another Role</DashedAdd>
        </div>
      </div>

      <StepFooter onBack={onBack} nextLabel="Next Step: Zones & Requirements" onNext={onNext} />
    </div>
  );
}

function MarginBox({ tone, title, before, after, onBefore, onAfter }: {
  tone: "in" | "out"; title: string; before: string; after: string; onBefore: (v: string) => void; onAfter: (v: string) => void;
}) {
  return (
    <div className={cn("rounded-lg border p-3", tone === "in" ? "border-success/30 bg-success-subtle" : "border-destructive/20 bg-destructive/5")}>
      <p className={cn("text-xs font-medium", tone === "in" ? "text-success-hover" : "text-destructive")}>{title}</p>
      <div className="mt-2 grid grid-cols-2 gap-3">
        <div>
          <p className="text-[10px]">Before Working Time (Minutes) <span className="text-destructive">*</span></p>
          <TextInput className="mt-1 h-8 bg-background" value={before} placeholder="30" onChange={(e) => onBefore(e.target.value)} />
        </div>
        <div>
          <p className="text-[10px]">After Working Time (Minutes) <span className="text-destructive">*</span></p>
          <TextInput className="mt-1 h-8 bg-background" value={after} placeholder="30" onChange={(e) => onAfter(e.target.value)} />
        </div>
      </div>
    </div>
  );
}
