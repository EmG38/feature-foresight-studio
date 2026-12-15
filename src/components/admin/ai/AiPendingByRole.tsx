import { useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  ChevronDown,
  CircleCheck,
  Inbox,
  MapPin,
  Search,
  UserSearch,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ApplicantDetailDialog } from "@/components/admin/ApplicantDetailDialog";
import { TierChip } from "@/components/admin/TierChip";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";
import { useCrewMatch } from "@/lib/crew-match/context";
import { EmptyState, NoMatches } from "@/components/admin/EmptyState";
import { cn } from "@/lib/utils";
import {
  initials,
  isZoneFull,
  pendingByZone,
  pendingOpen,
  pendingReadyIds,
  readyPicks,
  type Candidate,
  type Role,
} from "@/lib/crew-match/data";
import { ApproveDialog, type ApproveTarget } from "./ApproveDialog";
import { BulkToolbar, SelectAllCheckbox } from "./BulkToolbar";
import { RejectDialog } from "./RejectDialog";

interface Props {
  /** "role": one section per role. "zones": one section per zone, its roles inside. */
  mode: "role" | "zones";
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
}

/**
 * AI mode on Pending, drawn in the manual table layout. By role: the original flow (role sections,
 * Accept All Ready, Accept / Reject). By zone: the same role sections, grouped under each zone.
 * A row's Accept opens the Approve Request pop-up; bulk accepts open the AI confirmation.
 */
