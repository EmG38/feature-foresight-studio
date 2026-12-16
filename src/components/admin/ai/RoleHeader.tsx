import type { ReactNode } from "react";
import { ChevronDown, CircleCheck, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  role: string;
  quota: number;
  filled: number;
  /** Suggested for this role but not confirmed yet: drawn as a second colour in the bar. */
  adding?: number;
  /** Open places nobody is suggested for. short: nobody else applied either. */
  gap?: { n: number; short: boolean } | undefined;
  /** Leave out when the section doesn't fold. */
  open?: boolean;
  onToggle?: () => void;
  /** Inside the board's panel: plain white, says which zone, and can be closed. */
  panel?: { zone: string; onClose: () => void } | undefined;
  children?: ReactNode;
}

/** The lavender role header of every AI view: "Usher · 2 open of 5", or "Usher · Filled 5/5". */
export function RoleHeader({
  role,
  quota,
  filled,
  adding = 0,
  gap,
  open,
  onToggle,
  panel,
  children,
}: Props) {
  const full = filled >= quota;
  const pct = quota ? Math.min(filled / quota, 1) * 100 : 100;
  const add = quota ? Math.min(adding / quota, 1 - pct / 100) * 100 : 0;
  const title = (
    <>
      {full && <CircleCheck className="h-4.5 w-4.5 shrink-0 text-success" />}
      <span>
        {panel && `${panel.zone} · `}
        {role}{" "}
        <span
          className={cn(
            "font-normal",
            full ? "text-success-hover" : panel ? "text-neutral-muted" : "text-primary-hover/80",
          )}
        >
          ·{" "}
          {full
            ? `Filled ${Math.min(filled, quota)}/${quota}`
            : `${quota - filled} open of ${quota}`}
        </span>
      </span>
    </>
  );
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-3",
        panel
          ? "min-h-9 pb-4 pl-1 text-foreground"
          : "min-h-14 bg-primary-subtle px-5 py-3 text-primary-hover",
      )}
    >
      {onToggle ? (
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="mr-auto flex items-center gap-2 text-left text-base font-medium"
        >
          <ChevronDown className={cn("h-4 w-4 transition-transform", !open && "-rotate-90")} />
          {title}
        </button>
      ) : (
        <span className="mr-auto flex items-center gap-2 text-base font-medium">{title}</span>
      )}
      {gap && gap.n > 0 && (
        <span
          className={cn(
            "rounded-pill px-2.5 py-0.5 text-xs font-medium",
            gap.short ? "bg-error-50 text-error-700" : "bg-warning-100 text-warning-700",
          )}
        >
          {gap.n} {gap.short ? "short" : "open"}
        </span>
      )}
      <div
        role="img"
        aria-label={`${Math.min(filled, quota)} of ${quota} filled${adding ? `, ${adding} suggested` : ""}`}
        className="relative h-2 w-24 overflow-hidden rounded-pill bg-primary-soft"
      >
        <div
          className={cn(
            "absolute inset-y-0 left-0 rounded-pill transition-[width] duration-500",
            full ? "bg-success" : "bg-primary",
          )}
          style={{ width: `${pct}%` }}
        />
        {add > 0 && (
          <div
            className="absolute inset-y-0 rounded-pill bg-fuchsia-400/70"
            style={{ left: `${pct}%`, width: `${add}%` }}
          />
        )}
      </div>
      {children}
      {panel && (
        <button
          type="button"
          aria-label="Close"
          title="Close (Esc)"
          onClick={panel.onClose}
          className="rounded-lg p-1.5 text-neutral-muted hover:bg-muted hover:text-foreground"
        >
          <X className="h-4.5 w-4.5" />
        </button>
      )}
    </div>
  );
}
