import { useMemo, useState } from "react";
import { AlertTriangle, CircleCheck, Ellipsis, MapPin, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { dsToast } from "@/components/ui/ds-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { BANDS, bandOf } from "@/lib/crew-match/score";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";
import { EmptyState } from "@/components/admin/EmptyState";
import { cn } from "@/lib/utils";
import { useCrewMatch } from "@/lib/crew-match/context";
import {
  ApproveDialog,
  EditPlacementDialog,
  type Placement,
  type PlacementTarget,
} from "./ApproveDialog";
import { ApplicantTable } from "./ApplicantTable";
import { BulkToolbar } from "./BulkToolbar";
import { CoverageStrip, type CoverageFilter } from "./CoverageStrip";
import { BulkRejectButton, RejectDialog, type BulkScope } from "./RejectDialog";
import { RoleHeader } from "./RoleHeader";
import { UnassignedBar } from "./UnassignedBar";
import type { AiView } from "./useAiView";
import { ZoneBoard, type BoardCell } from "./ZoneBoard";
import { ZoneHeader } from "./ZoneHeader";
import {
  ROLES,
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
  onPlace: (placements: ({ id: string; groupId: string } & Partial<Placement>)[]) => void;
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
  const [editing, setEditing] = useState<PlacementTarget | null>(null);
  return (
    <>
      <Suggestions
        groups={groups}
        joined={joined}
        onlyOver={onlyOver}
        view={view}
        onConfirm={setPlacing}
        onEdit={setEditing}
      />
      {/* Both kept out here so the success state survives the last suggestion leaving the list. */}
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
      <EditPlacementDialog
        target={editing}
        groups={groups}
        onClose={() => setEditing(null)}
        onSave={(to) => editing && onPlace([{ id: editing.c.id, ...to }])}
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
  onEdit,
}: Omit<Props, "onPlace"> & {
  onConfirm: (items: Suggestion[]) => void;
  onEdit: (who: PlacementTarget) => void;
}) {
  const { assignZone, removeJoined, rejectJoined, editRole, keepWithoutZone } = useCrewMatch();
  const waiting = useMemo(() => joined.filter((j) => !j.keptWithoutZone), [joined]);
  // Made once: a place someone leaves stays open until the AI runs again.
  const [plan, setPlan] = useState(() => suggestForJoined(groups, waiting));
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
  const [leaving, setLeaving] = useState<string[]>([]);
  const [bulk, setBulk] = useState<BulkScope | null>(null);
  const leftIds = preview.left.map((j) => j.candidate.id);
  const unassigned = ROLES.map((role) => ({
    role,
    candidates: preview.left.filter((j) => j.role === role).map((j) => j.candidate),
  })).filter((g) => g.candidates.length > 0);
  const [openCell, setOpenCell] = useState<string | null>(null);
  const [filter, setFilter] = useState<CoverageFilter>(null);
  const shows = (c: Candidate) => filter !== "review" || c.tier !== "ready";
  const suggestedIn = (g: ZoneGroup, role: Role) =>
    (byZone.get(g.id) ?? []).filter((s) => s.role === role);
  const spareIn = (role: Role) => unassigned.find((u) => u.role === role)?.candidates.length ?? 0;
  const gapIn = (g: ZoneGroup, r: ZoneGroup["roles"][number]) =>
    Math.max(openSlots(r) - suggestedIn(g, r.role).length, 0);
  const isShort = (g: ZoneGroup, r: ZoneGroup["roles"][number]) =>
    gapIn(g, r) > 0 && spareIn(r.role) === 0;
  const shownZones = zones.filter((g) => byZone.get(g.id)!.some((s) => shows(s.c)));
  const barOnly = onlyOver && leftIds.length > 0;
  const edit = (c: Candidate, role: Role, groupId?: string) => (
    <Button
      variant="neutral"
      size="ds-sm"
      type="button"
      aria-label={`Edit placement of ${c.name}`}
      onClick={() =>
        onEdit({ c, role, groupId, shift: joined.find((j) => j.candidate.id === c.id)?.shift })
      }
    >
      <Pencil className="!size-3.5" /> Edit
    </Button>
  );
  /** Who could take this place: same role, no zone yet. People without a suggestion come first. */
  const standIns = (c: Candidate, role: Role) => [
    ...preview.left.filter((j) => j.role === role).map((j) => ({ c: j.candidate, from: "" })),
    ...all
      .filter((s) => s.role === role && s.c.id !== c.id)
      .map((s) => ({ c: s.c, from: groups.find((g) => g.id === s.groupId)!.zone })),
  ];
  const replace = (out: Candidate, by: Candidate, role: Role, g: ZoneGroup) => {
    const before = plan;
    const next = new Map(plan);
    next.delete(out.id);
    next.set(by.id, g.id);
    setPlan(next);
    dsToast("success", `${by.name} replaces ${out.name}`, {
      description: `${role} · ${g.zone}. Confirm to place them.`,
      duration: 6000,
      action: { label: "Undo", onClick: () => setPlan(before) },
    });
  };
  /** panel: opened from the board, which draws the box around it and has room for more actions. */
  const renderRole = (g: ZoneGroup, r: ZoneGroup["roles"][number], panel = false) => {
    const people = suggestedIn(g, r.role)
      .map((s) => s.c)
      .filter(shows);
    const here = suggestedIn(g, r.role).length;
    const gap = gapIn(g, r);
    const left = spareIn(r.role);
    const actions = (c: Candidate) => {
      const others = standIns(c, r.role);
      return (
        <>
          <Button
            variant="brand-outline"
            size="ds-sm"
            type="button"
            onClick={() => onConfirm([{ c, role: r.role, groupId: g.id }])}
          >
            Confirm
          </Button>
          {edit(c, r.role, g.id)}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="neutral"
                size="ds-sm"
                type="button"
                aria-label={`More actions for ${c.name}`}
                className="px-2.5"
              >
                <Ellipsis className="!size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              {others.length > 0 ? (
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger>Replace</DropdownMenuSubTrigger>
                  <DropdownMenuPortal>
                    <DropdownMenuSubContent className="max-h-72 w-72 overflow-y-auto">
                      {others.map((o) => (
                        <DropdownMenuItem
                          key={o.c.id}
                          onSelect={() => replace(c, o.c, r.role, g)}
                          className="justify-between gap-3"
                        >
                          <span className="min-w-0">
                            <span className="block truncate">{o.c.name}</span>
                            <span className="block text-xs text-neutral-muted">
                              {o.from ? `Suggested for ${o.from}` : "Unassigned"}
                            </span>
                          </span>
                          {o.c.score != null && (
                            <span className="shrink-0 text-xs tabular-nums">
                              {o.c.score} · {BANDS[bandOf(o.c.score)].label}
                            </span>
                          )}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuSubContent>
                  </DropdownMenuPortal>
                </DropdownMenuSub>
              ) : (
                <DropdownMenuItem disabled>Replace (no other {r.role})</DropdownMenuItem>
              )}
              <DropdownMenuItem onSelect={() => keepWithoutZone([c.id])}>
                Keep without zone
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-error-500 focus:text-error-500"
                onSelect={() => setLeaving([c.id])}
              >
                Remove
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </>
      );
    };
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
          <BulkRejectButton onClick={() => setBulk({ people, where: "this role" })} />
        </RoleHeader>
        {panel && people.length === 0 && gap === 0 && (
          <p className="border-t border-border px-1 pt-4 text-sm text-neutral-muted">
            {filter
              ? "No one here matches the filter. Clear it to see everyone."
              : "This role is fully staffed."}
          </p>
        )}
        {gap > 0 && !filter && (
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
          actions={actions}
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
        dim: !!filter && !here.some((s) => shows(s.c)),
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
  const filledNow = groups.reduce((n, g) => n + zoneFilled(g), 0);
  const needed = groups.reduce((n, g) => n + zoneQuota(g), 0);
  return (
    <div className="flex flex-col gap-4">
      {!barOnly && (
        <CoverageStrip
          filled={filledNow}
          quota={needed}
          label={`${filledNow} of ${needed} placed · ${joined.length} without a zone`}
          suggested={all.length}
          review={all.filter((s) => s.c.tier !== "ready").length}
          active={filter}
          onChange={setFilter}
        />
      )}
      {!barOnly && (
        <div className="flex flex-wrap items-center gap-3">
          <p className="mr-auto text-sm text-neutral-muted">Nothing changes until you confirm.</p>
          {picked.length > 0 && (
            <Button
              variant="brand-outline"
              size="ds-sm"
              type="button"
              onClick={() => onConfirm(picked)}
            >
              Confirm selected
            </Button>
          )}
          <BulkRejectButton
            onClick={() =>
              setBulk({
                people: [
                  ...all.map((s) => s.c).filter(shows),
                  ...(filter ? [] : preview.left.map((j) => j.candidate)),
                ],
                where: "this view",
              })
            }
          />
          <Button
            variant="brand"
            size="ds-sm"
            type="button"
            disabled={all.length === 0}
            onClick={() => onConfirm(all)}
            className="ai-accept-btn"
          >
            <ScoringSpark className="h-3.5 w-3.5" /> Confirm all and notify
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
          legend={{ full: "Filled", partial: "Suggested or open", short: "Still short" }}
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
          .filter((x) => x.list.length > 0);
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
                  <BulkRejectButton
                    onClick={() =>
                      setBulk({ people: items.map((s) => s.c).filter(shows), where: "this zone" })
                    }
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
                      Confirm zone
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
              <BulkRejectButton
                onClick={() =>
                  setBulk({ people: preview.left.map((j) => j.candidate), where: "this list" })
                }
                className="h-9"
              />
              <Button
                variant="danger-outline"
                size="ds-sm"
                type="button"
                onClick={() => setLeaving(leftIds)}
                className="h-9"
              >
                Remove all
              </Button>
              <Button
                variant="brand-outline"
                size="ds-sm"
                type="button"
                onClick={() => keepWithoutZone(leftIds)}
                className="h-9"
              >
                Keep all without zone
              </Button>
            </>
          }
          roleActions={(people) => (
            <BulkRejectButton onClick={() => setBulk({ people, where: "this list" })} />
          )}
          wideActions
          rowActions={(c) => (
            <>
              {edit(c, preview.left.find((j) => j.candidate.id === c.id)!.role)}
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
                onClick={() => setLeaving([c.id])}
              >
                Remove
              </Button>
            </>
          )}
        />
      )}

      <RejectDialog
        open={leaving.length > 0}
        count={leaving.length}
        action="remove"
        onClose={() => setLeaving([])}
        onReject={(reason) => removeJoined(leaving, reason)}
      />
      <RejectDialog
        open={bulk !== null}
        bulk={bulk}
        onClose={() => setBulk(null)}
        onReject={(reason, ids) => rejectJoined(ids, reason)}
      />
    </div>
  );
}
