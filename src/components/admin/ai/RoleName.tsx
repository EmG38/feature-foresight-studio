import { Star } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

/** A role's name. Supervisor gets a small star: every zone has exactly one. */
export function RoleName({ role }: { role: string }) {
  if (role !== "Supervisor") return <>{role}</>;
  return (
    <span className="inline-flex items-center gap-1">
      {role}
      <TooltipProvider delayDuration={200}>
        <Tooltip>
          <TooltipTrigger asChild>
            <span
              tabIndex={0}
              role="img"
              aria-label="One supervisor per zone"
              className="inline-flex rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Star aria-hidden="true" className="h-3.5 w-3.5 text-primary" strokeWidth={2.25} />
            </span>
          </TooltipTrigger>
          <TooltipContent side="top" className="bg-neutral-950 px-3 py-2 text-white">
            One supervisor per zone
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </span>
  );
}
