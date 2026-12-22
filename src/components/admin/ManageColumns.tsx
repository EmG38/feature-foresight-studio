import { Check, Columns3Cog } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { WhyOff } from "@/components/ui/why-off";
import type { ColumnDef } from "@/lib/prototype/columns";
import { cn } from "@/lib/utils";

/**
 * Figma "Edit columns enhancement": one icon, always at the end of the header row, opens a
 * checklist of the columns. Check to show, uncheck to hide; it applies at once.
 */
export function ManageColumns({
  columns,
  hidden,
  onToggle,
  bg = "bg-muted",
}: {
  /** The header row's background: the icon stays put over scrolled columns. */
  bg?: string;
  columns: ColumnDef[];
  hidden: Set<string>;
  onToggle: (key: string) => void;
}) {
  const shownOthers = columns.filter((c) => !c.locked && !hidden.has(c.key)).length;
  return (
    <th className={cn("sticky right-0 w-[38px] border-l border-border px-0 py-0", bg)}>
      <Popover>
        <TooltipProvider delayDuration={200}>
          <Tooltip>
            <TooltipTrigger asChild>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label="Manage columns"
                  className="mx-auto flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-primary outline-none hover:bg-primary-subtle focus-visible:ring-2 focus-visible:ring-primary data-[state=open]:bg-primary-subtle"
                >
                  <Columns3Cog className="h-4 w-4" />
                </button>
              </PopoverTrigger>
            </TooltipTrigger>
            <TooltipContent className="bg-neutral-950 px-3 py-2 text-white">
              Manage columns
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <PopoverContent
          align="end"
          sideOffset={6}
          // Focus stays on the icon, so the locked column's "Always shown" tip doesn't pop up.
          onOpenAutoFocus={(e) => e.preventDefault()}
          className="w-60 rounded-lg border border-border bg-background p-2 shadow-lg"
        >
          <p className="px-2 pb-1.5 pt-1 text-[13px] font-semibold text-neutral-muted">
            Manage columns
          </p>
          <div className="flex flex-col">
            {columns.map((c) => {
              const on = !hidden.has(c.key);
              const off = c.locked
                ? "Always shown"
                : on && shownOthers <= 1
                  ? "Keep at least one more column"
                  : undefined;
              return (
                <WhyOff key={c.key} reason={off}>
                  <label
                    className={cn(
                      "flex flex-1 items-center gap-2.5 rounded-md px-2 py-1.5 text-sm font-normal text-foreground",
                      off ? "opacity-60" : "cursor-pointer hover:bg-muted",
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={on}
                      disabled={!!off}
                      onChange={() => onToggle(c.key)}
                      className="peer sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={cn(
                        "grid h-4 w-4 shrink-0 place-content-center rounded border peer-focus-visible:ring-2 peer-focus-visible:ring-primary",
                        on ? "border-primary bg-primary text-white" : "border-neutral-300",
                      )}
                    >
                      {on && <Check className="h-3 w-3" strokeWidth={3} />}
                    </span>
                    {c.label}
                  </label>
                </WhyOff>
              );
            })}
          </div>
        </PopoverContent>
      </Popover>
    </th>
  );
}

/** The matching empty cell at the end of each row, so the columns line up. */
export function ManageColumnsSpacer() {
  return <td aria-hidden="true" className="w-[38px] p-0" />;
}
