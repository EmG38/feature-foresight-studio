import { useState } from "react";
import { Lock, LockOpen, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ApplicantTable } from "@/components/admin/ai/ApplicantTable";
import { RoleHeader } from "@/components/admin/ai/RoleHeader";
import type { Candidate } from "@/lib/crew-match/data";
import {
  swapOutFor,
  type Plan,
  type PlanCell,
  type PlanPerson,
  type PlanView,
} from "@/lib/crew-match/plan";

interface Props {
  cell: PlanCell;
  plan: Plan;
  view: PlanView;
  onClose: () => void;
  onRemove: (p: PlanPerson) => void;
  onLock: (id: string) => void;
  /** Put them in this cell, making room first when it's full. */
  onPut: (p: PlanPerson) => void;
}

/** How many search results to list at once. */
const FOUND = 6;

/** One zone and role of the draft: who is in, who could step in, and a search over everyone waiting. */
export function CellPanel({ cell, plan, view, onClose, onRemove, onLock, onPut }: Props) {
  const [q, setQ] = useState("");
  const backups = view.backups.filter((p) => p.role === cell.role);
  const needle = q.trim().toLowerCase().replace(/^#/, "");
  const found = needle
    ? view.backups.filter(
        (p) =>
          p.c.name.toLowerCase().includes(needle) || p.c.staffId.replace("#", "").includes(needle),
      )
    : [];
  const out = swapOutFor(plan, cell);
  const person = (c: Candidate) => view.people.get(c.id)!;
  const appliedAs = (c: Candidate) => {
    const { role } = person(c);
    return role === cell.role ? undefined : `Applied as ${role}`;
  };
  const put = (c: Candidate) => (
    <Button
      variant="brand-outline"
      size="ds-sm"
      type="button"
      disabled={out === "locked"}
      title={
        out === "open"
          ? "Fills an open place"
          : out === "locked"
            ? "Unlock or remove someone first"
            : `Replaces ${out.c.name} (${out.c.score})`
      }
      onClick={() => onPut(person(c))}
    >
      {out === "open" ? "Add" : "Swap in"}
    </Button>
  );
  const inPlace = (c: Candidate) => {
    const locked = plan.locked.includes(c.id);
    const Icon = locked ? Lock : LockOpen;
    return (
      <>
        <Button
          variant={locked ? "brand-outline" : "neutral"}
          size="ds-sm"
          type="button"
          aria-pressed={locked}
          title={locked ? "Stays here when you fill again" : "Keep them here when you fill again"}
          onClick={() => onLock(c.id)}
        >
          <Icon className="h-3.5 w-3.5" /> {locked ? "Locked" : "Lock"}
        </Button>
        <Button
          variant="danger-outline"
          size="ds-sm"
          type="button"
          title="Take them out of this place"
          onClick={() => onRemove(person(c))}
        >
          Remove
        </Button>
      </>
    );
  };
  return (
    <section aria-label={`${cell.group.zone} · ${cell.role}`}>
      <RoleHeader
        role={cell.role}
        quota={cell.quota}
        filled={cell.total}
        panel={{ zone: cell.group.zone, onClose }}
      />
      {cell.people.length === 0 && (
        <p className="border-t border-border px-1 py-4 text-sm text-neutral-muted">
          {cell.gap === 0
            ? "This role was already full before the plan."
            : "No one is in this place yet."}
        </p>
      )}
      <ApplicantTable
        label={`${cell.role} in ${cell.group.zone}`}
        role={cell.role}
        people={cell.people.map((p) => p.c)}
        zone={cell.group}
        note={(c) => (person(c).joined ? "Already joined" : appliedAs(c))}
        actions={inPlace}
        backups={{
          people: backups.map((p) => p.c),
          actions: put,
          note:
            out !== "open" && out !== "locked"
              ? `swapping in replaces ${out.c.name} (${out.c.score})`
              : undefined,
          rowNote: (c) => (plan.out.includes(c.id) ? "Removed from the plan" : undefined),
        }}
      />
      <div className="border-t border-border pt-4">
        <label className="flex h-10 max-w-sm items-center gap-2 rounded-lg border border-border px-3 text-sm">
          <Search className="h-4 w-4 text-neutral-subtle" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Add anyone from Pending by Name/ID"
            className="flex-1 bg-transparent outline-none"
          />
        </label>
        {needle && found.length === 0 && (
          <p className="pt-3 text-sm text-neutral-muted">
            No one outside the plan matches '{q.trim()}'.
          </p>
        )}
        {found.length > 0 && (
          <div className="pt-3">
            <ApplicantTable
              label="Search results"
              role={cell.role}
              people={found.slice(0, FOUND).map((p) => p.c)}
              note={appliedAs}
              actions={put}
            />
          </div>
        )}
        {found.length > FOUND && (
          <p className="pt-2 text-[13px] text-neutral-muted">
            {found.length - FOUND} more. Keep typing to narrow it down.
          </p>
        )}
      </div>
    </section>
  );
}
