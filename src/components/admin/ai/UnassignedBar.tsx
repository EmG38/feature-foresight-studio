import { useState, type ReactNode } from "react";
import { ChevronDown, MapPinOff } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Candidate, Role } from "@/lib/crew-match/data";
import { ApplicantTable } from "./ApplicantTable";

interface Props {
  byRole: { role: Role; candidates: Candidate[] }[];
  subtitle: string;
  /** Off where the view has no zones: people are left over from a role, not from a zone. */
  zones?: boolean;
  defaultOpen: boolean;
  /** A search is on: always show the people it found. */
  forceOpen?: boolean;
  /** Bulk buttons for everyone in the bar. */
  actions: ReactNode;
  roleActions: (people: Candidate[]) => ReactNode;
  rowActions: (c: Candidate) => ReactNode;
  /** Room for three buttons per row. */
  wideActions?: boolean;
  selected: Set<string>;
  onSelected: (next: Set<string>) => void;
}

/** Last section of every AI view: people there is no place for, so nobody gets lost. */
export function UnassignedBar({
  byRole,
  subtitle,
  zones = true,
  defaultOpen,
  forceOpen = false,
  actions,
  roleActions,
  rowActions,
  wideActions = false,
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
          <MapPinOff className="mt-1 h-4 w-4 shrink-0 text-neutral-muted" />
          <span>
            <span className="flex flex-wrap items-center gap-2 text-base font-semibold">
              Unassigned · no {zones ? "zone" : "open"} place ({total})
              {zones && (
                <span className="rounded-pill bg-warning-100 px-2.5 py-0.5 text-xs font-medium text-warning-700">
                  No zone
                </span>
              )}
            </span>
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
              <div className="flex min-h-14 flex-wrap items-center gap-3 bg-primary-subtle px-5 py-3 text-primary-hover">
                <span className="mr-auto text-base font-medium">
                  {role}{" "}
                  <span className="font-normal text-primary-hover/70">
                    ({candidates.length} without a place)
                  </span>
                </span>
                {roleActions(candidates)}
              </div>
              <ApplicantTable
                label={`Select all unassigned ${role}`}
                role={role}
                people={candidates}
                selected={selected}
                onSelected={onSelected}
                actions={rowActions}
                wideActions={wideActions}
              />
            </section>
          ))}
        </div>
      )}
    </section>
  );
}
