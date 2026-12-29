import { useImperativeHandle, useMemo, useRef, useState, type ReactNode, type Ref } from "react";
import { CircleCheck, MapPin, Users } from "lucide-react";
import { ActionButton } from "@/components/ui/why-off";
import { dsToast } from "@/components/ui/ds-toast";
import {
  DropdownMenuPortal,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState, NoMatches } from "@/components/admin/EmptyState";
import { PersonScore } from "@/components/admin/TierChip";
import { cn } from "@/lib/utils";
import { useCrewMatch } from "@/lib/crew-match/context";
import { crew } from "@/lib/crew-match/copy";
import {
  ApproveDialog,
  EditPlacementDialog,
  type Placement,
  type PlacementTarget,
} from "./ApproveDialog";
import { BatchTable } from "./BatchTable";
import { NextBatch } from "./NextBatch";
import {
  addBatch,
  batchView,
  startBatch,
  batchesOf,
  topUp,
  type BatchState,
} from "@/lib/crew-match/batch";
import { rebalanceMoves, type Move, type SplitMode } from "@/lib/crew-match/rebalance";
import { toastReshuffled, type Reshuffler } from "./reshuffle";
import { AiToolbar } from "./AiToolbar";
import { AssignDialog, BulkToolbar, SelectRows } from "./BulkToolbar";
import { RejectDialog } from "./RejectDialog";
import { RoleHeader } from "./RoleHeader";
import { MENU, MENU_ITEM, MenuItem, RowMenu } from "./RowMenu";
import { ScopeButton } from "./ScopeButton";
import { ALL, type Scope, type Scopes } from "./scopes";
import { useTagPopup } from "./useTagPopup";
import { UnassignedBar } from "./UnassignedBar";
import type { AiView } from "./useAiView";
import { ZoneBoard, type BoardCell } from "./ZoneBoard";
import { ZoneHeader } from "./ZoneHeader";
import {
  ROLES,
  openSlots,
  fitsShift,
  joinedByZone,
  samePlan,
  shuffleZones,
  shiftOfEntry,
  suggestForJoined,
  zoneFilled,
  zoneQuota,
  type Candidate,
  type JoinedEntry,
  type Plan,
  type Role,
  type ZoneGroup,
  roleShift,
  slotOf,
  slotShift,
  type RoleGroup,
} from "@/lib/crew-match/data";

interface Props {
  groups: ZoneGroup[];
  joined: JoinedEntry[];
  onPlace: (placements: ({ id: string; groupId: string } & Partial<Placement>)[]) => void;
  /** Fill empty places only, or also move crew already in a zone to balance the zones. */
  split?: SplitMode;
  /** The same suggestions as a list of zones, or on a board. */
  view: AiView;
  onView: (v: AiView) => void;
  initialQuery?: string;
  /** Hints for the whole view, under the toolbar. */
  notice?: ReactNode;
  /** Lets the AI bar's Reshuffle button reach these suggestions. */
  handle: Ref<Reshuffler>;
}

interface Suggestion {
  c: Candidate;
  role: Role;
  groupId: string;
  /** The shift of the zone role they're suggested for. */
  shift?: string;
}

/**
 * AI mode on Joined. Everyone here is accepted already: in a zone, or unassigned. Each zone lists
 * the unassigned crew the AI suggests for it, never more than each role still needs; crew already
 * in the zone only count in its "filled" number (they're managed in the Joined table). Nothing
 * moves until the admin assigns. Unassigned crew no zone has a place for are in the bar at the end.
 */
