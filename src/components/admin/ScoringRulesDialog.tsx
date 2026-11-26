import { Link } from "@tanstack/react-router";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DEFAULT_WEIGHTS, FACTORS } from "@/lib/weights/weights";

/** Event-wide — how Crew Match scores applicants, not specific to any one candidate. */
export function ScoringRulesDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogTitle>How scoring works</DialogTitle>
        <DialogDescription>
          The rules every applicant's score is computed under, right now.
        </DialogDescription>

        <ul className="mt-2 flex flex-col gap-2 text-sm">
          <li>
            • Every request is scored automatically the moment it comes in — nothing is held back.
          </li>
          <li>
            • Scores are per role — the same applicant can score differently for another role. Zones
            are assigned afterward, in a separate step.
          </li>
          <li>
            • Hard exclusions (expired certificates or permits, age limits, etc.) are filtered out
            before scoring — Excluded candidates never enter the Ready/Review ranking.
          </li>
          <li>• Gender, age, nationality, and marital status are not used in scoring.</li>
        </ul>

        <div className="mt-4 rounded-lg border border-border bg-muted/50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-neutral-muted">
            Current weights
          </p>
          <ul className="mt-2 flex flex-col gap-1.5">
            {FACTORS.map((f) => (
              <li key={f.id} className="flex items-center justify-between text-sm">
                <span>{f.label}</span>
                <span className="font-medium">{DEFAULT_WEIGHTS[f.id]}%</span>
              </li>
            ))}
          </ul>
          <Link
            to="/settings"
            className="mt-3 inline-block text-xs font-medium text-primary hover:underline"
          >
            Adjust weights in System Settings →
          </Link>
        </div>
      </DialogContent>
    </Dialog>
  );
}
