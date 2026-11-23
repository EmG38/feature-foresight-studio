import { useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { FullBadge } from "@/components/admin/FullBadge";
import { UnassignedSection } from "@/components/admin/UnassignedSection";
import { ApplicantDetailDialog } from "@/components/admin/ApplicantDetailDialog";
import { TierChip } from "@/components/admin/TierChip";
import { PlacePanel } from "@/components/admin/PlacePanel";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";
import { cn } from "@/lib/utils";
import { ReasonPrompt } from "@/components/admin/ReasonPrompt";
import { OverridePanel } from "@/components/admin/OverridePanel";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import {
  canPass, canPlaceInto, isRoleStuck, isShortWithNoApplicants, suggestionsFor, suggestionReason, initials, isZoneFull, openSlots, readyIds, sortByCoverage, unassignedByRole, zoneOpen,
  type Candidate, type RoleGroup, type ZoneGroup,
} from "@/lib/crew-match/data";

/** Suggestion rows shown before a "Show N more" expander appears. */
const SUGGESTIONS_SHOWN = 3;

interface Props {
  groups: ZoneGroup[];
  /** Whole event, used for cross-zone suggestions even when the queue is filtered. */
  allGroups?: ZoneGroup[];
  onPlace: (ids: string[]) => void;
  onPass: (id: string, reason: string) => void;
  onOverride: (id: string, roleId: string) => void;
  onPlaceAs: (picks: { id: string; roleId: string }[]) => void;
}

export function QueueTab({ groups, allGroups, onPlace, onPass, onOverride, onPlaceAs }: Props) {
  const all = allGroups ?? groups;
  const unassigned = unassignedByRole(all);
  const sorted = sortByCoverage(groups);
  const [expanded, setExpanded] = useState(sorted[0]?.id ?? "");
  // Lives at section level: the accepted row unmounts on placement, so the mini burst can't live on it.
  const [acceptedName, setAcceptedName] = useState<string | null>(null);
  const celebrate = (name: string) => { setAcceptedName(name); window.setTimeout(() => setAcceptedName(null), 1700); };

  if (groups.length === 0 && unassigned.length === 0) {
    return (
      <div className="flex h-60 items-center justify-center rounded-surface border border-dashed border-border text-sm text-neutral-subtle">
        Queue is clear
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      {groups.length > 0 && (
        // Single-open accordion: expanding one zone collapses the rest, so a long event doesn't overwhelm the page.
        <Accordion type="single" collapsible value={expanded} onValueChange={setExpanded} className="flex flex-col gap-4">
          {sorted.map((g, i) => (
            <AccordionItem
              key={g.id} value={g.id}
              style={{ animationDelay: `${Math.min(i * 50, 250)}ms` }}
              className="enter-rise rounded-card border border-border bg-muted"
            >
              {/* Pale violet header bar; the rest of the zone section sits on light grey.
                  Sticky so Accept All Ready stays reachable while scrolling a long zone's candidates. */}
              <div className="sticky top-0 z-10 flex items-center rounded-t-card bg-primary-subtle pr-4 [&>h3]:flex-1">
              <AccordionTrigger className="flex-1 gap-3 bg-primary-subtle px-5 py-3.5 text-primary-hover hover:no-underline [&>svg]:hidden">
                <h2 className="mr-auto text-base font-medium">{g.zone} · {g.area}</h2>
                {/* Full badge sits left of the count so the count's right edge never moves between rows. */}
                {isZoneFull(g) && <FullBadge />}
                <span className="inline-flex min-w-[72px] items-center justify-center rounded-pill bg-primary-soft px-2.5 py-0.5 text-xs font-medium tabular-nums text-primary-hover">{zoneOpen(g)} open</span>
              </AccordionTrigger>
              <div className="flex items-center gap-3">
                <AcceptAllReady g={g} onPlace={onPlace} />
                <button type="button" onClick={() => setExpanded(expanded === g.id ? "" : g.id)} aria-label={`${expanded === g.id ? "Collapse" : "Expand"} ${g.zone}`} className="rounded p-1 text-primary-hover hover:bg-primary-soft">
                  <ChevronDown className={cn("h-4 w-4 transition-transform duration-200", expanded === g.id && "rotate-180")} />
                </button>
              </div>
              </div>
              <AccordionContent className="pt-0 pb-0">
                {/* Tree layout: roles hang off the zone; only the vertical guide under a role is drawn.
                    Clipped here so the last row never paints over the section's rounded bottom corners. */}
                <div className="overflow-hidden rounded-b-card py-1">
                  {g.roles.map((r) => (
                    <RoleSection key={r.id} all={all} g={g} r={r} onPlaceAs={onPlaceAs} onPlace={onPlace} onPass={onPass} onOverride={onOverride} onAccepted={celebrate} />
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}
      {unassigned.length > 0 && <UnassignedSection all={all} groups={unassigned} onReject={onPass} onPlaceAs={onPlaceAs} onAccepted={celebrate} />}
      {acceptedName && <MiniAcceptCelebration name={acceptedName} />}
    </div>
  );
}

function RoleSection({ all, g, r, onPlace, onPass, onOverride, onPlaceAs, onAccepted }: { all: ZoneGroup[]; g: ZoneGroup; r: RoleGroup; onPlaceAs: (picks: { id: string; roleId: string }[]) => void; onPlace: (ids: string[]) => void; onPass: (id: string, reason: string) => void; onOverride: (id: string, roleId: string) => void; onAccepted?: ((name: string) => void) | undefined }) {
  const ready = readyIds(r);
  const [suggesting, setSuggesting] = useState(false);
  const [suggestLimit, setSuggestLimit] = useState(SUGGESTIONS_SHOWN);
  const short = isShortWithNoApplicants(r);
  const suggestions = short ? suggestionsFor(all, r.id) : [];
  const pct = r.quota ? Math.min(r.filled / r.quota, 1) * 100 : 100;
  // Candidates with nowhere to go right now surface in the Unassigned section below instead of here.
  const stuck = isRoleStuck(all, r);
  const visible = r.candidates.filter((c) => !(stuck && canPass(c)));
  const hiddenCount = r.candidates.length - visible.length;
  const [open, setOpen] = useState(true);
  return (
    <div className="relative">
      <div className="ml-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-border bg-background px-3 py-3 my-1 mr-3">
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={`${open ? "Collapse" : "Expand"} ${r.role}`} className="-ml-1 rounded p-0.5 text-neutral-muted hover:bg-muted">
          <ChevronDown className={cn("h-4 w-4 transition-transform", !open && "-rotate-90")} />
        </button>
        <h3 className="text-sm font-semibold">{r.role} <span className="font-normal text-neutral-muted">({r.quota} needed)</span></h3>
        <div className="flex items-center gap-2">
          <div className="h-2 w-24 overflow-hidden rounded-pill bg-neutral-border/60 shadow-[inset_0_1px_1px_rgba(0,0,0,0.04)]">
            <div className={cn("h-full rounded-pill transition-[width] duration-500 ease-out", openSlots(r) === 0 ? "bg-success" : "bg-primary")} style={{ width: `${pct}%` }} />
          </div>
          <span className="text-xs text-neutral-muted">{Math.min(r.filled, r.quota)}/{r.quota} filled</span>
        </div>
      </div>
      {open && <div className="ml-10 mr-3 border-l border-border">
      {hiddenCount > 0 && (
        <p className="px-5 py-2 text-xs text-neutral-subtle">{hiddenCount} more waiting in Unassigned below — this role is filled.</p>
      )}
      {visible.length === 0 && !short ? (
        <p className="px-5 py-3 text-sm text-neutral-subtle">No one waiting for this role</p>
      ) : visible.length > 0 && (
        <ul className="divide-y divide-border">
          {visible.map((c) => (
            <CandidateRow key={c.id} all={all} c={c} zone={g} home={r} canPlace={canPlaceInto(r)} onPlaceAs={(roleId) => onPlaceAs([{ id: c.id, roleId }])} onPass={(reason) => onPass(c.id, reason)} onOverride={(roleId) => onOverride(c.id, roleId)} onAccepted={onAccepted} />
          ))}
        </ul>
      )}
      {short && (
        <div className="px-5 py-3 text-sm">
          <span className="text-neutral-subtle">No more candidates for this role</span>
          <button type="button" onClick={() => setSuggesting((v) => !v)} aria-expanded={suggesting} className="ml-2 font-medium text-primary hover:underline">
            {suggesting ? "Hide suggestions" : "Suggest from other roles"}
          </button>
          {suggesting && suggestions.length === 0 && (
            <p className="mt-2 text-xs text-neutral-subtle">No Ready or Review candidates anywhere else in this event right now.</p>
          )}
          {suggesting && suggestions.length > 0 && (
            <ul className="-mx-5 mt-3 divide-y divide-border border-y border-border">
              <li className="bg-background px-5 py-2 text-xs text-neutral-muted">From other roles and zones across this event, best score first</li>
              {suggestions.slice(0, suggestLimit).map(({ candidate: c, from, fromZone }) => (
                <CandidateRow key={c.id} all={all} c={c} zone={fromZone} targetZone={g} home={from} canPlace={canPlaceInto(from)} suggestFor={r} suggestReason={suggestionReason(c, from)} onPlaceAs={(roleId) => onPlaceAs([{ id: c.id, roleId }])} onPass={(reason) => onPass(c.id, reason)} onAccepted={onAccepted} />
              ))}
              {suggestions.length > suggestLimit && (
                <li className="px-5 py-2">
                  <button type="button" onClick={() => setSuggestLimit(suggestions.length)} className="text-xs font-medium text-primary hover:underline">
                    Show {suggestions.length - suggestLimit} more
                  </button>
                </li>
              )}
            </ul>
          )}
        </div>
      )}
      </div>}
    </div>
  );
}

export function CandidateRow({ all, c, zone, targetZone, home, canPlace, suggestFor, suggestReason, onPlaceAs, onPass, onOverride, onAccepted }: {
  all: ZoneGroup[]; c: Candidate; zone: ZoneGroup; home: RoleGroup; canPlace: boolean;
  /** Zone of the short role this row is suggested for (may differ from the candidate's own zone). */
  targetZone?: ZoneGroup;
  /** Set when this row is a suggestion to cover a short role; Place opens pre-set to it. */
  suggestFor?: RoleGroup;
  /** Honest one-line reason this suggestion is here, shown instead of "Applied as X" when set. */
  suggestReason?: string;
  onPlaceAs: (roleId: string) => void; onPass?: (reason: string) => void; onOverride?: (roleId: string) => void;
  /** Fired after a successful manual accept so the parent can show the mini celebration (this row unmounts). */
  onAccepted?: ((name: string) => void) | undefined;
}) {
  const [placing, setPlacing] = useState(false);
  // Place is offered while any role anywhere in the event still has room.
  const anyRoom = canPlace || all.some((z) => z.roles.some((r) => r.id !== home.id && canPlaceInto(r)));
  const [passing, setPassing] = useState(false);
  const [overriding, setOverriding] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const navigate = useNavigate();
  const openProfile = () => navigate({ to: "/applicants/$id", params: { id: c.id } });
  const excluded = c.tier === "excluded";
  return (
    // The whole row is the trigger for the detail dialog; the action buttons below stop the click from bubbling.
    <li
      className={cn("cursor-pointer px-5 py-3.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40", excluded ? "bg-neutral-border/50 hover:bg-neutral-border" : "hover:bg-background")}
      onClick={openProfile}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openProfile(); } }}
      role="button"
      tabIndex={0}
      aria-label={`Open profile for ${c.name}`}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-pill text-sm font-semibold", excluded ? "bg-neutral-border text-neutral-muted" : "bg-primary-subtle text-primary")}>
          {initials(c.name)}
        </div>
        <div className="min-w-0 flex-1 basis-48">
          <div className={cn("text-sm font-medium", excluded && "text-neutral-muted")}>
            <span className="mr-1.5 text-xs font-normal text-neutral-subtle">{c.staffId}</span>{c.name}
          </div>
          {suggestFor && <p className="mt-1 text-xs text-neutral-subtle">{suggestReason ?? `Applied as ${c.overriddenFrom ?? home.role}`}</p>}
          {c.overriddenFrom && <p className="mt-1 text-xs text-warning">AI exclusion overridden{c.overriddenFrom !== home.role ? ` · applied as ${c.overriddenFrom}` : ""}</p>}
        </div>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
          <TierChip c={c} role={home.role} zoneLabel={`${zone.zone} · ${zone.area}`} onClick={c.score != null ? () => setDetailsOpen(true) : undefined} />
          {canPass(c) && !passing && !placing && anyRoom && (
            <button type="button" onClick={() => setPlacing(true)} className="rounded-lg border border-primary px-3 py-1 text-sm font-medium text-primary transition-colors hover:bg-primary-subtle">
              Accept
            </button>
          )}
          {onPass && canPass(c) && !passing && !placing && (
            <button type="button" onClick={() => setPassing(true)} className="rounded-lg border border-border px-3 py-1 text-sm font-medium text-neutral-muted transition-colors hover:bg-muted hover:text-foreground">
              Reject
            </button>
          )}
          {onOverride && excluded && !overriding && (
            <button type="button" onClick={() => setOverriding(true)} className="rounded-lg border border-border bg-background px-3 py-1 text-sm font-medium text-neutral-muted transition-colors hover:bg-muted hover:text-foreground">
              Override
            </button>
          )}
        </div>
      </div>
      {/* Panels stay open on their own clicks — they must not reopen the detail dialog behind them. */}
      <div onClick={(e) => e.stopPropagation()}>
      {placing && (
        <PlacePanel all={all} c={c} zone={zone} targetZone={targetZone} home={home} initialTarget={suggestFor ? suggestFor.id : canPlace ? home.id : undefined} onCancel={() => setPlacing(false)} onConfirm={(roleId) => { setPlacing(false); onAccepted?.(c.name.split(" ")[0] ?? c.name); onPlaceAs(roleId); }} />
      )}
      {passing && (
        <ReasonPrompt className="mt-3 pl-14" placeholder="Reason for rejecting (short reason)" confirmLabel="Confirm reject" onConfirm={(r) => onPass?.(r)} onCancel={() => setPassing(false)} />
      )}
      {overriding && onOverride && (
        <OverridePanel groups={all} c={c} zone={zone} home={home} onConfirm={(roleId) => { setOverriding(false); onOverride(roleId); }} onCancel={() => setOverriding(false)} />
      )}
      </div>
      <ApplicantDetailDialog open={detailsOpen} onOpenChange={setDetailsOpen} candidate={c} role={home} zone={zone} />
    </li>
  );
}


/** Zone-level bulk accept: takes every still-Ready candidate across this zone's roles (each capped by its own open slots). */
function AcceptAllReady({ g, onPlace }: { g: ZoneGroup; onPlace: (ids: string[]) => void }) {
  const ids = g.roles.flatMap((r) => readyIds(r));
  const [burst, setBurst] = useState<number | null>(null);
  if (ids.length === 0 && burst == null) return null;
  return (
    <div className="relative">
      {ids.length > 0 && (
        <button type="button" onClick={() => { setBurst(ids.length); onPlace(ids); window.setTimeout(() => setBurst(null), 2200); }}
          className="ai-accept-btn inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover">
          <ScoringSpark className="h-3.5 w-3.5" /> Accept All Ready ({ids.length})
        </button>
      )}
      {burst != null && <AcceptCelebration count={burst} />}
    </div>
  );
}

/** Quieter one-applicant version of the Accept All Ready burst: small gradient pill, a few sparks, quick fade. */
export function MiniAcceptCelebration({ name }: { name: string }) {
  return createPortal(
    <div aria-live="polite" className="pointer-events-none fixed left-1/2 top-28 z-[100] -translate-x-1/2">
      <div className="relative flex items-center justify-center">
        {Array.from({ length: 4 }).map((_, i) => (
          <span key={i} className="ai-orbit-spark" style={{ ["--a" as string]: `${i * 90}deg`, animationDelay: `${i * 60}ms` }} />
        ))}
        <div className="ai-mini-card flex items-center gap-2 whitespace-nowrap rounded-pill px-4 py-2 text-sm font-medium">
          <ScoringSpark className="ai-card-spark h-3.5 w-3.5" />
          <span className="relative z-10">{name} accepted</span>
          <span className="ai-shimmer" aria-hidden="true" />
        </div>
      </div>
    </div>,
    document.body,
  );
}

function AcceptCelebration({ count }: { count: number }) {
  // Portaled to <body>: the zone card clips its contents (rounded overflow + entry
  // animation transform), which would trap a fixed overlay behind/inside the zones.
  return createPortal(
    <div aria-live="polite" className="pointer-events-none fixed left-1/2 top-24 z-[100] -translate-x-1/2">
      <div className="relative flex items-center justify-center">
        {/* Expanding AI scan rings */}
        <span className="ai-ring" />
        <span className="ai-ring ai-ring-delay" />
        {/* Orbiting sparks */}
        {Array.from({ length: 10 }).map((_, i) => (
          <span key={i} className="ai-orbit-spark" style={{ ["--a" as string]: `${i * 36}deg`, animationDelay: `${(i % 4) * 90}ms` }} />
        ))}
        {/* Gradient achievement card with shimmer sweep */}
        <div className="ai-burst-card flex items-center gap-2.5 whitespace-nowrap rounded-pill px-5 py-2.5 text-base font-medium">
          <ScoringSpark className="ai-card-spark h-4.5 w-4.5" />
          <span className="relative z-10">AI matched {count} {count === 1 ? "applicant" : "applicants"} for you</span>
          <span className="ai-shimmer" aria-hidden="true" />
        </div>
      </div>
    </div>,
    document.body,
  );
}
