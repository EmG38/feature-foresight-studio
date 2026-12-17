import type { ReactNode } from "react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Button, type ButtonProps } from "@/components/ui/button";

/** Around a disabled control: says why it's off on hover and focus. No reason: draws only the control. */
export function WhyOff({ reason, children }: { reason?: string | undefined; children: ReactNode }) {
  if (!reason) return <>{children}</>;
  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip>
        <TooltipTrigger asChild>
          <span tabIndex={0} className="inline-flex cursor-not-allowed rounded-lg">
            {children}
          </span>
        </TooltipTrigger>
        <TooltipContent className="bg-neutral-950 px-3 py-2 text-white">{reason}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

/** A button that never disappears: give it a reason and it turns off, with the reason as a tooltip. */
export function ActionButton({ off, ...rest }: ButtonProps & { off?: string | undefined }) {
  return (
    <WhyOff reason={off}>
      <Button type="button" size="ds-36" {...rest} disabled={!!off} />
    </WhyOff>
  );
}
