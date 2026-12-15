import { useState } from "react";
import { Check } from "lucide-react";
import { PopupModal } from "@/components/ui/popup-modal";
import { cn } from "@/lib/utils";

export type SuggestMode = "role" | "zones";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuggest: (mode: SuggestMode) => void;
}

const RULES = [
  "Only applicants who applied to this event are suggested, for the role and shift they chose.",
  "5% of the headcount is kept for new applicants.",
  "Male and female limits always apply.",
  "Gender, age, nationality, marital status and photo are never used to rank.",
  "People already in Joined are not touched.",
];

/** RS 4.1 setup dialog: what should the AI do? */
export function SuggestSetupDialog({ open, onOpenChange, onSuggest }: Props) {
  const [mode, setMode] = useState<SuggestMode>("zones");
  const options: { id: SuggestMode; title: string; help: string }[] = [
    {
      id: "role",
      title: "Pick the best applicants per role",
      help: "They join without a zone. You can split them into zones later from the Joined tab.",
    },
    {
      id: "zones",
      title: "Pick and place them in zones",
      help: "Uses each zone's staffing needs and suggests a supervisor for each zone without one. One notification per applicant.",
    },
  ];
  return (
    <PopupModal
      open={open}
      onClose={() => onOpenChange(false)}
      tone="ai"
      wide
      title="Suggest with AI"
      description="What should the AI do?"
      confirmLabel="Suggest"
      onConfirm={() => onSuggest(mode)}
    >
      <div role="radiogroup" className="grid gap-3 sm:grid-cols-2">
        {options.map((o) => {
          const selected = mode === o.id;
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setMode(o.id)}
              className={cn(
                "flex gap-3 rounded-card border p-3.5 text-left transition-colors",
                selected
                  ? "border-primary bg-primary-subtle"
                  : "border-border hover:border-primary-soft",
              )}
            >
              <span
                className={cn(
                  "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-pill border",
                  selected ? "border-primary bg-primary text-white" : "border-neutral-300",
                )}
              >
                {selected && <Check className="h-3 w-3" />}
              </span>
              <span>
                <span className="block text-sm font-medium">{o.title}</span>
                <span className="mt-0.5 block text-xs text-neutral-muted">{o.help}</span>
              </span>
            </button>
          );
        })}
      </div>
      <ul className="mt-3 grid gap-x-6 gap-y-1.5 rounded-card bg-muted p-3.5 text-xs text-neutral-muted sm:grid-cols-2">
        {RULES.map((r) => (
          <li key={r} className="flex gap-2">
            <Check className="mt-0.5 h-3 w-3 shrink-0 text-success" /> {r}
          </li>
        ))}
        <li className="text-neutral-subtle">Scoring version 3</li>
      </ul>
    </PopupModal>
  );
}
