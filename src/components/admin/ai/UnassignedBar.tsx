import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Candidate, Role } from "@/lib/crew-match/data";
import { ApplicantTable } from "./ApplicantTable";
import { RoleHeader } from "./RoleHeader";

interface Props {
  byRole: { role: Role; candidates: Candidate[] }[];
  subtitle: string;
  defaultOpen: boolean;
  /** A search is on: always show the people it found. */
  forceOpen?: boolean;
  /** Bulk buttons for everyone in the bar. */
  actions?: ReactNode;
  rowActions: (c: Candidate) => ReactNode;
  /** The bulk button of one role. */
  roleActions?: (role: Role, people: Candidate[]) => ReactNode;
  selected: Set<string>;
  onSelected: (next: Set<string>) => void;
}

/** Last section of every AI view: people there is no place for, so nobody gets lost. */
export function UnassignedBar({
  byRole,
  subtitle,
  defaultOpen,
  forceOpen = false,
  actions,
  rowActions,
  roleActions,
  selected,
  onSelected,
}: Props) {
  const [expanded, setExpanded] = useState(defaultOpen);
  const open = expanded || forceOpen;
  const total = byRole.reduce((n, g) => n + g.candidates.length, 0);
  return (
    <section
      aria-label="Unassigned applicants"
      className="overflow-hidden rounded-card border border-border bg-background"
    >
      <div
        className={cn(
          "flex min-h-15 flex-wrap items-center gap-3 px-5 py-3",
          open && "border-b border-border",
        )}
      >
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setExpanded(!open)}
          className="flex min-w-72 flex-1 items-start gap-2 text-left"
        >
          <ChevronDown
            className={cn(
              "mt-1 h-4 w-4 shrink-0 text-neutral-muted transition-transform",
              !open && "-rotate-90",
            )}
          />
          <span>
            <span className="block text-base font-semibold">Unassigned ({total})</span>
            <span className="block text-sm text-neutral-muted">{subtitle}</span>
          </span>
        </button>
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      </div>
      {open && (
        <div className="flex flex-col gap-3 p-3">
          {byRole.map(({ role, candidates }) => (
            <section
              key={role}
              className="overflow-hidden rounded-lg border border-border bg-background"
            >
              <RoleHeader
                role={role}
                note={`${candidates.length} ${candidates.length === 1 ? "person" : "people"}`}
              >
                {roleActions?.(role, candidates)}
              </RoleHeader>
              <ApplicantTable
                label={`Select all unassigned ${role}`}
                role={role}
                people={candidates}
                selected={selected}
                onSelected={onSelected}
                actions={rowActions}
              />
            </section>
          ))}
        </div>
      )}
    </section>
  );
}
