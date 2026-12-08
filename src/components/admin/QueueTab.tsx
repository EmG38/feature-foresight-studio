import { Button } from "@/components/ui/button";
import { useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { ApplicantDetailDialog } from "@/components/admin/ApplicantDetailDialog";
import { TierChip } from "@/components/admin/TierChip";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";
import { cn } from "@/lib/utils";
import { ReasonPrompt } from "@/components/admin/ReasonPrompt";
import { OverridePanel } from "@/components/admin/OverridePanel";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  canPass,
  initials,
  pendingOpen,
  pendingReadyIds,
  zoneOpenForRole,
  type Candidate,
  type PendingRoleGroup,
  type Role,
  type ZoneGroup,
} from "@/lib/crew-match/data";

interface Props {
  pending: PendingRoleGroup[];
  /** Whole event's zones, used only to tell whether "Also assign zones now" can do anything right now. */
  groups: ZoneGroup[];
  onAcceptByRole: (ids: string[]) => void;
  onAcceptAndSplit: (role: Role, ids: string[]) => void;
  onReject: (id: string, reason: string) => void;
  onOverride: (id: string, targetRole: Role) => void;
  /** Set by AI mode: "role" joins people without a zone, "zones" places them in zones in the same step. */
  mode?: "role" | "zones";
}

