import { useMemo, useState } from "react";
import { AlertTriangle, CircleCheck, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";
import { EmptyState } from "@/components/admin/EmptyState";
import { useCrewMatch } from "@/lib/crew-match/context";
import { ApproveDialog } from "./ApproveDialog";
import { ApplicantTable, LowScoreButton } from "./ApplicantTable";
import { BulkToolbar } from "./BulkToolbar";
import { RejectDialog } from "./RejectDialog";
import { UnassignedBar } from "./UnassignedBar";
import { ZoneHeader } from "./ZoneHeader";
import {
  ROLES,
  isLowScore,
  openSlots,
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
  /** Show only the unassigned bar (the banner's "Show them"). */
  onlyOver: boolean;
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
  const { assignZone, removeJoined, rejectJoined, editRole, keepWithoutZone } = useCrewMatch();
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
  const pickedPeople = waiting.filter((j) => selected.has(j.candidate.id));
  const pickedIds = pickedPeople.map((j) => j.candidate.id);
  const [leaving, setLeaving] = useState<{ ids: string[]; low: boolean }>({ ids: [], low: false });
  const lowOf = (people: Candidate[]) => people.filter(isLowScore).map((c) => c.id);
  const rejectLow = (ids: string[]) => setLeaving({ ids, low: true });
  const leftIds = preview.joined.map((j) => j.candidate.id);
  const unassigned = ROLES.map((role) => ({
    role,
    candidates: preview.joined.filter((j) => j.role === role).map((j) => j.candidate),
  })).filter((g) => g.candidates.length > 0);
  const barOnly = onlyOver && leftIds.length > 0;
  const allLow = lowOf(waiting.map((j) => j.candidate));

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
          <LowScoreButton count={allLow.length} onClick={() => rejectLow(allLow)} />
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

      {(barOnly ? [] : zones).map((g) => {
        const items = byZone.get(g.id)!;
        const isOpen = open.has(g.id);
        const quota = zoneQuota(g);
        const filled = zoneFilled(g);
        const roles = g.roles
          .map((r) => ({ r, list: items.filter((s) => s.role === r.role) }))
          .filter((x) => x.list.length > 0);
        const low = lowOf(items.map((s) => s.c));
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
                  <LowScoreButton
                    count={low.length}
                    onClick={() => rejectLow(low)}
                    className="h-9"
                  />
                  <Button
                    variant="brand-outline"
                    size="ds-sm"
                    type="button"
                    onClick={() => onConfirm(items)}
                    className="h-9"
                  >
                    Confirm zone ({items.length})
                  </Button>
                </>
              }
            />
            {isOpen && (
              <div className="flex flex-col gap-3 p-3">
                {roles.map(({ r, list }) => {
                  const people = list.map((s) => s.c);
                  const roleLow = lowOf(people);
                  const gap = openSlots(r) - list.length;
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
                        <LowScoreButton count={roleLow.length} onClick={() => rejectLow(roleLow)} />
                      </div>
                      {gap > 0 && (
                        <p className="flex items-center gap-2 border-b border-warning-300 bg-warning-0 px-5 py-2 text-sm">
                          <AlertTriangle className="h-4 w-4 shrink-0 text-warning-500" />
                          {openSlots(r)} needed · only {list.length} joined{" "}
                          {list.length === 1 ? "applicant" : "applicants"} to suggest here
                        </p>
                      )}
                      <ApplicantTable
                        label={`Select all suggested ${r.role} for ${g.zone}`}
                        role={r.role}
                        people={people}
                        selected={selected}
                        onSelected={setSelected}
                        actions={(c) => (
                          <Button
                            variant="brand-outline"
                            size="ds-sm"
                            type="button"
                            onClick={() => onConfirm(list.filter((s) => s.c.id === c.id))}
                          >
                            Confirm
                          </Button>
                        )}
                      />
                    </section>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}

      {unassigned.length > 0 && (
        <UnassignedBar
          byRole={unassigned}
          subtitle="All zone places for these roles are filled or already suggested. You can keep them without a zone and assign them later."
          defaultOpen
          selected={selected}
          onSelected={setSelected}
          actions={
            <>
              <LowScoreButton
                count={lowOf(preview.joined.map((j) => j.candidate)).length}
                onClick={() => rejectLow(lowOf(preview.joined.map((j) => j.candidate)))}
                className="h-9"
              />
              <Button
                variant="danger-outline"
                size="ds-sm"
                type="button"
                onClick={() => setLeaving({ ids: leftIds, low: false })}
                className="h-9"
              >
                Remove ({leftIds.length})
              </Button>
              <Button
                variant="brand-outline"
                size="ds-sm"
                type="button"
                onClick={() => keepWithoutZone(leftIds)}
                className="h-9"
              >
                Keep without zone ({leftIds.length})
              </Button>
            </>
          }
          roleActions={(people) => (
            <LowScoreButton count={lowOf(people).length} onClick={() => rejectLow(lowOf(people))} />
          )}
          rowActions={(c) => (
            <>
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
                onClick={() => setLeaving({ ids: [c.id], low: false })}
              >
                Remove
              </Button>
            </>
          )}
        />
      )}

      <RejectDialog
        open={leaving.ids.length > 0}
        count={leaving.ids.length}
        action={leaving.low ? "reject" : "remove"}
        lowScore={leaving.low}
        onClose={() => setLeaving((l) => ({ ...l, ids: [] }))}
        onReject={(reason) => (leaving.low ? rejectJoined : removeJoined)(leaving.ids, reason)}
      />
    </div>
  );
}
