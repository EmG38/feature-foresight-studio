import { PopupModal, ProfileCard } from "@/components/ui/popup-modal";
import { CircleCheck, OctagonAlert } from "lucide-react";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";
import { formatScoredAgo, type Candidate, type Role, type ZoneGroup } from "@/lib/crew-match/data";
import { DEFAULT_WEIGHTS, FACTORS } from "@/lib/weights/weights";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidate: Candidate;
  role: Role;
  /** Set once the candidate has a zone (Joined/Placed); absent at the Pending stage. */
  zone?: ZoneGroup;
}

/** Everything behind one applicant's score — the detail view a row opens into. */
export function ApplicantDetailDialog({ open, onOpenChange, candidate: c, role, zone }: Props) {
  const excluded = c.tier === "excluded";
  const ready = c.tier === "ready";
  return (
    <PopupModal
      open={open}
      onClose={() => onOpenChange(false)}
      tone={excluded ? "neutral" : "ai"}
      title="Score details"
      lead={
        <ProfileCard
          name={c.name}
          sub={`${c.staffId} · ${role}${zone ? ` · ${zone.zone} · ${zone.area}` : ""}`}
        />
      }
    >
      {c.score != null && (
        <div>
          <div className="flex items-end gap-2">
            <span
              className={`text-3xl font-semibold ${excluded ? "text-destructive" : ready ? "text-success" : ""}`}
            >
              {c.score}
            </span>
            <span className="mb-1 text-xs text-neutral-muted">
              Match score out of 100 · {role} weight profile
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-pill bg-neutral-border/60">
            <div
              className={`h-full rounded-pill ${excluded ? "bg-destructive" : ready ? "bg-success" : "bg-primary"} transition-[width] duration-500 ease-out`}
              style={{ width: `${c.score}%` }}
            />
          </div>
        </div>
      )}

      {c.reason && excluded && (
        <div
          role="alert"
          className="mt-4 flex gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3"
        >
          <OctagonAlert className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-destructive">
              Excluded by AI · hard filter failed
            </p>
            <p className="mt-1 text-sm font-medium text-foreground">{c.reason}</p>
            <p className="mt-1 text-xs text-neutral-muted">
              You can still accept them. Accepting overrides the AI rule.
            </p>
          </div>
        </div>
      )}

      {c.reason && ready && (
        <div
          role="status"
          className="mt-4 flex gap-3 rounded-lg border border-success/30 bg-success-subtle/60 p-3"
        >
          <CircleCheck className="mt-0.5 h-5 w-5 shrink-0 text-success" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-success-hover">
              Ready · strong match
            </p>
            <p className="mt-1 text-sm font-medium text-foreground">{c.reason}</p>
            <p className="mt-1 text-xs text-neutral-muted">
              Passed every hard filter — safe to accept.
            </p>
          </div>
        </div>
      )}

      {c.reason && !excluded && !ready && (
        <div className="mt-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-muted">
            <ScoringSpark className="h-3 w-3 shrink-0 text-primary" />
            Why this score
          </p>
          <p className="mt-2 text-sm">{c.reason}</p>
        </div>
      )}

      <p className="mt-3 text-xs text-neutral-subtle">{formatScoredAgo(c.scoredMinutesAgo)}</p>

      {c.score != null && (
        <div className="mt-4 rounded-lg border border-border bg-muted/50 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-neutral-muted">
            Scored using these weights
          </p>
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
    </PopupModal>
  );
}
