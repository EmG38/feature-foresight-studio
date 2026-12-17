import type { ReactNode } from "react";
import { SearchX, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Props {
  icon: LucideIcon;
  title: string;
  /** One line of help. Leave out when the title says it all. */
  body?: string;
  action?: ReactNode;
  /** success: green circle, for "nothing left to do". */
  tone?: "neutral" | "success";
  /** Smaller and without the dashed frame, for use inside a zone or role section. */
  nested?: boolean;
}

/** The one empty state: every "nothing here" on the page is drawn with it. */
export function EmptyState({
  icon: Icon,
  title,
  body,
  action,
  tone = "neutral",
  nested = false,
}: Props) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-2 bg-background px-6 text-center",
        nested ? "py-7" : "rounded-card border border-dashed border-primary-soft py-14",
      )}
    >
      <span
        className={cn(
          "mb-1 flex items-center justify-center rounded-pill",
          nested ? "h-10 w-10" : "h-12 w-12",
          tone === "success" ? "bg-success-subtle text-success" : "bg-primary-subtle text-primary",
        )}
      >
        <Icon className="h-5 w-5" />
      </span>
      <p className={cn("font-semibold", nested ? "text-sm" : "text-base")}>{title}</p>
      {body && <p className="max-w-md text-sm text-neutral-muted">{body}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/** A search that found nobody. */
export function NoMatches({ query, onClear }: { query: string; onClear: () => void }) {
  return (
    <EmptyState
      icon={SearchX}
      title={`No applicants match '${query.trim()}'`}
      body="Check the spelling, or search by ID instead."
      action={
        <Button variant="brand-outline" size="ds-36" type="button" onClick={onClear}>
          Clear search
        </Button>
      }
    />
  );
}
