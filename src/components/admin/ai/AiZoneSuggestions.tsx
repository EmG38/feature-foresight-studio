import { useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ChevronDown, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";
import { TierChip } from "@/components/admin/TierChip";
import { cn } from "@/lib/utils";
import { useCrewMatch } from "@/lib/crew-match/context";
import { BulkBar } from "./BulkBar";
import {
  initials,
  splitIntoZones,
  zoneFilled,
  zoneQuota,
  type Candidate,
  type JoinedEntry,
  type ZoneGroup,
} from "@/lib/crew-match/data";

interface Props {
  groups: ZoneGroup[];
  joined: JoinedEntry[];
  onPlace: (placements: { id: string; groupId: string }[]) => void;
}

interface Suggestion {
  c: Candidate;
  role: string;
  groupId: string;
}

/**
 * AI mode on Joined: one section per zone, listing the people (joined, no zone yet) the AI
 * suggests for it. Nothing moves until the admin confirms. Empty states point to Zones.
 */
export function AiZoneSuggestions({ groups, joined, onPlace }: Props) {
  const navigate = useNavigate();
  const { assignZone, removeJoined } = useCrewMatch();
  const hasZones = groups.some((g) => g.roles.some((r) => r.quota > 0));
  const preview = useMemo(() => splitIntoZones(groups, joined, new Date()), [groups, joined]);
  const byZone = useMemo(() => {
    const m = new Map<string, Suggestion[]>();
    for (const p of preview.placed) {
      const g = groups.find((x) => x.zone === p.zone);
      if (!g) continue;
      m.set(g.id, [...(m.get(g.id) ?? []), { c: p.candidate, role: p.role, groupId: g.id }]);
    }
    return m;
  }, [preview, groups]);
  const zones = groups.filter((g) => byZone.has(g.id));
  const all = zones.flatMap((g) => byZone.get(g.id)!);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<Set<string>>(() => new Set(zones[0] ? [zones[0].id] : []));
  const picked = all.filter((s) => selected.has(s.c.id));

  const place = (items: Suggestion[]) => {
    onPlace(items.map((s) => ({ id: s.c.id, groupId: s.groupId })));
    setSelected((cur) => {
      const n = new Set(cur);
      for (const s of items) n.delete(s.c.id);
      return n;
    });
  };
  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  if (!hasZones) {
    return (
      <EmptyState
        title="No zones yet"
        body="Create your zones and set how many people each role needs. Then the AI can split your joined applicants into them for you."
        action={
          <Button variant="brand" size="ds-sm" asChild>
            <Link to="/zones">
              <MapPin className="h-3.5 w-3.5" /> Go to Zones
            </Link>
          </Button>
        }
      />
    );
  }
  if (joined.length === 0) {
    return (
      <EmptyState
        title="Everyone already has a zone"
        body="Accept more people from Pending, then come back and the AI will suggest zones for them."
      />
    );
  }
  if (zones.length === 0) {
    return (
      <EmptyState
        title="No open places in your zones"
        body={`${joined.length} joined ${joined.length === 1 ? "person has" : "people have"} no zone, but every zone is already full for their roles. Add a zone or raise a role's need, and the AI will fill it.`}
        action={
          <Button variant="brand" size="ds-sm" asChild>
            <Link to="/zones">
              <MapPin className="h-3.5 w-3.5" /> Go to Zones
            </Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-4 pb-20">
      <BulkBar
        count={picked.length}
        onClear={() => setSelected(new Set())}
        assign={{
          groups,
          suggested: () => place(picked),
          onAssign: (gid) => {
            assignZone(
              picked.map((s) => s.c.id),
              gid,
            );
            setSelected(new Set());
          },
        }}
        onReject={(reason) => {
          removeJoined(
            picked.map((s) => s.c.id),
            reason,
          );
          setSelected(new Set());
        }}
      />
      <div className="flex flex-wrap items-center gap-3">
        <p className="mr-auto text-sm text-neutral-muted">
          The AI suggests a zone for <strong className="text-foreground">{all.length}</strong> of{" "}
          <strong className="text-foreground">{joined.length}</strong> joined people without a zone.
          Nothing changes until you confirm.
        </p>
        <Button
          variant="brand"
          size="ds-sm"
          type="button"
          onClick={() => place(all)}
          className="ai-accept-btn"
        >
          <ScoringSpark className="h-3.5 w-3.5" /> Confirm all and notify ({all.length})
        </Button>
      </div>

      {zones.map((g) => {
        const items = byZone.get(g.id)!;
        const isOpen = open.has(g.id);
        const quota = zoneQuota(g);
        const filled = zoneFilled(g);
        const allOn = items.every((s) => selected.has(s.c.id));
        return (
          <section
            key={g.id}
            className="overflow-hidden rounded-card border border-border bg-background"
          >
            <div className="flex flex-wrap items-center gap-3 bg-primary-subtle px-5 py-3 text-primary-hover">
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
                <span className="text-base font-medium">{g.zone}</span>
                <span className="text-sm font-normal text-primary-hover/70">
                  {g.area} · {g.shift}
                </span>
              </button>
              <div className="flex items-center gap-2">
                <div className="relative h-2 w-24 overflow-hidden rounded-pill bg-primary-soft">
                  <div
                    className="absolute inset-y-0 left-0 rounded-pill bg-primary"
                    style={{ width: `${quota ? (filled / quota) * 100 : 100}%` }}
                  />
                  <div
                    className="absolute inset-y-0 rounded-pill bg-fuchsia-400/70"
                    style={{
                      left: `${quota ? (filled / quota) * 100 : 100}%`,
                      width: `${quota ? (items.length / quota) * 100 : 0}%`,
                    }}
                  />
                </div>
                <span className="inline-flex justify-center rounded-pill bg-primary-soft px-2.5 py-0.5 text-xs font-medium tabular-nums">
                  {filled} + {items.length} suggested / {quota}
                </span>
              </div>
              <Button variant="brand" size="ds-sm" type="button" onClick={() => place(items)}>
                Confirm zone ({items.length})
              </Button>
            </div>
            {isOpen && (
              <table className="w-full text-sm">
                <thead className="bg-muted text-xs text-neutral-muted">
                  <tr className="text-left">
                    <th className="w-12 px-4 py-3">
                      <input
                        type="checkbox"
                        aria-label={`Select all suggested for ${g.zone}`}
                        checked={allOn}
                        onChange={() =>
                          setSelected((s) => {
                            const n = new Set(s);
                            for (const it of items) {
                              if (allOn) n.delete(it.c.id);
                              else n.add(it.c.id);
                            }
                            return n;
                          })
                        }
                        className="h-4 w-4 accent-primary"
                      />
                    </th>
                    <th className="px-3 py-3 font-medium">ID</th>
                    <th className="px-3 py-3 font-medium">Staff / Applicant</th>
                    <th className="px-3 py-3 font-medium">Role</th>
                    <th className="px-3 py-3 font-medium">Score</th>
                    <th className="px-3 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.map((s) => (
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
                          onOpen={() => navigate({ to: "/applicants/$id", params: { id: s.c.id } })}
                        />
                      </td>
                      <td className="px-3 py-3">{s.role}</td>
                      <td className="px-3 py-3">
                        <TierChip c={s.c} />
                      </td>
                      <td className="px-3 py-3 text-right">
                        <Button
                          variant="brand-outline"
                          size="ds-sm"
                          type="button"
                          onClick={() => place([s])}
                        >
                          Confirm
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        );
      })}

      {preview.joined.length > 0 && (
        <section className="overflow-hidden rounded-card border border-border bg-background">
          <div className="flex flex-wrap items-center gap-3 bg-muted px-5 py-3">
            <span className="mr-auto text-base font-medium">No open zone place</span>
            <span className="text-sm text-neutral-muted">
              {preview.joined.length} {preview.joined.length === 1 ? "person" : "people"}: their
              role is full in every zone.{" "}
              <Link to="/zones" className="font-medium text-primary hover:underline">
                Add a zone or raise a need
              </Link>
            </span>
          </div>
          <table className="w-full text-sm">
            <tbody className="divide-y divide-border">
              {preview.joined.map((j) => (
                <tr key={j.candidate.id}>
                  <td className="w-12 px-4 py-3" />
                  <td className="px-3 py-3 text-neutral-muted">{j.candidate.staffId}</td>
                  <td className="px-3 py-3">
                    <Applicant
                      c={j.candidate}
                      onOpen={() =>
                        navigate({ to: "/applicants/$id", params: { id: j.candidate.id } })
                      }
                    />
                  </td>
                  <td className="px-3 py-3">{j.role}</td>
                  <td className="px-3 py-3">
                    <TierChip c={j.candidate} />
                  </td>
                  <td />
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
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

function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-primary-soft bg-background/80 px-6 py-12 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-pill bg-primary-subtle text-primary">
        <MapPin className="h-5 w-5" />
      </span>
      <p className="text-base font-semibold">{title}</p>
      <p className="max-w-md text-sm text-neutral-muted">{body}</p>
      {action}
    </div>
  );
}
