import { Button } from "@/components/ui/button";
import { validateNeeds } from "@/lib/create-event/spread";
import { roleTotal, type DraftRole, type DraftZone } from "@/lib/create-event/types";
import type { BasicInfo } from "./BasicInfoStep";

export function PublishStep({
  info, roles, zones, onBack, onPublish,
}: { info: BasicInfo; roles: DraftRole[]; zones: DraftZone[]; onBack: () => void; onPublish: () => void }) {
  const checks = validateNeeds(zones, roles);
  return (
    <div className="max-w-xl">
      <h2 className="text-lg font-semibold">Review & Publish</h2>
      <p className="mt-1 text-sm text-neutral-muted">Check the summary below, then publish the event.</p>

      <div className="mt-6 rounded-card border border-border bg-card p-4">
        <h3 className="text-sm font-semibold">{info.name || "Untitled event"}</h3>
        <p className="mt-0.5 text-xs text-neutral-muted">{info.date || "No date set"} · {info.location || "No location set"}</p>
      </div>

      <div className="mt-4 rounded-card border border-border bg-card p-4">
        <h3 className="text-sm font-semibold">Roles</h3>
        <ul className="mt-2 flex flex-col gap-1.5">
          {roles.map((r) => {
            const check = checks.find((c) => c.role.id === r.id)!;
            return (
              <li key={r.id} className="flex items-center justify-between text-sm">
                <span>{r.name || "Untitled role"}</span>
                <span className={check.status === "exact" ? "text-success" : check.status === "under" ? "text-warning" : "text-destructive"}>
                  {check.assigned}/{roleTotal(r)} assigned to zones
                </span>
              </li>
            );
          })}
          {roles.length === 0 && <li className="text-sm text-neutral-subtle">No roles added</li>}
        </ul>
      </div>

      <div className="mt-4 rounded-card border border-border bg-card p-4">
        <h3 className="text-sm font-semibold">Zones</h3>
        <ul className="mt-2 flex flex-col gap-1.5">
          {zones.map((z) => (
            <li key={z.id} className="flex items-center justify-between text-sm">
              <span>{z.name}</span>
              <span className="text-neutral-muted">{z.supervisor || "No supervisor"}</span>
            </li>
          ))}
          {zones.length === 0 && <li className="text-sm text-neutral-subtle">No zones added</li>}
        </ul>
      </div>

      <div className="mt-8 flex items-center justify-between border-t border-border pt-5">
        <Button variant="outline" onClick={onBack}>Back</Button>
        <Button onClick={onPublish}>Publish Event</Button>
      </div>
    </div>
  );
}
