import { useState, type ReactNode } from "react";
import { MapPinOff, type LucideIcon } from "lucide-react";
import { FoldButton } from "./Fold";
import { foldOnClick } from "./fold-click";
import { cn } from "@/lib/utils";
import type { Candidate, Role } from "@/lib/crew-match/data";
import { ApplicantTable } from "./ApplicantTable";
import { SelectRows } from "./BulkToolbar";
import { RoleHeader } from "./RoleHeader";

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
}: Props) {
  const [expanded, setExpanded] = useState(defaultOpen);
  /** Role lists folded by hand (each opens and folds on its own). */
  const [folded, setFolded] = useState<Set<string>>(new Set());
  const total = byRole.reduce((n, g) => n + g.candidates.length, 0);
  const shown = byRole;
  const open = total > 0 && (expanded || forceOpen);
  return (
    <section
      aria-label={name}
      className="overflow-hidden rounded-card border border-[#E9E3FF] bg-background"
    >
      <div
        onClick={foldOnClick(() => setExpanded(!open), total === 0)}
        className={cn(
          "flex min-h-15 flex-wrap items-center gap-3 bg-brand-0 px-5 py-3",
          open && "border-b border-[#E9E3FF]",
          total > 0 && "cursor-pointer select-none",
        )}
      >
        {/* One line, like the zone headers above: the name, then the muted text, wrapping only
            when there isn't room. */}
        <div className="flex min-w-72 flex-1 items-start gap-2 text-left">
          <Icon className="mt-1 h-4 w-4 shrink-0 text-neutral-muted" />
          <span className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-base font-bold text-[#3B0764]">
              {name} ({total})
            </span>
            <span className="text-sm text-neutral-muted">{subtitle}</span>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
        <FoldButton
          open={open}
          onToggle={() => setExpanded(!open)}
          name={name}
          disabled={total === 0}
          reason={none}
        />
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
                people={candidates.length}
                open={!folded.has(role)}
                bare={folded.has(role)}
                onToggle={() =>
                  setFolded((f) => {
                    const next = new Set(f);
                    if (next.has(role)) next.delete(role);
                    else next.add(role);
                    return next;
                  })
                }
                select={
                  <SelectRows
                    label={`Select all ${name.toLowerCase()} ${role}`}
                    people={candidates}
                    selected={selected}
                    onSelected={onSelected}
                  />
                }
              />
              {!folded.has(role) && (
                <ApplicantTable
                  role={role}
                  people={candidates}
                  selected={selected}
                  onSelected={onSelected}
                  actions={rowActions}
                  shiftOf={shiftOf}
                  joinedOf={joinedOf}
                />
              )}
            </section>
          ))}
        </div>
      )}
    </section>
  );
}
