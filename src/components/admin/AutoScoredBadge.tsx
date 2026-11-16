import { cn } from "@/lib/utils";

export function ScoringSpark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn("scoring-spark h-3.5 w-3.5 shrink-0", className)} fill="currentColor">
      <path d="M12 2C13.4 8.7 15.3 10.6 22 12C15.3 13.4 13.4 15.3 12 22C10.6 15.3 8.7 13.4 2 12C8.7 10.6 10.6 8.7 12 2Z" />
    </svg>
  );
}

export function AutoScoredBadge() {
  return (
    <span className="auto-scored-badge inline-flex shrink-0 items-center gap-1.5 rounded-pill px-2.5 py-1 text-xs font-medium">
      <ScoringSpark />
      Auto-scored
    </span>
  );
}