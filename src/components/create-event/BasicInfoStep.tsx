import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

export interface BasicInfo { name: string; date: string; location: string }

export function BasicInfoStep({ info, onChange, onNext }: { info: BasicInfo; onChange: (info: BasicInfo) => void; onNext: () => void }) {
  return (
    <div className="max-w-xl">
      <h2 className="text-lg font-semibold">Basic Info</h2>
      <p className="mt-1 text-sm text-neutral-muted">Name the event and set where and when it happens.</p>
      <div className="mt-6 flex flex-col gap-4">
        <div>
          <Label htmlFor="event-name" className="text-xs text-neutral-muted">Event Name</Label>
          <Input id="event-name" value={info.name} placeholder="e.g. Summer Sound Festival 2026" onChange={(e) => onChange({ ...info, name: e.target.value })} className="mt-1" />
        </div>
        <div>
          <Label htmlFor="event-date" className="text-xs text-neutral-muted">Event Date</Label>
          <Input id="event-date" type="date" value={info.date} onChange={(e) => onChange({ ...info, date: e.target.value })} className="mt-1" />
        </div>
        <div>
          <Label htmlFor="event-location" className="text-xs text-neutral-muted">Location</Label>
          <Input id="event-location" value={info.location} placeholder="e.g. King Fahd Stadium, Riyadh" onChange={(e) => onChange({ ...info, location: e.target.value })} className="mt-1" />
        </div>
      </div>
      <div className="mt-8 flex justify-end border-t border-border pt-5">
        <Button onClick={onNext} disabled={!info.name.trim()}>Next Step: Crew Size</Button>
      </div>
    </div>
  );
}
