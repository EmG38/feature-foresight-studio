import { useState } from "react";
import { cn } from "@/lib/utils";
import type { Candidate, RoleGroup, ZoneGroup } from "@/lib/crew-match/data";

/** Inline review step for an AI exclusion: shows score, reason and applied role, lets the admin pick the Review role. */
export function OverridePanel({ c, zone, home, onConfirm, onCancel, className }: {
  c: Candidate; zone: ZoneGroup; home: RoleGroup; onConfirm: (roleId: string) => void; onCancel: () => void; className?: string;
}) {
  const [target, setTarget] = useState(home.id);
  const t = zone.roles.find((r) => r.id === target);
  return (
    <div className={cn("mt-3 rounded-lg border border-border bg-muted/50 px-3 py-3 text-sm", className)}>
      <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-3">
        <div><dt className="text-xs text-neutral-muted">Match score</dt><dd className="font-semibold">{c.score != null ? `${c.score} / 100` : "Not scored"}</dd></div>
        <div><dt className="text-xs text-neutral-muted">Applied for</dt><dd className="font-medium">{home.role} · {zone.zone}</dd></div>
        <div className="sm:col-span-3"><dt className="text-xs text-neutral-muted">Excluded because</dt><dd>{c.reason}</dd></div>
      </dl>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span>Move to Review as</span>
        <select
          aria-label={`Review role for ${c.name}`}
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          className={cn("h-8 rounded-lg border bg-background px-2 text-sm outline-none focus:border-primary", target !== home.id ? "border-warning text-warning" : "border-border text-foreground")}
        >
          {zone.roles.map((r) => <option key={r.id} value={r.id}>{r.role}{r.id === home.id ? " (applied)" : ""}</option>)}
        </select>
        <div className="ml-auto flex items-center gap-2">
          <button type="button" onClick={() => onConfirm(target)} className="rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
            {target === home.id ? "Confirm override" : `Confirm as ${t?.role}`}
          </button>
          <button type="button" onClick={onCancel} className="px-2 text-sm text-neutral-muted hover:text-foreground">Cancel</button>
        </div>
      </div>
    </div>
  );
}
