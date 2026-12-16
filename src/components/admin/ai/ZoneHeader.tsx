import type { ReactNode } from "react";
import { ChevronDown, MapPin } from "lucide-react";
import { Chip } from "@/components/admin/Chip";
import { cn } from "@/lib/utils";
import type { ZoneGroup } from "@/lib/crew-match/data";

interface Props {
  zone: ZoneGroup;
  open: boolean;
  onToggle: () => void;
  /** The count chip, like "4/26 filled". */
  count: string;
  /** The zone's action: an outlined button, as the page keeps one gradient button. */
  action?: ReactNode;
}

/** Header of a zone section, the same in every AI view: light purple, one step above its roles. */
export function ZoneHeader({ zone, open, onToggle, count, action }: Props) {
  return (
    <div
      className={cn(
        "flex min-h-15 flex-wrap items-center gap-3 bg-[#F4F0FF] px-5 py-3",
        open && "border-b border-[#E9E3FF]",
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
        <span className="text-base font-bold text-[#3B0764]">{zone.zone}</span>
        <span className="text-sm text-neutral-muted">{zone.area}</span>
      </button>
      <Chip tone="white">{count}</Chip>
      {action}
    </div>
  );
}
