import type { ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";

interface Props {
  title: string;
  subtitle: string;
  /** Left out when the mode has its own way out, like "Discard draft". */
  onExit?: () => void;
  actions?: ReactNode;
  children: ReactNode;
}

/**
 * AI mode wrapper: the same table area, with a purple glow pulsing around this section only
 * (like an assistant taking control of it) and a banner saying the AI is driving.
 */
export function AiModeFrame({ title, subtitle, onExit, actions, children }: Props) {
  return (
    <div className="ai-mode-surface">
      <div className="ai-mode-banner relative mb-5 flex flex-wrap items-center gap-3 overflow-hidden rounded-card px-5 py-4">
        <span className="flex h-9 w-9 items-center justify-center rounded-pill bg-white/15">
          <ScoringSpark className="h-5 w-5 text-white" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{title}</p>
          <p className="text-xs text-white/75">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {actions}
          {onExit && (
            <Button
              variant="brand-outline"
              size="ds-sm"
              type="button"
              onClick={onExit}
              className="border-white/60 bg-white/10 text-white hover:border-white hover:text-white"
            >
              <X className="h-3.5 w-3.5" /> Exit AI mode
            </Button>
          )}
        </div>
      </div>
      {children}
    </div>
  );
}
