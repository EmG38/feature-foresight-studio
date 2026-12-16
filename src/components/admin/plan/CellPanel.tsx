import { useState, type ReactNode } from "react";
import { Lock, LockOpen, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { ApplicantDetailDialog } from "@/components/admin/ApplicantDetailDialog";
import { TierChip } from "@/components/admin/TierChip";
import { cn } from "@/lib/utils";
import type { Role } from "@/lib/crew-match/data";
import {
  swapOutFor,
  type Plan,
  type PlanCell,
  type PlanPerson,
  type PlanView,
} from "@/lib/crew-match/plan";

interface Props {
  cell: PlanCell | undefined;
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

/** Side panel for one zone and role: who is in, who could step in, and a search over everyone waiting. */
export function CellPanel({ cell, onClose, ...rest }: Props) {
  return (
    <Sheet open={!!cell} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="flex w-full flex-col gap-0 overflow-hidden p-0 font-sans text-sm sm:max-w-[540px]">
        {cell && <Content key={cell.key} cell={cell} {...rest} />}
      </SheetContent>
    </Sheet>
  );
}

function Content({
  cell,
  plan,
  view,
  onRemove,
  onLock,
  onPut,
}: Omit<Props, "cell" | "onClose"> & { cell: PlanCell }) {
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
  const put = (p: PlanPerson) => (
    <Button
      variant="brand-outline"
      size="ds-sm"
      type="button"
      disabled={out === "locked"}
      title={
        out === "open"
          ? "Fills an open place"
          : out === "locked"
            ? "Unlock or take someone out first"
            : `Replaces ${out.c.name} (${out.c.score})`
      }
      onClick={() => onPut(p)}
    >
      {out === "open" ? "Add" : "Swap in"}
    </Button>
  );
  return (
    <>
      <div className="border-b border-border px-6 py-5 pr-12">
        <SheetTitle className="text-lg font-semibold">
          {cell.role} · {cell.group.zone}
        </SheetTitle>
        <SheetDescription className="mt-1 text-sm text-neutral-muted">
          {cell.group.area} · {cell.group.shift}
        </SheetDescription>
        <p className="mt-3 flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "rounded-pill px-2.5 py-0.5 text-xs font-semibold tabular-nums",
              cell.gap === 0 ? "bg-success-50 text-success-700" : "bg-error-50 text-error-700",
            )}
          >
            {cell.gap === 0
              ? `Filled ${cell.total}/${cell.quota}`
              : `${cell.gap} open of ${cell.quota}`}
          </span>
          {cell.before > 0 && (
            <span className="text-[13px] text-neutral-muted">
              {cell.before} already in this zone
            </span>
          )}
        </p>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-28 pt-4">
        <Heading>Suggested ({cell.people.length})</Heading>
        {cell.people.length === 0 ? (
          <p className="py-3 text-neutral-muted">
            {cell.gap === 0 ? "This role was already full." : "No one is in this place yet."}
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {cell.people.map((p) => {
              const locked = plan.locked.includes(p.c.id);
              return (
                <Person
                  key={p.c.id}
                  p={p}
                  role={cell.role}
                  zone={cell.group}
                  note={
                    p.joined
                      ? "Already joined"
                      : p.role !== cell.role
                        ? `Applied as ${p.role}`
                        : undefined
                  }
                >
                  <button
                    type="button"
                    aria-pressed={locked}
                    aria-label={`Lock ${p.c.name}`}
                    title={locked ? "Locked in this place" : "Lock them in this place"}
                    onClick={() => onLock(p.c.id)}
                    className={cn(
                      "rounded-lg p-2 hover:bg-muted",
                      locked ? "text-primary" : "text-neutral-400",
                    )}
                  >
                    {locked ? <Lock className="h-4 w-4" /> : <LockOpen className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    aria-label={`Take ${p.c.name} out`}
                    title="Take out of this place"
                    onClick={() => onRemove(p)}
                    className="rounded-lg p-2 text-neutral-400 hover:bg-error-0 hover:text-error-500"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </Person>
              );
            })}
          </ul>
        )}

        <Heading className="mt-6">Backups ({backups.length}), ranked</Heading>
        {backups.length === 0 ? (
          <p className="py-3 text-neutral-muted">No one else is waiting for {cell.role}.</p>
        ) : (
          <ul className="divide-y divide-border">
            {backups.map((p) => (
              <Person
                key={p.c.id}
                p={p}
                role={cell.role}
                note={plan.out.includes(p.c.id) ? "Taken out of the plan" : undefined}
              >
                {put(p)}
              </Person>
            ))}
          </ul>
        )}

        <Heading className="mt-6">Add from pending</Heading>
        <label className="mt-2 flex h-10 items-center gap-2 rounded-lg border border-border px-3">
          <Search className="h-4 w-4 text-neutral-subtle" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search any role by Name/ID"
            className="flex-1 bg-transparent outline-none"
          />
        </label>
        {needle && found.length === 0 && (
          <p className="py-3 text-neutral-muted">No one outside the plan matches '{q.trim()}'.</p>
        )}
        <ul className="divide-y divide-border">
          {found.slice(0, FOUND).map((p) => (
            <Person
              key={p.c.id}
              p={p}
              role={p.role}
              note={p.role === cell.role ? undefined : `Applied as ${p.role}`}
            >
              {put(p)}
            </Person>
          ))}
        </ul>
        {found.length > FOUND && (
          <p className="pt-2 text-[13px] text-neutral-muted">
            {found.length - FOUND} more. Keep typing to narrow it down.
          </p>
        )}
      </div>
    </>
  );
}

const Heading = ({ children, className }: { children: ReactNode; className?: string }) => (
  <h3 className={cn("text-xs font-semibold uppercase tracking-wide text-neutral-muted", className)}>
    {children}
  </h3>
);

function Person({
  p,
  role,
  zone,
  note,
  children,
}: {
  p: PlanPerson;
  role: Role;
  zone?: PlanCell["group"];
  note?: string | undefined;
  children: ReactNode;
}) {
  const [details, setDetails] = useState(false);
  return (
    <li className="flex items-center gap-2 py-2.5">
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{p.c.name}</p>
        <p className="text-xs text-neutral-muted">
          {p.c.staffId}
          {note && ` · ${note}`}
        </p>
      </div>
      <TierChip c={p.c} onClick={() => setDetails(true)} />
      <div className="flex w-24 shrink-0 justify-end">{children}</div>
      <ApplicantDetailDialog
        open={details}
        onOpenChange={setDetails}
        candidate={p.c}
        role={role}
        zone={zone}
      />
    </li>
  );
}
