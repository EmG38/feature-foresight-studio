import { useState } from "react";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";
import { cn } from "@/lib/utils";
import { ReasonPrompt } from "@/components/admin/ReasonPrompt";
import { canPass, formatScoredAgo, initials, readyIds, sortByCoverage, type Candidate, type ZoneGroup } from "@/lib/crew-match/data";

interface Props {
  groups: ZoneGroup[];
  onPlace: (ids: string[]) => void;
  onPass: (id: string, reason: string) => void;
}

export function QueueTab({ groups, onPlace, onPass }: Props) {
  const visible = sortByCoverage(groups).filter((g) => g.candidates.length > 0);
  if (visible.length === 0) {
    return (
      <div className="flex h-60 items-center justify-center rounded-surface border border-dashed border-border text-sm text-neutral-subtle">
        Queue is clear
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      {visible.map((g) => {
        const ready = readyIds(g);
        return (
          <section key={g.id} className="overflow-hidden rounded-card border border-border bg-card">
            <header className="flex items-center justify-between gap-4 border-b border-border px-5 py-3.5">
              <h2 className="text-base font-semibold">
                {g.zone} · {g.role} · <span className="text-neutral-muted">{g.openSlots} open</span>
              </h2>
              {ready.length > 0 && (
                <button
                  type="button"
                  onClick={() => onPlace(ready)}
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
                >
                  Place All Ready ({ready.length})
                </button>
              )}
            </header>
            <ul className="divide-y divide-border">
              {g.candidates.map((c) => (
                <CandidateRow key={c.id} c={c} onPlace={() => onPlace([c.id])} onPass={(r) => onPass(c.id, r)} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function CandidateRow({ c, onPlace, onPass }: { c: Candidate; onPlace: () => void; onPass: (reason: string) => void }) {
  const [passing, setPassing] = useState(false);
  const excluded = c.tier === "excluded";
  return (
    <li className={cn("px-5 py-3.5", excluded && "bg-muted")}>
      <div className="flex items-center gap-4">
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-pill text-sm font-semibold",
            excluded ? "bg-neutral-border text-neutral-muted" : "bg-primary-subtle text-primary",
          )}
        >
          {initials(c.name)}
        </div>
        <div className="min-w-0 flex-1">
          <div className={cn("text-sm font-medium", excluded && "text-neutral-muted")}>{c.name}</div>
          <p className={cn("text-sm", excluded ? "text-neutral-subtle" : "text-neutral-muted")}>{c.reason}</p>
          <p className="mt-1 text-xs text-neutral-subtle">{formatScoredAgo(c.scoredMinutesAgo)}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <TierChip c={c} />
          {c.tier === "review" && !passing && (
            <button type="button" onClick={onPlace} className="rounded-lg border border-primary px-3 py-1 text-sm font-medium text-primary transition-colors hover:bg-primary-subtle">
              Place
            </button>
          )}
          {canPass(c) && !passing && (
            <button type="button" onClick={() => setPassing(true)} className="rounded-lg border border-border px-3 py-1 text-sm font-medium text-neutral-muted transition-colors hover:bg-muted hover:text-foreground">
              Reject
            </button>
          )}
        </div>
      </div>
      {passing && (
        <ReasonPrompt
          className="mt-3 pl-14"
          placeholder="Reason for rejecting (short reason)"
          confirmLabel="Confirm reject"
          onConfirm={(r) => onPass(r)}
          onCancel={() => setPassing(false)}
        />
      )}
    </li>
  );
}

function TierChip({ c }: { c: Candidate }) {
  const base = "inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-xs font-medium whitespace-nowrap";
  const scan = <ScoringSpark className="h-3 w-3" />;
  if (c.tier === "ready") return <span className={cn(base, "bg-success-subtle text-success-hover")}>{scan}{c.score} · Ready</span>;
  if (c.tier === "review") return <span className={cn(base, "bg-warning-subtle text-warning")}>{scan}{c.score} · Review</span>;
  return <span className={cn(base, "bg-neutral-border text-neutral-muted")}>Excluded</span>;
}
