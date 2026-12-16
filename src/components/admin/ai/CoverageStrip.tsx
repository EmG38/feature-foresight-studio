import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/** suggested: everyone the AI suggests. review: the suggested people worth a second look. */
export type CoverageFilter = "suggested" | "review" | null;

interface Props {
  filled: number;
  quota: number;
  /** The one sentence, like "8 of 130 places filled". */
  label: string;
  suggested: number;
  review: number;
  active: CoverageFilter;
  onChange: (f: CoverageFilter) => void;
}

/** One line under the AI banner: how full the event is. Each chip filters the list below. */
export function CoverageStrip({
  filled,
  quota,
  label,
  suggested,
  review,
  active,
  onChange,
}: Props) {
  const chips = [
    { id: "suggested", text: `${suggested} suggested`, n: suggested },
    { id: "review", text: `${review} to review`, n: review },
  ] as const;
  return (
    <div
      role="group"
      aria-label="Coverage"
      className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-2 rounded-card border border-border bg-background px-4 py-2 text-sm"
    >
      <div aria-hidden="true" className="h-1.5 w-40 overflow-hidden rounded-pill bg-primary-soft">
        <div
          className="h-full rounded-pill bg-primary transition-[width] duration-500"
          style={{ width: `${quota ? Math.min(filled / quota, 1) * 100 : 100}%` }}
        />
      </div>
      <span className="mr-auto font-medium tabular-nums">{label}</span>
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
