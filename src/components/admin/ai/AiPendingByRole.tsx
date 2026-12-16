import { useMemo, useState, type ReactNode } from "react";
import { AlertTriangle, CircleCheck, Inbox, Search, UserSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";
import { useCrewMatch } from "@/lib/crew-match/context";
import { EmptyState, NoMatches } from "@/components/admin/EmptyState";
import { cn } from "@/lib/utils";
import {
  isZoneFull,
  pendingByRole,
  pendingByZone,
  pendingOpen,
  pendingReadyIds,
  readyPicks,
  suggestForRoles,
  suggestForZones,
  type Candidate,
  type Role,
} from "@/lib/crew-match/data";
import { ApproveDialog, type ApproveTarget } from "./ApproveDialog";
import { ApplicantTable } from "./ApplicantTable";
import { BulkToolbar } from "./BulkToolbar";
import { CoverageStrip, type CoverageFilter } from "./CoverageStrip";
import { BulkRejectButton, RejectDialog, type BulkScope } from "./RejectDialog";
import { RoleHeader } from "./RoleHeader";
import { UnassignedBar } from "./UnassignedBar";
import type { AiView } from "./useAiView";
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
  candidates: Candidate[];
  /** Zone group id when this block belongs to a zone (zones mode). */
  groupId?: string;
  /** Left over: no place for them in this view. */
  spare?: boolean;
}

