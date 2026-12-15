import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ChevronDown, MapPin, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ApplicantDetailDialog } from "@/components/admin/ApplicantDetailDialog";
import { TierChip } from "@/components/admin/TierChip";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";
import { useCrewMatch } from "@/lib/crew-match/context";
import { cn } from "@/lib/utils";
import {
  canPass,
  initials,
  pendingByZone,
  pendingOpen,
  pendingReadyIds,
  type Candidate,
  type Role,
} from "@/lib/crew-match/data";
import { ApproveDialog, type ApproveTarget } from "./ApproveDialog";
import { BulkBar } from "./BulkBar";
import { RejectDialog } from "./RejectDialog";

interface Props {
  /** "role": one section per role. "zones": one section per zone, its roles inside. */
  mode: "role" | "zones";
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

/** Best Ready applicants, capped at the block's open places: what "Accept All Ready" takes. */
const readyIds = (b: Block) =>
  b.candidates
    .filter((c) => c.tier === "ready")
    .sort((x, y) => (y.score ?? 0) - (x.score ?? 0))
    .slice(0, Math.max(b.quota - b.filled, 0))
    .map((c) => c.id);

/**
 * AI mode on Pending, drawn in the manual table layout. By role: the original flow (role sections,
 * Accept All Ready, Accept / Reject). By zone: the same role sections, grouped under each zone.
 * A row's Accept opens the Approve Request pop-up; bulk accepts open the AI confirmation.
 */
export function AiPendingByRole({ mode }: Props) {
  const { pending, groups, approve, reject, rejectMany } = useCrewMatch();
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [approving, setApproving] = useState<{
    targets: (ApproveTarget & { groupId?: string | undefined })[];
    /** row: one person, by hand. ready: Accept All Ready. bulk: the selection bar. */
    from: "row" | "ready" | "bulk";
  }>({ targets: [], from: "row" });
  const [rejecting, setRejecting] = useState<string | null>(null);

  const zones = useMemo(
    () =>
      mode === "zones"
        ? pendingByZone(groups, pending).filter((z) => z.roles.some((r) => r.candidates.length))
        : [],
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

  // Where each person sits in this view (role, and zone in zones mode).
  const where = new Map<string, { c: Candidate; role: Role; groupId?: string | undefined }>();
  for (const b of mode === "zones" ? zones.flatMap(zoneBlocks) : roleBlocks)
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

  if (pending.length === 0) {
    return (
      <div className="flex h-60 items-center justify-center rounded-card border border-dashed border-border bg-background text-sm text-neutral-subtle">
        Pending is clear
      </div>
    );
  }

  const renderBlock = (b: Block, nested: boolean) => {
    const matched = b.candidates.filter(match);
    const rows = [...matched.filter(canPass), ...matched.filter((c) => !canPass(c))];
    if (needle && rows.length === 0) return null;
    const isOpen = nested || open.has(b.key) || !!needle;
    const pct = b.quota ? Math.min(b.filled / b.quota, 1) * 100 : 100;
    const ready = readyIds(b);
    const selectable = rows.filter(canPass);
    const allOn = selectable.length > 0 && selectable.every((c) => selected.has(c.id));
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
        {isOpen && (
          <table className="w-full text-sm">
            <thead className="bg-muted text-xs text-neutral-muted">
              <tr className="text-left">
                <th className="w-12 px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label={`Select all in ${b.role}`}
                    checked={allOn}
                    disabled={selectable.length === 0}
                    onChange={() =>
                      setSelected((s) => {
                        const n = new Set(s);
                        for (const c of selectable) {
                          if (allOn) n.delete(c.id);
                          else n.add(c.id);
                        }
                        return n;
                      })
                    }
                    className="h-4 w-4 accent-primary"
                  />
                </th>
                <th className="px-3 py-3 font-medium">ID</th>
                <th className="px-3 py-3 font-medium">Applicant</th>
                <th className="px-3 py-3 font-medium">Score</th>
                <th className="w-48 px-3 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-neutral-subtle">
                    No one waiting for this role
                  </td>
                </tr>
              )}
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

  return (
    <div className="flex flex-col gap-4 pb-20">
      <label className="flex h-10 w-72 items-center gap-2 rounded-lg border border-border bg-background px-3 text-sm">
        <Search className="h-4 w-4 text-neutral-subtle" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by Name/ID"
          className="flex-1 bg-transparent outline-none"
        />
      </label>

      {mode === "role" && roleBlocks.map((b) => renderBlock(b, false))}

      {mode === "zones" &&
        zones.map((z) => {
          const blocks = zoneBlocks(z);
          const shown = blocks.map((b) => renderBlock(b, true)).filter(Boolean);
          if (needle && shown.length === 0) return null;
          const isOpen = open.has(z.group.id) || !!needle;
          const quota = blocks.reduce((n, b) => n + b.quota, 0);
          const filled = blocks.reduce((n, b) => n + Math.min(b.filled, b.quota), 0);
          return (
            <section
              key={z.group.id}
              className="overflow-hidden rounded-card border border-primary-soft bg-background"
            >
              <button
                type="button"
                onClick={() => flip(z.group.id)}
                aria-expanded={isOpen}
                className="flex w-full flex-wrap items-center gap-3 bg-gradient-to-r from-[#2e1065] via-[#6d28d9] to-[#a21caf] px-5 py-3.5 text-left text-white"
              >
                <ChevronDown
                  className={cn("h-4 w-4 transition-transform", !isOpen && "-rotate-90")}
                />
                <MapPin className="h-4 w-4" />
                <span className="text-base font-semibold">{z.group.zone}</span>
                <span className="text-sm text-white/75">{z.group.area}</span>
                <span className="ml-auto text-xs text-white/75">
                  {blocks.length} roles · {blocks.reduce((n, b) => n + b.candidates.length, 0)}{" "}
                  applicants
                </span>
                <span className="rounded-pill bg-white/15 px-2.5 py-0.5 text-xs font-medium tabular-nums">
                  {filled}/{quota} filled
                </span>
              </button>
              {isOpen && <div className="flex flex-col gap-3 p-3">{shown}</div>}
            </section>
          );
        })}

      <BulkBar
        count={ids.length}
        onClear={() => setSelected(new Set())}
        onAccept={() => askApprove(ids, "bulk")}
        onReject={(reason) => {
          rejectMany(ids, reason);
          setSelected(new Set());
        }}
      />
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
          // Excluded people are accepted one at a time, so the AI's reason is always seen first.
          disabled={!canPass(c)}
          title={canPass(c) ? undefined : "Excluded by AI: accept or reject one at a time"}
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
        {c.overriddenFrom && (
          <p className="mt-1 pl-[42px] text-xs text-warning">
            AI exclusion overridden
            {c.overriddenFrom !== role ? ` · applied as ${c.overriddenFrom}` : ""}
          </p>
        )}
      </td>
      <td className="px-3 py-3">
        <TierChip
          c={c}
          role={role}
          onClick={c.score != null ? () => setDetailsOpen(true) : undefined}
        />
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
