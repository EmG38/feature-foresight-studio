import type { ReactNode } from "react";
import { Info, Shuffle, X } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { ActionButton } from "@/components/ui/why-off";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";

interface Props {
  title: string;
  /** When something really happens, like "Nothing is sent until you accept". */
  note: string;
  /**
   * Places filled in the whole event. By role, crew who joined without a zone count as filled; in
   * zones they don't, and the bar says how many are waiting for one.
   */
  progress: { filled: number; quota: number; noZone: number; inZones: boolean };
  /** Opens the Joined tab, where the crew without a zone are. None: already there. */
  onJoined?: (() => void) | undefined;
  onRules: () => void;
  /** Opens the 3-step intro again. */
  onIntro: () => void;
  onReshuffle: () => void;
  /** Why there is nothing to reshuffle now. */
  reshuffleOff?: string | undefined;
  onExit: () => void;
  children: ReactNode;
}

const GLASS =
  "border-white/60 bg-white/10 text-white hover:border-white hover:text-white disabled:border-white/25 disabled:bg-white/5 disabled:text-white/45";

/**
 * AI mode wrapper: the same table area, with a purple glow pulsing around this section only
 * (like an assistant taking control of it) and a bar saying the AI is driving.
 */
export function AiModeFrame({
  title,
  note,
  progress: { filled, quota, noZone, inZones },
  onJoined,
  onRules,
  onIntro,
  onReshuffle,
  reshuffleOff,
  onExit,
  children,
}: Props) {
  return (
    <div className="ai-mode-surface">
      {/* One row: title and progress on the left, the actions on the right. Only a narrow bar puts
          the actions on a second row, still on the right. */}
      <div className="@container mb-3.5">
        <div className="ai-mode-banner relative flex flex-wrap items-center gap-x-4 gap-y-3 overflow-hidden rounded-card px-5 py-4 @min-[1040px]:flex-nowrap">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-pill bg-white/15">
            <ScoringSpark className="h-5 w-5 text-white" />
          </span>
          <div className="min-w-0 flex-1 basis-64">
            <p className="truncate text-base font-semibold leading-6">{title}</p>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-[13px] leading-5 text-white/80">
              <span
                aria-hidden="true"
                className="h-1 w-[90px] overflow-hidden rounded-pill bg-white/25"
              >
                <span
                  className="block h-full rounded-pill bg-white transition-[width] duration-500"
                  style={{ width: `${quota ? Math.min(filled / quota, 1) * 100 : 100}%` }}
                />
              </span>
              <span className="inline-flex flex-wrap items-center gap-x-1.5 tabular-nums">
                {inZones
                  ? `${filled} of ${quota} places filled in zones`
                  : `${filled} of ${quota} places filled`}
                {!inZones && noZone > 0 && (
                  <TooltipProvider delayDuration={150}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          aria-label="What counts as filled"
                          className="inline-flex text-white/80 hover:text-white"
                        >
                          <Info className="h-3.5 w-3.5" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>
                        Includes {noZone} joined crew who still need a zone
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                )}
                {inZones && noZone > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    {onJoined ? (
                      <button
                        type="button"
                        onClick={onJoined}
                        className="underline decoration-white/50 underline-offset-2 hover:text-white"
                      >
                        {noZone} joined without a zone
                      </button>
                    ) : (
                      <span>{noZone} joined without a zone</span>
                    )}
                  </>
                )}
                <span aria-hidden="true">·</span>
                {note}
              </span>
            </p>
          </div>
          <div className="ml-auto flex shrink-0 flex-wrap items-center justify-end gap-2">
            <Button
              variant="brand-text"
              size="ds-36"
              type="button"
              onClick={onIntro}
              className="text-white hover:text-white/80"
            >
              How it works
            </Button>
            <Button
              variant="brand-text"
              size="ds-36"
              type="button"
              onClick={onRules}
              className="text-white hover:text-white/80"
            >
              How scoring works
            </Button>
            <ActionButton
              variant="brand-outline"
              off={reshuffleOff}
              onClick={onReshuffle}
              className={GLASS}
            >
              <Shuffle className="h-3.5 w-3.5" /> Reshuffle
            </ActionButton>
            <Button
              variant="brand-outline"
              size="ds-36"
              type="button"
              onClick={onExit}
              className={GLASS}
            >
              <X className="h-3.5 w-3.5" /> Exit AI mode
            </Button>
          </div>
        </div>
      </div>
      {children}
    </div>
  );
}
