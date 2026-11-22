import { useState } from "react";
import { TriangleAlert } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { ReasonPrompt } from "@/components/admin/ReasonPrompt";
import { formatScoredAgo, initials, type UnassignedGroup } from "@/lib/crew-match/data";

interface Props {
  groups: UnassignedGroup[];
  onReject: (id: string, reason: string) => void;
  onAddCapacity: (roleId: string, roleName: string, zoneLabel: string, amount: number) => void;
}

/**
 * Event-wide, always visible above the per-zone accordion: candidates whose role has no open
 * slot anywhere right now. They're real, scored requests — not hidden, just blocked on capacity.
 */
export function UnassignedSection({ groups, onReject, onAddCapacity }: Props) {
  const total = groups.reduce((n, g) => n + g.waiting.length, 0);
  return (
    <section className="overflow-hidden rounded-card border border-warning/30 bg-warning-subtle">
      <header className="flex items-center gap-2 border-b border-warning/20 px-5 py-3.5">
        <TriangleAlert className="h-4 w-4 shrink-0 text-warning" />
        <h2 className="text-base font-semibold text-warning">
          {total} applicant{total === 1 ? "" : "s"} waiting — no zone has room for {total === 1 ? "it" : "them"} yet
        </h2>
      </header>
      <div className="divide-y divide-warning/20">
        {groups.map((group) => (
          <RoleGroupRow key={group.role} group={group} onReject={onReject} onAddCapacity={onAddCapacity} />
        ))}
      </div>
    </section>
  );
}

function RoleGroupRow({ group, onReject, onAddCapacity }: { group: UnassignedGroup } & Pick<Props, "onReject" | "onAddCapacity">) {
  const [showCapacity, setShowCapacity] = useState(false);
  return (
    <div className="px-5 py-3.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h3 className="text-sm font-semibold">{group.role} <span className="font-normal text-neutral-muted">({group.waiting.length} waiting)</span></h3>
        <button type="button" onClick={() => setShowCapacity((v) => !v)} aria-expanded={showCapacity} className="ml-auto text-sm font-medium text-primary hover:underline">
          {showCapacity ? "Hide capacity options" : "Add capacity"}
        </button>
      </div>
      {showCapacity && (
        <ul className="mt-2 flex flex-wrap gap-2">
          {group.offeredIn.map(({ zone, role }) => (
            <li key={role.id}>
              <button
                type="button"
                onClick={() => onAddCapacity(role.id, group.role, `${zone.zone} · ${zone.area}`, 1)}
                className="rounded-pill border border-primary-soft bg-primary-subtle px-3 py-1 text-xs font-medium text-primary-hover transition-colors hover:border-primary"
              >
                +1 slot in {zone.zone} · {zone.area}
              </button>
            </li>
          ))}
          {group.offeredIn.length === 0 && (
            <li>
              <Link to="/events/new" className="inline-flex items-center gap-1 rounded-pill border border-primary-soft bg-primary-subtle px-3 py-1 text-xs font-medium text-primary-hover transition-colors hover:border-primary">
                No zone offers {group.role} yet — edit event to add a zone
              </Link>
            </li>
          )}
        </ul>
      )}
      <ul className="mt-2 divide-y divide-warning/10">
        {group.waiting.map(({ candidate: c }) => <WaitingRow key={c.id} candidate={c} onReject={onReject} />)}
      </ul>
    </div>
  );
}

function WaitingRow({ candidate: c, onReject }: { candidate: UnassignedGroup["waiting"][number]["candidate"]; onReject: Props["onReject"] }) {
  const [rejecting, setRejecting] = useState(false);
  return (
    <li className="py-2.5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-pill bg-background text-xs font-semibold text-primary">{initials(c.name)}</div>
        <div className="min-w-0 flex-1 basis-48">
          <div className="text-sm font-medium">{c.name}</div>
          <p className="text-sm text-neutral-muted">{c.reason}</p>
          <p className="mt-1 text-xs text-neutral-subtle">{formatScoredAgo(c.scoredMinutesAgo)}</p>
        </div>
        {!rejecting && (
          <button type="button" onClick={() => setRejecting(true)} className="ml-auto rounded-lg border border-border bg-background px-3 py-1 text-sm font-medium text-neutral-muted transition-colors hover:bg-muted hover:text-foreground">
            Reject
          </button>
        )}
      </div>
      {rejecting && (
        <ReasonPrompt className="mt-2 pl-14" placeholder="Reason for rejecting (short reason)" confirmLabel="Confirm reject" onConfirm={(r) => onReject(c.id, r)} onCancel={() => setRejecting(false)} />
      )}
    </li>
  );
}
