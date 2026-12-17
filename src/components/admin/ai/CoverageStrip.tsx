import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/** suggested: everyone the AI suggests. review: the suggested people worth a second look. */
export type CoverageFilter = "suggested" | "review" | null;

interface Props {
  suggested: number;
  review: number;
  active: CoverageFilter;
  onChange: (f: CoverageFilter) => void;
}

/** Two chips under the AI banner. Each filters the list below. */
export function CoverageStrip({ suggested, review, active, onChange }: Props) {
  const chips = [
    { id: "suggested", text: `${suggested} suggested`, n: suggested },
    { id: "review", text: `${review} to review`, n: review },
  ] as const;
  return (
    <div
      role="group"
      aria-label="Coverage"
      className="flex flex-wrap items-center justify-end gap-3"
    >
      {chips.map((chip) => {
        const on = active === chip.id;
        return (
          <button
            key={chip.id}
            type="button"
            aria-pressed={on}
            title={on ? "Show everyone" : `Show only the ${chip.text}`}
            disabled={chip.n === 0 && !on}
            onClick={() => onChange(on ? null : chip.id)}
            className={cn(
              "inline-flex items-center gap-1 rounded-pill border px-3 py-1 text-[13px] tabular-nums transition-colors disabled:text-neutral-muted",
              on
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border enabled:hover:border-primary-soft enabled:hover:bg-primary-subtle",
            )}
          >
            {chip.text}
            {on && <X className="h-3.5 w-3.5" />}
          </button>
        );
      })}
    </div>
  );
}
