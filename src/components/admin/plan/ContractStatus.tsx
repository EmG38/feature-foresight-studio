import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ContractStatus } from "@/lib/crew-match/score";

const CONTRACT: Record<ContractStatus, { label: string; cls: string }> = {
  declined: { label: "Declined", cls: "border border-error-200 bg-error-0 text-error-500" },
  noReply: { label: "No reply", cls: "bg-warning-100 text-warning-700" },
  sent: { label: "Sent", cls: "bg-neutral-100 text-neutral-700" },
  accepted: { label: "Accepted", cls: "bg-success-subtle text-success-hover" },
};
const ORDER = ["declined", "noReply", "sent", "accepted"] as const;

/** One contract's answer. A decline can be passed on to the next backup right here. */
export function ContractCell({
  status,
  backup,
  onOffer,
}: {
  status: ContractStatus | undefined;
  /** Name of the next backup, if there is one. */
  backup: string | undefined;
  onOffer: () => void;
}) {
  if (!status) return <>–</>;
  const { label, cls } = CONTRACT[status];
  return (
    <span className="flex items-center gap-2 whitespace-nowrap">
      <span className={cn("rounded-pill px-2.5 py-1 text-xs font-medium", cls)}>{label}</span>
      {status === "declined" &&
        (backup ? (
          <Button
            variant="brand-outline"
            size="ds-sm"
            type="button"
            title={`Next backup: ${backup}`}
            onClick={onOffer}
          >
            Offer to next backup
          </Button>
        ) : (
          <span className="text-xs text-neutral-muted">No backups left</span>
        ))}
    </span>
  );
}

/** How many gave each answer; each one filters the table. */
export function ContractFilter({
  counts,
  active,
  onChange,
}: {
  counts: Record<ContractStatus, number>;
  active: ContractStatus | null;
  onChange: (s: ContractStatus | null) => void;
}) {
  const chip = (on: boolean) =>
    cn(
      "rounded-pill border px-3 py-1.5 text-[13px] font-medium tabular-nums disabled:opacity-50",
      on
        ? "border-primary bg-primary text-primary-foreground"
        : "border-border bg-background hover:border-primary-soft",
    );
  return (
    <div role="group" aria-label="Contract status" className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        aria-pressed={active === null}
        onClick={() => onChange(null)}
        className={chip(active === null)}
      >
        All
      </button>
      {ORDER.map((s) => (
        <button
          key={s}
          type="button"
          aria-pressed={active === s}
          disabled={counts[s] === 0 && active !== s}
          onClick={() => onChange(active === s ? null : s)}
          className={chip(active === s)}
        >
          {CONTRACT[s].label} · {counts[s]}
        </button>
      ))}
    </div>
  );
}
