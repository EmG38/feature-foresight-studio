import { useState, type ReactNode } from "react";
import { ChevronDown, MapPinOff, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Candidate, Role } from "@/lib/crew-match/data";
import { ApplicantTable } from "./ApplicantTable";
import { SelectRows } from "./BulkToolbar";
import { RoleHeader } from "./RoleHeader";
import { RejectByScoreButton } from "./RejectByScoreButton";
import { RejectDialog, type ByScore } from "./RejectDialog";
import { useCrewMatch } from "@/lib/crew-match/context";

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
  /** Pending: a "Reject by score" button for everyone in here. */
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
  const [byScore, setByScore] = useState<ByScore | null>(null);
  const { rejectMany } = useCrewMatch();
  const total = byRole.reduce((n, g) => n + g.candidates.length, 0);
  const shown = byRole;
  const open = total > 0 && (expanded || forceOpen);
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
            <RejectByScoreButton
              off={total === 0 ? none : undefined}
              onPick={(start) => setByScore({ people: byRole.flatMap((g) => g.candidates), start })}
            />
          )}
          {actions}
        </div>
      </div>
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
      <RejectDialog
        open={!!byScore}
        byScore={byScore}
        onClose={() => setByScore(null)}
        onReject={(reason, ids) => {
          rejectMany(ids, reason);
          onSelected(new Set([...selected].filter((id) => !ids.includes(id))));
        }}
      />
    </section>
  );
}