/**
 * AI mode on Pending, drawn in the manual table layout. By role: the original flow (role sections,
 * Accept All Ready, Accept / Reject). By zone: the same role sections, grouped under each zone.
 * Every section gets exactly the people it still needs; the rest are in the unassigned bar. The
 * suggestions are made once: a place someone leaves stays open until the AI runs again.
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
  const [rejecting, setRejecting] = useState<string[]>([]);
  const [bulk, setBulk] = useState<BulkScope | null>(null);

  const [plan] = useState(() =>
    mode === "zones" ? suggestForZones(groups, pending) : suggestForRoles(pending),
  );
  const { zones, roles, unassigned } = useMemo(
    () =>
      mode === "zones"
        ? { ...pendingByZone(groups, pending, plan), roles: [] }
        : { ...pendingByRole(pending, plan), zones: [] },
    [mode, groups, pending, plan],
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
          const ar = pendingReadyIds(a).length > 0,
            br = pendingReadyIds(b).length > 0;
          if (ar !== br) return ar ? -1 : 1;
          return pendingOpen(b) - pendingOpen(a);
        })
        .map((pg) => ({ key: pg.role, ...pg })),
    [roles],
  );
  const zoneBlocks = (z: (typeof zones)[number]): Block[] =>
    z.roles.map((r) => ({
      key: `${z.group.id}:${r.role}`,
      groupId: z.group.id,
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
  const match = (c: Candidate) => found(c) && (filter !== "review" || c.tier !== "ready");

  const blocks = [...(mode === "zones" ? zones.flatMap(zoneBlocks) : roleBlocks), ...noPlace];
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
        noZone: mode === "zones" && !!b.spare,
        suggested: !b.spare,
      });
  }
  const placesFor = blocks.filter((b) => !b.spare);
  const suggestedNow = placesFor.flatMap((b) => b.candidates);
  const ids = [...selected].filter((id) => where.has(id));

  const askApprove = (who: string[], from: "row" | "ready" | "bulk") =>
    setApproving({
      from,
      targets: who.map((id) => {
        const w = where.get(id)!;
        return { ...w, zone: groups.find((g) => g.id === w.groupId)?.zone };
      }),
    });

  const picks = readyPicks(blocks);
  // While searching, "accept all" only takes the people on screen.
  const readyIn = (list: Block[]) =>
    list.flatMap((b) =>
      picks
        .get(b.key)!
        .filter(match)
        .map((c) => c.id),
    );
  const allReady = readyIn(blocks);
  const visible = (list: Block[]) => list.flatMap((b) => b.candidates.filter(match));
  const acceptRejectRow = (c: Candidate) => (
    <>
      <Button
        variant="brand-outline"
        size="ds-sm"
        type="button"
        onClick={() => askApprove([c.id], "row")}
      >
        Accept
      </Button>
      <Button variant="neutral" size="ds-sm" type="button" onClick={() => setRejecting([c.id])}>
        Reject
      </Button>
    </>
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
    const rows = b.candidates.filter(match);
    const narrowed = !!needle || !!filter;
    const nobody = narrowed && rows.length === 0;
    if (nobody && !panel) return null;
    const isOpen = nested || open.has(b.key) || !!needle || !!filter;
    const ready = readyIn([b]);
    const need = Math.max(b.quota - b.filled, 0);
    // Zones view: people did apply for this role, but they're listed under other zones.
    const elsewhere = nested && pending.some((p) => p.role === b.role && p.candidates.length > 0);
    const gap = need - b.candidates.length;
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
          quota={b.quota}
          filled={b.filled}
          gap={{ n: gap, short: left === 0 }}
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
          <BulkRejectButton
            onClick={() =>
              setBulk({
                // Without zones, a role's section stands for everyone who applied for it.
                people: visible(
                  nested || filter ? [b] : [b, ...noPlace.filter((x) => x.role === b.role)],
                ),
                where: "this role",
              })
            }
          />
          {ready.length > 0 && (
            <Button
              variant="brand-outline"
              size="ds-sm"
              type="button"
              onClick={() => askApprove(ready, "ready")}
            >
              Accept All Ready
            </Button>
          )}
        </RoleHeader>
        {nobody && (
          <p className="border-t border-border px-1 pt-4 text-sm text-neutral-muted">
            No one here matches the {needle ? "search" : "filter"}. Clear it to see everyone.
          </p>
        )}
        {isOpen && !narrowed && rows.length > 0 && gap > 0 && (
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
              : `${need} more needed · only ${b.candidates.length} ${b.candidates.length === 1 ? "applicant" : "applicants"}`}
          </p>
        )}
        {isOpen && rows.length === 0 && !narrowed && (
          <EmptyState
            nested
            icon={UserSearch}
            title={
              need === 0
                ? "This role is fully staffed"
                : left > 0
                  ? `${need} ${need === 1 ? "place" : "places"} open`
                  : elsewhere
                    ? `No ${b.role} applicants left for this zone`
                    : applied(b.role)
                      ? "No applicants waiting for this role"
                      : "No applicants applied for this role"
            }
            body={
              need === 0
                ? "It already has everyone it needs."
                : left > 0
                  ? "No one is suggested here now. Pick someone from Unassigned below, or use Suggest again."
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
    const refill = list.some((b) => b.filled < b.quota && spareIn(b.role) > 0);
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
              <BulkRejectButton
                onClick={() => setBulk({ people: visible(list), where: "this zone" })}
                className="h-9"
              />
              {ready.length > 0 && (
                <Button
                  variant="brand-outline"
                  size="ds-sm"
                  type="button"
                  onClick={() => askApprove(ready, "ready")}
                  className="h-9"
                >
                  Accept all ready in zone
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
          ) : (
            <EmptyState
              nested
              icon={UserSearch}
              title={
                refill
                  ? "No one is suggested for this zone now"
                  : "No ready applicants for this zone yet"
              }
              body={
                refill
                  ? "Pick people from Unassigned below, or use Suggest again."
                  : "The AI will suggest people as soon as someone applies for a role this zone needs."
              }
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
        review: b.candidates.filter((c) => c.tier !== "ready").length,
        status: b.filled >= b.quota ? "full" : isShort(b) ? "short" : "partial",
        dim: (!!filter || !!needle) && !shown,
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
        body={`No more places to fill. ${waiting} ${waiting === 1 ? "applicant has" : "applicants have"} no ${mode === "zones" ? "zone" : "open"} place. They're listed below.`}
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
        legend={{ full: "Filled", partial: "Suggested or open", short: "Still short" }}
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
  const inView = [...visible(placesFor), ...leftovers.flatMap((b) => b.candidates)];
  const filledNow = placesFor.reduce((n, b) => n + Math.min(b.filled, b.quota), 0);
  const needed = placesFor.reduce((n, b) => n + b.quota, 0);

  return (
    <div className="flex flex-col gap-4">
      {waiting > 0 && !staffed && (
        <CoverageStrip
          filled={filledNow}
          quota={needed}
          label={`${filledNow} of ${needed} places filled`}
          suggested={suggestedNow.length}
          review={suggestedNow.filter((c) => c.tier !== "ready").length}
          active={filter}
          onChange={setFilter}
        />
      )}
      {waiting > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <label className="mr-auto flex h-10 w-72 items-center gap-2 rounded-lg border border-border bg-background px-3 text-sm">
            <Search className="h-4 w-4 text-neutral-subtle" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by Name/ID"
              className="flex-1 bg-transparent outline-none"
            />
          </label>
          <BulkRejectButton
            size="ds-md"
            onClick={() => setBulk({ people: inView, where: "this view" })}
          />
          {allReady.length > 0 && (
            <Button
              variant="brand"
              size="ds-md"
              type="button"
              onClick={() => askApprove(allReady, "ready")}
              className="ai-accept-btn"
            >
              <ScoringSpark className="h-4 w-4" /> Accept all ready
            </Button>
          )}
        </div>
      )}

      <BulkToolbar
        kind="pending"
        count={ids.length}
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
          zones={mode === "zones"}
          subtitle={
            mode === "zones"
              ? "Not suggested for any zone. You can still accept them, into a zone with an open place or without one."
              : "The AI picked people with better scores for their role. You can still accept them."
          }
          defaultOpen={staffed}
          forceOpen={!!needle}
          selected={selected}
          onSelected={setSelected}
          actions={
            <>
              <BulkRejectButton
                onClick={() =>
                  setBulk({ people: leftovers.flatMap((b) => b.candidates), where: "this list" })
                }
                className="h-9"
              />
              {mode === "zones" && (
                <Button
                  variant="brand-outline"
                  size="ds-sm"
                  type="button"
                  onClick={() => askApprove(leftoverIds, "ready")}
                  className="h-9"
                >
                  Accept without zone
                </Button>
              )}
            </>
          }
          roleActions={(people) => (
            <BulkRejectButton onClick={() => setBulk({ people, where: "this list" })} />
          )}
          rowActions={(c) => acceptRejectRow(c)}
        />
      )}

      <RejectDialog
        open={rejecting.length > 0}
        count={rejecting.length}
        onClose={() => setRejecting([])}
        onReject={(reason) => rejectMany(rejecting, reason)}
      />
      <RejectDialog
        open={bulk !== null}
        bulk={bulk}
        onClose={() => setBulk(null)}
        onReject={(reason, ids) => rejectMany(ids, reason)}
      />
      <ApproveDialog
        targets={approving.targets}
        variant={approving.from === "row" ? "approve" : "accept"}
        allowChange={approving.from !== "ready"}
        zones={mode === "zones" ? groups : undefined}
        onClose={() => setApproving((a) => ({ ...a, targets: [] }))}
        onApprove={(change, zone) => {
          const zoneOf: Record<string, string | null> = {};
          for (const t of approving.targets) {
            if (zone !== undefined) zoneOf[t.c.id] = zone;
            else if (t.groupId) zoneOf[t.c.id] = t.groupId;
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
