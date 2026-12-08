import { Fragment, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ChevronDown, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReasonPrompt } from "@/components/admin/ReasonPrompt";
import { OverridePanel } from "@/components/admin/OverridePanel";
import { ApplicantDetailDialog } from "@/components/admin/ApplicantDetailDialog";
import { TierChip } from "@/components/admin/TierChip";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";
import { AcceptCelebration, MiniAcceptCelebration } from "@/components/admin/QueueTab";
import { cn } from "@/lib/utils";
import {
  canPass,
  initials,
  pendingOpen,
  pendingReadyIds,
  type Candidate,
  type PendingRoleGroup,
  type Role,
} from "@/lib/crew-match/data";

interface Props {
  pending: PendingRoleGroup[];
  /** Accept these ids (zones mode: accept and place them in zones in the same step). */
  onAccept: (ids: string[]) => void;
  onReject: (id: string, reason: string) => void;
  onOverride: (id: string, targetRole: Role) => void;
}

/**
 * AI mode Pending: the original AI flow (grouped by role, Accept All Ready, accept / reject /
 * override per applicant, score chips), drawn in the same table layout as the manual Pending tab.
 */
export function AiPendingByRole({ pending, onAccept, onReject, onOverride }: Props) {
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [rejecting, setRejecting] = useState(false);
  const [burst, setBurst] = useState<number | null>(null);
  const [acceptedName, setAcceptedName] = useState<string | null>(null);

  // Roles with Ready people waiting first, then the role with the most open places.
  const sorted = [...pending].sort((a, b) => {
    const ar = pendingReadyIds(a).length > 0,
      br = pendingReadyIds(b).length > 0;
    if (ar !== br) return ar ? -1 : 1;
    return pendingOpen(b) - pendingOpen(a);
  });
  // As in the original flow, only the first role starts open.
  const [expanded, setExpanded] = useState<Set<Role>>(
    () => new Set(sorted[0] ? [sorted[0].role] : []),
  );
  const needle = q.trim().toLowerCase().replace(/^#/, "");
  const match = (c: Candidate) =>
    !needle ||
    c.name.toLowerCase().includes(needle) ||
    c.staffId.toLowerCase().replace(/^#/, "").includes(needle);
  const all = pending.flatMap((pg) => pg.candidates);
  const ids = [...selected].filter((id) => all.some((c) => c.id === id));

  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const acceptAllReady = (pg: PendingRoleGroup) => {
    const ready = pendingReadyIds(pg);
    setBurst(ready.length);
    onAccept(ready);
    window.setTimeout(() => setBurst(null), 2200);
  };
  const acceptOne = (c: Candidate) => {
    setAcceptedName(c.name.split(" ")[0] ?? c.name);
    window.setTimeout(() => setAcceptedName(null), 1700);
    onAccept([c.id]);
  };

  if (pending.length === 0) {
    return (
      <div className="flex h-60 items-center justify-center rounded-card border border-dashed border-border bg-background text-sm text-neutral-subtle">
        Pending is clear
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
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
        {ids.length > 0 && !rejecting && (
          <div className="ml-auto flex items-center gap-2">
            <span className="text-sm text-neutral-muted">{ids.length} selected</span>
            <Button
              variant="brand"
              size="ds-sm"
              type="button"
              onClick={() => {
                onAccept(ids);
                setSelected(new Set());
              }}
            >
              Accept
            </Button>
            <Button variant="neutral" size="ds-sm" type="button" onClick={() => setRejecting(true)}>
              Reject
            </Button>
          </div>
        )}
        {rejecting && (
          <ReasonPrompt
            className="ml-auto w-[420px]"
            placeholder={`Why reject ${ids.length} applicant${ids.length === 1 ? "" : "s"}?`}
            confirmLabel="Reject"
            onCancel={() => setRejecting(false)}
            onConfirm={(reason) => {
              for (const id of ids) onReject(id, reason);
              setSelected(new Set());
              setRejecting(false);
            }}
          />
        )}
      </div>

      {sorted.map((pg) => {
        const rows = pg.candidates.filter(match);
        if (needle && rows.length === 0) return null;
        const ready = pendingReadyIds(pg);
        const open = expanded.has(pg.role) || !!needle;
        const pct = pg.quota ? Math.min(pg.filled / pg.quota, 1) * 100 : 100;
        const selectable = rows.filter(canPass);
        const allOn = selectable.length > 0 && selectable.every((c) => selected.has(c.id));
        return (
          <section
            key={pg.role}
            className="overflow-hidden rounded-card border border-border bg-background"
          >
            <div className="flex flex-wrap items-center gap-3 bg-primary-subtle px-5 py-3 text-primary-hover">
              <button
                type="button"
                onClick={() =>
                  setExpanded((s) => {
                    const n = new Set(s);
                    if (n.has(pg.role)) n.delete(pg.role);
                    else n.add(pg.role);
                    return n;
                  })
                }
                aria-expanded={open}
                className="mr-auto flex items-center gap-2 text-base font-medium"
              >
                <ChevronDown
                  className={cn("h-4 w-4 transition-transform", !open && "-rotate-90")}
                />
                {pg.role}{" "}
                <span className="font-normal text-primary-hover/70">({pg.quota} needed)</span>
              </button>
              <div className="flex items-center gap-2">
                <div className="h-2 w-20 overflow-hidden rounded-pill bg-primary-soft">
                  <div
                    className={cn(
                      "h-full rounded-pill transition-[width] duration-500",
                      pendingOpen(pg) === 0 ? "bg-success" : "bg-primary",
                    )}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="inline-flex min-w-[88px] justify-center rounded-pill bg-primary-soft px-2.5 py-0.5 text-xs font-medium tabular-nums">
                  {Math.min(pg.filled, pg.quota)}/{pg.quota} filled
                </span>
              </div>
              {ready.length > 0 && (
                <Button
                  variant="brand"
                  size="ds-sm"
                  type="button"
                  onClick={() => acceptAllReady(pg)}
                  className="ai-accept-btn"
                >
                  <ScoringSpark className="h-3.5 w-3.5" /> Accept All Ready ({ready.length})
                </Button>
              )}
            </div>
            {open && (
              <table className="w-full text-sm">
                <thead className="bg-muted text-xs text-neutral-muted">
                  <tr className="text-left">
                    <th className="w-12 px-4 py-3">
                      <input
                        type="checkbox"
                        aria-label={`Select all in ${pg.role}`}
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
                    <th className="px-3 py-3 font-medium">Staff / Applicant</th>
                    <th className="px-3 py-3 font-medium">Score</th>
                    <th className="px-3 py-3 text-right font-medium">Actions</th>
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
                      role={pg.role}
                      selected={selected.has(c.id)}
                      onToggle={() => toggle(c.id)}
                      onAccept={() => acceptOne(c)}
                      onReject={(reason) => onReject(c.id, reason)}
                      onOverride={(r) => onOverride(c.id, r)}
                    />
                  ))}
                </tbody>
              </table>
            )}
          </section>
        );
      })}
      {burst != null && <AcceptCelebration count={burst} />}
      {acceptedName && <MiniAcceptCelebration name={acceptedName} />}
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
  onOverride,
}: {
  c: Candidate;
  role: Role;
  selected: boolean;
  onToggle: () => void;
  onAccept: () => void;
  onReject: (reason: string) => void;
  onOverride: (role: Role) => void;
}) {
  const navigate = useNavigate();
  const [rejecting, setRejecting] = useState(false);
  const [overriding, setOverriding] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const excluded = c.tier === "excluded";
  return (
    <Fragment>
      <tr
        className={cn(
          "hover:bg-muted/60",
          selected && "bg-primary-subtle",
          excluded && "bg-neutral-border/40",
        )}
      >
        <td className="px-4 py-3">
          <input
            type="checkbox"
            aria-label={`Select ${c.name}`}
            disabled={!canPass(c)}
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
            className={cn(
              "flex items-center gap-2.5 font-medium hover:text-primary",
              excluded && "text-neutral-muted",
            )}
          >
            <span
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-pill text-xs font-semibold",
                excluded ? "bg-neutral-border text-neutral-muted" : "bg-primary-subtle text-primary",
              )}
            >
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
        </td>
        <td className="px-3 py-3">
          <div className="flex justify-end gap-2">
            {canPass(c) && !rejecting && (
              <>
                <Button variant="brand-outline" size="ds-sm" type="button" onClick={onAccept}>
                  Accept
                </Button>
                <Button
                  variant="neutral"
                  size="ds-sm"
                  type="button"
                  onClick={() => setRejecting(true)}
                >
                  Reject
                </Button>
              </>
            )}
            {excluded && !overriding && (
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
          <ApplicantDetailDialog
            open={detailsOpen}
            onOpenChange={setDetailsOpen}
            candidate={c}
            role={role}
          />
        </td>
      </tr>
      {(rejecting || overriding) && (
        <tr>
          <td colSpan={5} className="px-4 pb-3">
            {rejecting && (
              <ReasonPrompt
                className="mt-1"
                placeholder="Reason for rejecting (short reason)"
                confirmLabel="Confirm reject"
                onConfirm={(r) => onReject(r)}
                onCancel={() => setRejecting(false)}
              />
            )}
            {overriding && (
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
          </td>
        </tr>
      )}
    </Fragment>
  );
}
