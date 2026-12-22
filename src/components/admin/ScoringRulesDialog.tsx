import { Link } from "@tanstack/react-router";
import { PopupModal } from "@/components/ui/popup-modal";
import { DEFAULT_WEIGHTS, FACTORS } from "@/lib/weights/weights";
import { usePrototypeRole } from "@/lib/prototype/role";

/** Event-wide — how Crew Match scores applicants, not specific to any one candidate. */
export function ScoringRulesDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const role = usePrototypeRole();
  return (
    <PopupModal open={open} onClose={() => onOpenChange(false)} title="How scoring works">
      <ul className="mt-2 flex flex-col gap-2 text-sm">
        <li>• Every applicant gets a score from 0 to 100 as soon as they apply.</li>
        <li>• Scores are per role. The same person can score differently for another role.</li>
        <li>
          • AI never rejects anyone. An expired document shows as a warning next to the score.
        </li>
        <li>• Gender, age, nationality and marital status are never used.</li>
      </ul>

      <div className="mt-4 rounded-lg border border-border bg-muted/50 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-neutral-muted">Weights</p>
        <ul className="mt-2 flex flex-col gap-1.5">
          {FACTORS.map((f) => (
            <li key={f.id} className="flex items-center justify-between text-sm">
              <span>{f.label}</span>
              <span className="font-medium">{DEFAULT_WEIGHTS[f.id]}%</span>
            </li>
          ))}
        </ul>
        {role === "superadmin" ? (
          <Link
            to="/settings"
            className="mt-3 inline-block text-xs font-medium text-primary hover:underline"
          >
            Edit weights in System settings
          </Link>
        ) : (
          <p className="mt-3 text-xs text-neutral-muted">
            Only super admins can change these weights.
          </p>
        )}
      </div>
    </PopupModal>
  );
}
