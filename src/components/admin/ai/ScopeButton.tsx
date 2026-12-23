import { Check, ChevronDown } from "lucide-react";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { WhyOff } from "@/components/ui/why-off";
import { cn } from "@/lib/utils";
import { ALL, pickedCount, type Scope, type Scopes } from "./scopes";

/**
 * The page's one gradient button. It opens its pop-up on everyone; who it takes (everyone, one
 * zone or role, ...) is picked in the pop-up. With nobody to act on it stays, in grey.
 */
export function ScopeButton({
  label,
  scopes,
  onOpen,
  none,
}: {
  label: string;
  /** All suggested first. */
  scopes: Scope[];
  /** Opens the pop-up on these. */
  onOpen: (keys: string[]) => void;
  /** Why it's off when nobody is in any scope. */
  none: string;
}) {
  // Only people with a suggested place: the ones with no place are picked on purpose, in the pop-up.
  const first = scopes.find((s) => s.n > 0 && !s.apart);
  return (
    <WhyOff reason={first ? undefined : none}>
      <button
        type="button"
        disabled={!first}
        onClick={() => first && onOpen([first.key])}
        className={cn(
          "inline-flex h-9 items-center justify-center gap-2 rounded-lg px-3.5 text-[13px] font-medium leading-5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
          first
            ? "cursor-pointer bg-linear-to-r from-brand-500 to-fuchsia-500 text-white hover:brightness-95 active:brightness-90"
            : "pointer-events-none bg-neutral-200 text-neutral-400",
        )}
      >
        <ScoringSpark className="h-4 w-4" /> {label}
      </button>
    </WhyOff>
  );
}

/**
 * "Who" in an Accept all / Assign all pop-up: one compact field that opens a checkbox list. All
 * suggested is on by default; picking it clears the rest, and picking anything else clears it.
 */
export function ScopeField({
  label,
  scopes,
  empty,
}: {
  label: string;
  scopes: Scopes;
  /** Why a scope with nobody in it is off. */
  empty: string;
}) {
  const { picked, list, onPick } = scopes;
  const names = list.filter((x) => picked.includes(x.key)).map((x) => x.short);
  const shown =
    names.length === 0
      ? `Choose ${label.toLowerCase()}`
      : names.length <= 2
        ? names.join(", ")
        : `${names[0]} +${names.length - 1} more`;
  const toggle = (key: string) => {
    if (picked.includes(key)) onPick(picked.filter((k) => k !== key));
    else if (key === ALL) onPick([ALL]);
    else onPick([...picked.filter((k) => k !== ALL), key]);
  };
  const row = (x: Scope) => {
    const on = picked.includes(x.key);
    const off = x.n === 0;
    return (
      <WhyOff key={x.key} reason={off ? empty : undefined}>
        <button
          type="button"
          role="menuitemcheckbox"
          aria-checked={on}
          disabled={off}
          onClick={() => toggle(x.key)}
          className={cn(
            "flex w-full flex-1 items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm outline-none",
            off
              ? "pointer-events-none text-neutral-300"
              : "cursor-pointer hover:bg-muted focus-visible:bg-muted",
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "grid h-4 w-4 shrink-0 place-content-center rounded border",
              on ? "border-primary bg-primary text-white" : "border-neutral-300 bg-background",
            )}
          >
            {on && <Check className="h-3 w-3" strokeWidth={3} />}
          </span>
          <span className="flex-1">{x.label}</span>
          <span className="tabular-nums text-neutral-muted">{x.n}</span>
        </button>
      </WhyOff>
    );
  };
  const main = list.filter((x) => !x.apart);
  const apart = list.filter((x) => x.apart);
  return (
    <div>
      <span className="mb-1.5 block font-medium text-neutral-muted">{label}</span>
      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={`${label}: ${shown}`}
            className={cn(
              "flex h-10 w-full items-center gap-2 rounded-lg border border-border bg-background px-4 text-left text-sm outline-none focus-visible:border-primary data-[state=open]:border-primary",
              names.length === 0 && "text-neutral-subtle",
            )}
          >
            <span className="flex-1 truncate">{shown}</span>
            {names.length > 0 && (
              <span className="tabular-nums text-neutral-muted">{pickedCount(scopes)}</span>
            )}
            <ChevronDown className="h-4 w-4 shrink-0 text-neutral-subtle" />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          sideOffset={4}
          className="z-[60] w-(--radix-popover-trigger-width) p-1"
          role="menu"
        >
          <div className="flex max-h-64 flex-col overflow-y-auto">
            {main.map(row)}
            {apart.length > 0 && (
              <>
                <hr className="my-1 border-border" />
                {apart.map(row)}
              </>
            )}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
