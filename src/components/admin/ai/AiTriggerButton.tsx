import type { ButtonHTMLAttributes } from "react";
import { WhyOff } from "@/components/ui/why-off";
import { cn } from "@/lib/utils";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";

/** The shiny, futuristic entry point into AI mode. Same component on Pending and Joined. */
export function AiTriggerButton({
  children,
  className,
  off,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  /** Why it can't be used now. */
  off?: string | undefined;
}) {
  return (
    <WhyOff reason={off}>
      <button
        type="button"
        {...rest}
        disabled={!!off}
        className={cn(
          "ai-trigger inline-flex h-10 items-center gap-2 rounded-pill px-5 text-sm font-semibold",
          className,
        )}
      >
        <ScoringSpark className="h-4 w-4 text-white" />
        {children}
      </button>
    </WhyOff>
  );
}