export function QueueTab({
  pending,
  groups,
  mode,
  onAcceptByRole,
  onAcceptAndSplit,
  onReject,
  onOverride,
}: Props) {
  // Roles with Ready people waiting first, most-open-capacity first within that — same "worst covered first" instinct as before.
  const sorted = [...pending].sort((a, b) => {
    const ar = pendingReadyIds(a).length > 0,
      br = pendingReadyIds(b).length > 0;
    if (ar !== br) return ar ? -1 : 1;
    return pendingOpen(b) - pendingOpen(a);
  });
  const [expanded, setExpanded] = useState(sorted[0]?.role ?? "");
  // Lives at section level: the accepted row unmounts on placement, so the mini burst can't live on it.
  const [acceptedName, setAcceptedName] = useState<string | null>(null);
  const celebrate = (name: string) => {
    setAcceptedName(name);
    window.setTimeout(() => setAcceptedName(null), 1700);
  };

  if (pending.length === 0) {
    return (
      <div className="flex h-60 items-center justify-center rounded-surface border border-dashed border-border text-sm text-neutral-subtle">
        Pending is clear
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <Accordion
        type="single"
        collapsible
        value={expanded}
        onValueChange={setExpanded}
        className="flex flex-col gap-4"
      >
        {sorted.map((pg, i) => (
          <RoleSection
            key={pg.role}
            pg={pg}
            groups={groups}
            i={i}
            expanded={expanded}
            onToggle={() => setExpanded(expanded === pg.role ? "" : pg.role)}
            onAcceptByRole={onAcceptByRole}
            onAcceptAndSplit={onAcceptAndSplit}
            onReject={onReject}
            onOverride={onOverride}
            onAccepted={celebrate}
            mode={mode}
          />
        ))}
      </Accordion>
      {acceptedName && <MiniAcceptCelebration name={acceptedName} />}
    </div>
  );
}

function RoleSection({
  pg,
  groups,
  i,
  expanded,
  onToggle,
  onAcceptByRole,
  onAcceptAndSplit,
  onReject,
  onOverride,
  onAccepted,
  mode,
}: {
  mode?: Props["mode"];
  pg: PendingRoleGroup;
  groups: ZoneGroup[];
  i: number;
  expanded: string;
  onToggle: () => void;
  onAcceptByRole: Props["onAcceptByRole"];
  onAcceptAndSplit: Props["onAcceptAndSplit"];
  onReject: Props["onReject"];
  onOverride: Props["onOverride"];
  onAccepted: (name: string) => void;
}) {
  const ids = pendingReadyIds(pg);
  const pct = pg.quota ? Math.min(pg.filled / pg.quota, 1) * 100 : 100;
  const canSplitNow = zoneOpenForRole(groups, pg.role) > 0;
  const [alsoZoneChoice, setAlsoZone] = useState(false);
  const alsoZone = mode ? mode === "zones" : alsoZoneChoice;
  const [burst, setBurst] = useState<number | null>(null);
  const acceptAll = () => {
    setBurst(ids.length);
    if (alsoZone && canSplitNow) onAcceptAndSplit(pg.role, ids);
    else onAcceptByRole(ids);
    window.setTimeout(() => setBurst(null), 2200);
  };
  return (
    <AccordionItem
      value={pg.role}
      style={{ animationDelay: `${Math.min(i * 50, 250)}ms` }}
      className="enter-rise rounded-card border border-border bg-muted"
    >
      <div className="sticky top-0 z-10 flex items-center rounded-t-card bg-primary-subtle pr-4 [&>h3]:flex-1">
        <AccordionTrigger className="flex-1 gap-3 bg-primary-subtle px-5 py-3.5 text-primary-hover hover:no-underline [&>svg]:hidden">
          <h2 className="mr-auto text-base font-medium">
            {pg.role} <span className="font-normal text-primary-hover/70">({pg.quota} needed)</span>
          </h2>
          <div className="flex items-center gap-2">
            <div className="h-2 w-20 overflow-hidden rounded-pill bg-primary-soft shadow-[inset_0_1px_1px_rgba(0,0,0,0.04)]">
              <div
                className={cn(
                  "h-full rounded-pill transition-[width] duration-500 ease-out",
                  pendingOpen(pg) === 0 ? "bg-success" : "bg-primary",
                )}
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="inline-flex min-w-[88px] items-center justify-center rounded-pill bg-primary-soft px-2.5 py-0.5 text-xs font-medium tabular-nums text-primary-hover">
              {Math.min(pg.filled, pg.quota)}/{pg.quota} filled
            </span>
          </div>
        </AccordionTrigger>
        <div className="flex items-center gap-3">
          {ids.length > 0 && (
            <div className="relative flex items-center gap-2">
              {canSplitNow && !mode && (
                <label className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-xs text-primary-hover">
                  <input
                    type="checkbox"
                    checked={alsoZoneChoice}
                    onChange={(e) => setAlsoZone(e.target.checked)}
                    className="h-3.5 w-3.5 accent-primary"
                  />
                  Also assign zones now
                </label>
              )}
              <Button
                variant="brand"
                size="ds-sm"
                type="button"
                onClick={acceptAll}
                className="ai-accept-btn"
              >
                <ScoringSpark className="h-3.5 w-3.5" /> Accept All Ready ({ids.length})
              </Button>
              {burst != null && <AcceptCelebration count={burst} />}
            </div>
          )}
          <button
            type="button"
            onClick={onToggle}
            aria-label={`${expanded === pg.role ? "Collapse" : "Expand"} ${pg.role}`}
            className="rounded p-1 text-primary-hover hover:bg-primary-soft"
          >
            <ChevronDown
              className={cn(
                "h-4 w-4 transition-transform duration-200",
                expanded === pg.role && "rotate-180",
              )}
            />
          </button>
        </div>
      </div>
      <AccordionContent className="pt-0 pb-0">
        <div className="overflow-hidden rounded-b-card py-1">
          {pg.candidates.length === 0 ? (
            <p className="px-5 py-3 text-sm text-neutral-subtle">No one waiting for this role</p>
          ) : (
            <ul className="divide-y divide-border">
              {pg.candidates.map((c) => (
                <CandidateRow
                  key={c.id}
                  c={c}
                  role={pg.role}
                  onAccept={() => {
                    onAccepted(c.name.split(" ")[0] ?? c.name);
                    if (alsoZone && canSplitNow) onAcceptAndSplit(pg.role, [c.id]);
                    else onAcceptByRole([c.id]);
                  }}
                  onReject={(reason) => onReject(c.id, reason)}
                  onOverride={(role) => onOverride(c.id, role)}
                />
              ))}
            </ul>
          )}
        </div>
      </AccordionContent>
    </AccordionItem>
  );
}

export function CandidateRow({
  c,
  role,
  onAccept,
  onReject,
  onOverride,
}: {
  c: Candidate;
  role: Role;
  onAccept: () => void;
  onReject?: (reason: string) => void;
  onOverride?: (role: Role) => void;
}) {
  const [rejecting, setRejecting] = useState(false);
  const [overriding, setOverriding] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const navigate = useNavigate();
  const openProfile = () => navigate({ to: "/applicants/$id", params: { id: c.id } });
  const excluded = c.tier === "excluded";
  return (
    <li
      className={cn(
        "cursor-pointer px-5 py-3.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40",
        excluded ? "bg-neutral-border/50 hover:bg-neutral-border" : "hover:bg-background",
      )}
      onClick={openProfile}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openProfile();
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={`Open profile for ${c.name}`}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-pill text-sm font-semibold",
            excluded ? "bg-neutral-border text-neutral-muted" : "bg-primary-subtle text-primary",
          )}
        >
          {initials(c.name)}
        </div>
        <div className="min-w-0 flex-1 basis-48">
          <div className={cn("text-sm font-medium", excluded && "text-neutral-muted")}>
            <span className="mr-1.5 text-xs font-normal text-neutral-subtle">{c.staffId}</span>
            {c.name}
          </div>
          {c.overriddenFrom && (
            <p className="mt-1 text-xs text-warning">
              AI exclusion overridden
              {c.overriddenFrom !== role ? ` · applied as ${c.overriddenFrom}` : ""}
            </p>
          )}
        </div>
        <div
          className="ml-auto flex flex-wrap items-center justify-end gap-2"
          onClick={(e) => e.stopPropagation()}
        >
          <TierChip
            c={c}
            role={role}
            onClick={c.score != null ? () => setDetailsOpen(true) : undefined}
          />
          {canPass(c) && !rejecting && (
            <Button variant="brand-outline" size="ds-sm" type="button" onClick={onAccept}>
              Accept
            </Button>
          )}
          {onReject && canPass(c) && !rejecting && (
            <Button variant="neutral" size="ds-sm" type="button" onClick={() => setRejecting(true)}>
              Reject
            </Button>
          )}
          {onOverride && excluded && !overriding && (
            <Button
              variant="neutral"
              size="ds-sm"
              type="button"
              onClick={() => setOverriding(true)}
            >
              Override
            </Button>
          )}
        </div>
      </div>
      <div onClick={(e) => e.stopPropagation()}>
        {rejecting && (
          <ReasonPrompt
            className="mt-3 pl-14"
            placeholder="Reason for rejecting (short reason)"
            confirmLabel="Confirm reject"
            onConfirm={(r) => onReject?.(r)}
            onCancel={() => setRejecting(false)}
          />
        )}
        {overriding && onOverride && (
          <OverridePanel
            c={c}
            home={role}
            onConfirm={(r) => {
              setOverriding(false);
              onOverride(r);
            }}
            onCancel={() => setOverriding(false)}
          />
        )}
      </div>
      <ApplicantDetailDialog
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
        candidate={c}
        role={role}
      />
    </li>
  );
}

