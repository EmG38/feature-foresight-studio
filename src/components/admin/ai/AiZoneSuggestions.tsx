import { useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { AlertTriangle, ChevronDown, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";
import { TierChip } from "@/components/admin/TierChip";
import { cn } from "@/lib/utils";
import { useCrewMatch } from "@/lib/crew-match/context";
import { ApproveDialog } from "./ApproveDialog";
import { BulkToolbar, SelectAllCheckbox } from "./BulkToolbar";
import { RejectDialog } from "./RejectDialog";
import {
  initials,
  splitIntoZones,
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
  /** Show only the over-capacity group (the banner's "Show them"). */
  onlyOver: boolean;
}

interface Suggestion {
  c: Candidate;
  role: Role;
  groupId: string;
}

/**
 * AI mode on Joined: one section per zone, listing the people (joined, no zone yet) the AI
 * suggests for it. Nothing moves until the admin confirms. People no zone has a place for are listed last.
 */
export function AiZoneSuggestions({ groups, joined, onPlace, onlyOver }: Props) {
  const [placing, setPlacing] = useState<Suggestion[]>([]);
  return (
    <>
      <Suggestions groups={groups} joined={joined} onlyOver={onlyOver} onConfirm={setPlacing} />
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
  onConfirm,
}: Omit<Props, "onPlace"> & { onConfirm: (items: Suggestion[]) => void }) {
  const navigate = useNavigate();
  const { assignZone, removeJoined, editRole, keepWithoutZone } = useCrewMatch();
  const waiting = useMemo(() => joined.filter((j) => !j.keptWithoutZone), [joined]);
  const preview = useMemo(() => splitIntoZones(groups, waiting, new Date()), [groups, waiting]);
  const byZone = useMemo(() => {
    const m = new Map<string, Suggestion[]>();
    for (const p of preview.placed) {
      const g = groups.find((x) => x.zone === p.zone);
      if (!g) continue;
      m.set(g.id, [
        ...(m.get(g.id) ?? []),
        { c: p.candidate, role: p.role as Role, groupId: g.id },
      ]);
    }
    return m;
  }, [preview, groups]);
  const zones = groups.filter((g) => byZone.has(g.id));
  const all = zones.flatMap((g) => byZone.get(g.id)!);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<Set<string>>(() => new Set(zones[0] ? [zones[0].id] : []));
  const picked = all.filter((s) => selected.has(s.c.id));
  const pickedIds = picked.map((s) => s.c.id);

  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  if (waiting.length === 0) {
    return joined.length > 0 ? (
      <EmptyState
        title="No one is waiting for a zone"
        body={`${joined.length} joined ${joined.length === 1 ? "person is" : "people are"} kept without a zone. You can allocate them from the Joined table anytime.`}
      />
    ) : (
      <EmptyState
        title="Everyone already has a zone"
        body="Accept more people from Pending, then come back and the AI will suggest zones for them."
      />
    );
  }
  const overGroup = preview.joined.length > 0 && (
    <OverCapacityGroup people={preview.joined} onKeep={keepWithoutZone} onRemove={removeJoined} />
  );
  if (onlyOver && overGroup) return overGroup;

  return (
    <div className="flex flex-col gap-4">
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

      <BulkToolbar
        kind="joined"
        count={picked.length}
        groups={groups}
        roles={picked.map((s) => s.role)}
        onAllocateSuggested={() => onConfirm(picked)}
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

      {zones.map((g) => {
        const items = byZone.get(g.id)!;
        const isOpen = open.has(g.id);
        const quota = zoneQuota(g);
        const filled = zoneFilled(g);
        const roles = g.roles
          .map((r) => ({ r, list: items.filter((s) => s.role === r.role) }))
          .filter((x) => x.list.length > 0);
        return (
          <section
            key={g.id}
            className="overflow-hidden rounded-card border border-primary-soft bg-background"
          >
            <div className="flex flex-wrap items-center gap-3 bg-gradient-to-r from-[#2e1065] via-[#6d28d9] to-[#a21caf] px-5 py-3.5 text-white">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() =>
                  setOpen((s) => {
                    const n = new Set(s);
                    if (n.has(g.id)) n.delete(g.id);
                    else n.add(g.id);
                    return n;
                  })
                }
                className="mr-auto flex items-center gap-2 text-left"
              >
                <ChevronDown
                  className={cn("h-4 w-4 transition-transform", !isOpen && "-rotate-90")}
                />
                <MapPin className="h-4 w-4" />
                <span className="text-base font-semibold">{g.zone}</span>
                <span className="text-sm text-white/75">{g.area}</span>
              </button>
              <span className="text-xs text-white/75">
                {roles.length} {roles.length === 1 ? "role" : "roles"} · {items.length} suggested
              </span>
              <span className="rounded-pill bg-white/15 px-2.5 py-0.5 text-xs font-medium tabular-nums">
                {filled} + {items.length} / {quota} filled
              </span>
              <Button
                variant="brand-outline"
                size="ds-sm"
                type="button"
                onClick={() => onConfirm(items)}
                className="border-white bg-white text-primary-hover hover:bg-white/90"
              >
                Confirm zone ({items.length})
              </Button>
            </div>
            {isOpen && (
              <div className="flex flex-col gap-3 p-3">
                {roles.map(({ r, list }) => {
                  const on = list.filter((s) => selected.has(s.c.id)).length;
                  const pct = r.quota ? Math.min(r.filled / r.quota, 1) * 100 : 100;
                  const add = r.quota ? Math.min(list.length / r.quota, 1 - pct / 100) * 100 : 0;
                  return (
                    <section
                      key={r.role}
                      className="overflow-hidden rounded-lg border border-border bg-background"
                    >
                      <div className="flex flex-wrap items-center gap-3 bg-primary-subtle px-5 py-3 text-primary-hover">
                        <span className="mr-auto text-base font-medium">
                          {r.role}{" "}
                          <span className="font-normal text-primary-hover/70">
                            ({r.quota} needed)
                          </span>
                        </span>
                        <div className="relative h-2 w-20 overflow-hidden rounded-pill bg-primary-soft">
                          <div
                            className="absolute inset-y-0 left-0 rounded-pill bg-primary"
                            style={{ width: `${pct}%` }}
                          />
                          <div
                            className="absolute inset-y-0 rounded-pill bg-fuchsia-400/70"
                            style={{ left: `${pct}%`, width: `${add}%` }}
                          />
                        </div>
                        <span className="inline-flex justify-center rounded-pill bg-primary-soft px-2.5 py-0.5 text-xs font-medium tabular-nums">
                          {Math.min(r.filled, r.quota)} + {list.length} suggested / {r.quota}
                        </span>
                      </div>
                      <table className="w-full text-sm">
                        <thead className="bg-muted text-xs text-neutral-muted">
                          <tr className="text-left">
                            <th className="w-12 px-4 py-3">
                              <SelectAllCheckbox
                                label={`Select all suggested ${r.role} for ${g.zone}`}
                                selected={on}
                                total={list.length}
                                onChange={() =>
                                  setSelected((s) => {
                                    const n = new Set(s);
                                    for (const it of list) {
                                      if (on === list.length) n.delete(it.c.id);
                                      else n.add(it.c.id);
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
                          {list.map((s) => (
                            <tr
                              key={s.c.id}
                              className={cn(
                                "hover:bg-muted/60",
                                selected.has(s.c.id) && "bg-primary-subtle",
                              )}
                            >
                              <td className="px-4 py-3">
                                <input
                                  type="checkbox"
                                  aria-label={`Select ${s.c.name}`}
                                  checked={selected.has(s.c.id)}
                                  onChange={() => toggle(s.c.id)}
                                  className="h-4 w-4 accent-primary"
                                />
                              </td>
                              <td className="px-3 py-3 text-neutral-muted">{s.c.staffId}</td>
                              <td className="px-3 py-3">
                                <Applicant
                                  c={s.c}
                                  onOpen={() =>
                                    navigate({ to: "/applicants/$id", params: { id: s.c.id } })
                                  }
                                />
                              </td>
                              <td className="px-3 py-3">
                                <TierChip c={s.c} />
                              </td>
                              <td className="px-3 py-3">
                                <Button
                                  variant="brand-outline"
                                  size="ds-sm"
                                  type="button"
                                  onClick={() => onConfirm([s])}
                                >
                                  Confirm
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </section>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}

      {overGroup}
    </div>
  );
}

/** Joined people whose role is full in every zone, each with a way to solve it. */
function OverCapacityGroup({
  people,
  onKeep,
  onRemove,
}: {
  people: JoinedEntry[];
  onKeep: (ids: string[]) => void;
  onRemove: (ids: string[], reason: string) => void;
}) {
  const navigate = useNavigate();
  const [removing, setRemoving] = useState<string[]>([]);
  const everyone = people.map((j) => j.candidate.id);
  return (
    <section className="overflow-hidden rounded-card border border-warning-300 bg-background">
      <div className="flex flex-wrap items-center gap-3 border-b border-warning-300 bg-warning-0 px-5 py-3">
        <AlertTriangle className="h-4 w-4 shrink-0 text-warning-500" />
        <div className="mr-auto">
          <p className="text-base font-medium">Over capacity: no zone place</p>
          <p className="text-sm text-neutral-muted">
            {people.length} {people.length === 1 ? "person" : "people"}: their role is full in every
            zone.{" "}
            <Link to="/zones" className="font-medium text-primary hover:underline">
              Adjust zones
            </Link>
          </p>
        </div>
        {people.length > 1 && (
          <>
            <Button variant="neutral" size="ds-sm" type="button" onClick={() => onKeep(everyone)}>
              Keep all without zone
            </Button>
            <Button
              variant="danger-outline"
              size="ds-sm"
              type="button"
              onClick={() => setRemoving(everyone)}
            >
              Remove all
            </Button>
          </>
        )}
      </div>
      <table className="w-full text-sm">
        <thead className="bg-muted text-xs text-neutral-muted">
          <tr className="text-left">
            <th className="px-5 py-3 font-medium">ID</th>
            <th className="px-3 py-3 font-medium">Applicant</th>
            <th className="px-3 py-3 font-medium">Role</th>
            <th className="px-3 py-3 font-medium">Score</th>
            <th className="w-72 px-3 py-3 font-medium">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {people.map(({ candidate: c, role }) => (
            <tr key={c.id} className="hover:bg-muted/60">
              <td className="px-5 py-3 text-neutral-muted">{c.staffId}</td>
              <td className="px-3 py-3">
                <Applicant
                  c={c}
                  onOpen={() => navigate({ to: "/applicants/$id", params: { id: c.id } })}
                />
              </td>
              <td className="px-3 py-3">{role}</td>
              <td className="px-3 py-3">
                <TierChip c={c} />
              </td>
              <td className="px-3 py-3">
                <div className="flex gap-2">
                  <Button
                    variant="neutral"
                    size="ds-sm"
                    type="button"
                    onClick={() => onKeep([c.id])}
                  >
                    Keep without zone
                  </Button>
                  <Button
                    variant="danger-outline"
                    size="ds-sm"
                    type="button"
                    onClick={() => setRemoving([c.id])}
                  >
                    Remove
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <RejectDialog
        open={removing.length > 0}
        count={removing.length}
        action="remove"
        onClose={() => setRemoving([])}
        onReject={(reason) => onRemove(removing, reason)}
      />
    </section>
  );
}

function Applicant({ c, onOpen }: { c: Candidate; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex items-center gap-2.5 font-medium hover:text-primary"
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-pill bg-primary-subtle text-xs font-semibold text-primary">
        {initials(c.name)}
      </span>
      {c.name}
    </button>
  );
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-primary-soft bg-background/80 px-6 py-12 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-pill bg-primary-subtle text-primary">
        <MapPin className="h-5 w-5" />
      </span>
      <p className="text-base font-semibold">{title}</p>
      <p className="max-w-md text-sm text-neutral-muted">{body}</p>
    </div>
  );
}
