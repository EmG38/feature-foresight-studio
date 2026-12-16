import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/** ready: only Ready people. review: Review, Low and heads-up people. short: roles without enough people. */
export type CoverageFilter = "ready" | "review" | "short" | null;

interface Props {
  filled: number;
  quota: number;
  /** Joined, but still without a zone: why open places and suggestions don't add up. */
  waiting?: number;
  ready: number;
  review: number;
  short: number;
  active: CoverageFilter;
  onChange: (f: CoverageFilter) => void;
}

/** One line under the AI banner: how the event stands. Each number filters the list below. */
export function CoverageStrip({
  filled,
  quota,
  waiting = 0,
  ready,
  review,
  short,
  active,
  onChange,
}: Props) {
  const items = [
    { id: "ready", n: ready, label: "ready", dot: "bg-success" },
    { id: "review", n: review, label: "to review", dot: "bg-neutral-400" },
    {
      id: "short",
      n: short,
      label: short === 1 ? "role short" : "roles short",
      dot: "bg-error-500",
    },
  ] as const;
  return (
    <div
      role="group"
      aria-label="Coverage"
      className="flex min-h-11 flex-wrap items-center gap-1.5 rounded-card border border-border bg-background px-3 py-1.5 text-sm"
    >
      <button
        type="button"
        aria-pressed={active === null}
        title="Show everyone"
        onClick={() => onChange(null)}
        className="rounded-pill px-2 py-1 hover:bg-muted"
      >
        Coverage{" "}
        <strong className="font-semibold tabular-nums">
          {filled}/{quota}
        </strong>{" "}
        filled
      </button>
      {waiting > 0 && (
        <span className="pr-1 text-neutral-muted">+ {waiting} joined, waiting for a zone</span>
      )}
      <span aria-hidden="true" className="mx-1 h-4 w-px bg-border" />
      {items.map((it) => {
        const on = active === it.id;
        return (
          <span
            key={it.id}
            className={cn(
              "inline-flex items-center rounded-pill",
              on ? "bg-primary text-primary-foreground" : it.n > 0 && "hover:bg-muted",
            )}
          >
            <button
              type="button"
              aria-pressed={on}
              disabled={it.n === 0 && !on}
              onClick={() => onChange(on ? null : it.id)}
              className={cn(
                "inline-flex items-center gap-1.5 py-1 pl-2.5 disabled:text-neutral-muted",
                on ? "pr-1" : "pr-2.5",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "h-2 w-2 rounded-pill",
                  on ? "bg-white" : it.n ? it.dot : "bg-border",
                )}
              />
              <strong className="font-semibold tabular-nums">{it.n}</strong> {it.label}
            </button>
            {on && (
              <button
                type="button"
                aria-label="Clear filter"
                onClick={() => onChange(null)}
                className="mr-1 rounded-pill p-1 hover:bg-white/20"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </span>
        );
      })}
    </div>
  );
}
