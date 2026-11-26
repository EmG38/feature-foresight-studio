import { Button } from "@/components/ui/button";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { ROLES, type Candidate, type Role } from "@/lib/crew-match/data";

/** Inline review step for an AI exclusion: shows score, reason and applied role, lets the admin pick the Review role (event-wide — no zone yet at Pending). */
export function OverridePanel({
  c,
  home,
  onConfirm,
  onCancel,
  className,
}: {
  c: Candidate;
  home: Role;
  onConfirm: (role: Role) => void;
  onCancel: () => void;
  className?: string;
}) {
  const [target, setTarget] = useState<Role>(home);
  return (
    <div
      className={cn(
        "mt-3 rounded-lg border border-border bg-muted/50 px-3 py-3 text-sm",
        className,
      )}
    >
      <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-3">
        <div>
          <dt className="text-xs text-neutral-muted">Match score</dt>
          <dd className="font-semibold">{c.score != null ? `${c.score} / 100` : "Not scored"}</dd>
        </div>
        <div>
          <dt className="text-xs text-neutral-muted">Applied for</dt>
          <dd className="font-medium">{home}</dd>
        </div>
        <div className="sm:col-span-3">
          <dt className="text-xs text-neutral-muted">Excluded because</dt>
          <dd>{c.reason}</dd>
        </div>
      </dl>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span>Move to Review as</span>
        <select
          aria-label={`Review role for ${c.name}`}
          value={target}
          onChange={(e) => setTarget(e.target.value as Role)}
          className="h-8 rounded-lg border border-border bg-background px-2 text-sm text-foreground outline-none focus:border-primary"
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
              {r === home ? " (applied role)" : ""}
            </option>
          ))}
        </select>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="brand" size="ds-sm" type="button" onClick={() => onConfirm(target)}>
            {target === home ? "Confirm override" : `Confirm as ${target}`}
          </Button>
          <Button variant="neutral-ghost" size="ds-sm" type="button" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}
