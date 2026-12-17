import { useMemo, useState } from "react";
import { CircleCheck, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { dsToast } from "@/components/ui/ds-toast";
import {
  DropdownMenuPortal,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";
import { EmptyState } from "@/components/admin/EmptyState";
import { ScoreChip } from "@/components/admin/TierChip";
import { cn } from "@/lib/utils";
import { useCrewMatch } from "@/lib/crew-match/context";
import {
  ApproveDialog,
  EditPlacementDialog,
  type Placement,
  type PlacementTarget,
} from "./ApproveDialog";
import { ApplicantTable } from "./ApplicantTable";
import { AllocateDialog, BulkToolbar } from "./BulkToolbar";
import { CoverageStrip, type CoverageFilter } from "./CoverageStrip";
import { BulkRejectButton, RejectDialog, type BulkScope } from "./RejectDialog";
import { OpenPlaces } from "./OpenPlaces";
import { RoleHeader } from "./RoleHeader";
import { MENU, MENU_ITEM, MenuItem, RowMenu } from "./RowMenu";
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
  const [assigning, setAssigning] = useState<string[]>([]);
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
  const edit = (c: Candidate, role: Role, groupId: string) =>
    onEdit({ c, role, groupId, shift: joined.find((j) => j.candidate.id === c.id)?.shift });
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
        <RowMenu name={c.name}>
          <MenuItem onSelect={() => onConfirm([{ c, role: r.role, groupId: g.id }])}>
            Confirm
          </MenuItem>
          <MenuItem onSelect={() => edit(c, r.role, g.id)}>Edit</MenuItem>
          {others.length > 0 ? (
            <DropdownMenuSub>
              <DropdownMenuSubTrigger className={MENU_ITEM}>Replace</DropdownMenuSubTrigger>
              <DropdownMenuPortal>
                <DropdownMenuSubContent className={cn(MENU, "max-h-72 w-64 overflow-y-auto")}>
                  {others.map((o) => (
                    <MenuItem
                      key={o.c.id}
                      onSelect={() => replace(c, o.c, r.role, g)}
                      className="justify-between gap-3 py-1.5"
                    >
                      <span className="min-w-0">
                        <span className="block truncate">{o.c.name}</span>
                        <span className="block text-xs text-neutral-muted">
                          {o.from ? `Suggested for ${o.from}` : "Unassigned"}
                        </span>
                      </span>
                      <ScoreChip score={o.c.score} />
                    </MenuItem>
                  ))}
                </DropdownMenuSubContent>
              </DropdownMenuPortal>
            </DropdownMenuSub>
          ) : (
            <MenuItem disabled title={`No other ${r.role} is waiting for a zone`}>
              Replace
            </MenuItem>
          )}
          <MenuItem onSelect={() => keepWithoutZone([c.id])}>Keep without zone</MenuItem>
          <MenuItem danger onSelect={() => setLeaving([c.id])}>
            Remove
          </MenuItem>
        </RowMenu>
      );
    };
    return (
      <section
        key={r.role}
        className={cn(!panel && "overflow-hidden rounded-lg border border-border bg-background")}
      >
        <RoleHeader
          role={r.role}
          needed={openSlots(r)}
          shortage={gap > 0 && left === 0 ? `${here || "no one"} joined` : undefined}
          panel={panel ? { zone: g.zone, onClose: () => setOpenCell(null) } : undefined}
        />
        {panel && people.length === 0 && !(gap > 0 && left > 0 && !filter) && (
          <p className="px-4 py-4 text-sm text-neutral-muted">
            {filter
              ? "No one here matches the filter. Clear it to see everyone."
              : openSlots(r) === 0
                ? "This role has everyone it needs."
                : `No joined ${r.role} is waiting for a zone. Accept more people from Pending.`}
          </p>
        )}
        {gap > 0 && !filter && left > 0 && <OpenPlaces n={gap} />}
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
        none:
          r.filled === 0 && !waiting.some((j) => j.role === r.role) ? "No one joined" : undefined,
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
  return (
    <div className="flex flex-col gap-4">
      {!barOnly && (
        <CoverageStrip
          suggested={all.length}
          review={all.filter((s) => s.c.tier !== "ready").length}
          active={filter}
          onChange={setFilter}
        />
      )}
      {!barOnly && (
        <div className="flex flex-wrap items-center justify-end gap-3">
          {picked.length > 0 && (
            <Button
              variant="brand-outline"
              size="ds-36"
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
            size="ds-36"
            type="button"
            disabled={all.length === 0}
            onClick={() => onConfirm(all)}
            className="ai-accept-btn"
          >
            <ScoringSpark className="h-4 w-4" /> Confirm all and notify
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
            className="overflow-hidden rounded-card border border-[#E9E3FF] bg-background"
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
              count={`${filled}/${quota} filled`}
              action={
                <>
                  {items.length > 0 && (
                    <Button
                      variant="brand-outline"
                      size="ds-36"
                      type="button"
                      onClick={() => onConfirm(items)}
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
          subtitle="Not suggested for any zone. Assign them by hand, or keep them without a zone."
          defaultOpen
          selected={selected}
          onSelected={setSelected}
          actions={
            <>
              <Button
                variant="danger-outline"
                size="ds-36"
                type="button"
                onClick={() => setLeaving(leftIds)}
              >
                Remove all
              </Button>
              <Button
                variant="brand-outline"
                size="ds-36"
                type="button"
                onClick={() => keepWithoutZone(leftIds)}
              >
                Keep all without zone
              </Button>
              <Button
                variant="brand-outline"
                size="ds-36"
                type="button"
                onClick={() => setAssigning(leftIds)}
              >
                Assign
              </Button>
            </>
          }
          roleActions={(_, people) => (
            <Button
              variant="brand-outline"
              size="ds-36"
              type="button"
              onClick={() => setAssigning(people.map((c) => c.id))}
            >
              Assign
            </Button>
          )}
          rowActions={(c) => (
            <RowMenu name={c.name}>
              <MenuItem onSelect={() => setAssigning([c.id])}>Assign</MenuItem>
              <MenuItem onSelect={() => keepWithoutZone([c.id])}>Keep without zone</MenuItem>
              <MenuItem danger onSelect={() => setLeaving([c.id])}>
                Remove
              </MenuItem>
            </RowMenu>
          )}
        />
      )}

      <AllocateDialog
        open={assigning.length > 0}
        verb="Assign"
        roles={waiting.filter((j) => assigning.includes(j.candidate.id)).map((j) => j.role)}
        groups={groups}
        onCancel={() => setAssigning([])}
        onConfirm={(gid) => {
          assignZone(assigning, gid);
          setAssigning([]);
        }}
      />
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
