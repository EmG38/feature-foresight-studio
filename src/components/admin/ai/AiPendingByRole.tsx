import { useImperativeHandle, useMemo, useRef, useState, type ReactNode, type Ref } from "react";
import { CircleCheck, Inbox, MapPinOff, UserSearch, UserX } from "lucide-react";
import { useCrewMatch } from "@/lib/crew-match/context";
import { EmptyState, NoMatches } from "@/components/admin/EmptyState";
import { Chip } from "@/components/admin/Chip";
import { cn } from "@/lib/utils";
import {
  isZoneFull,
  fitsShift,
  byScore as rankByScore,
  pendingByRoleShift,
  pendingByZone,
  pendingOpen,
  roleShift,
  samePlan,
  shuffleZones,
  suggestForRoleShifts,
  suggestForZones,
  type Candidate,
  type Role,
} from "@/lib/crew-match/data";
import { ApproveDialog, type ApproveTarget } from "./ApproveDialog";
import { BatchTable } from "./BatchTable";
import { BatchTag, NextBatch } from "./NextBatch";
import {
  addBatch,
  batchView,
  startBatch,
  swapBatch,
  batchesOf,
  topUp,
  type BatchState,
} from "@/lib/crew-match/batch";
import { toastReshuffled, type Reshuffler } from "./reshuffle";
import { AiToolbar } from "./AiToolbar";
import { BulkToolbar, SelectRows } from "./BulkToolbar";
import { RejectDialog, type ByScore } from "./RejectDialog";
import { RejectByScoreButton } from "./RejectByScoreButton";
import { RoleHeader } from "./RoleHeader";
import { RoleName } from "./RoleName";
import { MenuItem, RowMenu } from "./RowMenu";
import { ScopeButton } from "./ScopeButton";
import { ALL, type Scope } from "./scopes";
import { useTagPopup } from "./useTagPopup";
import { UnassignedBar } from "./UnassignedBar";
import type { AiView } from "./useAiView";
import { ZoneBoard, type BoardCell } from "./ZoneBoard";
import { ZoneHeader } from "./ZoneHeader";

interface Props {
  /** "role": one section per role. "zones": one section per zone, its roles inside. */
  mode: "role" | "zones";
  /** Zones mode only: the same suggestions as a list of zones, or on a board. */
  view: AiView;
  onView: (v: AiView) => void;
  initialQuery?: string;
  /** A hint for the whole view, under the toolbar. */
  notice?: ReactNode;
  /** Lets the AI bar's Reshuffle button reach these suggestions. */
  handle: Ref<Reshuffler>;
}

interface Block {
  key: string;
  role: Role;
  /** The zone role's shift (by zone). */
  shift?: string;
  quota: number;
  filled: number;
  candidates: Candidate[];
  /** Zone group id when this block belongs to a zone (zones mode). */
  groupId?: string;
  /** Left over: no place for them in this view. */
  spare?: boolean;
  /** What the plan calls this place: the zone role id, or "Usher·Morning" by role. */
  planKey?: string;
}

/** The people left over: without zones, what they miss is an open role, not a zone. */
const LEFTOVERS = {
  zones: {
    name: "Unassigned",
    icon: MapPinOff,
    subtitle: "Applicants without a suggested place.",
    empty: "Everyone has a suggested place.",
    none: "No one is unassigned",
  },
  role: {
    name: "No matching role",
    icon: UserX,
    subtitle: "Applicants who don't fit any open role.",
    empty: "Everyone fits an open role.",
    none: "Everyone fits an open role",
  },
};

/**
 * AI mode on Pending, drawn in the manual table layout: one section per role, and by zone the same
 * sections grouped under each zone. Every section gets exactly the people it still needs; the rest
 * are in the bar at the end (Unassigned, or No matching role). A place someone leaves stays open until the admin reshuffles.
 * Every accept, for one person or many, opens the same pop-up.
 */
