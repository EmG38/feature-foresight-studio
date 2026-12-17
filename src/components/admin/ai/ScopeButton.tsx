import { ChevronDown } from "lucide-react";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { WhyOff } from "@/components/ui/why-off";
import { cn } from "@/lib/utils";
import { MENU, MenuItem } from "./RowMenu";

export interface Scope {
  key: string;
  label: string;
  /** How many people it takes. None: listed, but off. */
  n: number;
  onSelect: () => void;
}

const PART =
  "inline-flex h-full items-center justify-center gap-2 text-[13px] font-medium leading-5 transition-colors enabled:cursor-pointer enabled:hover:bg-black/10 enabled:active:bg-black/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white";

/**
 * The page's one gradient button. The main part takes the first scope (everyone); the arrow opens
 * all of them: everyone, one zone or role, or the people without a zone. With nobody to act on it
 * stays, in grey.
 */
export function ScopeButton({
  label,
  scopes,
  none,
}: {
  label: string;
  /** Everyone first. */
  scopes: [Scope, ...Scope[]];
  /** Why the main part is off when its scope is empty. */
  none: string;
}) {
  const main = scopes[0];
  const off = main.n === 0;
  const allOff = scopes.every((s) => s.n === 0);
  return (
    <WhyOff reason={allOff ? none : undefined}>
      <div
        role="group"
        aria-label={label}
        className={cn(
          "inline-flex h-9 items-stretch overflow-hidden rounded-lg",
          allOff
            ? "pointer-events-none bg-neutral-200 text-neutral-400"
            : !off && "bg-linear-to-r from-brand-500 to-fuchsia-500 text-white",
        )}
      >
        <WhyOff reason={off && !allOff ? none : undefined}>
          <button
            type="button"
            disabled={off}
            onClick={main.onSelect}
            className={cn(
              PART,
              "pl-3.5 pr-3",
              off && !allOff && "pointer-events-none bg-neutral-200 text-neutral-400",
            )}
          >
            <ScoringSpark className="h-4 w-4" /> {label}
          </button>
        </WhyOff>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              disabled={allOff}
              aria-label={`${label}: choose who`}
              className={cn(
                PART,
                "w-9 border-l border-white/30 data-[state=open]:bg-black/15",
                off && !allOff && "bg-primary-subtle text-primary focus-visible:ring-primary",
              )}
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" sideOffset={4} className={cn(MENU, "min-w-64")}>
            {scopes.map((s) => (
              <MenuItem
                key={s.key}
                off={s.n === 0 ? "No one here to accept" : undefined}
                onSelect={s.onSelect}
                className="justify-between gap-6"
              >
                {s.label}
                <span className="tabular-nums text-neutral-muted">({s.n})</span>
              </MenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </WhyOff>
  );
}
