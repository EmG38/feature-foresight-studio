import { TriangleAlert } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";
import { cn } from "@/lib/utils";
import { closeCallRival, formatScoredAgo, initials, type Candidate, type RoleGroup, type ZoneGroup } from "@/lib/crew-match/data";
import { DEFAULT_WEIGHTS, FACTORS } from "@/lib/weights/weights";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidate: Candidate;
  role: RoleGroup;
  zone: ZoneGroup;
}

/** Everything behind one applicant's score — the detail view "See more details" opens into. */
export function ApplicantDetailDialog({ open, onOpenChange, candidate: c, role, zone }: Props) {
  const rival = closeCallRival(role, c);
  const reasons = c.reason.split(/,\s*/).filter(Boolean);
  const others = role.candidates
    .filter((x) => x.id !== c.id && (x.tier === "ready" || x.tier === "review"))
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-pill bg-primary-subtle text-sm font-semibold text-primary">{initials(c.name)}</div>
          <div>
            <DialogTitle>{c.name}</DialogTitle>
            <DialogDescription className="mt-0.5">{c.staffId} · {role.role} · {zone.zone} · {zone.area}</DialogDescription>
          </div>
        </div>

        {c.score != null && (
          <div className="mt-4">
            <div className="flex items-end gap-2">
              <span className="text-3xl font-semibold">{c.score}</span>
              <span className="mb-1 text-xs text-neutral-muted">Match score out of 100 · {role.role} weight profile</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-pill bg-neutral-border/60">
              <div className="h-full rounded-pill bg-primary transition-[width] duration-500 ease-out" style={{ width: `${c.score}%` }} />
            </div>
          </div>
        )}

        {rival && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-warning/30 bg-warning-subtle px-3 py-2.5 text-sm text-warning">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <p><span className="font-semibold">Close call</span> — {rival.name} scored {rival.score}, within {Math.abs((rival.score ?? 0) - (c.score ?? 0))} points of this pick. Worth a second look.</p>
          </div>
        )}

        {reasons.length > 0 && (
          <div className="mt-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-neutral-muted">Top reasons</p>
            <ul className="mt-2 flex flex-col gap-1.5">
              {reasons.map((r) => (
                <li key={r} className="flex items-start gap-2 text-sm">
                  <ScoringSpark className="mt-0.5 h-3 w-3 shrink-0 text-primary" />
                  {r}
                </li>
              ))}
            </ul>
          </div>
        )}

        <p className="mt-4 text-xs text-neutral-subtle">{formatScoredAgo(c.scoredMinutesAgo)}</p>

        {c.score != null && (
          <div className="mt-4 rounded-lg border border-border bg-muted/50 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-neutral-muted">Scored using these weights</p>
            <ul className="mt-2 flex flex-col gap-1">
              {FACTORS.map((f) => (
                <li key={f.id} className="flex items-center justify-between text-xs">
                  <span className="text-neutral-muted">{f.label}</span>
                  <span className="font-medium">{DEFAULT_WEIGHTS[f.id]}%</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {others.length > 0 && (
          <div className="mt-4 border-t border-border pt-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-neutral-muted">Other candidates for {role.role} here</p>
            <ul className="mt-2 flex flex-col gap-2">
              {others.map((o) => (
                <li key={o.id} className="flex items-center justify-between text-sm">
                  <span>{o.name}</span>
                  <span className={cn("font-medium", o.tier === "ready" ? "text-success-hover" : "text-warning")}>{o.score} · {o.tier === "ready" ? "Ready" : "Review"}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
