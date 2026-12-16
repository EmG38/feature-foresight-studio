import { useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowUp, ChevronDown } from "lucide-react";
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
  /** Leave both out for a table without checkboxes. */
  selected?: Set<string>;
  onSelected?: (next: Set<string>) => void;
  actions: (c: Candidate) => ReactNode;
  /** Room for three buttons in Actions. */
  wideActions?: boolean;
  /** A short grey line under the name, like "Already joined". */
  note?: (c: Candidate) => string | undefined;
  /** Set when these people are in, or suggested for, one zone. */
  zone?: ZoneGroup | undefined;
  /** Just promoted after someone above the cut line left. */
  movedUp?: Set<string> | undefined;
  /** Under the cut line: ranked, folded away until asked for. */
  backups?:
    | {
        people: Candidate[];
        actions: (c: Candidate) => ReactNode;
        /** Who else they could step in for, like "shared by 5 zones". */
        note?: string | undefined;
        /** A search found someone in here. */
        forceOpen?: boolean | undefined;
        /** Off where the same people are also listed, and can be ticked, further down. */
        selectable?: boolean | undefined;
        rowNote?: ((c: Candidate) => string | undefined) | undefined;
      }
    | undefined;
}

const NONE = new Set<string>();

/** The one table of every AI view: checkbox, ID, Applicant, Score, Actions, then the backups. */
export function ApplicantTable({
  label,
  role,
  people,
  selected = NONE,
  onSelected,
  actions,
  wideActions = false,
  note,
  zone,
  movedUp,
  backups,
}: Props) {
  const [expanded, setExpanded] = useState(false);
  const spare = backups?.people ?? [];
  const open = expanded || !!backups?.forceOpen;
  const on = people.filter((c) => selected.has(c.id)).length;
  const set = (list: Candidate[], add: boolean) => {
    const n = new Set(selected);
    for (const c of list) {
      if (add) n.add(c.id);
      else n.delete(c.id);
    }
    onSelected?.(n);
  };
  if (people.length === 0 && spare.length === 0) return null;
  return (
    <TooltipProvider delayDuration={350}>
      <div className="overflow-x-auto">
        <table
          className={cn(
            "w-full table-fixed text-sm",
            wideActions ? "min-w-[800px]" : onSelected ? "min-w-[720px]" : "min-w-[600px]",
          )}
        >
          <thead
            className={cn(
              "bg-muted text-xs text-neutral-muted",
              people.length === 0 && !open && "sr-only",
            )}
          >
            <tr className="text-left">
              <th className={cn("py-3", onSelected ? "w-12 px-4" : "w-3")}>
                {onSelected && people.length > 0 && (
                  <SelectAllCheckbox
                    label={label}
                    selected={on}
                    total={people.length}
                    onChange={() => set(people, on < people.length)}
                  />
                )}
              </th>
              <th className="w-[16%] px-3 py-3 font-medium">ID</th>
              <th className="px-3 py-3 font-medium">Applicant</th>
              <th className="w-[22%] px-3 py-3 font-medium">
                <ScoreHeading />
              </th>
              <th
                className={cn(
                  "px-3 py-3 font-medium",
                  wideActions ? "w-84" : onSelected ? "w-64" : "w-52",
                )}
              >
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
                onToggle={onSelected && (() => set([c], !selected.has(c.id)))}
                actions={actions(c)}
                note={note?.(c)}
                zone={zone}
                movedUp={movedUp?.has(c.id)}
              />
            ))}
          </tbody>
          {spare.length > 0 && (
            <tbody className="divide-y divide-border border-t border-border">
              <tr>
                <td colSpan={5} className="p-0">
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setExpanded(!open)}
                    className="flex w-full items-center gap-2 bg-muted/70 px-4 py-2.5 text-left text-[13px] hover:bg-muted"
                  >
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 text-neutral-muted transition-transform",
                        !open && "-rotate-90",
                      )}
                    />
                    <span className="font-medium">Backups ({spare.length}), ranked</span>
                    {backups?.note && <span className="text-neutral-muted">· {backups.note}</span>}
                  </button>
                </td>
              </tr>
              {open &&
                spare.map((c) => (
                  <Row
                    key={c.id}
                    c={c}
                    role={role}
                    selected={backups?.selectable !== false && selected.has(c.id)}
                    onToggle={
                      !onSelected || backups?.selectable === false
                        ? undefined
                        : () => set([c], !selected.has(c.id))
                    }
                    actions={backups!.actions(c)}
                    note={backups?.rowNote?.(c)}
                  />
                ))}
            </tbody>
          )}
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
  note,
  movedUp = false,
}: {
  c: Candidate;
  role: Role;
  selected: boolean;
  onToggle?: (() => void) | undefined;
  actions: ReactNode;
  zone?: ZoneGroup | undefined;
  note?: string | undefined;
  movedUp?: boolean | undefined;
}) {
  const navigate = useNavigate();
  const [detailsOpen, setDetailsOpen] = useState(false);
  return (
    <tr className={cn("hover:bg-muted/60", selected && "bg-primary-subtle")}>
      <td className={cn("py-3", onToggle && "px-4")}>
        {onToggle && (
          <input
            type="checkbox"
            aria-label={`Select ${c.name}`}
            checked={selected}
            onChange={onToggle}
            className="h-4 w-4 accent-primary"
          />
        )}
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
        {note && <span className="ml-10.5 block text-xs text-neutral-muted">{note}</span>}
        {movedUp && (
          <span className="ml-10.5 mt-0.5 flex items-center gap-1 text-xs text-primary">
            <ArrowUp className="h-3 w-3" /> Moved up from backups
          </span>
        )}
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
