import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import { ChevronDown, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";
import { ReasonPrompt } from "@/components/admin/ReasonPrompt";
import { TierChip } from "@/components/admin/TierChip";
import { ApplicantDetailDialog } from "@/components/admin/ApplicantDetailDialog";
import { PlacePanel } from "@/components/admin/PlacePanel";
import { canPass, canPlaceInto, initials, type Candidate, type RoleGroup, type UnassignedGroup, type ZoneGroup } from "@/lib/crew-match/data";

interface Props {
  /** Whole event, so Place can offer any role with room anywhere — not just this candidate's own (full) role. */
  all: ZoneGroup[];
  groups: UnassignedGroup[];
  onReject: (id: string, reason: string) => void;
  onPlaceAs: (picks: { id: string; roleId: string }[]) => void;
  /** Fired after a successful manual accept so the caller can show the mini celebration (the row unmounts). */
  onAccepted?: ((name: string) => void) | undefined;
}

/**
 * Event-wide, always visible below the per-zone accordion: candidates whose role has no open
 * slot anywhere right now. They're real, scored requests — not hidden, just blocked on capacity.
 * Informational, not an error — styled with the same AI accent used everywhere else, not a warning color.
 */
export function UnassignedSection({ all, groups, onReject, onPlaceAs, onAccepted }: Props) {
  const total = groups.reduce((n, g) => n + g.waiting.length, 0);
  const [open, setOpen] = useState(true);
  return (
    <section className="overflow-hidden rounded-card border border-primary-soft bg-primary-subtle">
      <header className="flex items-center gap-2 px-5 py-3.5">
        <ScoringSpark className="h-4 w-4 shrink-0 text-primary" />
        <h2 className="text-base font-semibold text-primary-hover">
          {total} unassigned applicant{total === 1 ? "" : "s"} — not selected for the open slots
        </h2>
        {/* One entry point for the whole section, styled like the zone Accept All Ready button. */}
        <Link to="/events/new" className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover">
          <Pencil className="h-3.5 w-3.5" /> Edit Event
        </Link>
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={open ? "Collapse unassigned applicants" : "Expand unassigned applicants"} className="rounded p-1 text-primary-hover hover:bg-primary-soft">
          <ChevronDown className={cn("h-4 w-4 transition-transform duration-200", open && "rotate-180")} />
        </button>
      </header>
      {open && (
        <div className="divide-y divide-primary-soft border-t border-primary-soft">
          {groups.map((group) => (
            <RoleGroupRow key={group.role} all={all} group={group} onReject={onReject} onPlaceAs={onPlaceAs} onAccepted={onAccepted} />
          ))}
        </div>
      )}
    </section>
  );
}

function RoleGroupRow({ all, group, onReject, onPlaceAs, onAccepted }: { group: UnassignedGroup } & Pick<Props, "all" | "onReject" | "onPlaceAs" | "onAccepted">) {
  return (
    <div className="px-5 py-3.5">
      <h3 className="text-sm font-semibold">{group.role} <span className="font-normal text-neutral-muted">({group.waiting.length} waiting)</span></h3>
      <p className="mt-1 text-xs text-neutral-muted">
        These {group.role} applicants weren't selected — the open slots go to higher-scored Ready applicants. Place one into another zone or role below, or add more {group.role} slots from Edit Event above.
      </p>
      <ul className="mt-3 divide-y divide-primary-soft/60">
        {group.waiting.map(({ candidate: c, from, zone }) => <WaitingRow key={c.id} all={all} candidate={c} role={from} zone={zone} onReject={onReject} onPlaceAs={onPlaceAs} onAccepted={onAccepted} />)}
      </ul>
    </div>
  );
}

function WaitingRow({ all, candidate: c, role, zone, onReject, onPlaceAs, onAccepted }: { all: ZoneGroup[]; candidate: Candidate; role: RoleGroup; zone: ZoneGroup; onReject: Props["onReject"]; onPlaceAs: Props["onPlaceAs"]; onAccepted?: Props["onAccepted"] }) {
  const [rejecting, setRejecting] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const navigate = useNavigate();
  const openProfile = () => navigate({ to: "/applicants/$id", params: { id: c.id } });
  // Their own role has no room, but Place lets the admin pick any OTHER role across the event that still has one.
  const anyRoom = all.some((z) => z.roles.some((r) => canPlaceInto(r)));
  return (
    // Clicking anywhere on the row opens the applicant's detail dialog; the action buttons opt out below.
    <li
      className="cursor-pointer py-2.5 transition-colors hover:bg-background/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40"
      onClick={openProfile}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openProfile(); } }}
      role="button"
      tabIndex={0}
      aria-label={`Open profile for ${c.name}`}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-pill bg-background text-xs font-semibold text-primary">{initials(c.name)}</div>
        <div className="min-w-0 flex-1 basis-48">
          <div className="text-sm font-medium"><span className="mr-1.5 text-xs font-normal text-neutral-subtle">{c.staffId}</span>{c.name}</div>
        </div>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
          <TierChip c={c} role={role.role} zoneLabel={`${zone.zone} · ${zone.area}`} onClick={c.score != null ? () => setDetailsOpen(true) : undefined} />
          {canPass(c) && !placing && !rejecting && anyRoom && (
            <button type="button" onClick={() => setPlacing(true)} className="rounded-lg border border-primary px-3 py-1 text-sm font-medium text-primary transition-colors hover:bg-primary-subtle">
              Accept
            </button>
          )}
          {!rejecting && (
            <button type="button" onClick={() => setRejecting(true)} className="rounded-lg border border-border bg-background px-3 py-1 text-sm font-medium text-neutral-muted transition-colors hover:bg-muted hover:text-foreground">
              Reject
            </button>
          )}
        </div>
      </div>
      {(placing || rejecting) && (
        <div onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
          {placing && (
            <PlacePanel all={all} c={c} zone={zone} home={role} onCancel={() => setPlacing(false)} onConfirm={(roleId) => { setPlacing(false); onAccepted?.(c.name.split(" ")[0] ?? c.name); onPlaceAs([{ id: c.id, roleId }]); }} />
          )}
          {rejecting && (
            <ReasonPrompt className="mt-2 pl-14" placeholder="Reason for rejecting (short reason)" confirmLabel="Confirm reject" onConfirm={(r) => onReject(c.id, r)} onCancel={() => setRejecting(false)} />
          )}
        </div>
      )}
      <ApplicantDetailDialog open={detailsOpen} onOpenChange={setDetailsOpen} candidate={c} role={role} zone={zone} />
    </li>
  );
}
