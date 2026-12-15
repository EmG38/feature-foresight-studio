import type { ReactNode } from "react";
import { ChevronDown, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ZoneGroup } from "@/lib/crew-match/data";

interface Props {
  zone: ZoneGroup;
  open: boolean;
  onToggle: () => void;
  /** Grey summary on the right, like "4 roles · 22 suggested". */
  meta: string;
  /** The neutral count chip, like "4/26 filled". */
  count: string;
  /** The zone's action: an outlined button, as the page keeps one gradient button. */
  action?: ReactNode;
}

/**
 * Header of a zone section, the same in every AI view. Plain white on purpose: the purple
 * gradient belongs to the AI banner, and the lavender headers inside belong to the roles.
 */
export function ZoneHeader({ zone, open, onToggle, meta, count, action }: Props) {
  return (
    <div
      className={cn(
        "flex min-h-15 flex-wrap items-center gap-3 bg-background px-5 py-3",
        open && "border-b border-border",
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="mr-auto flex min-h-9 items-center gap-2 text-left"
      >
        <ChevronDown
          className={cn("h-4 w-4 text-neutral-muted transition-transform", !open && "-rotate-90")}
        />
        <MapPin className="h-4 w-4 text-neutral-muted" />
        <span className="text-base font-semibold text-foreground">{zone.zone}</span>
        <span className="text-sm text-neutral-muted">{zone.area}</span>
      </button>
      <span className="text-[13px] text-neutral-muted">{meta}</span>
      <span className="rounded-pill bg-neutral-100 px-2.5 py-0.5 text-xs font-medium tabular-nums text-foreground">
        {count}
      </span>
      {action}
    </div>
  );
}