export function AiPendingByRole({ mode, initialQuery = "", onExit }: Props) {
  const { pending, groups, joined, placed, rejected, removed, approve, reject, rejectMany } =
    useCrewMatch();
  const [q, setQ] = useState(initialQuery);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [approving, setApproving] = useState<{
    targets: (ApproveTarget & { groupId?: string | undefined })[];
    /** row: one person, by hand. ready: Accept All Ready. bulk: the selection bar. */
    from: "row" | "ready" | "bulk";
  }>({ targets: [], from: "row" });
  const [rejecting, setRejecting] = useState<string | null>(null);

  const zones = useMemo(
    () => (mode === "zones" ? pendingByZone(groups, pending) : []),
    [mode, groups, pending],
  );
  const roleBlocks: Block[] = useMemo(
    () =>
      [...pending]
        .sort((a, b) => {
          const ar = pendingReadyIds(a).length > 0,
            br = pendingReadyIds(b).length > 0;
          if (ar !== br) return ar ? -1 : 1;
          return pendingOpen(b) - pendingOpen(a);
        })
        .map((pg) => ({ key: pg.role, ...pg })),
    [pending],
  );
  const zoneBlocks = (z: (typeof zones)[number]): Block[] =>
    z.roles.map((r) => ({ key: `${z.group.id}:${r.role}`, groupId: z.group.id, ...r }));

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
  const match = (c: Candidate) =>
    !needle ||
    c.name.toLowerCase().includes(needle) ||
    c.staffId.toLowerCase().replace(/^#/, "").includes(needle);

  const blocks = mode === "zones" ? zones.flatMap(zoneBlocks) : roleBlocks;
  // Where each person sits in this view (role, and zone in zones mode).
  const where = new Map<string, { c: Candidate; role: Role; groupId?: string | undefined }>();
  for (const b of blocks)
    for (const c of b.candidates) where.set(c.id, { c, role: b.role, groupId: b.groupId });
  const ids = [...selected].filter((id) => where.has(id));

  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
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
  const waiting = pending.reduce((n, pg) => n + pg.candidates.length, 0);
  const zonesFull = groups.every(isZoneFull);
  const staffed = mode === "zones" ? zonesFull : pending.every((pg) => pendingOpen(pg) === 0);
  const applied = (role: Role) =>
    pending.some((pg) => pg.role === role && pg.candidates.length > 0) ||
    [...joined, ...placed, ...rejected, ...removed].some((x) => x.role === role);

  const renderBlock = (b: Block, nested: boolean) => {
    const rows = b.candidates.filter(match);
    if (needle && rows.length === 0) return null;
    const isOpen = nested || open.has(b.key) || !!needle;
    const pct = b.quota ? Math.min(b.filled / b.quota, 1) * 100 : 100;
    const ready = readyIn([b]);
    const need = Math.max(b.quota - b.filled, 0);
    // Zones view: people did apply for this role, but they're listed under other zones.
    const elsewhere = nested && pending.some((p) => p.role === b.role && p.candidates.length > 0);
    const short = !needle && b.candidates.length > 0 && b.candidates.length < need;
    const on = rows.filter((c) => selected.has(c.id)).length;
    return (
      <section
        key={b.key}
        className={cn(
          "overflow-hidden rounded-card border border-border bg-background",
          nested && "rounded-lg",
        )}
      >
        <div className="flex flex-wrap items-center gap-3 bg-primary-subtle px-5 py-3 text-primary-hover">
          <button
            type="button"
            onClick={() => !nested && flip(b.key)}
            aria-expanded={isOpen}
            className={cn(
              "mr-auto flex items-center gap-2 text-base font-medium",
              nested && "cursor-default",
            )}
          >
            {!nested && (
              <ChevronDown
                className={cn("h-4 w-4 transition-transform", !isOpen && "-rotate-90")}
              />
            )}
            {b.role} <span className="font-normal text-primary-hover/70">({b.quota} needed)</span>
          </button>
          <div className="flex items-center gap-2">
            <div className="h-2 w-20 overflow-hidden rounded-pill bg-primary-soft">
              <div
                className={cn(
                  "h-full rounded-pill transition-[width] duration-500",
                  b.filled >= b.quota ? "bg-success" : "bg-primary",
                )}
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="inline-flex min-w-[88px] justify-center rounded-pill bg-primary-soft px-2.5 py-0.5 text-xs font-medium tabular-nums">
              {Math.min(b.filled, b.quota)}/{b.quota} filled
            </span>
          </div>
          {ready.length > 0 && (
            <Button
              variant="brand"
              size="ds-sm"
              type="button"
              onClick={() => askApprove(ready, "ready")}
              className="ai-accept-btn"
            >
              <ScoringSpark className="h-3.5 w-3.5" /> Accept All Ready ({ready.length})
            </Button>
          )}
        </div>
        {isOpen && short && (
          <p className="flex items-center gap-2 border-b border-warning-300 bg-warning-0 px-5 py-2 text-sm">
            <AlertTriangle className="h-4 w-4 shrink-0 text-warning-500" />
            {need} more needed · only {b.candidates.length}{" "}
            {b.candidates.length === 1 ? "applicant" : "applicants"}
          </p>
        )}
        {isOpen && rows.length === 0 && (
          <EmptyState
            nested
            icon={UserSearch}
            title={
              elsewhere
                ? `No ${b.role} applicants left for this zone`
                : applied(b.role)
                  ? "No applicants waiting for this role"
                  : "No applicants applied for this role"
            }
            body={
              elsewhere && need > 0
                ? `${need} more needed here. Everyone who applied is suggested for other zones.`
                : need === 0
                  ? "This role already has everyone it needs."
                  : `It still needs ${need} ${need === 1 ? "person" : "people"}. New applicants will show here.`
            }
          />
        )}
        {isOpen && rows.length > 0 && (
          <table className="w-full text-sm">
            <thead className="bg-muted text-xs text-neutral-muted">
              <tr className="text-left">
                <th className="w-12 px-4 py-3">
                  <SelectAllCheckbox
                    label={`Select all in ${b.role}`}
                    selected={on}
                    total={rows.length}
                    onChange={() =>
                      setSelected((s) => {
                        const n = new Set(s);
                        for (const c of rows) {
                          if (on === rows.length) n.delete(c.id);
                          else n.add(c.id);
                        }
                        return n;
                      })
                    }
                  />
                </th>
                <th className="px-3 py-3 font-medium">ID</th>
                <th className="px-3 py-3 font-medium">Applicant</th>
                <th className="px-3 py-3 font-medium">Score</th>
                <th className="w-48 px-3 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((c) => (
                <Row
                  key={c.id}
                  c={c}
                  role={b.role}
                  selected={selected.has(c.id)}
                  onToggle={() => toggle(c.id)}
                  onAccept={() => askApprove([c.id], "row")}
                  onReject={() => setRejecting(c.id)}
                />
              ))}
            </tbody>
          </table>
        )}
      </section>
    );
  };

  const renderZone = (z: (typeof zones)[number]) => {
    const list = zoneBlocks(z);
    const people = list.reduce((n, b) => n + b.candidates.length, 0);
    const shown = list.map((b) => renderBlock(b, true)).filter(Boolean);
    if (needle && shown.length === 0) return null;
    const isOpen = open.has(z.group.id) || !!needle;
    const quota = list.reduce((n, b) => n + b.quota, 0);
    const filled = list.reduce((n, b) => n + Math.min(b.filled, b.quota), 0);
    const ready = readyIn(list);
    return (
      <section
        key={z.group.id}
        className="overflow-hidden rounded-card border border-primary-soft bg-background"
      >
        <div className="flex flex-wrap items-center gap-3 bg-gradient-to-r from-[#2e1065] via-[#6d28d9] to-[#a21caf] px-5 py-3 text-white">
          <button
            type="button"
            onClick={() => flip(z.group.id)}
            aria-expanded={isOpen}
            className="mr-auto flex min-h-8 items-center gap-3 text-left"
          >
            <ChevronDown className={cn("h-4 w-4 transition-transform", !isOpen && "-rotate-90")} />
            <MapPin className="h-4 w-4" />
            <span className="text-base font-semibold">{z.group.zone}</span>
            <span className="text-sm text-white/75">{z.group.area}</span>
          </button>
          <span className="text-xs text-white/75">
            {list.length} {list.length === 1 ? "role" : "roles"} · {people}{" "}
            {people === 1 ? "applicant" : "applicants"}
          </span>
          <span className="rounded-pill bg-white/15 px-2.5 py-0.5 text-xs font-medium tabular-nums">
            {filled}/{quota} filled
          </span>
          {ready.length > 0 && (
            <Button
              variant="brand-outline"
              size="ds-sm"
              type="button"
              onClick={() => askApprove(ready, "ready")}
              className="ai-accept-btn border-white bg-white text-primary-hover hover:bg-white/90"
            >
              <ScoringSpark className="h-3.5 w-3.5" /> Accept all ready in zone ({ready.length})
            </Button>
          )}
        </div>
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

  let content: ReactNode;
  if (waiting === 0)
    content = (
      <EmptyState
        icon={Inbox}
        title="No pending applicants"
        body="New requests appear here as soon as people apply to this event."
      />
    );
  else if (staffed)
    content = (
      <EmptyState
        icon={CircleCheck}
        tone="success"
        title={zonesFull ? "All zones are fully staffed" : "Every role has enough people"}
        body={`No more places to fill. ${waiting} ${waiting === 1 ? "applicant is" : "applicants are"} still waiting in the Pending table.`}
        action={
          <Button variant="brand-outline" size="ds-sm" type="button" onClick={onExit}>
            Back to Pending table
          </Button>
        }
      />
    );
  else if (needle && ![...where.values()].some((w) => match(w.c)))
    content = <NoMatches query={q} onClear={() => setQ("")} />;
  else if (mode === "role") content = roleBlocks.map((b) => renderBlock(b, false));
  else content = zones.map(renderZone);

  return (
    <div className="flex flex-col gap-4">
      {waiting > 0 && !staffed && (
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex h-10 w-72 items-center gap-2 rounded-lg border border-border bg-background px-3 text-sm">
            <Search className="h-4 w-4 text-neutral-subtle" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by Name/ID"
              className="flex-1 bg-transparent outline-none"
            />
          </label>
          {allReady.length > 0 && (
            <Button
              variant="brand"
              size="ds-md"
              type="button"
              onClick={() => askApprove(allReady, "ready")}
              className="ai-accept-btn ml-auto"
            >
              <ScoringSpark className="h-4 w-4" /> Accept all ready ({allReady.length})
            </Button>
          )}
        </div>
      )}

      <BulkToolbar
        kind="pending"
        count={staffed ? 0 : ids.length}
        onApprove={() => askApprove(ids, "bulk")}
        onReject={(reason) => {
          rejectMany(ids, reason);
          setSelected(new Set());
        }}
      />

      {content}

      <RejectDialog
        open={rejecting !== null}
        onClose={() => setRejecting(null)}
        onReject={(reason) => rejecting && reject(rejecting, reason)}
      />
      <ApproveDialog
        targets={approving.targets}
        variant={approving.from === "row" ? "approve" : "accept"}
        allowChange={approving.from !== "ready"}
        onClose={() => setApproving((a) => ({ ...a, targets: [] }))}
        onApprove={(change) => {
          const zoneOf: Record<string, string> = {};
          for (const t of approving.targets) if (t.groupId) zoneOf[t.c.id] = t.groupId;
          approve(
            approving.targets.map((t) => t.c.id),
            { ...(change ?? {}), zoneOf },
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

function Row({
  c,
  role,
  selected,
  onToggle,
  onAccept,
  onReject,
}: {
  c: Candidate;
  role: Role;
  selected: boolean;
  onToggle: () => void;
  onAccept: () => void;
  onReject: () => void;
}) {
  const navigate = useNavigate();
  const [detailsOpen, setDetailsOpen] = useState(false);
  return (
    <tr className={cn("hover:bg-muted/60", selected && "bg-primary-subtle")}>
      <td className="px-4 py-3">
        <input
          type="checkbox"
          aria-label={`Select ${c.name}`}
          checked={selected}
          onChange={onToggle}
          className="h-4 w-4 accent-primary"
        />
      </td>
      <td className="px-3 py-3 text-neutral-muted">{c.staffId}</td>
      <td className="px-3 py-3">
        <button
          type="button"
          onClick={() => navigate({ to: "/applicants/$id", params: { id: c.id } })}
          className="flex items-center gap-2.5 font-medium hover:text-primary"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-pill bg-primary-subtle text-xs font-semibold text-primary">
            {initials(c.name)}
          </span>
          {c.name}
        </button>
      </td>
      <td className="px-3 py-3">
        <TierChip c={c} onClick={c.score != null ? () => setDetailsOpen(true) : undefined} />
        <ApplicantDetailDialog
          open={detailsOpen}
          onOpenChange={setDetailsOpen}
          candidate={c}
          role={role}
        />
      </td>
      <td className="px-3 py-3">
        <div className="flex gap-2">
          <Button variant="brand-outline" size="ds-sm" type="button" onClick={onAccept}>
            Accept
          </Button>
          <Button variant="neutral" size="ds-sm" type="button" onClick={onReject}>
            Reject
          </Button>
        </div>
      </td>
    </tr>
  );
}
