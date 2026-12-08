import { useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";

export type SuggestMode = "role" | "zones";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** True when at least one zone has staffing needs: zones mode is the default and is enabled. */
  zonesReady: boolean;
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
export function SuggestSetupDialog({ open, onOpenChange, zonesReady, onSuggest }: Props) {
  const [mode, setMode] = useState<SuggestMode>(zonesReady ? "zones" : "role");
  const options: { id: SuggestMode; title: string; help: string; disabled?: string | undefined }[] =
    [
      {
        id: "role",
        title: "Pick the best applicants per role",
        help: "They join without a zone. You can split them into zones later from the Joined tab.",
      },
      {
        id: "zones",
        title: "Pick and place them in zones",
        help: "Uses each zone's staffing needs and suggests a supervisor for each zone without one. One notification per applicant.",
        disabled: zonesReady ? undefined : "Set staffing needs in Zones first",
      },
    ];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ScoringSpark className="h-4 w-4 text-primary" /> Suggest with AI
          </DialogTitle>
          <DialogDescription>What should the AI do?</DialogDescription>
        </DialogHeader>
        <div role="radiogroup" className="flex flex-col gap-2">
          {options.map((o) => {
            const selected = mode === o.id;
            return (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={!!o.disabled}
                onClick={() => setMode(o.id)}
                className={cn(
                  "flex gap-3 rounded-card border p-3.5 text-left transition-colors",
                  selected
                    ? "border-primary bg-primary-subtle"
                    : "border-border hover:border-primary-soft",
                  o.disabled && "cursor-not-allowed opacity-50",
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
                  <span className="mt-0.5 block text-xs text-neutral-muted">
                    {o.disabled ?? o.help}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        <ul className="mt-1 space-y-1.5 rounded-card bg-muted p-3.5 text-xs text-neutral-muted">
          {RULES.map((r) => (
            <li key={r} className="flex gap-2">
              <Check className="mt-0.5 h-3 w-3 shrink-0 text-success" /> {r}
            </li>
          ))}
          <li className="pt-1 text-neutral-subtle">Scoring version 3</li>
        </ul>
        <DialogFooter>
          <Button
            variant="neutral-ghost"
            size="ds-md"
            type="button"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button variant="brand" size="ds-md" type="button" onClick={() => onSuggest(mode)}>
            <ScoringSpark className="h-4 w-4" /> Suggest
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
