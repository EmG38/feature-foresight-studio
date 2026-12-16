import { PopupModal, ProfileCard } from "@/components/ui/popup-modal";
import { MapPin } from "lucide-react";
import { HeadsUpNote } from "@/components/admin/TierChip";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";
import { formatScoredAgo, type Candidate, type Role, type ZoneGroup } from "@/lib/crew-match/data";
import { BANDS, bandOf, scoreBreakdown, whyZone } from "@/lib/crew-match/score";
import { DEFAULT_WEIGHTS, FACTORS } from "@/lib/weights/weights";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidate: Candidate;
  role: Role;
  /** The zone they have, or the one the AI suggests. */
  zone?: ZoneGroup | undefined;
}

/** Everything behind one applicant's score — the detail view a row opens into. */
export function ApplicantDetailDialog({ open, onOpenChange, candidate: c, role, zone }: Props) {
  const band = bandOf(c.score ?? 0);
  return (
    <PopupModal
      open={open}
      onClose={() => onOpenChange(false)}
      tone="ai"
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
              className={`text-3xl font-semibold ${band === "low" ? "text-error-500" : band === "ready" ? "text-success" : ""}`}
            >
              {c.score}
              <span className="text-base font-medium"> · {BANDS[band].label}</span>
            </span>
            <span className="mb-1 text-xs text-neutral-muted">
              Match score out of 100 · {role} weight profile
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-pill bg-neutral-border/60">
            <div
              className={`h-full rounded-pill ${band === "low" ? "bg-error-500" : band === "ready" ? "bg-success" : "bg-neutral-400"} transition-[width] duration-500 ease-out`}
              style={{ width: `${c.score}%` }}
            />
          </div>
        </div>
      )}

      {c.headsUp && (
        <div className="mt-4">
          <HeadsUpNote>{c.headsUp}</HeadsUpNote>
        </div>
      )}

      {c.score != null && (
        <section className="mt-5" aria-label="Why this score">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-muted">
            <ScoringSpark className="h-3 w-3 shrink-0 text-primary" />
            Why this score
          </p>
          <ul className="mt-2 flex flex-col gap-2.5">
            {scoreBreakdown(c, role).map((f) => (
              <li key={f.id}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-neutral-muted">
                    {f.label}: <strong className="font-medium text-foreground">{f.value}</strong>
                  </span>
                  <span className="text-xs tabular-nums text-neutral-muted">
                    <strong className="font-medium text-foreground">{f.points}</strong>/{f.max}
                  </span>
                </div>
                <div className="mt-1 h-1 overflow-hidden rounded-pill bg-neutral-100">
                  <div
                    className="h-full rounded-pill bg-primary"
                    style={{ width: `${(f.points / f.max) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {zone && (
        <section className="mt-4" aria-label="Why this zone">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-muted">
            <MapPin className="h-3 w-3 shrink-0 text-primary" />
            Why this zone
          </p>
          <p className="mt-1.5">{whyZone(c, zone)}</p>
        </section>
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
