import { useState } from "react";
import { Check } from "lucide-react";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";
import { FullBadge } from "@/components/admin/FullBadge";
import { cn } from "@/lib/utils";
import { ReasonPrompt } from "@/components/admin/ReasonPrompt";
import {
  canPass, canPlaceInto, formatScoredAgo, initials, isZoneFull, openSlots, readyIds, sortByCoverage, zoneOpen,
  type Candidate, type RoleGroup, type ZoneGroup,
} from "@/lib/crew-match/data";

interface Props {
  groups: ZoneGroup[];
  onPlace: (ids: string[]) => void;
  onPass: (id: string, reason: string) => void;
  onConfirm: (roleId: string) => void;
  onOverride: (id: string, note: string) => void;
}

export function QueueTab({ groups, onPlace, onPass, onConfirm, onOverride }: Props) {
  if (groups.length === 0) {
    return (
      <div className="flex h-60 items-center justify-center rounded-surface border border-dashed border-border text-sm text-neutral-subtle">
        Queue is clear
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      {sortByCoverage(groups).map((g) => (
        <section key={g.id} className="overflow-hidden rounded-card border border-border bg-card">
          <header className="flex items-center gap-3 border-b border-border px-5 py-3.5">
            <h2 className="text-base font-semibold">
              {g.zone} · {g.area} · <span className="text-neutral-muted">{zoneOpen(g)} open</span>
            </h2>
            {isZoneFull(g) && <FullBadge />}
          </header>
          <div className="divide-y divide-border">
            {g.roles.map((r) => (
              <RoleSection key={r.id} r={r} onPlace={onPlace} onPass={onPass} onOverride={onOverride} onConfirm={() => onConfirm(r.id)} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function RoleSection({ r, onPlace, onPass, onOverride, onConfirm }: { r: RoleGroup; onPlace: (ids: string[]) => void; onPass: (id: string, reason: string) => void; onOverride: (id: string, note: string) => void; onConfirm: () => void }) {
  const ready = readyIds(r);
  const pct = r.quota ? Math.min(r.filled / r.quota, 1) * 100 : 100;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-muted/50 px-5 py-3">
        <h3 className="text-sm font-semibold">{r.role} <span className="font-normal text-neutral-muted">({r.quota} needed)</span></h3>
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-24 overflow-hidden rounded-pill bg-neutral-border">
            <div className={cn("h-full rounded-pill", openSlots(r) === 0 ? "bg-success" : "bg-primary")} style={{ width: `${pct}%` }} />
          </div>
          <span className="text-xs text-neutral-muted">{Math.min(r.filled, r.quota)}/{r.quota} filled</span>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {ready.length > 0 && (
            <button type="button" onClick={() => onPlace(ready)} className="rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover">
              Place All Ready ({ready.length})
            </button>
          )}
          <button
            type="button"
            onClick={onConfirm}
            aria-pressed={r.confirmed}
            title={r.confirmed ? "Click to undo confirmation" : "Confirm this roster"}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors",
              r.confirmed ? "border-success bg-success-subtle text-success-hover" : "border-border text-neutral-muted hover:bg-muted hover:text-foreground",
            )}
          >
            <Check className="h-4 w-4" />
            {r.confirmed ? "Confirmed" : "Confirm"}
          </button>
        </div>
      </div>
      {r.candidates.length === 0 ? (
        <p className="px-5 py-3 text-sm text-neutral-subtle">No one waiting for this role</p>
      ) : (
        <ul className="divide-y divide-border">
          {r.candidates.map((c) => (
            <CandidateRow key={c.id} c={c} locked={r.confirmed} canPlace={canPlaceInto(r)} onPlace={() => onPlace([c.id])} onPass={(reason) => onPass(c.id, reason)} onOverride={(note) => onOverride(c.id, note)} />
          ))}
        </ul>
      )}
    </div>
  );
}

function CandidateRow({ c, locked, canPlace, onPlace, onPass, onOverride }: { c: Candidate; locked: boolean; canPlace: boolean; onPlace: () => void; onPass: (reason: string) => void; onOverride: (note: string) => void }) {
  const [passing, setPassing] = useState(false);
  const [overriding, setOverriding] = useState(false);
  const excluded = c.tier === "excluded";
  return (
    <li className={cn("px-5 py-3.5", excluded && "bg-muted")}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-pill text-sm font-semibold", excluded ? "bg-neutral-border text-neutral-muted" : "bg-primary-subtle text-primary")}>
          {initials(c.name)}
        </div>
        <div className="min-w-0 flex-1 basis-48">
          <div className={cn("text-sm font-medium", excluded && "text-neutral-muted")}>{c.name}</div>
          <p className={cn("text-sm", excluded ? "text-neutral-subtle" : "text-neutral-muted")}>{c.reason}</p>
          {c.overrideNote && <p className="mt-1 text-xs text-warning">Exclusion overridden: {c.overrideNote}</p>}
          <p className="mt-1 text-xs text-neutral-subtle">{formatScoredAgo(c.scoredMinutesAgo)}</p>
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <TierChip c={c} />
          {!locked && c.tier === "review" && canPlace && !passing && (
            <button type="button" onClick={onPlace} className="rounded-lg border border-primary px-3 py-1 text-sm font-medium text-primary transition-colors hover:bg-primary-subtle">
              Place
            </button>
          )}
          {!locked && canPass(c) && !passing && (
            <button type="button" onClick={() => setPassing(true)} className="rounded-lg border border-border px-3 py-1 text-sm font-medium text-neutral-muted transition-colors hover:bg-muted hover:text-foreground">
              Reject
            </button>
          )}
          {!locked && excluded && !overriding && (
            <button type="button" onClick={() => setOverriding(true)} className="rounded-lg border border-border bg-background px-3 py-1 text-sm font-medium text-neutral-muted transition-colors hover:bg-muted hover:text-foreground">
              Override
            </button>
          )}
        </div>
      </div>
      {passing && !locked && (
        <ReasonPrompt className="mt-3 pl-14" placeholder="Reason for rejecting (short reason)" confirmLabel="Confirm reject" onConfirm={(r) => onPass(r)} onCancel={() => setPassing(false)} />
      )}
      {overriding && !locked && (
        <ReasonPrompt className="mt-3 pl-14" placeholder="Why override this exclusion?" confirmLabel="Move to Review" onConfirm={(n) => { setOverriding(false); onOverride(n); }} onCancel={() => setOverriding(false)} />
      )}
    </li>
  );
}

function TierChip({ c }: { c: Candidate }) {
  const base = "inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-xs font-medium whitespace-nowrap";
  const scan = <ScoringSpark className="h-3 w-3" />;
  if (c.tier === "ready") return <span className={cn(base, "bg-success-subtle text-success-hover")}>{scan}{c.score} · Ready</span>;
  if (c.tier === "review") return <span className={cn(base, "bg-warning-subtle text-warning")}>{scan}{c.score != null ? `${c.score} · ` : ""}Review</span>;
  return <span className={cn(base, "bg-neutral-border text-neutral-muted")}>Excluded</span>;
}
