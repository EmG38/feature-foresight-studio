import { useMemo, useState } from "react";
import { AlertTriangle, CircleCheck, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";
import { EmptyState } from "@/components/admin/EmptyState";
import { cn } from "@/lib/utils";
import { useCrewMatch } from "@/lib/crew-match/context";
import { ApproveDialog } from "./ApproveDialog";
import { ApplicantTable, LowScoreButton } from "./ApplicantTable";
import { BulkToolbar } from "./BulkToolbar";
import { CoverageStrip, type CoverageFilter } from "./CoverageStrip";
import { RejectDialog } from "./RejectDialog";
import { RoleHeader } from "./RoleHeader";
import { UnassignedBar } from "./UnassignedBar";
import type { AiView } from "./useAiView";
import { ZoneBoard, type BoardCell } from "./ZoneBoard";
import { ZoneHeader } from "./ZoneHeader";
import {
  ROLES,
  isLowScore,
  openSlots,
  joinedByZone,
  suggestForJoined,
  zoneFilled,
  zoneQuota,
  type Candidate,
  type JoinedEntry,
  type Role,
  type ZoneGroup,
} from "@/lib/crew-match/data";

interface Props {
  groups: ZoneGroup[];
  joined: JoinedEntry[];
  onPlace: (placements: { id: string; groupId: string }[]) => void;
  /** Show only the unassigned bar (the banner's "Show them"). */
  onlyOver: boolean;
  /** The same suggestions as a list of zones, or on a board. */
  view?: AiView;
}

interface Suggestion {
  c: Candidate;
  role: Role;
  groupId: string;
}

/**
 * AI mode on Joined: one section per zone, listing the people (joined, no zone yet) the AI
 * suggests for it, never more than each role still needs. Nothing moves until the admin confirms.
 * People no zone has a place for are in the unassigned bar at the end.
 */
export function AiZoneSuggestions({ groups, joined, onPlace, onlyOver, view = "list" }: Props) {
  const [placing, setPlacing] = useState<Suggestion[]>([]);
  return (
    <>
      <Suggestions
        groups={groups}
        joined={joined}
        onlyOver={onlyOver}
        view={view}
        onConfirm={setPlacing}
      />
      {/* Kept out here so the success state survives the last suggestion leaving the list. */}
      <ApproveDialog
        variant="place"
        targets={placing.map((s) => ({
          c: s.c,
          role: s.role,
          zone: groups.find((g) => g.id === s.groupId)?.zone,
        }))}
        onClose={() => setPlacing([])}
        onApprove={() => onPlace(placing.map((s) => ({ id: s.c.id, groupId: s.groupId })))}
      />
    </>
  );
}

function Suggestions({
  groups,
  joined,
  onlyOver,
  view,
  onConfirm,
}: Omit<Props, "onPlace"> & { onConfirm: (items: Suggestion[]) => void }) {
  const { assignZone, removeJoined, rejectJoined, editRole, keepWithoutZone } = useCrewMatch();
  const waiting = useMemo(() => joined.filter((j) => !j.keptWithoutZone), [joined]);
  // Made once: a place someone leaves stays open until the AI runs again.
  const [plan] = useState(() => suggestForJoined(groups, waiting));
  const preview = useMemo(() => joinedByZone(groups, waiting, plan), [groups, waiting, plan]);
  const byZone = useMemo(() => {
    const m = new Map<string, Suggestion[]>();
    for (const { entry, groupId } of preview.placed)
      m.set(groupId, [
        ...(m.get(groupId) ?? []),
        { c: entry.candidate, role: entry.role, groupId },
      ]);
    return m;
  }, [preview]);
  const zones = groups.filter((g) => byZone.has(g.id));
  const all = zones.flatMap((g) => byZone.get(g.id)!);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<Set<string>>(() => new Set(zones[0] ? [zones[0].id] : []));
  const picked = all.filter((s) => selected.has(s.c.id));
  const pickedPeople = waiting.filter((j) => selected.has(j.candidate.id));
  const pickedIds = pickedPeople.map((j) => j.candidate.id);
  const [leaving, setLeaving] = useState<{ ids: string[]; low: boolean }>({ ids: [], low: false });
  const lowOf = (people: Candidate[]) => people.filter(isLowScore).map((c) => c.id);
  const rejectLow = (ids: string[]) => setLeaving({ ids, low: true });
  const leftIds = preview.left.map((j) => j.candidate.id);
  const unassigned = ROLES.map((role) => ({
    role,
    candidates: preview.left.filter((j) => j.role === role).map((j) => j.candidate),
  })).filter((g) => g.candidates.length > 0);
  const [openCell, setOpenCell] = useState<string | null>(null);
  const [filter, setFilter] = useState<CoverageFilter>(null);
  const shows = (c: Candidate) =>
    filter === "ready" ? c.tier === "ready" : filter === "review" ? c.tier !== "ready" : true;
  const suggestedIn = (g: ZoneGroup, role: Role) =>
    (byZone.get(g.id) ?? []).filter((s) => s.role === role);
  const spareIn = (role: Role) => unassigned.find((u) => u.role === role)?.candidates.length ?? 0;
  const gapIn = (g: ZoneGroup, r: ZoneGroup["roles"][number]) =>
    Math.max(openSlots(r) - suggestedIn(g, r.role).length, 0);
  const isShort = (g: ZoneGroup, r: ZoneGroup["roles"][number]) =>
    gapIn(g, r) > 0 && spareIn(r.role) === 0;
  const shortRoles = new Set(
    groups.flatMap((g) => g.roles.filter((r) => isShort(g, r)).map((r) => r.role)),
  );
  const shownZones =
    filter === "short"
      ? groups.filter((g) => g.roles.some((r) => isShort(g, r)))
      : zones.filter((g) => byZone.get(g.id)!.some((s) => shows(s.c)));
  const barOnly = onlyOver && leftIds.length > 0;
  const allLow = lowOf(waiting.map((j) => j.candidate));

  const keepOrRemove = (c: Candidate) => (
    <>
      <Button variant="neutral" size="ds-sm" type="button" onClick={() => keepWithoutZone([c.id])}>
        Keep without zone
      </Button>
      <Button
        variant="danger-outline"
        size="ds-sm"
        type="button"
        onClick={() => setLeaving({ ids: [c.id], low: false })}
      >
        Remove
      </Button>
    </>
  );
  /** panel: opened from the board, which draws the box around it and has room for more actions. */
  const renderRole = (g: ZoneGroup, r: ZoneGroup["roles"][number], panel = false) => {
    const people = suggestedIn(g, r.role)
      .map((s) => s.c)
      .filter(shows);
    const roleLow = lowOf(people);
    const here = suggestedIn(g, r.role).length;
    const gap = gapIn(g, r);
    const left = spareIn(r.role);
    const confirm = (c: Candidate) => (
      <>
        <Button
          variant="brand-outline"
          size="ds-sm"
          type="button"
          onClick={() => onConfirm([{ c, role: r.role, groupId: g.id }])}
        >
          Confirm
        </Button>
        {panel && keepOrRemove(c)}
      </>
    );
    return (
      <section
        key={r.role}
        className={cn(!panel && "overflow-hidden rounded-lg border border-border bg-background")}
      >
        <RoleHeader
          role={r.role}
          quota={r.quota}
          filled={r.filled}
          adding={here}
          gap={{ n: gap, short: left === 0 }}
          panel={panel ? { zone: g.zone, onClose: () => setOpenCell(null) } : undefined}
        >
          <span className="text-[13px] tabular-nums">{here} suggested</span>
          <LowScoreButton count={roleLow.length} onClick={() => rejectLow(roleLow)} />
        </RoleHeader>
        {panel && people.length === 0 && gap === 0 && (
          <p className="border-t border-border px-1 pt-4 text-sm text-neutral-muted">
            {filter === "ready" || filter === "review"
              ? "No one here matches the filter. Clear it to see everyone."
              : "This role is fully staffed."}
          </p>
        )}
        {gap > 0 && (filter === null || filter === "short") && (
          <p
            className={cn(
              "flex items-center gap-2 border-b px-5 py-2 text-sm",
              left > 0 ? "border-warning-300 bg-warning-0" : "border-error-200 bg-error-0",
            )}
          >
            <AlertTriangle
              className={cn("h-4 w-4 shrink-0", left > 0 ? "text-warning-500" : "text-error-500")}
            />
            {left > 0
              ? `${gap} ${gap === 1 ? "place is" : "places are"} open. Pick someone from Unassigned below, or use Suggest again.`
              : `${openSlots(r)} needed · ${here === 0 ? "no" : `only ${here}`} joined ${here === 1 ? "applicant" : "applicants"} to suggest here`}
          </p>
        )}
        <ApplicantTable
          label={`Select all suggested ${r.role} for ${g.zone}`}
          role={r.role}
          people={people}
          selected={selected}
          onSelected={setSelected}
          actions={confirm}
          wideActions={panel}
          zone={g}
        />
      </section>
    );
  };
  const boardCells: BoardCell[] = groups.flatMap((g) =>
    g.roles.map((r) => {
      const here = suggestedIn(g, r.role);
      return {
        key: `${g.id}:${r.role}`,
        group: g,
        role: r.role,
        quota: r.quota,
        filled: r.filled,
        suggested: here.length,
        review: here.filter((s) => s.c.tier !== "ready").length,
        status: openSlots(r) === 0 ? "full" : isShort(g, r) ? "short" : "partial",
        dim: filter === "short" ? !isShort(g, r) : !!filter && !here.some((s) => shows(s.c)),
      };
    }),
  );
  const board = view === "board" && !barOnly;

  if (waiting.length === 0) {
    return joined.length > 0 ? (
      <EmptyState
        icon={MapPin}
        title="No one is waiting for a zone"
        body={`${joined.length} joined ${joined.length === 1 ? "person is" : "people are"} kept without a zone. You can allocate them from the Joined table anytime.`}
      />
    ) : (
      <EmptyState
        icon={CircleCheck}
        tone="success"
        title="Everyone already has a zone"
        body="Accept more people from Pending, then come back and the AI will suggest zones for them."
      />
    );
  }
  return (
    <div className="flex flex-col gap-4">
      {!barOnly && (
        <CoverageStrip
          filled={groups.reduce((n, g) => n + zoneFilled(g), 0)}
          quota={groups.reduce((n, g) => n + zoneQuota(g), 0)}
          ready={all.filter((s) => s.c.tier === "ready").length}
          review={all.filter((s) => s.c.tier !== "ready").length}
          short={shortRoles.size}
          active={filter}
          onChange={setFilter}
        />
      )}
      {!barOnly && (
        <div className="flex flex-wrap items-center gap-3">
          <p className="mr-auto text-sm text-neutral-muted">
            The AI suggests a zone for <strong className="text-foreground">{all.length}</strong> of{" "}
            <strong className="text-foreground">{waiting.length}</strong> joined people without a
            zone. Nothing changes until you confirm.
          </p>
          {picked.length > 0 && (
            <Button
              variant="brand-outline"
              size="ds-sm"
              type="button"
              onClick={() => onConfirm(picked)}
            >
              Confirm selected ({picked.length})
            </Button>
          )}
          <LowScoreButton count={allLow.length} onClick={() => rejectLow(allLow)} />
          <Button
            variant="brand"
            size="ds-sm"
            type="button"
            disabled={all.length === 0}
            onClick={() => onConfirm(all)}
            className="ai-accept-btn"
          >
            <ScoringSpark className="h-3.5 w-3.5" /> Confirm all and notify ({all.length})
          </Button>
        </div>
      )}

      <BulkToolbar
        kind="joined"
        count={pickedIds.length}
        groups={groups}
        roles={pickedPeople.map((j) => j.role)}
        {...(picked.length > 0 ? { onAllocateSuggested: () => onConfirm(picked) } : {})}
        onAllocate={(gid) => {
          assignZone(pickedIds, gid);
          setSelected(new Set());
        }}
        onEditRole={(change) => {
          editRole(pickedIds, change);
          setSelected(new Set());
        }}
        onRemove={(reason) => {
          removeJoined(pickedIds, reason);
          setSelected(new Set());
        }}
      />

      {board && (
        <ZoneBoard
          title="Zones and roles"
          hint="Filled / needed in each place. Click one to see its people."
          groups={groups}
          cells={boardCells}
          legend={{ full: "Filled", partial: "Suggestions fill it", short: "Still short" }}
          open={openCell}
          onOpen={setOpenCell}
          panel={(cell) =>
            renderRole(
              cell.group,
              cell.group.roles.find((r) => r.role === cell.role)!,
              true,
            )
          }
        />
      )}
      {(barOnly || board ? [] : shownZones).map((g) => {
        const items = byZone.get(g.id) ?? [];
        const isOpen = open.has(g.id) || !!filter;
        const quota = zoneQuota(g);
        const filled = zoneFilled(g);
        const roles = g.roles
          .map((r) => ({ r, list: items.filter((s) => s.role === r.role && shows(s.c)) }))
          .filter((x) => (filter === "short" ? isShort(g, x.r) : x.list.length > 0));
        const low = lowOf(items.map((s) => s.c));
        return (
          <section
            key={g.id}
            className="overflow-hidden rounded-card border border-border bg-background"
          >
            <ZoneHeader
              zone={g}
              open={isOpen}
              onToggle={() =>
                setOpen((s) => {
                  const n = new Set(s);
                  if (n.has(g.id)) n.delete(g.id);
                  else n.add(g.id);
                  return n;
                })
              }
              meta={`${roles.length} ${roles.length === 1 ? "role" : "roles"} · ${items.length} suggested`}
              count={`${filled} + ${items.length} / ${quota} filled`}
              action={
                <>
                  <LowScoreButton
                    count={low.length}
                    onClick={() => rejectLow(low)}
                    className="h-9"
                  />
                  {items.length > 0 && (
                    <Button
                      variant="brand-outline"
                      size="ds-sm"
                      type="button"
                      onClick={() => onConfirm(items)}
                      className="h-9"
                    >
                      Confirm zone ({items.length})
                    </Button>
                  )}
                </>
              }
            />
            {isOpen && (
              <div className="flex flex-col gap-3 p-3">
                {roles.map(({ r }) => renderRole(g, r))}
              </div>
            )}
          </section>
        );
      })}

      {unassigned.length > 0 && !filter && (
        <UnassignedBar
          byRole={unassigned}
          subtitle="Not suggested for any zone. You can keep them without a zone and assign them later."
          defaultOpen
          selected={selected}
          onSelected={setSelected}
          actions={
            <>
              <LowScoreButton
                count={lowOf(preview.left.map((j) => j.candidate)).length}
                onClick={() => rejectLow(lowOf(preview.left.map((j) => j.candidate)))}
                className="h-9"
              />
              <Button
                variant="danger-outline"
                size="ds-sm"
                type="button"
                onClick={() => setLeaving({ ids: leftIds, low: false })}
                className="h-9"
              >
                Remove ({leftIds.length})
              </Button>
              <Button
                variant="brand-outline"
                size="ds-sm"
                type="button"
                onClick={() => keepWithoutZone(leftIds)}
                className="h-9"
              >
                Keep without zone ({leftIds.length})
              </Button>
            </>
          }
          roleActions={(people) => (
            <LowScoreButton count={lowOf(people).length} onClick={() => rejectLow(lowOf(people))} />
          )}
          rowActions={(c) => (
            <>
              <Button
                variant="brand-outline"
                size="ds-sm"
                type="button"
                onClick={() => keepWithoutZone([c.id])}
              >
                Keep without zone
              </Button>
              <Button
                variant="danger-outline"
                size="ds-sm"
                type="button"
                onClick={() => setLeaving({ ids: [c.id], low: false })}
              >
                Remove
              </Button>
            </>
          )}
        />
      )}

      <RejectDialog
        open={leaving.ids.length > 0}
        count={leaving.ids.length}
        action={leaving.low ? "reject" : "remove"}
        lowScore={leaving.low}
        onClose={() => setLeaving((l) => ({ ...l, ids: [] }))}
        onReject={(reason) => (leaving.low ? rejectJoined : removeJoined)(leaving.ids, reason)}
      />
    </div>
  );
}
