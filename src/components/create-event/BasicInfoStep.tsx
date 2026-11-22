import { MapPin, Plus, Trash2, Upload } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { BasicInfo, ProjectManager } from "@/lib/create-event/types";

let seq = 100;

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><Label className="text-xs text-neutral-muted">{label}</Label><div className="mt-1">{children}</div></div>;
}

export function BasicInfoStep({ info, onChange, onNext }: { info: BasicInfo; onChange: (info: BasicInfo) => void; onNext: () => void }) {
  const set = <K extends keyof BasicInfo>(key: K, value: BasicInfo[K]) => onChange({ ...info, [key]: value });
  const addManager = () => set("managers", [...info.managers, { id: `pm-${seq++}`, name: "", role: "" }]);
  const updateManager = (id: string, patch: Partial<ProjectManager>) =>
    set("managers", info.managers.map((m) => (m.id === id ? { ...m, ...patch } : m)));

  return (
    <div>
      <h2 className="text-lg font-semibold">Step 1: Basic Information</h2>
      <p className="mt-1 text-sm text-neutral-muted">Provide the core details to set up your event profile.</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-6">
          <section className="rounded-card border border-border bg-card p-5">
            <h3 className="text-sm font-semibold">Event Identity</h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-[96px_1fr_1fr]">
              <div>
                <Label className="text-xs text-neutral-muted">Event logo</Label>
                <button type="button" className="mt-1 flex h-20 w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border text-neutral-subtle hover:border-primary hover:text-primary">
                  <Upload className="h-4 w-4" /><span className="text-[10px]">Upload Logo</span>
                </button>
              </div>
              <Field label="Event Name"><Input value={info.eventName} onChange={(e) => set("eventName", e.target.value)} /></Field>
              <Field label="Event Type"><Input value={info.eventType} onChange={(e) => set("eventType", e.target.value)} placeholder="e.g. Entertainment" /></Field>
              <Field label="City"><Input value={info.city} onChange={(e) => set("city", e.target.value)} /></Field>
              <Field label="Location"><Input value={info.location} onChange={(e) => set("location", e.target.value)} /></Field>
            </div>
            <div className="mt-4">
              <Field label="Event Brief"><Textarea value={info.brief} onChange={(e) => set("brief", e.target.value)} placeholder="Describe the event objectives and background…" rows={3} /></Field>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <Label className="text-xs text-neutral-muted">Recurrency</Label>
              {(["Daily", "Monthly"] as const).map((opt) => (
                <label key={opt} className="flex items-center gap-1.5 text-sm">
                  <input type="radio" name="recurrency" checked={info.recurrency === opt} onChange={() => set("recurrency", opt)} className="accent-primary" />
                  {opt}
                </label>
              ))}
              <label className="ml-2 flex items-center gap-2 text-sm">
                <button
                  type="button" role="switch" aria-checked={info.singleDayEvent}
                  onClick={() => set("singleDayEvent", !info.singleDayEvent)}
                  className={cn("relative h-5 w-9 shrink-0 rounded-pill transition-colors", info.singleDayEvent ? "bg-primary" : "bg-neutral-border")}
                >
                  <span className={cn("absolute top-0.5 h-4 w-4 rounded-pill bg-white transition-transform", info.singleDayEvent ? "translate-x-[18px]" : "translate-x-0.5")} />
                </button>
                Single-day event
              </label>
            </div>
            {!info.singleDayEvent && (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field label="Number of Days"><Input type="number" min={0} value={info.numberOfDays} onChange={(e) => set("numberOfDays", e.target.value)} /></Field>
                <Field label="Paid Days Off"><Input type="number" min={0} value={info.paidDaysOff} onChange={(e) => set("paidDaysOff", e.target.value)} /></Field>
              </div>
            )}
          </section>

          <section className="rounded-card border border-border bg-card p-5">
            <h3 className="text-sm font-semibold">Event Timeline</h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              {([["Build-up", "buildUpStart", "buildUpEnd"], ["Actual Event", "actualStart", "actualEnd"], ["Dismantling", "dismantlingStart", "dismantlingEnd"]] as const).map(([label, startKey, endKey]) => (
                <div key={label} className="rounded-lg border border-border p-3">
                  <p className="text-xs font-medium text-neutral-muted">{label}</p>
                  <div className="mt-2 flex flex-col gap-2">
                    <Field label="Start"><Input type="datetime-local" value={info[startKey]} onChange={(e) => set(startKey, e.target.value)} /></Field>
                    <Field label="End"><Input type="datetime-local" value={info[endKey]} onChange={(e) => set(endKey, e.target.value)} /></Field>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-card border border-border bg-card p-5">
            <h3 className="text-sm font-semibold">Management &amp; Client</h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Check-in Verification Method"><Input value={info.checkInMethod} onChange={(e) => set("checkInMethod", e.target.value)} /></Field>
              <Field label="Client Name"><Input value={info.clientName} onChange={(e) => set("clientName", e.target.value)} placeholder="Select or enter client name" /></Field>
            </div>
            <div className="mt-4">
              <div className="flex items-center justify-between">
                <Label className="text-xs text-neutral-muted">Event Project Managers</Label>
                <button type="button" onClick={addManager} className="text-xs font-medium text-primary hover:underline">+ Add PM</button>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {info.managers.map((m) => (
                  <div key={m.id} className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2">
                    <div className="flex flex-col gap-1">
                      <input value={m.name} onChange={(e) => updateManager(m.id, { name: e.target.value })} placeholder="Name" className="w-32 border-none bg-transparent p-0 text-sm font-medium outline-none" />
                      <input value={m.role} onChange={(e) => updateManager(m.id, { role: e.target.value })} placeholder="Role" className="w-32 border-none bg-transparent p-0 text-xs text-neutral-muted outline-none" />
                    </div>
                    <button type="button" aria-label="Remove manager" onClick={() => set("managers", info.managers.filter((x) => x.id !== m.id))} className="text-neutral-subtle hover:text-destructive"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>

        <aside className="flex flex-col gap-4">
          <section className="rounded-card border border-border bg-card p-5">
            <h3 className="text-sm font-semibold">Location</h3>
            {/* Stylized map preview — a real map provider plugs in here later. */}
            <div className="relative mt-3 flex h-44 flex-col items-center justify-center gap-2 overflow-hidden rounded-lg border border-border bg-[linear-gradient(135deg,#f5f3ff_0%,#ede9fe_45%,#e0e7ff_100%)]">
              <div className="absolute inset-0 opacity-40 [background-image:linear-gradient(to_right,#c4b5fd33_1px,transparent_1px),linear-gradient(to_bottom,#c4b5fd33_1px,transparent_1px)] [background-size:22px_22px]" />
              <span className="relative flex h-9 w-9 items-center justify-center rounded-pill bg-primary text-primary-foreground shadow-md">
                <MapPin className="h-5 w-5" />
              </span>
              <p className="relative text-sm font-semibold" dir="rtl">مجال الإسكان بالمدينة الجامعية</p>
              <p className="relative text-xs text-neutral-muted">King Saud University, Riyadh</p>
              <p className="relative text-[11px] text-neutral-subtle">24.7136° N, 46.6753° E</p>
            </div>
            <div className="mt-3">
              <Field label="Location Boundaries"><Input value={info.locationBoundaries} onChange={(e) => set("locationBoundaries", e.target.value)} placeholder="Radius from center point (m)" /></Field>
            </div>
          </section>
        </aside>
      </div>

      <div className="mt-8 flex items-center justify-between border-t border-border pt-5">
        <Button variant="outline">Save As Draft</Button>
        <Button onClick={onNext} disabled={!info.eventName.trim()}>Next Step: Crew Size</Button>
      </div>
    </div>
  );
}
