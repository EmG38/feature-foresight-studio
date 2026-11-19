import { cn } from "@/lib/utils";

type RingState = "actionable" | "full" | "quiet";

const STATE_STROKE: Record<RingState, string> = {
  actionable: "stroke-primary",
  full: "stroke-success",
  quiet: "stroke-neutral-border",
};

/** Radial fill ring (filled ÷ quota) around a zone badge — glanceable coverage without opening it. */
export function CoverageRing({
  value, state, size = 48, strokeWidth = 3, className, children,
}: { value: number; state: RingState; size?: number; strokeWidth?: number; className?: string; children?: React.ReactNode }) {
  const r = (size - strokeWidth) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, value));
  return (
    <div className={cn("relative shrink-0", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={strokeWidth} className="stroke-neutral-border/60" />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={strokeWidth} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)}
          className={cn("transition-[stroke-dashoffset] duration-500 ease-out", STATE_STROKE[state])}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
}
