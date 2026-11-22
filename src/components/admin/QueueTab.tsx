import { useState } from "react";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";
import { FullBadge } from "@/components/admin/FullBadge";
import { UnassignedSection } from "@/components/admin/UnassignedSection";
import { ApplicantDetailDialog } from "@/components/admin/ApplicantDetailDialog";
import { cn } from "@/lib/utils";
import { ReasonPrompt } from "@/components/admin/ReasonPrompt";
import { OverridePanel } from "@/components/admin/OverridePanel";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import {
  canPass, canPlaceInto, closeCallRival, formatScoredAgo, isActionable, isRoleStuck, isShortWithNoApplicants, suggestionsFor, suggestionReason, initials, isZoneFull, openSlots, readyIds, sortByCoverage, unassignedByRole, zoneOpen,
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
  onAddCapacity: (roleId: string, roleName: string, zoneLabel: string, amount: number) => void;
}

export function QueueTab({ groups, allGroups, onPlace, onPass, onOverride, onPlaceAs, onAddCapacity }: Props) {
  const all = allGroups ?? groups;
  const unassigned = unassignedByRole(all);
  const sorted = sortByCoverage(groups);
  const [expanded, setExpanded] = useState(sorted[0]?.id ?? "");

  if (groups.length === 0 && unassigned.length === 0) {
    return (
      <div className="flex h-60 items-center justify-center rounded-surface border border-dashed border-border text-sm text-neutral-subtle">
        Queue is clear
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      {unassigned.length > 0 && <UnassignedSection groups={unassigned} onReject={onPass} onAddCapacity={onAddCapacity} />}
      {groups.length > 0 && (
        // Single-open accordion: expanding one zone collapses the rest, so a long event doesn't overwhelm the page.
        <Accordion type="single" collapsible value={expanded} onValueChange={setExpanded} className="flex flex-col gap-4">
          {sorted.map((g, i) => (
            <AccordionItem
              key={g.id} value={g.id}
              style={{ animationDelay: `${Math.min(i * 50, 250)}ms` }}
              className={cn(
                "enter-rise overflow-hidden rounded-card border border-border border-l-4 bg-card",
                isZoneFull(g) ? "border-l-success" : isActionable(g) ? "border-l-primary" : "border-l-border",
              )}
            >
              <AccordionTrigger className="gap-3 px-5 py-3.5 hover:no-underline">
                <h2 className="text-base font-semibold">{g.zone} · {g.area}</h2>
                <span className="rounded-pill bg-primary-subtle px-2.5 py-0.5 text-xs font-medium text-primary-hover">{zoneOpen(g)} open</span>
                {isZoneFull(g) && <FullBadge />}
              </AccordionTrigger>
              <AccordionContent className="border-t border-border pt-0 pb-0">
                <div className="divide-y divide-border">
                  {g.roles.map((r) => (
                    <RoleSection key={r.id} all={all} g={g} r={r} onPlaceAs={onPlaceAs} onPlace={onPlace} onPass={onPass} onOverride={onOverride} />
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}
    </div>
  );
}

function RoleSection({ all, g, r, onPlace, onPass, onOverride, onPlaceAs }: { all: ZoneGroup[]; g: ZoneGroup; r: RoleGroup; onPlaceAs: (picks: { id: string; roleId: string }[]) => void; onPlace: (ids: string[]) => void; onPass: (id: string, reason: string) => void; onOverride: (id: string, roleId: string) => void }) {
  const ready = readyIds(r);
  const [suggesting, setSuggesting] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [suggestLimit, setSuggestLimit] = useState(SUGGESTIONS_SHOWN);
  const short = isShortWithNoApplicants(r);
  const suggestions = short ? suggestionsFor(all, r.id) : [];
  const pct = r.quota ? Math.min(r.filled / r.quota, 1) * 100 : 100;
  // Candidates with nowhere to go right now surface in the Unassigned section above instead of here.
  const stuck = isRoleStuck(all, r);
  const visible = r.candidates.filter((c) => !(stuck && canPass(c)));
  const hiddenCount = r.candidates.length - visible.length;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-muted/50 px-5 py-3">
        <h3 className="text-sm font-semibold">{r.role} <span className="font-normal text-neutral-muted">({r.quota} needed)</span></h3>
        <div className="flex items-center gap-2">
          <div className="h-2 w-24 overflow-hidden rounded-pill bg-neutral-border/60 shadow-[inset_0_1px_1px_rgba(0,0,0,0.04)]">
            <div className={cn("h-full rounded-pill transition-[width] duration-500 ease-out", openSlots(r) === 0 ? "bg-success" : "bg-primary")} style={{ width: `${pct}%` }} />
          </div>
          <span className="text-xs text-neutral-muted">{Math.min(r.filled, r.quota)}/{r.quota} filled</span>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {ready.length > 0 && (
            <button type="button" onClick={() => onPlace(ready)} className="rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover">
              Place All Ready ({ready.length})
            </button>
          )}
          {ready.length > 0 && (
            <button type="button" onClick={() => setReviewing((v) => !v)} aria-expanded={reviewing} className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-neutral-muted transition-colors hover:bg-muted hover:text-foreground">
              {reviewing ? "Close review" : "Review each"}
            </button>
          )}
        </div>
      </div>
      {reviewing && ready.length > 0 && (
        <BulkReview all={all} zone={g} home={r} ids={ready} onCancel={() => setReviewing(false)} onConfirm={(picks) => onPlaceAs(picks)} />
      )}
      {hiddenCount > 0 && (
        <p className="px-5 py-2 text-xs text-neutral-subtle">{hiddenCount} more waiting in Unassigned above — this role is full here and has no room elsewhere.</p>
      )}
      {visible.length === 0 && !short ? (
        <p className="px-5 py-3 text-sm text-neutral-subtle">No one waiting for this role</p>
      ) : visible.length > 0 && (
        <ul className="divide-y divide-border">
          {visible.filter((c) => !(reviewing && ready.includes(c.id))).map((c) => (
            <CandidateRow key={c.id} all={all} c={c} zone={g} home={r} canPlace={canPlaceInto(r)} onPlaceAs={(roleId) => onPlaceAs([{ id: c.id, roleId }])} onPass={(reason) => onPass(c.id, reason)} onOverride={(roleId) => onOverride(c.id, roleId)} />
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
              <li className="bg-muted/50 px-5 py-2 text-xs text-neutral-muted">From other roles and zones across this event, best score first</li>
              {suggestions.slice(0, suggestLimit).map(({ candidate: c, from, fromZone }) => (
                <CandidateRow key={c.id} all={all} c={c} zone={fromZone} targetZone={g} home={from} canPlace={canPlaceInto(from)} suggestFor={r} suggestReason={suggestionReason(c, from)} onPlaceAs={(roleId) => onPlaceAs([{ id: c.id, roleId }])} onPass={(reason) => onPass(c.id, reason)} />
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
    </div>
  );
}

function CandidateRow({ all, c, zone, targetZone, home, canPlace, suggestFor, suggestReason, onPlaceAs, onPass, onOverride }: {
  all: ZoneGroup[]; c: Candidate; zone: ZoneGroup; home: RoleGroup; canPlace: boolean;
  /** Zone of the short role this row is suggested for (may differ from the candidate's own zone). */
  targetZone?: ZoneGroup;
  /** Set when this row is a suggestion to cover a short role; Place opens pre-set to it. */
  suggestFor?: RoleGroup;
  /** Honest one-line reason this suggestion is here, shown instead of "Applied as X" when set. */
  suggestReason?: string;
  onPlaceAs: (roleId: string) => void; onPass?: (reason: string) => void; onOverride?: (roleId: string) => void;
}) {
  const [placing, setPlacing] = useState(false);
  // Place is offered while any role anywhere in the event still has room.
  const anyRoom = canPlace || all.some((z) => z.roles.some((r) => r.id !== home.id && canPlaceInto(r)));
  const [passing, setPassing] = useState(false);
  const [overriding, setOverriding] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const excluded = c.tier === "excluded";
  const rival = closeCallRival(home, c);
  return (
    <li className={cn("px-5 py-3.5", excluded && "bg-muted")}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-pill text-sm font-semibold", excluded ? "bg-neutral-border text-neutral-muted" : "bg-primary-subtle text-primary")}>
          {initials(c.name)}
        </div>
        <div className="min-w-0 flex-1 basis-48">
          <div className={cn("text-sm font-medium", excluded && "text-neutral-muted")}>{c.name}</div>
          <p className={cn("text-sm", excluded ? "text-neutral-subtle" : "text-neutral-muted")}>{c.reason}</p>
          {suggestFor && <p className="mt-1 text-xs text-neutral-subtle">{suggestReason ?? `Applied as ${c.overriddenFrom ?? home.role}`}</p>}
          {c.overriddenFrom && <p className="mt-1 text-xs text-warning">AI exclusion overridden{c.overriddenFrom !== home.role ? ` · applied as ${c.overriddenFrom}` : ""}</p>}
          <p className={cn("mt-1 text-xs", c.scoredMinutesAgo < 5 ? "font-medium text-primary" : "text-neutral-subtle")}>{formatScoredAgo(c.scoredMinutesAgo)}</p>
          <button type="button" onClick={() => setDetailsOpen(true)} className="mt-1 text-xs font-medium text-primary hover:underline">See more details</button>
        </div>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          {rival && <span className="rounded-pill bg-warning-subtle px-2 py-0.5 text-[11px] font-medium text-warning">Close call</span>}
          <TierChip c={c} role={home.role} zoneLabel={`${zone.zone} · ${zone.area}`} />
          {canPass(c) && !passing && !placing && anyRoom && (
            <button type="button" onClick={() => setPlacing(true)} className="rounded-lg border border-primary px-3 py-1 text-sm font-medium text-primary transition-colors hover:bg-primary-subtle">
              Place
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
      {placing && (
        <PlacePanel all={all} c={c} zone={zone} targetZone={targetZone} home={home} initialTarget={suggestFor ? suggestFor.id : canPlace ? home.id : undefined} onCancel={() => setPlacing(false)} onConfirm={(roleId) => { setPlacing(false); onPlaceAs(roleId); }} />
      )}
      {passing && (
        <ReasonPrompt className="mt-3 pl-14" placeholder="Reason for rejecting (short reason)" confirmLabel="Confirm reject" onConfirm={(r) => onPass?.(r)} onCancel={() => setPassing(false)} />
      )}
      {overriding && onOverride && (
        <OverridePanel groups={all} c={c} zone={zone} home={home} onConfirm={(roleId) => { setOverriding(false); onOverride(roleId); }} onCancel={() => setOverriding(false)} />
      )}
      <ApplicantDetailDialog open={detailsOpen} onOpenChange={setDetailsOpen} candidate={c} role={home} zone={zone} />
    </li>
  );
}

type PlaceOption = { role: RoleGroup; zone: ZoneGroup };

/** Roles with room in every zone of the event: target zone (for suggestions) first, then own zone, then the rest. */
function placeOptions(all: ZoneGroup[], zone: ZoneGroup, targetZone?: ZoneGroup): PlaceOption[] {
  const first = targetZone && targetZone.id !== zone.id ? [targetZone, zone] : [zone];
  const zones = [...first, ...all.filter((z) => !first.some((f) => f.id === z.id))];
  return zones.flatMap((z) => z.roles.filter(canPlaceInto).map((role) => ({ role, zone: z })));
}

const optionLabel = (o: PlaceOption, own: ZoneGroup) => (o.zone.id === own.id ? o.role.role : `${o.role.role} · ${o.zone.zone}`);

function RoleSelect({ options, own, home, value, onChange, label }: { options: PlaceOption[]; own: ZoneGroup; home: RoleGroup; value: string; onChange: (v: string) => void; label: string }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn("h-8 rounded-lg border bg-background px-2 text-sm outline-none focus:border-primary", value !== home.id ? "border-warning text-warning" : "border-border text-foreground")}
    >
      {options.map((o) => <option key={o.role.id} value={o.role.id}>{optionLabel(o, own)}{o.role.role === home.role ? " (applied role)" : ""}</option>)}
    </select>
  );
}

/** The single reviewed Place step: choose the role (and zone, for suggestions), then confirm. */
function PlacePanel({ all, c, zone, targetZone, home, initialTarget, onConfirm, onCancel }: { all: ZoneGroup[]; c: Candidate; zone: ZoneGroup; targetZone?: ZoneGroup | undefined; home: RoleGroup; initialTarget?: string | undefined; onConfirm: (roleId: string) => void; onCancel: () => void }) {
  const opts = placeOptions(all, zone, targetZone);
  const [target, setTarget] = useState(initialTarget && opts.some((o) => o.role.id === initialTarget) ? initialTarget : opts[0]?.role.id ?? home.id);
  const t = opts.find((o) => o.role.id === target);
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2.5 text-sm">
      <span>Place {c.name.split(" ")[0]} as</span>
      <RoleSelect options={opts} own={zone} home={home} value={target} onChange={setTarget} label={`Role for ${c.name}`} />
      <div className="ml-auto flex items-center gap-2">
        <button type="button" onClick={() => onConfirm(target)} className="rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
          {`Place as ${t ? optionLabel(t, zone) : home.role}`}
        </button>
        <button type="button" onClick={onCancel} className="px-2 text-sm text-neutral-muted hover:text-foreground">Cancel</button>
      </div>
    </div>
  );
}

/** Review each: every Ready person is a clickable row; clicking opens their own Place panel. */
function BulkReview({ all, zone, home, ids, onConfirm, onCancel }: { all: ZoneGroup[]; zone: ZoneGroup; home: RoleGroup; ids: string[]; onConfirm: (picks: { id: string; roleId: string }[]) => void; onCancel: () => void }) {
  const people = ids.map((id) => home.candidates.find((c) => c.id === id)!).filter(Boolean);
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className="border-b border-border px-5 py-3">
      <div className="mb-2 flex items-center gap-2">
        <p className="text-xs text-neutral-muted">Click a person to review their role and place them.</p>
        <button type="button" onClick={onCancel} className="ml-auto px-2 text-sm text-neutral-muted hover:text-foreground">Close</button>
      </div>
      <ul className="divide-y divide-border rounded-lg border border-border">
        {people.map((c) => (
          <li key={c.id} className="text-sm">
            <button type="button" aria-expanded={open === c.id} onClick={() => setOpen((v) => (v === c.id ? null : c.id))} className="flex w-full flex-wrap items-center gap-3 px-3 py-2 text-left hover:bg-muted/50">
              <span className="font-medium">{c.name}</span>
              {closeCallRival(home, c) && <span className="rounded-pill bg-warning-subtle px-2 py-0.5 text-[11px] font-medium text-warning">Close call</span>}
              <TierChip c={c} role={home.role} zoneLabel={`${zone.zone} · ${zone.area}`} />
              <span className="ml-auto text-xs text-neutral-subtle">Applied as {c.overriddenFrom ?? home.role}</span>
            </button>
            {open === c.id && (
              <div className="px-3 pb-3">
                <PlacePanel all={all} c={c} zone={zone} home={home} initialTarget={home.id} onCancel={() => setOpen(null)} onConfirm={(roleId) => { setOpen(null); onConfirm([{ id: c.id, roleId }]); }} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** role/zoneLabel are optional: when given, the chip explains the score is specific to that slot. */
function TierChip({ c, role, zoneLabel }: { c: Candidate; role?: string; zoneLabel?: string }) {
  const base = "inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-xs font-medium whitespace-nowrap";
  const scan = <ScoringSpark className="h-3 w-3" />;
  const title = role && zoneLabel ? `Scored for ${role} · ${zoneLabel} — the same applicant can score differently for another role or zone` : undefined;
  if (c.tier === "ready") return <span title={title} className={cn(base, "bg-success-subtle text-success-hover")}>{scan}{c.score} · Ready</span>;
  if (c.tier === "review") return <span title={title} className={cn(base, "bg-warning-subtle text-warning")}>{scan}{c.score != null ? `${c.score} · ` : ""}Review</span>;
  return <span className={cn(base, "bg-neutral-border text-neutral-muted")}>Excluded</span>;
}
