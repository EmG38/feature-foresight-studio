import type { ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";

interface Props {
  title: string;
  subtitle: string;
  /** How full the event is, like "41/130 filled". */
  progress: { filled: number; quota: number; word: "filled" | "placed" };
  onExit: () => void;
  actions?: ReactNode;
  children: ReactNode;
}

/**
 * AI mode wrapper: the same table area, with a purple glow pulsing around this section only
 * (like an assistant taking control of it) and a banner saying the AI is driving.
 */
export function AiModeFrame({ title, subtitle, progress, onExit, actions, children }: Props) {
  const { filled, quota, word } = progress;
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
        <div className="mr-2 flex items-center gap-2.5 text-[13px] font-medium tabular-nums">
          <span aria-hidden="true" className="h-1.5 w-20 overflow-hidden rounded-pill bg-white/25">
            <span
              className="block h-full rounded-pill bg-white transition-[width] duration-500"
              style={{ width: `${quota ? Math.min(filled / quota, 1) * 100 : 100}%` }}
            />
          </span>
          {filled}/{quota} {word}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {actions}
          <Button
            variant="brand-outline"
            size="ds-36"
            type="button"
            onClick={onExit}
            className="border-white/60 bg-white/10 text-white hover:border-white hover:text-white"
          >
            <X className="h-3.5 w-3.5" /> Exit AI mode
          </Button>
        </div>
      </div>
      {children}
    </div>
  );
}
