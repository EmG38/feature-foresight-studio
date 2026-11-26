import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";
import { TierChip } from "@/components/admin/TierChip";
import { initials, type JoinedEntry, type Role } from "@/lib/crew-match/data";

interface Props {
  joined: JoinedEntry[];
  /** Split into zones for one role, or every role waiting when omitted. */
  onSplit: (role?: Role) => void;
}

/**
 * Accepted for a role but not placed into a zone yet. Split into zones is re-runnable any time —
 * e.g. a new zone was just added, or more people joined since the last run — and only ever
 * consumes this pool; it never touches anyone already placed (see the Placed table below).
 */
export function JoinedSection({ joined, onSplit }: Props) {
  const [open, setOpen] = useState(true);
  const byRole = new Map<Role, JoinedEntry[]>();
  for (const e of joined) byRole.set(e.role, [...(byRole.get(e.role) ?? []), e]);
  if (joined.length === 0) return null;
  return (
    <section className="mb-4 overflow-hidden rounded-card border border-primary-soft bg-primary-subtle">
      <header className="flex items-center gap-2 px-5 py-3.5">
        <ScoringSpark className="h-4 w-4 shrink-0 text-primary" />
        <h2 className="text-base font-semibold text-primary-hover">
          {joined.length} awaiting zone assignment
        </h2>
        <Button
          variant="brand"
          size="ds-sm"
          type="button"
          onClick={() => onSplit()}
          className="ml-auto shrink-0"
        >
          Split all into zones
        </Button>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={open ? "Collapse" : "Expand"}
          className="rounded p-1 text-primary-hover hover:bg-primary-soft"
        >
          <ChevronDown
            className={cn("h-4 w-4 transition-transform duration-200", open && "rotate-180")}
          />
        </button>
      </header>
      {open && (
        <div className="divide-y divide-primary-soft border-t border-primary-soft">
          {[...byRole.entries()].map(([role, entries]) => (
            <div key={role} className="px-5 py-3.5">
              <div className="flex items-center gap-3">
                <h3 className="text-sm font-semibold">
                  {role}{" "}
                  <span className="font-normal text-neutral-muted">({entries.length} waiting)</span>
                </h3>
                <Button
                  variant="neutral"
                  size="ds-sm"
                  type="button"
                  onClick={() => onSplit(role)}
                  className="ml-auto"
                >
                  Split into zones
                </Button>
              </div>
              <ul className="mt-2 divide-y divide-primary-soft/60">
                {entries.map((e) => (
                  <JoinedRow key={e.candidate.id} entry={e} />
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function JoinedRow({ entry: e }: { entry: JoinedEntry }) {
  const navigate = useNavigate();
  const openProfile = () => navigate({ to: "/applicants/$id", params: { id: e.candidate.id } });
  return (
    <li
      className="cursor-pointer py-2.5 transition-colors hover:bg-background/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40"
      onClick={openProfile}
      onKeyDown={(ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          openProfile();
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={`Open profile for ${e.candidate.name}`}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-pill bg-background text-xs font-semibold text-primary">
          {initials(e.candidate.name)}
        </div>
        <div className="min-w-0 flex-1 basis-48">
          <div className="text-sm font-medium">
            <span className="mr-1.5 text-xs font-normal text-neutral-subtle">
              {e.candidate.staffId}
            </span>
            {e.candidate.name}
          </div>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <TierChip c={e.candidate} role={e.role} />
        </div>
      </div>
    </li>
  );
}
