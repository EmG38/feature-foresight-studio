import { ChevronDown, MapPin, Plus, Trash2, Upload } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { BasicInfo, ProjectManager } from "@/lib/create-event/types";
import { Card, Field, StepFooter, StepHeading, Toggle } from "./ui";

let seq = 100;

function Select({ value, onChange, options, placeholder }: { value: string; onChange: (v: string) => void; options: string[]; placeholder?: string }) {
  return (
    <div className="relative">
      <select
        value={value} onChange={(e) => onChange(e.target.value)}
        className={cn("h-9 w-full appearance-none rounded-lg border border-input bg-background px-3 pr-8 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring", !value && "text-neutral-subtle")}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-subtle" />
    </div>
  );
}

const TIMELINE = [
  ["Build-up", "buildUpStart", "buildUpEnd", "text-success"],
  ["Actual Event", "actualStart", "actualEnd", "text-primary"],
  ["Dismantling", "dismantlingStart", "dismantlingEnd", "text-warning"],
] as const;

export function BasicInfoStep({ info, onChange, onNext }: { info: BasicInfo; onChange: (info: BasicInfo) => void; onNext: () => void }) {
  const set = <K extends keyof BasicInfo>(key: K, value: BasicInfo[K]) => onChange({ ...info, [key]: value });
  const addManager = () => set("managers", [...info.managers, { id: `pm-${seq++}`, name: "", role: "" }]);
  const updateManager = (id: string, patch: Partial<ProjectManager>) =>
    set("managers", info.managers.map((m) => (m.id === id ? { ...m, ...patch } : m)));

  return (
    <div>
      <StepHeading title="Step 1: Basic Information" subtitle="Provide the core details to set up your event profile." />

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="flex flex-col gap-6">
          <Card title="Event Identity">
            <div className="grid gap-4 sm:grid-cols-[110px_1fr_1fr]">
              <div className="sm:row-span-2">
                <p className="text-xs">Event Image <span className="text-destructive">*</span></p>
                <button type="button" className="mt-1.5 flex h-[104px] w-full flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-border bg-muted text-neutral-subtle hover:border-primary hover:text-primary">
                  <Upload className="h-4 w-4" /><span className="text-[10px]">Upload Image</span>
                </button>
              </div>
              <Field label="Event Name" required><Input value={info.eventName} onChange={(e) => set("eventName", e.target.value)} placeholder="Event Name" /></Field>
              <Field label="Event Type" required><Select value={info.eventType} onChange={(v) => set("eventType", v)} options={["Entertainment", "Sports", "Conference", "Exhibition"]} placeholder="Select type" /></Field>
              <Field label="City" required><Select value={info.city} onChange={(v) => set("city", v)} options={["Riyadh", "Jeddah", "Dammam", "Al Ula"]} placeholder="Select city" /></Field>
              <Field label="Location" required>
                <div className="relative">
                  <Input value={info.location} onChange={(e) => set("location", e.target.value)} placeholder="Search location" className="pr-8" />
                  <MapPin className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-subtle" />
                </div>
              </Field>
            </div>
            <Field label="Event Brief" required className="mt-4">
              <Textarea value={info.brief} onChange={(e) => set("brief", e.target.value)} placeholder="Describe the event objectives and background…" rows={4} />
            </Field>

            <div className="mt-4">
              <p className="text-xs">Recurrency <span className="text-destructive">*</span></p>
              <div className="mt-2 flex flex-wrap items-center gap-5">
                {(["Daily", "Monthly"] as const).map((opt) => (
                  <label key={opt} className="flex items-center gap-1.5 text-sm">
                    <input type="radio" name="recurrency" checked={info.recurrency === opt} onChange={() => set("recurrency", opt)} className="accent-primary" />
                    {opt}
                  </label>
                ))}
                <label className="flex items-center gap-2 text-sm">
                  <Toggle checked={info.singleDayEvent} onChange={(v) => set("singleDayEvent", v)} label="Single-day event" />
                  Single-day event
                </label>
              </div>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Number of Days" required><Input type="number" min={0} disabled={info.singleDayEvent} value={info.numberOfDays} onChange={(e) => set("numberOfDays", e.target.value)} placeholder="Number of Days" /></Field>
              <Field label="Paid Days Off" required><Input type="number" min={0} disabled={info.singleDayEvent} value={info.paidDaysOff} onChange={(e) => set("paidDaysOff", e.target.value)} placeholder="Paid Days Off" /></Field>
            </div>
          </Card>

          <Card title="Event Timeline">
            <div className="grid gap-4 sm:grid-cols-3">
              {TIMELINE.map(([label, startKey, endKey, tone]) => (
                <div key={label}>
                  <p className="text-xs">{label} <span className="text-destructive">*</span></p>
                  <div className="mt-1.5 flex flex-col gap-3 rounded-lg border border-border bg-muted p-3">
                    <div>
                      <p className={cn("text-[11px] font-medium", tone)}>Start</p>
                      <Input type="datetime-local" value={info[startKey]} onChange={(e) => set(startKey, e.target.value)} className="mt-1 bg-background text-xs" />
                    </div>
                    <div>
                      <p className={cn("text-[11px] font-medium", tone)}>End</p>
                      <Input type="datetime-local" value={info[endKey]} onChange={(e) => set(endKey, e.target.value)} className="mt-1 bg-background text-xs" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card title="Management & Client">
            <Field label="Check-in Verification Method" required>
              <Select value={info.checkInMethod} onChange={(v) => set("checkInMethod", v)} options={["Basic Verification", "QR Code", "Face Recognition"]} />
            </Field>
            <div className="mt-5">
              <div className="flex items-center justify-between">
                <p className="text-xs">Event Project Managers <span className="text-destructive">*</span></p>
                <button type="button" onClick={addManager} className="text-xs font-medium text-primary hover:underline">+ Add PM</button>
              </div>
              <div className="mt-2 grid gap-3 sm:grid-cols-3">
                {info.managers.map((m) => (
                  <div key={m.id} className="relative rounded-lg border border-border bg-muted p-3">
                    <button type="button" aria-label="Remove manager" onClick={() => set("managers", info.managers.filter((x) => x.id !== m.id))} className="absolute right-2 top-2 text-neutral-subtle hover:text-destructive"><Trash2 className="h-3.5 w-3.5" /></button>
                    <p className="text-[11px] text-neutral-muted">Name of Project Manager</p>
                    <input value={m.name} onChange={(e) => updateManager(m.id, { name: e.target.value })} placeholder="Name" className="w-full border-none bg-transparent p-0 text-sm font-medium outline-none" />
                    <p className="mt-2 text-[11px] text-neutral-muted">Phone / Role</p>
                    <input value={m.role} onChange={(e) => updateManager(m.id, { role: e.target.value })} placeholder="Role" className="w-full border-none bg-transparent p-0 text-xs outline-none" />
                  </div>
                ))}
                <button type="button" onClick={addManager} className="flex min-h-[92px] flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border text-xs text-neutral-subtle hover:border-primary hover:text-primary">
                  <Plus className="h-4 w-4" /> Assign Manager
                </button>
              </div>
            </div>
            <Field label="Client Name" required className="mt-5">
              <Select value={info.clientName} onChange={(v) => set("clientName", v)} options={["Royal Commission for AlUla", "Riyadh Season", "Saudi Tourism Authority"]} placeholder="Select or enter client name" />
            </Field>
          </Card>
        </div>

        <aside>
          <Card title="Location">
            {/* Stylized map preview — a real map provider plugs in here later. */}
            <div className="relative flex h-40 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
              <div className="absolute inset-0 opacity-60 [background-image:linear-gradient(to_right,var(--primary-soft)_1px,transparent_1px),linear-gradient(to_bottom,var(--primary-soft)_1px,transparent_1px)] [background-size:22px_22px]" />
              <span className="relative flex h-8 w-8 items-center justify-center rounded-pill bg-destructive text-primary-foreground shadow-md"><MapPin className="h-4 w-4" /></span>
            </div>
            <div className="mt-4 flex items-start gap-2">
              <div>
                <p className="text-[11px] text-neutral-muted">Event Location</p>
                <p className="mt-0.5 text-sm font-semibold" dir="rtl">مجال الإسكان بالمدينة الجامعية</p>
              </div>
            </div>
            <Field label="Location Boundaries (m)" required className="mt-4">
              <Input value={info.locationBoundaries} onChange={(e) => set("locationBoundaries", e.target.value)} placeholder="1000" />
            </Field>
            <p className="mt-1 text-[11px] text-neutral-subtle">Radius allowed around the event location for check-in.</p>
          </Card>
        </aside>
      </div>

      <StepFooter nextLabel="Next Step: Crew Size" onNext={onNext} nextDisabled={!info.eventName.trim()} />
    </div>
  );
}
