import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Users } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { acceptedLabel } from "@/lib/crew-match/data";
import { useCrewMatch } from "@/lib/crew-match/context";
import { Chip } from "@/components/admin/Chip";
import { EmptyState, NoMatches } from "@/components/admin/EmptyState";
import { cn } from "@/lib/utils";
import { BulkToolbar, SelectAllCheckbox } from "./BulkToolbar";
import { RoleName } from "./RoleName";
import { SearchBox } from "./SearchBox";
import { TagCell } from "./TagCell";
import { useTagPopup } from "./useTagPopup";
import { initials, type JoinedEntry, type MovedEntry, type Role } from "@/lib/crew-match/data";
import { dayLabel } from "@/lib/crew-match/copy";
import { applicantMeta } from "@/lib/crew-match/score";

interface Props {
  joined: JoinedEntry[];
  placed: MovedEntry[];
  /** Show only these people (the over-capacity banner's "Show them"). */
  only?: Set<string> | undefined;
}

/** Manual Joined table: everyone accepted, with their zone or a "No zone" chip (RS 9.4). */
export function ManualJoinedTable({ joined, placed, only }: Props) {
  const navigate = useNavigate();
  const { groups, tags, assignZone, unassignZone, removeJoined, editRole } = useCrewMatch();
  const tagging = useTagPopup();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [q, setQ] = useState("");
  const all = [
    ...joined.map((j) => ({
      c: j.candidate,
      role: j.role as string,
      zone: undefined as string | undefined,
      kept: !!j.keptWithoutZone,
      shift: j.shift,
      date: j.date,
      accepted: j.accepted,
    })),
    ...placed.map((p) => ({
      c: p.candidate,
      role: p.role,
      zone: p.zone,
      kept: false,
      shift: p.shift,
      date: p.date,
      accepted: p.accepted,
    })),
  ];
  const needle = q.trim().toLowerCase();
  const listed = only ? all.filter((r) => only.has(r.c.id)) : all;
  const rows = needle
    ? listed.filter(({ c }) => c.name.toLowerCase().includes(needle) || c.staffId.includes(needle))
    : listed;
  const picked = rows.filter((r) => selected.has(r.c.id));
  const ids = picked.map((r) => r.c.id);
  const done = () => setSelected(new Set());
  return (
    <div className="flex flex-col gap-4">
      <SearchBox value={q} onChange={setQ} disabled={all.length === 0} />
      <BulkToolbar
        kind="joined"
        ids={ids}
        groups={groups}
        roles={picked.map((r) => r.role as Role)}
        onAssign={(gid) => {
          assignZone(ids, gid);
          done();
        }}
        onUnassign={
          picked.some((r) => r.zone)
            ? () => {
                unassignZone(ids);
                done();
              }
            : undefined
        }
        onEditRole={(change) => {
          editRole(ids, change);
          done();
        }}
        onRemove={(reason) => {
          removeJoined(ids, reason);
          done();
        }}
      />
      {all.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No crew yet"
          body="Applicants you accept will appear here."
        />
      ) : rows.length === 0 ? (
        <NoMatches query={q} onClear={() => setQ("")} />
      ) : (
        <div className="overflow-x-auto rounded-card border border-border bg-background">
          <table className="w-full min-w-[920px] text-sm">
            <thead className="bg-muted text-xs text-neutral-muted">
              <tr className="text-left">
                <th className="w-12 px-4 py-3">
                  <SelectAllCheckbox
                    label="Select all"
                    selected={ids.length}
                    total={rows.length}
                    onChange={() =>
                      setSelected(
                        ids.length === rows.length ? new Set() : new Set(rows.map((r) => r.c.id)),
                      )
                    }
                  />
                </th>
                <th className="px-3 py-3 font-medium">ID</th>
                <th className="px-3 py-3 font-medium">Applicant</th>
                <th className="px-3 py-3 font-medium">Nationality</th>
                <th className="px-3 py-3 font-medium">Role</th>
                <th className="px-3 py-3 font-medium">Shift</th>
                <th className="px-3 py-3 font-medium">Zone</th>
                <th className="px-3 py-3 font-medium">Joined date</th>
                <th className="px-3 py-3 text-center font-medium">Tags</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map(({ c, role, zone, kept, shift, date, accepted }) => (
                <tr
                  key={c.id}
                  className={cn("hover:bg-muted/60", selected.has(c.id) && "bg-primary-subtle")}
                >
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label={`Select ${c.name}`}
                      checked={selected.has(c.id)}
                      onChange={() =>
                        setSelected((s) => {
                          const n = new Set(s);
                          if (n.has(c.id)) n.delete(c.id);
                          else n.add(c.id);
                          return n;
                        })
                      }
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
                  <td className="px-3 py-3">{c.nationality}</td>
                  <td className="px-3 py-3">
                    <RoleName role={role} />
                  </td>
                  <td className="px-3 py-3">{shift ?? applicantMeta(c.id, c.score).shift}</td>
                  <td className="px-3 py-3">
                    {zone ? (
                      zone
                    ) : kept ? (
                      <Chip>Kept without zone</Chip>
                    ) : (
                      <Chip tone="warning">No zone</Chip>
                    )}
                  </td>
                  <td className="px-3 py-3 text-neutral-muted">
                    <JoinedDate date={date} label={accepted ? acceptedLabel(accepted) : null} />
                  </td>
                  <td className="px-3 py-3 text-center">
                    <TagCell name={c.name} tag={tags[c.id]} onEdit={() => tagging.edit(c.id)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {tagging.popup}
    </div>
  );
}

/** The date, and on hover who accepted them and how. */
function JoinedDate({ date, label }: { date: Date; label: string | null }) {
  const text = dayLabel(date);
  if (!label) return <>{text}</>;
  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            className="cursor-help underline decoration-neutral-300 decoration-dotted underline-offset-4"
          >
            {text}
          </button>
        </TooltipTrigger>
        <TooltipContent className="bg-neutral-950 px-3 py-2 text-white">{label}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
