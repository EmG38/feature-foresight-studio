import { X } from "lucide-react";
import { chipClass } from "@/components/admin/Chip";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

/** "N without a zone": a filter chip that shows only them, and again shows everyone. Says why on hover. */
export function NoZoneChip({
  n,
  on,
  onToggle,
  className,
}: {
  n: number;
  on: boolean;
  onToggle: () => void;
  className?: string;
}) {
  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-pressed={on}
            onClick={onToggle}
            className={chipClass(
              "neutral",
              cn(
                "cursor-pointer transition-colors",
                on ? "bg-[#F5F3FF] text-[#9645FF]" : "hover:bg-neutral-200",
                className,
              ),
            )}
          >
            {n} without a zone
            {on && <X className="h-3 w-3" aria-hidden />}
          </button>
        </TooltipTrigger>
        <TooltipContent className="bg-neutral-950 px-3 py-2 text-white">
          They need a zone to check in on the event day.
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
