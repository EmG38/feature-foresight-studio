import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";

/** The shiny, futuristic entry point into AI mode. Same component on Pending and Joined. */
export function AiTriggerButton({
  children,
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...rest}
      className={cn(
        "ai-trigger inline-flex h-10 items-center gap-2 rounded-pill px-5 text-sm font-semibold",
        className,
      )}
    >
      <ScoringSpark className="h-4 w-4 text-white" />
      {children}
    </button>
  );
}
