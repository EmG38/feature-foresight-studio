import { useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ApplicantDetailDialog } from "@/components/admin/ApplicantDetailDialog";
import { ScoreHeading, TierChip } from "@/components/admin/TierChip";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { dayLabel } from "@/lib/crew-match/copy";
import { initials, type Candidate, type Role, type ZoneGroup } from "@/lib/crew-match/data";
import { applicantMeta, whyPerson } from "@/lib/crew-match/score";

interface Props {
  role: Role;
  people: Candidate[];
  selected: Set<string>;
  onSelected: (next: Set<string>) => void;
  /** The row's menu. */
  actions: (c: Candidate) => ReactNode;
  /** Their shift, when it isn't the one they applied for. */
  shiftOf?: ((c: Candidate) => string | undefined) | undefined;
  /** Joined: the day they joined. Without it the table shows the request date. */
  joinedOf?: ((c: Candidate) => Date | undefined) | undefined;
  /** Set when these people are in, or suggested for, one zone. */
  zone?: ZoneGroup | undefined;
  /** A short label after someone's name, like "Assigned". */
  badge?: ((c: Candidate) => ReactNode) | undefined;
  /** A small grey line under someone's name, like "From Zone 3". */
  note?: ((c: Candidate) => string | undefined) | undefined;
  /** AI lists: the columns fit the width, so there is no scrolling sideways. */
  fit?: boolean;
}

/**
 * The one table of every AI view: checkbox, ID, Applicant, date, Shift, Score, Actions.
 * The role header above it has the select-all checkbox.
 */
export function ApplicantTable({
  role,
  people,
  selected,
  onSelected,
  actions,
  shiftOf,
  joinedOf,
  zone,
  badge,
  note,
  fit = false,
}: Props) {
  const toggle = (id: string) => {
    const n = new Set(selected);
    if (!n.delete(id)) n.add(id);
    onSelected(n);
  };
  if (people.length === 0) return null;
  return (
    <TooltipProvider delayDuration={350}>
      <div className={fit ? undefined : "overflow-x-auto"}>
        <table className={cn("w-full table-fixed text-sm", !fit && "min-w-[760px]")}>
          <thead className="border-b border-[#E2E8F0] bg-white text-[13px] text-[#64748B]">
            <tr className="text-left">
              <th className="w-12 px-4 py-3">
                <span className="sr-only">Select</span>
              </th>
              <th className="w-[12%] px-3 py-3 font-medium">ID</th>
              <th className="px-3 py-3 font-medium">Applicant</th>
              <th className="w-[15%] px-3 py-3 font-medium">
                {joinedOf ? "Joined date" : "Request date"}
              </th>
              <th className="w-[13%] px-3 py-3 font-medium">Shift</th>
              <th className="w-[13%] px-3 py-3 font-medium">
                <ScoreHeading />
              </th>
              <th className="w-24 px-3 py-3 text-center font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {people.map((c) => {
              const meta = applicantMeta(c.id, c.score);
              const joined = joinedOf?.(c);
              return (
                <Row
                  key={c.id}
                  c={c}
                  role={role}
                  selected={selected.has(c.id)}
                  onToggle={() => toggle(c.id)}
                  shift={shiftOf?.(c) ?? c.shift ?? meta.shift}
                  date={joinedOf ? (joined ? dayLabel(joined) : "–") : meta.requestDate}
                  actions={actions(c)}
                  zone={zone}
                  badge={badge?.(c)}
                  note={note?.(c)}
                />
              );
            })}
          </tbody>
        </table>
      </div>
    </TooltipProvider>
  );
}

function Row({
  c,
  role,
  selected,
  onToggle,
  date,
  shift,
  actions,
  zone,
  badge,
  note,
}: {
  c: Candidate;
  role: Role;
  selected: boolean;
  onToggle: () => void;
  date: string;
  shift: string;
  actions: ReactNode;
  zone?: ZoneGroup | undefined;
  badge?: ReactNode;
  note?: string | undefined;
}) {
  const navigate = useNavigate();
  const [detailsOpen, setDetailsOpen] = useState(false);
  return (
    <tr className="hover:bg-[#F8FAFC]">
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
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={() => navigate({ to: "/applicants/$id", params: { id: c.id } })}
              className="flex items-center gap-2.5 text-left font-medium hover:text-primary"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-pill bg-primary-subtle text-xs font-semibold text-primary">
                {initials(c.name)}
              </span>
              {note ? (
                <span className="flex flex-col">
                  <span>
                    {c.name}
                    {badge}
                  </span>
                  <span className="text-xs font-normal text-neutral-muted">{note}</span>
                </span>
              ) : (
                <>
                  {c.name}
                  {badge}
                </>
              )}
            </button>
          </TooltipTrigger>
          <TooltipContent side="top" align="start" className="bg-neutral-950 px-3 py-2 text-white">
            {whyPerson(c, role)}
          </TooltipContent>
        </Tooltip>
      </td>
      <td className="whitespace-nowrap px-3 py-3">{date}</td>
      <td className="px-3 py-3">{shift}</td>
      <td className="px-3 py-3">
        <TierChip c={c} onClick={() => setDetailsOpen(true)} />
        <ApplicantDetailDialog
          open={detailsOpen}
          onOpenChange={setDetailsOpen}
          candidate={c}
          role={role}
          shift={shift}
          zone={zone}
        />
      </td>
      <td className="px-3 py-3">
        <div className="flex justify-center">{actions}</div>
      </td>
    </tr>
  );
}
