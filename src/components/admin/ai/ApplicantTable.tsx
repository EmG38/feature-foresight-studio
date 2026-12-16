import { useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ApplicantDetailDialog } from "@/components/admin/ApplicantDetailDialog";
import { ScoreHeading, TierChip } from "@/components/admin/TierChip";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  LOW_SCORE,
  initials,
  type Candidate,
  type Role,
  type ZoneGroup,
} from "@/lib/crew-match/data";
import { whyPerson } from "@/lib/crew-match/score";
import { SelectAllCheckbox } from "./BulkToolbar";

interface Props {
  /** Read out for the header checkbox, like "Select all in Usher". */
  label: string;
  role: Role;
  people: Candidate[];
  selected: Set<string>;
  onSelected: (next: Set<string>) => void;
  actions: (c: Candidate) => ReactNode;
  /** Room for three buttons in Actions. */
  wideActions?: boolean;
  /** Set when these people are in, or suggested for, one zone. */
  zone?: ZoneGroup | undefined;
}

/** The one table of every AI view: checkbox, ID, Applicant, Score, Actions. */
export function ApplicantTable({
  label,
  role,
  people,
  selected,
  onSelected,
  actions,
  wideActions = false,
  zone,
}: Props) {
  const on = people.filter((c) => selected.has(c.id)).length;
  const set = (list: Candidate[], add: boolean) => {
    const n = new Set(selected);
    for (const c of list) {
      if (add) n.add(c.id);
      else n.delete(c.id);
    }
    onSelected(n);
  };
  if (people.length === 0) return null;
  return (
    <TooltipProvider delayDuration={350}>
      <div className="overflow-x-auto">
        <table
          className={cn(
            "w-full table-fixed text-sm",
            wideActions ? "min-w-[800px]" : "min-w-[720px]",
          )}
        >
          <thead className="bg-muted text-xs text-neutral-muted">
            <tr className="text-left">
              <th className="w-12 px-4 py-3">
                <SelectAllCheckbox
                  label={label}
                  selected={on}
                  total={people.length}
                  onChange={() => set(people, on < people.length)}
                />
              </th>
              <th className="w-[16%] px-3 py-3 font-medium">ID</th>
              <th className="px-3 py-3 font-medium">Applicant</th>
              <th className="w-[22%] px-3 py-3 font-medium">
                <ScoreHeading />
              </th>
              <th className={cn("px-3 py-3 font-medium", wideActions ? "w-84" : "w-64")}>
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {people.map((c) => (
              <Row
                key={c.id}
                c={c}
                role={role}
                selected={selected.has(c.id)}
                onToggle={() => set([c], !selected.has(c.id))}
                actions={actions(c)}
                zone={zone}
              />
            ))}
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
  actions,
  zone,
}: {
  c: Candidate;
  role: Role;
  selected: boolean;
  onToggle: () => void;
  actions: ReactNode;
  zone?: ZoneGroup | undefined;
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
              {c.name}
            </button>
          </TooltipTrigger>
          <TooltipContent side="top" align="start" className="bg-neutral-950 px-3 py-2 text-white">
            {whyPerson(c, role)}
          </TooltipContent>
        </Tooltip>
      </td>
      <td className="px-3 py-3">
        <TierChip c={c} onClick={c.score != null ? () => setDetailsOpen(true) : undefined} />
        <ApplicantDetailDialog
          open={detailsOpen}
          onOpenChange={setDetailsOpen}
          candidate={c}
          role={role}
          zone={zone}
        />
      </td>
      <td className="px-3 py-3">
        <div className="flex gap-2">{actions}</div>
      </td>
    </tr>
  );
}

/** "Reject all below 40% (N)" for a page, zone, role or the unassigned bar. Hidden when nobody is. */
export function LowScoreButton({
  count,
  size = "ds-sm",
  className,
  onClick,
}: {
  count: number;
  size?: "ds-sm" | "ds-md";
  className?: string;
  onClick: () => void;
}) {
  if (count === 0) return null;
  return (
    <Button
      variant="danger-outline"
      size={size}
      type="button"
      onClick={onClick}
      className={className}
    >
      Reject all below {LOW_SCORE}% ({count})
    </Button>
  );
}