/** Quieter one-applicant version of the Accept All Ready burst: small gradient pill, a few sparks, quick fade. */
export function MiniAcceptCelebration({ name }: { name: string }) {
  return createPortal(
    <div
      aria-live="polite"
      className="pointer-events-none fixed left-1/2 top-28 z-[100] -translate-x-1/2"
    >
      <div className="relative flex items-center justify-center">
        {Array.from({ length: 4 }).map((_, i) => (
          <span
            key={i}
            className="ai-orbit-spark"
            style={{ ["--a" as string]: `${i * 90}deg`, animationDelay: `${i * 60}ms` }}
          />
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

export function AcceptCelebration({ count }: { count: number }) {
  // Portaled to <body>: the section card clips its contents (rounded overflow + entry
  // animation transform), which would trap a fixed overlay behind/inside the sections.
  return createPortal(
    <div
      aria-live="polite"
      className="pointer-events-none fixed left-1/2 top-24 z-[100] -translate-x-1/2"
    >
      <div className="relative flex items-center justify-center">
        {/* Expanding AI scan rings */}
        <span className="ai-ring" />
        <span className="ai-ring ai-ring-delay" />
        {/* Orbiting sparks */}
        {Array.from({ length: 10 }).map((_, i) => (
          <span
            key={i}
            className="ai-orbit-spark"
            style={{ ["--a" as string]: `${i * 36}deg`, animationDelay: `${(i % 4) * 90}ms` }}
          />
        ))}
        {/* Gradient achievement card with shimmer sweep */}
        <div className="ai-burst-card flex items-center gap-2.5 whitespace-nowrap rounded-pill px-5 py-2.5 text-base font-medium">
          <ScoringSpark className="ai-card-spark h-4.5 w-4.5" />
          <span className="relative z-10">
            AI matched {count} {count === 1 ? "applicant" : "applicants"} for you
          </span>
          <span className="ai-shimmer" aria-hidden="true" />
        </div>
      </div>
    </div>,
    document.body,
  );
}
