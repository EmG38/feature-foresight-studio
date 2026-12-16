import type { ReactNode } from "react";
import { ChevronDown, CircleCheck, X } from "lucide-react";
import { Chip } from "@/components/admin/Chip";
import { cn } from "@/lib/utils";

interface Props {
  role: string;
  /** How many more people the role needs; 0 shows "Filled". Leave out where it doesn't apply. */
  needed?: number;
  /** In grey after the name, like "3 without a place". */
  note?: string;
  /** In amber: fewer people than needed, like "1 applicant". */
  shortage?: string | undefined;
  /** Leave out when the section doesn't fold. */
  open?: boolean;
  onToggle?: () => void;
  /** Nothing under the header: no line. */
  bare?: boolean;
  /** Inside the board's panel: says which zone, and can be closed. */
  panel?: { zone: string; onClose: () => void } | undefined;
  children?: ReactNode;
}

/** The plain role header of every AI view: "Usher  2 needed", or "Usher  ✓ Filled". */
export function RoleHeader({
  role,
  needed,
  note,
  shortage,
  open,
  onToggle,
  bare = false,
  panel,
  children,
}: Props) {
  const title = (
    <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
      <span className="text-[15px] font-semibold text-[#111827]">
        {panel && `${panel.zone} · `}
        {role}
      </span>
      {needed === 0 ? (
        <Chip tone="success">
          <CircleCheck className="h-3.5 w-3.5" /> Filled
        </Chip>
      ) : (
        <span className="text-sm text-neutral-muted">
          {needed ? `${needed} needed` : note}
          {shortage && (
            <>
              {" · "}
              <span className="font-medium text-warning-700">{shortage}</span>
            </>
          )}
        </span>
      )}
    </span>
  );
  return (
    <div
      className={cn(
        "flex min-h-14 flex-wrap items-center gap-3 bg-background px-4 py-2.5",
        !bare && "border-b border-[#E5E7EB]",
      )}
    >
      {onToggle ? (
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="mr-auto flex min-h-9 items-center gap-2 text-left"
        >
          <ChevronDown
            className={cn("h-4 w-4 text-neutral-muted transition-transform", !open && "-rotate-90")}
          />
          {title}
        </button>
      ) : (
        <div className="mr-auto">{title}</div>
      )}
      {children}
      {panel && (
        <button
          type="button"
          aria-label="Close"
          title="Close (Esc)"
          onClick={panel.onClose}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-muted hover:bg-muted hover:text-foreground"
        >
          <X className="h-4.5 w-4.5" />
        </button>
      )}
    </div>
  );
}
