import { ScoringSpark } from "@/components/admin/AutoScoredBadge";
import { cn } from "@/lib/utils";
import type { Candidate } from "@/lib/crew-match/data";

/** role/zoneLabel are optional: when given, the chip explains the score is specific to that slot. */
export function TierChip({ c, role, zoneLabel }: { c: Candidate; role?: string; zoneLabel?: string }) {
  const base = "inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-xs font-medium whitespace-nowrap";
  const scan = <ScoringSpark className="h-3 w-3" />;
  const title = role && zoneLabel ? `Scored for ${role} · ${zoneLabel} — the same applicant can score differently for another role or zone` : undefined;
  if (c.tier === "ready") return <span title={title} className={cn(base, "bg-success-subtle text-success-hover")}>{scan}{c.score} · Ready</span>;
  if (c.tier === "review") return <span title={title} className={cn(base, "bg-warning-subtle text-warning")}>{scan}{c.score != null ? `${c.score} · ` : ""}Review</span>;
  return <span className={cn(base, "bg-neutral-border text-neutral-muted")}>Excluded</span>;
}
