import { useMemo, useState, type ReactNode } from "react";
import { AlertTriangle, CircleCheck, Inbox, Search, UserSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";
import { useCrewMatch } from "@/lib/crew-match/context";
import { EmptyState, NoMatches } from "@/components/admin/EmptyState";
import { cn } from "@/lib/utils";
import {
  cutLine,
  isLowScore,
  isZoneFull,
  pendingByZone,
  pendingOpen,
  pendingReadyIds,
  readyPicks,
  type Candidate,
  type Role,
} from "@/lib/crew-match/data";
import { ApproveDialog, type ApproveTarget } from "./ApproveDialog";
import { ApplicantTable, LowScoreButton } from "./ApplicantTable";
import { BulkToolbar } from "./BulkToolbar";
import { CoverageStrip, type CoverageFilter } from "./CoverageStrip";
import { RejectDialog } from "./RejectDialog";
import { RoleHeader } from "./RoleHeader";
import { UnassignedBar } from "./UnassignedBar";
import type { AiView } from "./useAiView";
import { useMovedUp } from "./useMovedUp";
import { ZoneBoard, type BoardCell } from "./ZoneBoard";
import { ZoneHeader } from "./ZoneHeader";

interface Props {
  /** "role": one section per role. "zones": one section per zone, its roles inside. */
  mode: "role" | "zones";
  /** Zones mode only: the same suggestions as a list of zones, or on a board. */
  view?: AiView;
  initialQuery?: string;
  /** Leave the AI view (from the "fully staffed" state). */
  onExit: () => void;
}

interface Block {
  key: string;
  role: Role;
  quota: number;
  filled: number;
  /** Suggested: never more than the open places. */
  candidates: Candidate[];
  /** Everyone under the cut line, best score first. */
  backups: Candidate[];
  /** Zone group id when this block belongs to a zone (zones mode). */
  groupId?: string;
  /** Zones mode: these people have no zone place. */
  noZone?: boolean;
}

/**
 * AI mode on Pending, drawn in the manual table layout. By role: the original flow (role sections,
 * Accept All Ready, Accept / Reject). By zone: the same role sections, grouped under each zone,
 * with everyone who has no zone place in the unassigned bar at the end.
 * A row's Accept opens the Approve Request pop-up; bulk accepts open the AI confirmation.
 */
export function AiPendingByRole({ mode, view = "list", initialQuery = "", onExit }: Props) {
  const { pending, groups, joined, placed, rejected, removed, approve, rejectMany } =
    useCrewMatch();
  const [q, setQ] = useState(initialQuery);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [openCell, setOpenCell] = useState<string | null>(null);
  const [filter, setFilter] = useState<CoverageFilter>(null);
  const [approving, setApproving] = useState<{
    targets: (ApproveTarget & { groupId?: string | undefined; suggested?: boolean })[];
    /** row: one person, by hand. ready: Accept All Ready. bulk: the selection bar. */
    from: "row" | "ready" | "bulk";
  }>({ targets: [], from: "row" });
  const [rejecting, setRejecting] = useState<{ ids: string[]; low: boolean }>({
    ids: [],
    low: false,
  });

  const { zones, unassigned } = useMemo(
    () => (mode === "zones" ? pendingByZone(groups, pending) : { zones: [], unassigned: [] }),
    [mode, groups, pending],
  );
  const noPlace: Block[] = unassigned.map((u) => ({
    key: `none:${u.role}`,
    quota: 0,
    filled: 0,
    noZone: true,
    backups: [],
    ...u,
  }));
  const roleBlocks: Block[] = useMemo(
    () =>
      [...pending]
        .sort((a, b) => {
          const ar = pendingReadyIds(a).length > 0,
            br = pendingReadyIds(b).length > 0;
          if (ar !== br) return ar ? -1 : 1;
          return pendingOpen(b) - pendingOpen(a);
        })
        .map((pg) => {
          const { suggested, backups } = cutLine(pg);
          return { key: pg.role, ...pg, candidates: suggested, backups };
        }),
    [pending],
  );
  const zoneBlocks = (z: (typeof zones)[number]): Block[] =>
    z.roles.map((r) => ({
      key: `${z.group.id}:${r.role}`,
      groupId: z.group.id,
      // The people no zone has a place for are the backups of every zone that still needs the role.
      backups:
        r.filled < r.quota && pending.some((pg) => pg.role === r.role && pendingOpen(pg) > 0)
          ? (unassigned.find((u) => u.role === r.role)?.candidates ?? [])
          : [],
      ...r,
    }));

  const [open, setOpen] = useState<Set<string>>(
    () =>
      new Set(
        mode === "zones"
          ? zones[0]
            ? [zones[0].group.id]
            : []
          : roleBlocks[0]
            ? [roleBlocks[0].key]
            : [],
      ),
  );
  const flip = (k: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });

  const needle = q.trim().toLowerCase().replace(/^#/, "");
  const found = (c: Candidate) =>
    !needle ||
    c.name.toLowerCase().includes(needle) ||
    c.staffId.toLowerCase().replace(/^#/, "").includes(needle);
  const match = (c: Candidate) =>
    found(c) &&
    (filter === "ready" ? c.tier === "ready" : filter === "review" ? c.tier !== "ready" : true);

  const blocks = mode === "zones" ? [...zones.flatMap(zoneBlocks), ...noPlace] : roleBlocks;
  // Where each person sits in this view (role, and zone in zones mode).
  const where = new Map<
    string,
    {
      c: Candidate;
      role: Role;
      groupId?: string | undefined;
      noZone?: boolean | undefined;
      suggested: boolean;
    }
  >();
  for (const b of blocks) {
    for (const c of b.candidates)
      where.set(c.id, {
        c,
        role: b.role,
        groupId: b.groupId,
        noZone: b.noZone,
        suggested: !b.noZone,
      });
    if (mode === "role")
      for (const c of b.backups) where.set(c.id, { c, role: b.role, suggested: false });
  }
  const placesFor = blocks.filter((b) => !b.noZone);
  const suggestedNow = placesFor.flatMap((b) => b.candidates);
  const movedUp = useMovedUp(
    suggestedNow.map((c) => c.id),
    (mode === "zones"
      ? noPlace.flatMap((b) => b.candidates)
      : blocks.flatMap((b) => b.backups)
    ).map((c) => c.id),
  );
  const ids = [...selected].filter((id) => where.has(id));

  const askApprove = (who: string[], from: "row" | "ready" | "bulk") =>
    setApproving({
      from,
      targets: who.map((id) => {
        const w = where.get(id)!;
        return { ...w, zone: groups.find((g) => g.id === w.groupId)?.zone };
      }),
    });

  const picks = readyPicks(blocks, pending);
  // While searching, "accept all" only takes the people on screen.
  const readyIn = (list: Block[]) =>
    list.flatMap((b) =>
      picks
        .get(b.key)!
        .filter(match)
        .map((c) => c.id),
    );
  const allReady = readyIn(blocks);
  // Backups in a zone are the unassigned people, who are counted in their own bar.
  const lowIn = (list: Block[]) =>
    list.flatMap((b) =>
      [...b.candidates, ...(mode === "role" ? b.backups : [])]
        .filter((c) => isLowScore(c) && match(c))
        .map((c) => c.id),
    );
  const allLow = lowIn(blocks);
  const rejectLow = (who: string[]) => setRejecting({ ids: who, low: true });
  const acceptRejectRow = (c: Candidate, groupId?: string) => (
    <>
      <Button
        variant="brand-outline"
        size="ds-sm"
        type="button"
        onClick={() =>
          groupId
            ? setApproving({
                from: "row",
                targets: [
                  {
                    c,
                    role: where.get(c.id)!.role,
                    groupId,
                    zone: groups.find((g) => g.id === groupId)?.zone,
                  },
                ],
              })
            : askApprove([c.id], "row")
        }
      >
        Accept
      </Button>
      <Button
        variant="neutral"
        size="ds-sm"
        type="button"
        onClick={() => setRejecting({ ids: [c.id], low: false })}
      >
        Reject
      </Button>
    </>
  );
  // Fewer people than open places because joined people without a zone already cover the rest.
  const reserved = (role: Role) =>
    mode === "zones" &&
    pending.some((pg) => pg.role === role && pg.candidates.length >= pendingOpen(pg));
  const waiting = pending.reduce((n, pg) => n + pg.candidates.length, 0);
  const zonesFull = groups.every(isZoneFull);
  const staffed = mode === "zones" ? zonesFull : pending.every((pg) => pendingOpen(pg) === 0);
  const applied = (role: Role) =>
    pending.some((pg) => pg.role === role && pg.candidates.length > 0) ||
    [...joined, ...placed, ...rejected, ...removed].some((x) => x.role === role);

  const isShort = (b: Block) =>
    b.quota - b.filled > b.candidates.length && !reserved(b.role) && !b.noZone;
  const shortRoles = new Set(placesFor.filter(isShort).map((b) => b.role));

  /** panel: opened from the board, which draws the box around it. */
  const renderBlock = (b: Block, nested: boolean, panel = false) => {
    if (!panel && filter === "short" && !isShort(b)) return null;
    const rows = b.candidates.filter(match);
    // A search in the zones lists backups once, in the unassigned bar.
    const spare =
      filter === "ready" || filter === "review" || (needle && nested)
        ? []
        : b.backups.filter(match);
    const narrowed = !!needle || filter === "ready" || filter === "review";
    const nobody = narrowed && rows.length === 0 && spare.length === 0;
    if (nobody && !panel) return null;
    const isOpen = nested || open.has(b.key) || !!needle || !!filter;
    const ready = readyIn([b]);
    const need = Math.max(b.quota - b.filled, 0);
    // Zones view: people did apply for this role, but they're listed under other zones.
    const elsewhere = nested && pending.some((p) => p.role === b.role && p.candidates.length > 0);
    const gap = need - b.candidates.length;
    const short = !narrowed && rows.length > 0 && gap > 0;
    const held = reserved(b.role);
    const low = lowIn([b]);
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
          quota={b.quota}
          filled={b.filled}
          panel={
            panel
              ? {
                  zone: groups.find((g) => g.id === b.groupId)!.zone,
                  onClose: () => setOpenCell(null),
                }
              : undefined
          }
          {...(nested ? {} : { open: isOpen, onToggle: () => flip(b.key) })}
        >
          <LowScoreButton count={low.length} onClick={() => rejectLow(low)} />
          {ready.length > 0 && (
            <Button
              variant="brand-outline"
              size="ds-sm"
              type="button"
              onClick={() => askApprove(ready, "ready")}
            >
              Accept All Ready ({ready.length})
            </Button>
          )}
        </RoleHeader>
        {nobody && (
          <p className="border-t border-border px-1 pt-4 text-sm text-neutral-muted">
            No one here matches the {needle ? "search" : "filter"}. Clear it to see everyone.
          </p>
        )}
        {isOpen && short && held && (
          <p className="border-b border-border px-5 py-2 text-sm text-neutral-muted">
            {gap} more {gap === 1 ? "place is" : "places are"} kept for joined applicants who have
            no zone yet.
          </p>
        )}
        {isOpen && short && !held && (
          <p className="flex items-center gap-2 border-b border-warning-300 bg-warning-0 px-5 py-2 text-sm">
            <AlertTriangle className="h-4 w-4 shrink-0 text-warning-500" />
            {need} more needed · only {b.candidates.length}{" "}
            {b.candidates.length === 1 ? "applicant" : "applicants"}
          </p>
        )}
        {isOpen && rows.length === 0 && !narrowed && (
          <EmptyState
            nested
            icon={UserSearch}
            title={
              need === 0
                ? "This role is fully staffed"
                : held
                  ? "Places kept for joined applicants"
                  : elsewhere
                    ? `No ${b.role} applicants left for this zone`
                    : applied(b.role)
                      ? "No applicants waiting for this role"
                      : "No applicants applied for this role"
            }
            body={
              need === 0
                ? "It already has everyone it needs."
                : held
                  ? `${need} ${need === 1 ? "place is" : "places are"} for people who joined without a zone. Split them into zones from the Joined tab.`
                  : elsewhere
                    ? `${need} more needed here. Everyone who applied is suggested for other zones.`
                    : `It still needs ${need} ${need === 1 ? "person" : "people"}. New applicants will show here.`
            }
          />
        )}
        {isOpen && (
          <ApplicantTable
            label={`Select all in ${b.role}`}
            role={b.role}
            people={rows}
            selected={selected}
            onSelected={setSelected}
            actions={(c) => acceptRejectRow(c)}
            zone={groups.find((g) => g.id === b.groupId)}
            movedUp={movedUp}
            backups={{
              people: spare,
              actions: (c) => acceptRejectRow(c, b.groupId),
              note:
                nested && zones.length > 1
                  ? `shared by every zone that needs ${b.role}`
                  : undefined,
              forceOpen: !!needle,
              selectable: !nested,
            }}
          />
        )}
      </section>
    );
  };

  const renderZone = (z: (typeof zones)[number]) => {
    const list = zoneBlocks(z);
    const people = list.reduce((n, b) => n + b.candidates.length, 0);
    const shown = list.map((b) => renderBlock(b, true)).filter(Boolean);
    if ((needle || filter) && shown.length === 0) return null;
    const isOpen = open.has(z.group.id) || !!needle || !!filter;
    const quota = list.reduce((n, b) => n + b.quota, 0);
    const filled = list.reduce((n, b) => n + Math.min(b.filled, b.quota), 0);
    const ready = readyIn(list);
    const low = lowIn(list);
    const allHeld = list.every((b) => b.filled >= b.quota || reserved(b.role));
    return (
      <section
        key={z.group.id}
        className="overflow-hidden rounded-card border border-border bg-background"
      >
        <ZoneHeader
          zone={z.group}
          open={isOpen}
          onToggle={() => flip(z.group.id)}
          meta={`${list.length} ${list.length === 1 ? "role" : "roles"} · ${people} suggested`}
          count={`${filled}/${quota} filled`}
          action={
            <>
              <LowScoreButton count={low.length} onClick={() => rejectLow(low)} className="h-9" />
              {ready.length > 0 && (
                <Button
                  variant="brand-outline"
                  size="ds-sm"
                  type="button"
                  onClick={() => askApprove(ready, "ready")}
                  className="h-9"
                >
                  Accept all ready in zone ({ready.length})
                </Button>
              )}
            </>
          }
        />
        {isOpen &&
          (people > 0 ? (
            <div className="flex flex-col gap-3 p-3">{shown}</div>
          ) : isZoneFull(z.group) ? (
            <EmptyState
              nested
              icon={CircleCheck}
              tone="success"
              title="This zone is fully staffed"
              body="Every role here has the people it needs."
            />
          ) : allHeld ? (
            <EmptyState
              nested
              icon={UserSearch}
              title="Places kept for joined applicants"
              body="People who joined without a zone already cover these places. Split them into zones from the Joined tab."
            />
          ) : (
            <EmptyState
              nested
              icon={UserSearch}
              title="No ready applicants for this zone yet"
              body="The AI will suggest people as soon as someone applies for a role this zone needs."
              action={
                <ul className="flex flex-wrap justify-center gap-1.5">
                  {list.map((b) => (
                    <li
                      key={b.key}
                      className="rounded-pill bg-primary-subtle px-2.5 py-1 text-xs font-medium text-primary-hover"
                    >
                      {b.role} · {Math.max(b.quota - b.filled, 0)} more needed · 0 suggested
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
      const shown = b.candidates.filter(match).length > 0;
      return {
        key: b.key,
        group: z.group,
        role: b.role,
        quota: b.quota,
        filled: b.filled,
        suggested: b.candidates.length,
        kept: reserved(b.role) ? Math.max(b.quota - b.filled - b.candidates.length, 0) : 0,
        review: b.candidates.filter((c) => c.tier !== "ready").length,
        status: b.filled >= b.quota ? "full" : isShort(b) ? "short" : "partial",
        dim: (filter === "short" ? !isShort(b) : !!filter && !shown) || (!!needle && !shown),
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
        body="New requests appear here as soon as people apply to this event."
      />
    );
  else if (needle && ![...where.values()].some((w) => found(w.c)))
    content = <NoMatches query={q} onClear={() => setQ("")} />;
  else if (staffed)
    content = (
      <EmptyState
        icon={CircleCheck}
        tone="success"
        title={zonesFull ? "All zones are fully staffed" : "Every role has enough people"}
        body={
          mode === "zones"
            ? `No more places to fill. ${waiting} ${waiting === 1 ? "applicant has" : "applicants have"} no zone place. They're listed below.`
            : `No more places to fill. ${waiting} ${waiting === 1 ? "applicant is" : "applicants are"} still waiting in the Pending table.`
        }
        action={
          <Button variant="brand-outline" size="ds-sm" type="button" onClick={onExit}>
            Back to Pending table
          </Button>
        }
      />
    );
  else if (mode === "zones" && view === "board")
    content = (
      <ZoneBoard
        title="Zones and roles"
        hint="Filled / needed in each place. Click one to see its people."
        groups={groups}
        cells={boardCells}
        legend={{ full: "Filled", partial: "Suggestions fill it", short: "Still short" }}
        open={openCell}
        onOpen={setOpenCell}
        panel={(cell) => renderBlock(blockOf.get(cell.key)!, true, true)}
      />
    );
  else {
    const list =
      mode === "role" ? roleBlocks.map((b) => renderBlock(b, false)) : zones.map(renderZone);
    content =
      filter && !list.some(Boolean) ? (
        <EmptyState
          icon={CircleCheck}
          title={needle ? "No one here matches your search" : "Nothing left here"}
          body="Clear the filter to see everyone again."
          action={
            <Button
              variant="brand-outline"
              size="ds-sm"
              type="button"
              onClick={() => setFilter(null)}
            >
              Clear filter
            </Button>
          }
        />
      ) : (
        list
      );
  }

  // The filters are about suggestions, so they hide the people without a place.
  const leftovers = (filter ? [] : noPlace)
    .map((b) => ({ role: b.role, candidates: b.candidates.filter(match) }))
    .filter((b) => b.candidates.length > 0);
  const leftoverIds = leftovers.flatMap((b) => b.candidates.map((c) => c.id));
  const leftoverLow = lowIn(noPlace);
  const canSearch = !(staffed && mode === "role");

  return (
    <div className="flex flex-col gap-4">
      {waiting > 0 && !staffed && (
        <CoverageStrip
          filled={placesFor.reduce((n, b) => n + Math.min(b.filled, b.quota), 0)}
          quota={placesFor.reduce((n, b) => n + b.quota, 0)}
          waiting={mode === "zones" ? joined.filter((j) => !j.keptWithoutZone).length : 0}
          ready={suggestedNow.filter((c) => c.tier === "ready").length}
          review={suggestedNow.filter((c) => c.tier !== "ready").length}
          short={shortRoles.size}
          active={filter}
          onChange={setFilter}
        />
      )}
      {waiting > 0 && (canSearch || allLow.length > 0) && (
        <div className="flex flex-wrap items-center gap-3">
          {canSearch && (
            <label className="mr-auto flex h-10 w-72 items-center gap-2 rounded-lg border border-border bg-background px-3 text-sm">
              <Search className="h-4 w-4 text-neutral-subtle" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search by Name/ID"
                className="flex-1 bg-transparent outline-none"
              />
            </label>
          )}
          <LowScoreButton size="ds-md" count={allLow.length} onClick={() => rejectLow(allLow)} />
          {allReady.length > 0 && (
            <Button
              variant="brand"
              size="ds-md"
              type="button"
              onClick={() => askApprove(allReady, "ready")}
              className="ai-accept-btn"
            >
              <ScoringSpark className="h-4 w-4" /> Accept all ready ({allReady.length})
            </Button>
          )}
        </div>
      )}

      <BulkToolbar
        kind="pending"
        count={canSearch ? ids.length : 0}
        onApprove={() => askApprove(ids, "bulk")}
        onReject={(reason) => {
          rejectMany(ids, reason);
          setSelected(new Set());
        }}
      />

      {content}

      {leftovers.length > 0 && (
        <UnassignedBar
          byRole={leftovers}
          subtitle={`All zone places for these roles are filled${staffed ? "" : " or already suggested, so they're the backups for their role"}. You can still accept them without a zone and assign them later.`}
          defaultOpen={staffed}
          forceOpen={!!needle}
          selected={selected}
          onSelected={setSelected}
          actions={
            <>
              <LowScoreButton
                count={leftoverLow.length}
                onClick={() => rejectLow(leftoverLow)}
                className="h-9"
              />
              <Button
                variant="brand-outline"
                size="ds-sm"
                type="button"
                onClick={() => askApprove(leftoverIds, "ready")}
                className="h-9"
              >
                Accept without zone ({leftoverIds.length})
              </Button>
            </>
          }
          roleActions={(people) => {
            const low = people.filter(isLowScore).map((c) => c.id);
            return <LowScoreButton count={low.length} onClick={() => rejectLow(low)} />;
          }}
          rowActions={(c) => acceptRejectRow(c)}
        />
      )}

      <RejectDialog
        open={rejecting.ids.length > 0}
        count={rejecting.ids.length}
        lowScore={rejecting.low}
        onClose={() => setRejecting((r) => ({ ...r, ids: [] }))}
        onReject={(reason) => rejectMany(rejecting.ids, reason)}
      />
      <ApproveDialog
        targets={approving.targets}
        variant={approving.from === "row" ? "approve" : "accept"}
        allowChange={approving.from !== "ready"}
        onClose={() => setApproving((a) => ({ ...a, targets: [] }))}
        onApprove={(change) => {
          const zoneOf: Record<string, string | null> = {};
          for (const t of approving.targets) {
            if (t.groupId) zoneOf[t.c.id] = t.groupId;
            // Moved to another role, they may fit a zone after all: leave them waiting for one.
            else if (t.noZone && !change) zoneOf[t.c.id] = null;
          }
          approve(
            approving.targets.map((t) => t.c.id),
            {
              ...(change ?? {}),
              zoneOf,
              suggested: approving.targets.filter((t) => t.suggested).map((t) => t.c.id),
            },
          );
          setSelected((s) => {
            const n = new Set(s);
            for (const t of approving.targets) n.delete(t.c.id);
            return n;
          });
        }}
      />
    </div>
  );
}
