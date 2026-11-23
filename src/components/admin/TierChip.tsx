import { ScoringSpark } from "@/components/admin/AutoScoredBadge";
import { cn } from "@/lib/utils";
import type { Candidate } from "@/lib/crew-match/data";

/** role/zoneLabel are optional: when given, the chip explains the score is specific to that slot. onClick turns the chip into a "see score details" button. */
export function TierChip({ c, role, zoneLabel, onClick }: { c: Candidate; role?: string; zoneLabel?: string; onClick?: (() => void) | undefined }) {
  const base = "inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-xs font-medium whitespace-nowrap";
  const scan = <ScoringSpark className="h-3 w-3" />;
  const title = role && zoneLabel ? `Scored for ${role} · ${zoneLabel} — click to see score details` : "Click to see score details";
  const clickable = onClick && c.tier !== "excluded" ? "score-chip-btn cursor-pointer" : "";
  const wrap = (cls: string, body: React.ReactNode) =>
    onClick ? (
      <button type="button" title={title} aria-label={`Score details for ${c.name}`} onClick={(e) => { e.stopPropagation(); onClick(); }} className={cn(base, cls, "score-chip-btn cursor-pointer")}>{body}</button>
    ) : <span title={title} className={cn(base, cls, clickable)}>{body}</span>;
  if (c.tier === "ready") return wrap("bg-success-subtle text-success-hover", <>{scan}{c.score} · Ready</>);
  if (c.tier === "review") return wrap("bg-warning-subtle text-warning", <>{scan}{c.score ?? ""}</>);
  return wrap("bg-neutral-border text-neutral-muted", "Excluded");
}
