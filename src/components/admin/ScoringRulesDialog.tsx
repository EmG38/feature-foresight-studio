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
    <PopupModal
      open={open}
      onClose={() => onOpenChange(false)}
      tone="ai"
      title="How scoring works"
      description="Every applicant gets a score from 0 to 100 for the role they applied to, as soon as they apply."
    >
      <div className="flex flex-col gap-4">
        <ul className="flex flex-col gap-3" aria-label="Weights">
          {FACTORS.map((f) => (
            <li key={f.id} className="flex items-center justify-between leading-5">
              <span className="text-[#121212]">{f.label}</span>
              <span className="font-medium tabular-nums text-[#121212]">
                {DEFAULT_WEIGHTS[f.id]}%
              </span>
            </li>
          ))}
        </ul>
        <ul className="flex flex-col gap-1 text-neutral-muted">
          <li>
            AI never rejects anyone. An expired document shows as a warning next to the score.
          </li>
          <li>Gender, age, nationality and marital status are never used.</li>
        </ul>
        {role === "superadmin" ? (
          <Link to="/settings" className="text-xs font-medium text-primary hover:underline">
            Edit weights in System settings
          </Link>
        ) : (
          <p className="text-xs text-neutral-muted">Only super admins can change these weights.</p>
        )}
      </div>
    </PopupModal>
  );
}