export function AiZoneSuggestions({ onPlace, ...props }: Props) {
  const { groups } = props;
  const [placing, setPlacing] = useState<{ items: Suggestion[]; scopes?: Scopes | undefined }>({
    items: [],
  });
  const [editing, setEditing] = useState<PlacementTarget | null>(null);
  return (
    <>
      <Suggestions
        {...props}
        onConfirm={(items, scopes) => setPlacing({ items, scopes })}
        onEdit={setEditing}
        onPlace={onPlace}
      />
      {/* Both kept out here so the success state survives the last suggestion leaving the list. */}
      <ApproveDialog
        variant="place"
        scopes={placing.scopes}
        targets={placing.items.map((s) => ({
          c: s.c,
          role: s.role,
          shift: s.shift,
          zone: groups.find((g) => g.id === s.groupId)?.zone,
        }))}
        onClose={() => setPlacing({ items: [] })}
        onApprove={(_change, _zone, kept) =>
          onPlace(
            placing.items
              .filter((_, i) => kept[i])
              .map((s) => ({
                id: s.c.id,
                groupId: s.groupId,
                ...(s.shift ? { shift: s.shift } : {}),
              })),
          )
        }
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
  view,
  onView,
  initialQuery = "",
  notice,
  handle,
  onConfirm,
  onEdit,
  onPlace,
  split = "fill",
}: Props & {
  onConfirm: (items: Suggestion[], scopes?: Scopes) => void;
  onEdit: (who: PlacementTarget) => void;
}) {
  const { placed, assignZone, unassignZone, removeJoined, editRole, keepWithoutZone } =
    useCrewMatch();
  const unzoned = useMemo(() => joined.filter((j) => !j.keptWithoutZone), [joined]);
  // Rebalance: chosen once when the split starts. Someone moved or removed since drops out.
  const [moves] = useState<Move[]>(() =>
    split === "rebalance" ? rebalanceMoves(groups, joined, placed) : [],
  );
  const moving = useMemo(
    () =>
      moves.filter((m) =>
        placed.some((p) => p.candidate.id === m.entry.candidate.id && p.zone === m.from),
      ),
    [moves, placed],
  );
  const fromOf = (c: Candidate) => {
    const m = moving.find((x) => x.entry.candidate.id === c.id);
    return m && `From ${m.from}`;
  };
  // Who the split suggests a zone for: crew without one, and the people Rebalance moves.
  const waiting = useMemo(
    () => [
      ...unzoned,
      ...moving.map((m): JoinedEntry => ({
        candidate: m.entry.candidate,
        role: m.entry.role as Role,
        date: m.entry.date,
        shift: m.entry.shift,
      })),
    ],
    [unzoned, moving],
  );
  const withMoves = (p: Plan): Plan =>
    new Map([...p, ...moves.map((m) => [m.entry.candidate.id, m.toGroupId] as const)]);
  // A place someone leaves stays open until the admin reshuffles.
  const [plan, setPlan] = useState(() => withMoves(suggestForJoined(groups, unzoned)));
  const rounds = useRef(0);
  useImperativeHandle(handle, () => ({
    // Only who still waits for a zone takes part, so accepted people never move.
    reshuffle: () => {
      // People only trade places with others of the same role and shift.
      const roleOf = (id: string) => {
        const j = waiting.find((x) => x.candidate.id === id);
        return j && `${j.role}·${shiftOfEntry(j) ?? ""}`;
      };
      rounds.current += 1;
      const next = withMoves(
        shuffleZones(suggestForJoined(groups, unzoned), roleOf, rounds.current),
      );
      const waitingPlan = new Map([...plan].filter(([id]) => roleOf(id)));
      toastReshuffled(next.size, samePlan(waitingPlan, next));
      batches.current.clear();
      setPlan(next);
    },
  }));
  const tagging = useTagPopup();
  const [q, setQ] = useState(initialQuery);
  const needle = q.trim().toLowerCase().replace(/^#/, "");
  const found = (c: Candidate) =>
    !needle ||
    c.name.toLowerCase().includes(needle) ||
    c.staffId.toLowerCase().replace(/^#/, "").includes(needle);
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
  // At most 50 suggestions per zone role at a time, kept until that batch is decided.
  const batches = useRef(new Map<string, BatchState>());
  const [, setBatchRun] = useState(0);
  /**
   * Who is suggested for one zone role. A role in two shifts takes the people who joined for its
   * shift; anyone whose shift isn't known is shared out, the first shift taking what it has room for.
   */
  const suggestedAll = (g: ZoneGroup, r: RoleGroup) => {
    const slots = g.roles.filter((x) => x.role === r.role);
    const shiftOfC = (c: Candidate) => {
      const e = waiting.find((j) => j.candidate.id === c.id);
      return e && shiftOfEntry(e);
    };
    const all = (byZone.get(g.id) ?? []).filter((s) => s.role === r.role);
    if (slots.length < 2) return all;
    const mine = all.filter((s) => shiftOfC(s.c) === slotShift(r, g));
    const list = all.filter((s) => !slots.some((x) => slotShift(x, g) === shiftOfC(s.c)));
    if (list.length === 0) return mine;
    const at = slots.indexOf(r);
    const from = slots.slice(0, at).reduce((n, x) => n + openSlots(x), 0);
    const room = Math.max(openSlots(r) - mine.length, 0);
    return [
      ...mine,
      ...(at === slots.length - 1 ? list.slice(from) : list.slice(from, from + room)),
    ];
  };
  const batchOf = (g: ZoneGroup, r: RoleGroup) => {
    const key = `${g.id}:${r.id}`;
    const every = suggestedAll(g, r);
    let x = batches.current.get(key);
    if (!x) {
      x = startBatch(every.map((s) => s.c.id));
      batches.current.set(key, x);
    }
    const st = x;
    return { ...batchView(every, (s) => s.c.id, st), from: (id: string) => st.of.get(id) ?? 1 };
  };
  /** Crew waiting for a zone that the AI hasn't put anywhere yet, for this role and shift. */
  const poolOf = (g: ZoneGroup, r: RoleGroup) =>
    waiting
      .filter(
        (j) =>
          j.role === r.role &&
          !plan.has(j.candidate.id) &&
          fitsShift(shiftOfEntry(j), slotShift(r, g)),
      )
      .sort((a, b) => (b.candidate.score ?? 0) - (a.candidate.score ?? 0))
      .map((j) => j.candidate.id);
  /**
   * "Suggest next N": tops up the plan from the role's real open places (crew moved away or
   * removed free theirs), then adds them to the same table. Reshuffle swaps who is waiting.
   */
  const changeBatch = (g: ZoneGroup, r: RoleGroup, how: typeof addBatch, n = 0) => {
    const key = `${g.id}:${r.id}`;
    const every = suggestedAll(g, r).map((s) => s.c.id);
    const st = batches.current.get(key) ?? startBatch(every);
    const later = every.filter((id) => !st.of.has(id)).length;
    const add = how === addBatch && n > later ? poolOf(g, r).slice(0, n - later) : [];
    if (add.length > 0) setPlan((p) => topUp(p, add, g.id, add.length));
    const ids = [...every, ...add];
    batches.current.set(key, how === addBatch ? addBatch(ids, st, n) : how(ids, st));
    setBatchRun((x) => x + 1);
  };
  const all = groups.flatMap((g) =>
    g.roles.flatMap((r) => batchOf(g, r).rows.map((x) => ({ ...x, shift: slotShift(r, g) }))),
  );
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<Set<string>>(() => {
    const first = groups.find((g) => byZone.has(g.id));
    return new Set(first ? [first.id] : []);
  });
  // Only one role open at a time: the first one with suggestions starts open.
  const [openRole, setOpenRole] = useState<string | null>(() => {
    for (const g of groups) {
      const r = g.roles.find((x) => (byZone.get(g.id) ?? []).some((s) => s.role === x.role));
      if (r) return `${g.id}:${r.id}`;
    }
    return null;
  });
  const picked = all.filter((s) => selected.has(s.c.id));
  // Crew already in a zone can be selected too: to move, unassign or remove them.
  const everyone = [...waiting, ...placed.filter((m) => !fromOf(m.candidate))];
  const roleOf = (id: string) => everyone.find((e) => e.candidate.id === id)?.role as Role;
  const pickedPeople = everyone.filter((e) => selected.has(e.candidate.id));
  const pickedIds = pickedPeople.map((e) => e.candidate.id);
  const pickedPlaced = placed.some((m) => selected.has(m.candidate.id));
  const [leaving, setLeaving] = useState<string[]>([]);
  const [assigning, setAssigning] = useState<string[]>([]);
  const left = preview.left.map((j) => j.candidate).filter(found);
  const leftIds = left.map((c) => c.id);
  const entryOf = (c: Candidate) =>
    joined.find((j) => j.candidate.id === c.id) ?? placed.find((m) => m.candidate.id === c.id);
  const shiftOf = (c: Candidate) => entryOf(c)?.shift;
  const joinedOf = (c: Candidate) => entryOf(c)?.date;
  const unassigned = ROLES.map((role) => ({
    role,
    candidates: preview.left
      .filter((j) => j.role === role && found(j.candidate))
      .map((j) => j.candidate),
  })).filter((g) => g.candidates.length > 0);
  const [openCell, setOpenCell] = useState<string | null>(null);
  const suggestedIn = (g: ZoneGroup, r: RoleGroup) => batchOf(g, r).rows;
  const spareIn = (role: Role) => preview.left.filter((j) => j.role === role).length;
  const gapIn = (g: ZoneGroup, r: ZoneGroup["roles"][number]) =>
    Math.max(openSlots(r) - suggestedIn(g, r).length, 0);
  const isShort = (g: ZoneGroup, r: ZoneGroup["roles"][number]) =>
    gapIn(g, r) > 0 && spareIn(r.role) === 0;
  const edit = (c: Candidate, role: Role, groupId: string) =>
    onEdit({ c, role, groupId, shift: shiftOf(c) });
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
      description: `${roleShift(role, slotOf(g, role, shiftOf(out))?.shift ?? g.shift)} · ${g.zone}. Not sent until you assign.`,
      duration: 6000,
      action: { label: "Undo", onClick: () => setPlan(before) },
    });
  };
  /** panel: opened from the board, which draws the box around it and has room for more actions. */
  const renderRole = (g: ZoneGroup, r: ZoneGroup["roles"][number], panel = false) => {
    const batch = batchOf(g, r);
    const people = batch.rows.map((s) => s.c).filter(found);
    if (needle && people.length === 0 && !panel) return null;
    const key = `${g.id}:${r.id}`;
    const isOpen = panel || openRole === key || !!needle;
    const need = openSlots(r);
    const nobody = panel && need > 0 && people.length === 0;
    const actions = (c: Candidate) => {
      const others = standIns(c, r.role);
      return (
        <RowMenu name={c.name}>
          <MenuItem onSelect={() => onConfirm([{ c, role: r.role, groupId: g.id }])}>
            Assign
          </MenuItem>
          <MenuItem onSelect={() => edit(c, r.role, g.id)}>Edit suggestion</MenuItem>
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
                      <PersonScore c={o.c} />
                    </MenuItem>
                  ))}
                </DropdownMenuSubContent>
              </DropdownMenuPortal>
            </DropdownMenuSub>
          ) : (
            <MenuItem off={`No other ${r.role} without a zone`}>Replace</MenuItem>
          )}
          <MenuItem onSelect={() => keepWithoutZone([c.id])}>Keep without zone</MenuItem>
          <MenuItem danger onSelect={() => setLeaving([c.id])}>
            Remove
          </MenuItem>
          {tagging.items([c.id])}
        </RowMenu>
      );
    };
    return (
      <section
        key={r.id}
        className={cn(!panel && "overflow-hidden rounded-lg border border-border bg-background")}
      >
        <RoleHeader
          role={r.role}
          shift={slotShift(r, g)}
          count={{ filled: r.filled, quota: r.quota }}
          suggested={people.length}
          batch={
            batchesOf(batch.n, openSlots(r), batch.rows.length) > 1
              ? { n: batch.n, of: batchesOf(batch.n, openSlots(r), batch.rows.length) }
              : undefined
          }
          bare={!panel && !isOpen}
          {...(panel
            ? {}
            : { open: isOpen, onToggle: () => setOpenRole((o) => (o === key ? null : key)) })}
          select={
            <SelectRows
              label={`Select all suggested ${roleShift(r.role, slotShift(r, g))} for ${g.zone}`}
              people={people}
              selected={selected}
              onSelected={setSelected}
            />
          }
          panel={panel ? { zone: g.zone, onClose: () => setOpenCell(null) } : undefined}
        />
        {isOpen && nobody && (
          <p className="px-4 py-4 text-sm text-neutral-muted">
            {needle
              ? "No one here matches your search."
              : `No ${r.role} crew without a zone. Accept more from Pending.`}
          </p>
        )}
        {isOpen && (
          <BatchTable
            role={r.role}
            people={people}
            selected={selected}
            onSelected={setSelected}
            actions={actions}
            shiftOf={() => slotShift(r, g)}
            joinedOf={joinedOf}
            zone={g}
            note={fromOf}
          />
        )}
        {isOpen && !needle && (
          <NextBatch
            open={openSlots(r)}
            waiting={batch.rows.length}
            available={batch.after + poolOf(g, r).length}
            onNext={(n) => changeBatch(g, r, addBatch, n)}
          />
        )}
      </section>
    );
  };
  const boardCells: BoardCell[] = groups.flatMap((g) =>
    g.roles.map((r) => {
      const here = suggestedIn(g, r);
      return {
        key: `${g.id}:${r.id}`,
        shift: slotShift(r, g),
        group: g,
        role: r.role,
        quota: r.quota,
        filled: r.filled,
        suggested: here.length,
        status: openSlots(r) === 0 ? "full" : isShort(g, r) ? "short" : "partial",
        dim: !!needle && !here.some((s) => found(s.c)),
      };
    }),
  );
  const board = view === "board" && waiting.length > 0;

  // While searching, "Assign all" only takes the people on screen.
  const shownAll = all.filter((s) => found(s.c));
  const inView = [...shownAll.map((s) => s.c), ...left];
  const nobodyFound = !!needle && waiting.length > 0 && inView.length === 0;
  const nobody = waiting.length === 0 ? "No crew waiting for a zone" : "No one matches your search";
  // Assign all: who it takes is picked in its pop-up.
  const itemsIn = new Map<string, Suggestion[]>();
  const scope = (key: string, label: string, short: string, items: Suggestion[]): Scope => {
    itemsIn.set(key, items);
    return { key, label, short, n: items.length };
  };
  const assignScopes: Scope[] = [
    scope(ALL, "All suggested", "All suggested", shownAll),
    ...groups.map((g) =>
      scope(
        g.id,
        `${g.zone} · ${g.area}`,
        g.zone,
        shownAll.filter((s) => s.groupId === g.id),
      ),
    ),
  ];
  const assignAll = (keys: string[]) =>
    onConfirm(
      keys.flatMap((k) => itemsIn.get(k) ?? []),
      { picked: keys, list: assignScopes, onPick: assignAll },
    );
  return (
    <div className="flex flex-col gap-4">
      <AiToolbar
        view={{
          value: view,
          onChange: onView,
          off: waiting.length === 0 ? nobody : undefined,
        }}
        empty={waiting.length === 0}
        query={q}
        onQuery={setQ}
      >
        <ScopeButton
          label="Assign all"
          none={inView.length === 0 ? nobody : "No suggested crew left"}
          scopes={assignScopes}
          onOpen={assignAll}
        />
      </AiToolbar>

      <BulkToolbar
        kind="joined"
        ids={pickedIds}
        groups={groups}
        roles={pickedPeople.map((e) => e.role as Role)}
        suggested={{
          n: picked.length,
          onAssign: () => {
            onPlace(picked.map((s) => ({ id: s.c.id, groupId: s.groupId })));
            setSelected(new Set());
          },
        }}
        onUnassign={
          pickedPlaced
            ? () => {
                unassignZone(pickedIds);
                setSelected(new Set());
              }
            : undefined
        }
        onAssign={(gid) => {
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

      {notice}
      {waiting.length === 0 &&
        (joined.length > 0 ? (
          <EmptyState
            icon={MapPin}
            title="No one is waiting for a zone"
            body={`${crew(joined.length)} kept without a zone. You can assign them in Joined anytime.`}
          />
        ) : placed.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No crew yet"
            body="Applicants you accept will appear here."
          />
        ) : (
          <EmptyState
            icon={CircleCheck}
            tone="success"
            title="Everyone has a zone"
            body="Applicants you accept without a zone will appear here."
          />
        ))}
      {nobodyFound && <NoMatches query={q} onClear={() => setQ("")} />}

      {board && !nobodyFound && (
        <ZoneBoard
          groups={groups}
          cells={boardCells}
          open={openCell}
          onOpen={setOpenCell}
          panel={(cell) =>
            renderRole(
              cell.group,
              cell.group.roles.find((r) => `${cell.group.id}:${r.id}` === cell.key)!,
              true,
            )
          }
        />
      )}
      {(board || waiting.length === 0 ? [] : groups).map((g) => {
        const items = byZone.get(g.id) ?? [];
        if (needle && !items.some((s) => found(s.c))) return null;
        const isOpen = open.has(g.id) || !!needle;
        const quota = zoneQuota(g);
        const filled = zoneFilled(g);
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
            />
            {isOpen && (
              <div className="flex flex-col gap-3 p-3">{g.roles.map((r) => renderRole(g, r))}</div>
            )}
          </section>
        );
      })}

      <UnassignedBar
        byRole={unassigned}
        subtitle={
          preview.left.length > 0 ? "Crew without a suggested zone." : "No one is unassigned."
        }
        shiftOf={shiftOf}
        joinedOf={joinedOf}
        defaultOpen
        forceOpen={!!needle}
        selected={selected}
        onSelected={setSelected}
        actions={
          <>
            <ActionButton
              variant="danger-outline"
              off={leftIds.length > 0 ? undefined : "No one is unassigned"}
              onClick={() => setLeaving(leftIds)}
            >
              Remove all
            </ActionButton>
            <ActionButton
              variant="neutral"
              off={leftIds.length > 0 ? undefined : "No one is unassigned"}
              onClick={() => keepWithoutZone(leftIds)}
            >
              Keep all without zone
            </ActionButton>
            <ActionButton
              variant="brand-outline"
              off={leftIds.length > 0 ? undefined : "No one is unassigned"}
              onClick={() => setAssigning(leftIds)}
            >
              Assign all
            </ActionButton>
          </>
        }
        rowActions={(c) => (
          <RowMenu name={c.name}>
            <MenuItem onSelect={() => setAssigning([c.id])}>Assign</MenuItem>
            <MenuItem onSelect={() => keepWithoutZone([c.id])}>Keep without zone</MenuItem>
            <MenuItem danger onSelect={() => setLeaving([c.id])}>
              Remove
            </MenuItem>
            {tagging.items([c.id])}
          </RowMenu>
        )}
      />

      {tagging.popup}
      <AssignDialog
        open={assigning.length > 0}
        roles={assigning.map(roleOf)}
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
    </div>
  );
}