export function AiPendingByRole({ mode, view, onView, initialQuery = "", notice, handle }: Props) {
  const { pending, groups, joined, placed, rejected, removed, approve, rejectMany } =
    useCrewMatch();
  const rest = LEFTOVERS[mode];
  const tagging = useTagPopup();
  const [q, setQ] = useState(initialQuery);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [openCell, setOpenCell] = useState<string | null>(null);
  const [approving, setApproving] = useState<{
    targets: (ApproveTarget & { groupId?: string | undefined; suggested?: boolean })[];
    /** row: one person. all: the "Accept all" button. bulk: the selection bar. */
    from: "row" | "all" | "bulk";
    /** Accept all: who is picked in the pop-up. */
    picked?: string[];
  }>({ targets: [], from: "row" });
  const [rejecting, setRejecting] = useState<string[]>([]);
  // Reject by score: everyone in this AI view under the score picked in the pop-up.
  const [byScore, setByScore] = useState<ByScore | null>(null);

  const suggest = () =>
    mode === "zones"
      ? suggestForZones(groups, pending)
      : suggestForRoleShifts(pending, groups, joined);
  const [plan, setPlan] = useState(suggest);
  const rounds = useRef(0);
  // The AI suggests at most 50 people per role at a time. Each role's batch is fixed once shown;
  // "Suggest next 50" takes the next ones once this batch is decided.
  const batches = useRef(new Map<string, BatchState>());
  const [, setBatchRun] = useState(0);
  useImperativeHandle(handle, () => ({
    // Only who is still in Pending takes part, so accepted and rejected people never move.
    reshuffle: () => {
      // People only trade places with others of the same role and shift.
      const roleOf = (id: string) => {
        for (const pg of pending) {
          const c = pg.candidates.find((x) => x.id === id);
          if (c) return `${pg.role}·${c.shift ?? ""}`;
        }
        return undefined;
      };
      rounds.current += 1;
      const next = mode === "zones" ? shuffleZones(suggest(), roleOf, rounds.current) : suggest();
      const waitingPlan = new Map([...plan].filter(([id]) => roleOf(id)));
      toastReshuffled(next.size, samePlan(waitingPlan, next));
      batches.current.clear();
      setPlan(next);
    },
  }));
  const { zones, roles, unassigned } = useMemo(
    () =>
      mode === "zones"
        ? { ...pendingByZone(groups, pending, plan), roles: [] }
        : { ...pendingByRoleShift(pending, groups, joined, plan), zones: [] },
    [mode, groups, pending, joined, plan],
  );
  const spareIn = (role: Role) => unassigned.find((u) => u.role === role)?.candidates.length ?? 0;
  const noPlace: Block[] = unassigned.map((u) => ({
    key: `none:${u.role}`,
    quota: 0,
    filled: 0,
    spare: true,
    ...u,
  }));
  const roleBlocks: Block[] = useMemo(
    () =>
      [...roles]
        .sort((a, b) => {
          // Supervisor always first: one per zone.
          if ((a.role === "Supervisor") !== (b.role === "Supervisor"))
            return a.role === "Supervisor" ? -1 : 1;
          const ar = a.candidates.length > 0,
            br = b.candidates.length > 0;
          if (ar !== br) return ar ? -1 : 1;
          return b.quota - b.filled - (a.quota - a.filled);
        })
        .map((x) => ({ ...x, planKey: x.key })),
    [roles],
  );
  const zoneBlocks = (z: (typeof zones)[number]): Block[] =>
    z.roles.map((r) => ({
      key: `${z.group.id}:${r.id}`,
      groupId: z.group.id,
      planKey: r.id,
      ...r,
    }));

  /** The batch on screen for a role: its first 50 suggestions, kept until it is decided. */
  const batchOf = (b: Block) => {
    if (b.spare) return { rows: b.candidates, n: 1, of: 1, after: 0, more: false, from: () => 1 };
    const ids = b.candidates.map((c) => c.id);
    let x = batches.current.get(b.key);
    if (!x) {
      x = startBatch(ids);
      batches.current.set(b.key, x);
    }
    const st = x;
    return {
      ...batchView(b.candidates, (c) => c.id, st),
      from: (id: string) => st.of.get(id) ?? 1,
    };
  };
  /** Applicants for this place the AI hasn't suggested anywhere yet, best first. */
  const poolOf = (b: Block) =>
    [...(pending.find((p) => p.role === b.role)?.candidates ?? [])]
      .filter((c) => !plan.has(c.id) && (!b.shift || fitsShift(c.shift, b.shift)))
      .sort(rankByScore);
  /**
   * "Suggest next N": tops up the plan from the role's real open places (rejected people free
   * theirs), then adds them to the same table. Reshuffle swaps who is waiting.
   */
  const changeBatch = (b: Block, how: typeof addBatch, n = 0) => {
    const st = batches.current.get(b.key) ?? startBatch(b.candidates.map((c) => c.id));
    const shown = b.candidates.filter((c) => st.of.has(c.id)).length;
    const later = b.candidates.length - shown;
    const add =
      how === addBatch && b.planKey && n > later
        ? poolOf(b)
            .slice(0, n - later)
            .map((c) => c.id)
        : [];
    if (add.length > 0) setPlan((p) => topUp(p, add, b.planKey!, add.length));
    const ids = [...b.candidates.map((c) => c.id), ...add];
    batches.current.set(b.key, how === addBatch ? addBatch(ids, st, n) : how(ids, st));
    setBatchRun((x) => x + 1);
  };

  // Only one role is open at a time; zones can stay open around it.
  const firstRole =
    mode === "zones"
      ? zones.flatMap(zoneBlocks).find((b) => b.candidates.length > 0)
      : roleBlocks.find((b) => b.candidates.length > 0);
  const [openRole, setOpenRole] = useState<string | null>(firstRole?.key ?? null);
  const [open, setOpen] = useState<Set<string>>(
    () => new Set(mode === "zones" && firstRole?.groupId ? [firstRole.groupId] : []),
  );
  const flip = (k: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });
  const flipRole = (k: string) => setOpenRole((o) => (o === k ? null : k));

  const needle = q.trim().toLowerCase().replace(/^#/, "");
  const found = (c: Candidate) =>
    !needle ||
    c.name.toLowerCase().includes(needle) ||
    c.staffId.toLowerCase().replace(/^#/, "").includes(needle);

  const blocks = [...(mode === "zones" ? zones.flatMap(zoneBlocks) : roleBlocks), ...noPlace];
  // Where each person sits in this view (role, and zone in zones mode).
  const where = new Map<
    string,
    {
      c: Candidate;
      role: Role;
      groupId?: string | undefined;
      shift?: string | undefined;
      noZone?: boolean | undefined;
      noRole?: boolean | undefined;
      suggested: boolean;
    }
  >();
  for (const b of blocks) {
    for (const c of batchOf(b).rows)
      where.set(c.id, {
        c,
        role: b.role,
        groupId: b.groupId,
        shift: b.shift,
        noZone: mode === "zones" && !!b.spare,
        noRole: mode === "role" && !!b.spare,
        suggested: !b.spare,
      });
  }
  const placesFor = blocks.filter((b) => !b.spare);
  const ids = [...selected].filter((id) => where.has(id));

  const askApprove = (who: string[], from: "row" | "all" | "bulk", picked?: string[]) =>
    setApproving({
      from,
      ...(picked ? { picked } : {}),
      targets: who.map((id) => {
        const w = where.get(id)!;
        return { ...w, zone: groups.find((g) => g.id === w.groupId)?.zone };
      }),
    });

  // While searching, "accept all" only takes the people on screen.
  const idsIn = (list: Block[]) => visible(list).map((c) => c.id);
  const visible = (list: Block[]) => list.flatMap((b) => batchOf(b).rows.filter(found));
  const rowMenu = (c: Candidate) => (
    <RowMenu name={c.name}>
      <MenuItem onSelect={() => askApprove([c.id], "row")}>Accept</MenuItem>
      <MenuItem danger onSelect={() => setRejecting([c.id])}>
        Reject
      </MenuItem>
      {tagging.items([c.id])}
    </RowMenu>
  );
  const waiting = pending.reduce((n, pg) => n + pg.candidates.length, 0);
  const zonesFull = groups.every(isZoneFull);
  const staffed = mode === "zones" ? zonesFull : pending.every((pg) => pendingOpen(pg) === 0);
  const applied = (role: Role) =>
    pending.some((pg) => pg.role === role && pg.candidates.length > 0) ||
    [...joined, ...placed, ...rejected, ...removed].some((x) => x.role === role);

  const isShort = (b: Block) =>
    !b.spare && b.quota - b.filled > b.candidates.length && spareIn(b.role) === 0;
  /** panel: opened from the board, which draws the box around it. */
  const renderBlock = (b: Block, nested: boolean, panel = false) => {
    const batch = batchOf(b);
    const rows = batch.rows.filter(found);
    const narrowed = !!needle;
    const nobody = narrowed && rows.length === 0;
    if (nobody && !panel) return null;
    const isOpen = panel || openRole === b.key || !!needle;
    const need = Math.max(b.quota - b.filled, 0);
    // Zones view: people did apply for this role, but they're listed under other zones.
    const elsewhere = nested && pending.some((p) => p.role === b.role && p.candidates.length > 0);
    const left = spareIn(b.role);
    return (
      <section
        key={b.key}
        className={cn(
          !panel && "overflow-hidden border border-border bg-background",
          !panel && (nested ? "rounded-lg" : "rounded-card"),
        )}
      >
        <RoleHeader
          role={b.role}
          shift={b.shift ?? groups.find((g) => g.id === b.groupId)?.shift}
          count={{ filled: b.filled, quota: b.quota }}
          suggested={b.spare ? undefined : batch.rows.length}
          batch={
            !b.spare && batchesOf(batch.n, b.quota - b.filled, batch.rows.length) > 1
              ? { n: batch.n, of: batchesOf(batch.n, b.quota - b.filled, batch.rows.length) }
              : undefined
          }
          bare={!panel && !isOpen}
          panel={
            panel
              ? {
                  zone: groups.find((g) => g.id === b.groupId)!.zone,
                  onClose: () => setOpenCell(null),
                }
              : undefined
          }
          select={
            <SelectRows
              label={`Select all ${roleShift(b.role, b.shift)}`}
              people={rows}
              selected={selected}
              onSelected={setSelected}
            />
          }
          {...(panel ? {} : { open: isOpen, onToggle: () => flipRole(b.key) })}
        />
        {nobody && (
          <p className="px-4 py-4 text-sm text-neutral-muted">No one here matches your search.</p>
        )}
        {isOpen && rows.length === 0 && !narrowed && !batch.more && (
          <EmptyState
            nested
            icon={UserSearch}
            title={
              need === 0
                ? "All places filled"
                : left > 0
                  ? "No suggestions for this role"
                  : elsewhere
                    ? `No ${b.role} applicants left for this zone`
                    : applied(b.role)
                      ? "No applicants waiting"
                      : "No one applied for this role"
            }
            {...(need > 0 && {
              body:
                left > 0
                  ? `Others for this role are in ${rest.name}.`
                  : elsewhere
                    ? "They're all suggested for other zones."
                    : "New applicants will appear here.",
            })}
          />
        )}
        {isOpen && (
          <BatchTable
            role={b.role}
            people={rows}
            selected={selected}
            onSelected={setSelected}
            actions={rowMenu}
            zone={groups.find((g) => g.id === b.groupId)}
            {...(b.shift ? { shiftOf: () => b.shift } : {})}
            {...(batch.n > 1
              ? {
                  badge: (c: Candidate) =>
                    batch.from(c.id) < batch.n ? <BatchTag n={batch.from(c.id)} /> : null,
                }
              : {})}
          />
        )}
        {isOpen && !b.spare && !narrowed && (
          <NextBatch
            open={need}
            waiting={batch.rows.length}
            available={batch.after + poolOf(b).length}
            onNext={(n) => changeBatch(b, addBatch, n)}
            onSwap={() => changeBatch(b, swapBatch)}
          />
        )}
      </section>
    );
  };

  const renderZone = (z: (typeof zones)[number]) => {
    const list = zoneBlocks(z);
    const anyone = list.some((b) => b.candidates.length > 0);
    const shown = list.map((b) => renderBlock(b, true)).filter(Boolean);
    if (needle && shown.length === 0) return null;
    const isOpen = open.has(z.group.id) || !!needle;
    const quota = list.reduce((n, b) => n + b.quota, 0);
    const filled = list.reduce((n, b) => n + Math.min(b.filled, b.quota), 0);
    const refill = list.some((b) => b.filled < b.quota && spareIn(b.role) > 0);
    return (
      <section
        key={z.group.id}
        className="overflow-hidden rounded-card border border-[#E9E3FF] bg-background"
      >
        <ZoneHeader
          zone={z.group}
          open={isOpen}
          onToggle={() => flip(z.group.id)}
          count={`${filled}/${quota} filled`}
        />
        {isOpen &&
          (anyone ? (
            <div className="flex flex-col gap-3 p-3">{shown}</div>
          ) : isZoneFull(z.group) ? (
            <EmptyState nested icon={CircleCheck} tone="success" title="All places filled" />
          ) : (
            <EmptyState
              nested
              icon={UserSearch}
              title={refill ? "No suggestions for this zone" : "No applicants for this zone"}
              body={
                refill
                  ? `Others for this role are in ${rest.name}.`
                  : "New applicants will appear here."
              }
              action={
                <ul className="flex flex-wrap justify-center gap-1.5">
                  {list
                    .filter((b) => b.quota > b.filled)
                    .map((b) => (
                      <li key={b.key}>
                        <Chip>
                          <RoleName role={b.role} />
                          {b.shift && ` · ${b.shift}`} · {b.filled}/{b.quota}
                        </Chip>
                      </li>
                    ))}
                </ul>
              }
            />
          ))}
      </section>
    );
  };

  const boardCells: BoardCell[] = zones.flatMap((z) =>
    zoneBlocks(z).map((b) => {
      const shown = b.candidates.filter(found).length > 0;
      return {
        key: b.key,
        group: z.group,
        role: b.role,
        shift: b.shift ?? z.group.shift,
        quota: b.quota,
        filled: b.filled,
        suggested: batchOf(b).rows.length,
        status: b.filled >= b.quota ? "full" : isShort(b) ? "short" : "partial",
        dim: !!needle && !shown,
      };
    }),
  );
  const blockOf = new Map(zones.flatMap(zoneBlocks).map((b) => [b.key, b]));

  let content: ReactNode;
  if (waiting === 0)
    content = (
      <EmptyState
        icon={Inbox}
        title="No pending applicants"
        body="New applicants will appear here."
      />
    );
  else if (needle && ![...where.values()].some((w) => found(w.c)))
    content = <NoMatches query={q} onClear={() => setQ("")} />;
  else if (staffed)
    content = (
      <EmptyState
        icon={CircleCheck}
        tone="success"
        title="All places filled"
        body="Everyone still waiting is listed below."
      />
    );
  else if (mode === "zones" && view === "board")
    content = (
      <ZoneBoard
        groups={groups}
        cells={boardCells}
        open={openCell}
        onOpen={setOpenCell}
        panel={(cell) => renderBlock(blockOf.get(cell.key)!, true, true)}
      />
    );
  else {
    const list =
      mode === "role" ? roleBlocks.map((b) => renderBlock(b, false)) : zones.map(renderZone);
    content = list;
  }

  const leftovers = noPlace
    .map((b) => ({ role: b.role, candidates: b.candidates.filter(found) }))
    .filter((b) => b.candidates.length > 0);
  const leftoverIds = leftovers.flatMap((b) => b.candidates.map((c) => c.id));
  // Accept all: who it takes is picked in its pop-up.
  const whoIn = new Map<string, string[]>();
  const scope = (
    key: string,
    label: string,
    short: string,
    who: string[],
    apart = false,
  ): Scope => {
    whoIn.set(key, who);
    return { key, label, short, n: who.length, ...(apart ? { apart } : {}) };
  };
  const scopes: Scope[] = [
    scope(ALL, "All suggested", "All suggested", idsIn(placesFor)),
    ...(mode === "zones"
      ? [
          ...zones.map((z) =>
            scope(
              z.group.id,
              `${z.group.zone} · ${z.group.area}`,
              z.group.zone,
              idsIn(zoneBlocks(z)),
            ),
          ),
          scope("none", "No zone", "No zone", leftoverIds, true),
        ]
      : [
          ...roleBlocks.map((b) =>
            scope(b.key, roleShift(b.role, b.shift), roleShift(b.role, b.shift), idsIn([b])),
          ),
          scope("none", rest.name, rest.name, leftoverIds, true),
        ]),
  ];
  const acceptAll = (keys: string[]) =>
    askApprove(
      keys.flatMap((k) => whoIn.get(k) ?? []),
      "all",
      keys,
    );
  const nobody = waiting === 0 ? "No pending applicants" : "No one matches your search";
  const inView = [...visible(placesFor), ...leftovers.flatMap((b) => b.candidates)];

  return (
    <div className="flex flex-col gap-4">
      <AiToolbar
        view={{
          value: mode === "zones" ? view : "list",
          onChange: onView,
          off:
            mode === "role"
              ? "The board is only available by zone"
              : waiting === 0
                ? "No pending applicants"
                : staffed
                  ? "All places are filled"
                  : undefined,
        }}
        empty={waiting === 0}
        query={q}
        onQuery={setQ}
      >
        <RejectByScoreButton
          onPick={(start) => setByScore({ people: inView, start })}
          off={inView.length > 0 ? undefined : nobody}
        />
        <ScopeButton
          label="Accept all"
          scopes={scopes}
          onOpen={acceptAll}
          none={inView.length > 0 ? "No suggested applicants left" : nobody}
        />
      </AiToolbar>

      <BulkToolbar
        kind="pending"
        ids={ids}
        onAccept={() => askApprove(ids, "bulk")}
        onReject={(reason) => {
          rejectMany(ids, reason);
          setSelected(new Set());
        }}
      />

      {notice}
      {content}

      {waiting > 0 && (
        <UnassignedBar
          byRole={leftovers}
          name={rest.name}
          icon={rest.icon}
          subtitle={noPlace.length > 0 ? rest.subtitle : rest.empty}
          none={rest.none}
          defaultOpen={staffed}
          forceOpen={!!needle}
          selected={selected}
          onSelected={setSelected}
          rowActions={rowMenu}
          scoreFilter
        />
      )}

      {tagging.popup}
      <RejectDialog
        open={rejecting.length > 0}
        count={rejecting.length}
        onClose={() => setRejecting([])}
        onReject={(reason) => rejectMany(rejecting, reason)}
      />
      <RejectDialog
        open={byScore !== null}
        byScore={byScore}
        onClose={() => setByScore(null)}
        onReject={(reason, ids) => {
          rejectMany(ids, reason);
          setSelected((s) => new Set([...s].filter((id) => !ids.includes(id))));
        }}
      />
      <ApproveDialog
        targets={approving.targets}
        variant={approving.from === "row" ? "approve" : "accept"}
        allowChange={approving.from !== "all"}
        scopes={
          approving.from === "all" && approving.picked
            ? { picked: approving.picked, list: scopes, onPick: acceptAll }
            : undefined
        }
        zones={groups}
        laterLabel={mode === "role" ? "Assign later" : undefined}
        onClose={() => setApproving({ targets: [], from: approving.from })}
        onApprove={(change, zone, kept) => {
          // Roles unchecked in Accept all stay in the list.
          const going = approving.targets.filter((_, i) => kept[i]);
          const zoneOf: Record<string, string | null> = {};
          const shiftOf: Record<string, string> = {};
          for (const t of going) {
            if (t.shift && zone === undefined) shiftOf[t.c.id] = t.shift;
            const to = zone === undefined ? t.groupId : zone;
            if (to) zoneOf[t.c.id] = to;
            // No zone has a place for them: they count as kept without one. Everyone else,
            // also after a role change, waits for a zone.
            else if (t.noZone && !change) zoneOf[t.c.id] = null;
          }
          approve(
            going.map((t) => t.c.id),
            {
              ...(change ?? {}),
              zoneOf,
              shiftOf,
              suggested: going.filter((t) => t.suggested).map((t) => t.c.id),
            },
          );
          setSelected((s) => {
            const n = new Set(s);
            for (const t of going) n.delete(t.c.id);
            return n;
          });
        }}
      />
    </div>
  );
}
