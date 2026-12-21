import { ScoringSpark } from "@/components/admin/AutoScoredBadge";
import { WhyOff } from "@/components/ui/why-off";
import { cn } from "@/lib/utils";

export interface Scope {
  key: string;
  label: string;
  /** How many people it takes. None: listed, but off. */
  n: number;
  /** Opens the pop-up on this scope, or switches the open pop-up to it. */
  onSelect: () => void;
}

/** The scope list an open pop-up shows, and the one it's on. */
export interface Scopes {
  current: string;
  list: Scope[];
}

/**
 * The page's one gradient button. It opens its pop-up on everyone; who it takes (everyone, one
 * zone or role, ...) is picked in the pop-up. With nobody to act on it stays, in grey.
 */
export function ScopeButton({
  label,
  scopes,
  none,
}: {
  label: string;
  /** Everyone first. */
  scopes: [Scope, ...Scope[]];
  /** Why it's off when nobody is in any scope. */
  none: string;
}) {
  const first = scopes.find((s) => s.n > 0);
  return (
    <WhyOff reason={first ? undefined : none}>
      <button
        type="button"
        disabled={!first}
        onClick={first?.onSelect}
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

/** "Who": the radio list at the top of an Accept all / Assign all pop-up. */
export function ScopePicker({ scopes, empty }: { scopes: Scopes; empty: string }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 font-medium text-neutral-muted">Who</legend>
      <div className="flex max-h-56 flex-col gap-1 overflow-y-auto" role="radiogroup">
        {scopes.list.map((s) => {
          const off = s.n === 0;
          return (
            <WhyOff key={s.key} reason={off ? empty : undefined}>
              <label
                className={cn(
                  "flex flex-1 items-center gap-2.5 rounded-lg px-2 py-1.5",
                  off ? "pointer-events-none text-neutral-300" : "cursor-pointer hover:bg-muted",
                )}
              >
                <input
                  type="radio"
                  name="scope"
                  disabled={off}
                  checked={scopes.current === s.key}
                  onChange={s.onSelect}
                  className="h-4 w-4 accent-primary"
                />
                <span
                  className={cn(
                    "flex-1",
                    scopes.current === s.key ? "text-foreground" : !off && "text-neutral-muted",
                  )}
                >
                  {s.label}
                </span>
                <span className="tabular-nums text-neutral-muted">({s.n})</span>
              </label>
            </WhyOff>
          );
        })}
      </div>
    </fieldset>
  );
}
