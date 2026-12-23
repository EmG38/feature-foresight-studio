import { useState, type ReactNode } from "react";
import { ChevronDown, MapPinOff, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Candidate, Role } from "@/lib/crew-match/data";
import { ApplicantTable } from "./ApplicantTable";
import { SelectRows } from "./BulkToolbar";
import { RoleHeader } from "./RoleHeader";
import { ScoreBelowFilter } from "./RejectByScoreButton";

interface Props {
  byRole: { role: Role; candidates: Candidate[] }[];
  /** "No matching role" where there are no zones. */
  name?: string;
  icon?: LucideIcon;
  subtitle: string;
  /** Why it can't be opened when nobody is in it. */
  none?: string;
  defaultOpen: boolean;
  /** A search is on: always show the people it found. */
  forceOpen?: boolean;
  /** Bulk buttons for everyone in the bar. */
  actions?: ReactNode;
  rowActions: (c: Candidate) => ReactNode;
  shiftOf?: ((c: Candidate) => string | undefined) | undefined;
  /** Joined: the day they joined. Without it the tables show the request date. */
  joinedOf?: ((c: Candidate) => Date | undefined) | undefined;
  selected: Set<string>;
  onSelected: (next: Set<string>) => void;
  /** Pending: a Score below filter, so the admin can select low scores and reject them. */
  scoreFilter?: boolean;
}

/**
 * Last section of every AI view: people there is no place for, so nobody gets lost. It stays, with its
 * buttons off, when nobody is in it.
 */
export function UnassignedBar({
  byRole,
  name = "Unassigned",
  icon: Icon = MapPinOff,
  subtitle,
  none = "No one is unassigned",
  defaultOpen,
  forceOpen = false,
  actions,
  rowActions,
  shiftOf,
  joinedOf,
  selected,
  onSelected,
  scoreFilter = false,
}: Props) {
  const [expanded, setExpanded] = useState(defaultOpen);
  const [below, setBelow] = useState<number | null>(null);
  const total = byRole.reduce((n, g) => n + g.candidates.length, 0);
  const shown =
    below === null
      ? byRole
      : byRole
          .map((g) => ({
            ...g,
            candidates: g.candidates.filter((c) => c.score != null && c.score < below),
          }))
          .filter((g) => g.candidates.length > 0);
  const low = shown.flatMap((g) => g.candidates.map((c) => c.id));
  const open = total > 0 && (expanded || forceOpen || below !== null);
  const allPicked = low.length > 0 && low.every((id) => selected.has(id));
  return (
    <section
      aria-label={name}
      className="overflow-hidden rounded-card border border-[#E9E3FF] bg-background"
    >
      <div
        className={cn(
          "flex min-h-15 flex-wrap items-center gap-3 bg-[#F4F0FF] px-5 py-3",
          open && "border-b border-[#E9E3FF]",
        )}
      >
        <button
          type="button"
          aria-expanded={open}
          disabled={total === 0}
          title={total === 0 ? none : undefined}
          onClick={() => setExpanded(!open)}
          className="flex min-w-72 flex-1 items-start gap-2 text-left disabled:cursor-not-allowed"
        >
          <ChevronDown
            className={cn(
              "mt-1 h-4 w-4 shrink-0 text-neutral-muted transition-transform",
              !open && "-rotate-90",
            )}
          />
          <Icon className="mt-1 h-4 w-4 shrink-0 text-neutral-muted" />
          <span>
            <span className="block text-base font-bold text-[#3B0764]">
              {name} ({total})
            </span>
            <span className="block text-sm text-neutral-muted">{subtitle}</span>
          </span>
        </button>
        <div className="flex flex-wrap items-center gap-2">
          {scoreFilter && (
            <ScoreBelowFilter
              value={below}
              onChange={setBelow}
              off={total === 0 ? none : undefined}
            />
          )}
          {actions}
        </div>
      </div>
      {open && below !== null && (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 pt-3 text-sm text-neutral-muted">
          <span>
            <span className="font-semibold text-[#121212] tabular-nums">{low.length}</span>{" "}
            {low.length === 1 ? "applicant" : "applicants"} here scored below {below}.
          </span>
          {low.length > 0 &&
            (allPicked ? (
              <button
                type="button"
                onClick={() => {
                  const n = new Set(selected);
                  for (const id of low) n.delete(id);
                  onSelected(n);
                }}
                className="font-medium text-primary hover:underline"
              >
                Clear selection
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSelected(new Set([...selected, ...low]))}
                className="font-medium text-primary hover:underline"
              >
                Select all {low.length}
              </button>
            ))}
          <button
            type="button"
            onClick={() => setBelow(null)}
            className="font-medium text-primary hover:underline"
          >
            Show everyone
          </button>
        </p>
      )}
      {open && (
        <div className="flex flex-col gap-3 p-3">
          {shown.map(({ role, candidates }) => (
            <section
              key={role}
              className="overflow-hidden rounded-lg border border-border bg-background"
            >
              <RoleHeader
                role={role}
                select={
                  <SelectRows
                    label={`Select all ${name.toLowerCase()} ${role}`}
                    people={candidates}
                    selected={selected}
                    onSelected={onSelected}
                  />
                }
              />
              <ApplicantTable
                role={role}
                people={candidates}
                selected={selected}
                onSelected={onSelected}
                actions={rowActions}
                shiftOf={shiftOf}
                joinedOf={joinedOf}
              />
            </section>
          ))}
        </div>
      )}
    </section>
  );
}
