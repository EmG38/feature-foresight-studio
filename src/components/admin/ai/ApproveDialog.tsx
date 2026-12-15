import { useEffect, useState } from "react";
import { AlertCircle, ChevronDown, ChevronRight } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { initials, ROLES, SHIFTS, type Candidate, type Role } from "@/lib/crew-match/data";

export interface ApproveTarget {
  c: Candidate;
  role: Role;
}

interface Props {
  /** Who is being approved; empty closes the dialog. One person shows their card, more shows a count. */
  targets: ApproveTarget[];
  onCancel: () => void;
  onApprove: (change: { role: Role; shift: string } | null) => void;
}

/** "Approve Request" pop-up from Figma (Approve Same Role / Approve Change Role, single and bulk). */
export function ApproveDialog({ targets, onCancel, onApprove }: Props) {
  const open = targets.length > 0;
  const single = targets.length === 1 ? targets[0] : undefined;
  const [mode, setMode] = useState<"same" | "change">("same");
  const [role, setRole] = useState<Role | "">("");
  const [shift, setShift] = useState("");
  useEffect(() => {
    if (open) {
      setMode("same");
      setRole("");
      setShift("");
    }
  }, [open]);
  const fromRoles = [...new Set(targets.map((t) => t.role))];
  const fromLabel = fromRoles.length === 1 ? fromRoles[0] : "Current roles";
  const ready = mode === "same" || (role !== "" && shift !== "");

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="max-w-[480px] gap-0 rounded-2xl p-7 [&>button]:hidden">
        <div className="flex flex-col items-center text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-pill bg-primary-subtle">
            <AlertCircle className="h-6 w-6 text-primary" />
          </span>
          <DialogTitle className="mt-3 text-lg font-semibold">Approve Request</DialogTitle>
          {!single && (
            <p className="mt-2 text-sm text-neutral-muted">
              You are about to approve {targets.length} selected applicants.
            </p>
          )}
        </div>

        {single && (
          <div className="mt-4 flex items-center gap-3 rounded-xl bg-muted px-4 py-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-pill bg-primary-subtle text-xs font-semibold text-primary">
              {initials(single.c.name)}
            </span>
            <div className="min-w-0 text-sm">
              <p className="truncate font-medium">{single.c.name}</p>
              <p className="text-neutral-muted">Requested Role: {single.role}</p>
            </div>
          </div>
        )}

        <div className="mt-5 border-t border-border pt-4">
          <DialogDescription className="text-sm text-neutral-muted">
            {single
              ? "This action requires your attention. Please review the details before proceeding."
              : "This action will apply to all selected applicants."}
          </DialogDescription>
          <div className="mt-3 flex flex-col gap-2.5 text-sm" role="radiogroup">
            {(
              [
                ["same", "Approve with current role"],
                ["change", "Change role before approving"],
              ] as const
            ).map(([v, label]) => (
              <label key={v} className="flex cursor-pointer items-center gap-2.5">
                <input
                  type="radio"
                  name="approve-mode"
                  checked={mode === v}
                  onChange={() => setMode(v)}
                  className="h-4 w-4 accent-primary"
                />
                <span className={mode === v ? "text-foreground" : "text-neutral-muted"}>
                  {label}
                </span>
              </label>
            ))}
          </div>

          {mode === "change" && (
            <div className="mt-4 flex flex-col gap-3">
              <Select
                label="Select Role"
                value={role}
                options={ROLES}
                onChange={(v) => setRole(v as Role)}
              />
              <Select label="Select shift" value={shift} options={SHIFTS} onChange={setShift} />
              {role && shift && (
                <div className="rounded-xl bg-primary-subtle/70 px-4 py-3 text-sm">
                  <p className="flex flex-wrap items-center gap-1.5 font-medium">
                    {fromLabel} <ChevronRight className="h-3.5 w-3.5 text-neutral-muted" /> {role}
                    <span>--{shift} Shift--</span>
                  </p>
                  <p className="mt-1 text-neutral-muted">
                    {single ? "Applicant" : "Applicants"} will be notified of the role &amp; shift
                    changes.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <Button variant="neutral" type="button" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            variant="brand"
            type="button"
            disabled={!ready}
            onClick={() => onApprove(mode === "change" && role && shift ? { role, shift } : null)}
          >
            Approve
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (v: string) => void;
}) {
  return (
    <label className="relative block">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "h-11 w-full appearance-none rounded-lg border border-border bg-background px-3.5 pr-9 text-sm outline-none focus:border-primary",
          !value && "text-neutral-subtle",
        )}
      >
        <option value="" disabled>
          {label}
        </option>
        {options.map((o) => (
          <option key={o} value={o} className="text-foreground">
            {o}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-subtle" />
    </label>
  );
}
