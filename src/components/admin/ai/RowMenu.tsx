import type { ComponentProps, ReactNode } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

/** The small white menu from Figma: the tag menu, the row actions and their lists. */
export const MENU =
  "min-w-[150px] divide-y divide-[#EEF0F3] rounded-lg border-[#EEF0F3] bg-white p-0 shadow-[0_4px_16px_rgba(0,0,0,0.12)]";
export const MENU_ITEM =
  "min-h-9 cursor-pointer whitespace-nowrap rounded-none px-4 py-0 text-sm font-normal text-[#111827] focus:bg-neutral-100 focus:text-[#111827] data-[state=open]:bg-neutral-100";

/** off: why the item can't be used now. It stays in the menu, greyed. */
export function MenuItem({
  danger = false,
  off,
  className,
  ...rest
}: ComponentProps<typeof DropdownMenuItem> & { danger?: boolean; off?: string | undefined }) {
  return (
    <DropdownMenuItem
      className={cn(
        MENU_ITEM,
        danger && "text-error-500 focus:text-error-500",
        off && "data-[disabled]:pointer-events-auto data-[disabled]:cursor-not-allowed",
        className,
      )}
      {...(off ? { disabled: true, title: off } : {})}
      {...rest}
    />
  );
}

/** Three dots at the end of a row. Its items are the row's actions. */
export function RowMenu({ name, children }: { name: string; children: ReactNode }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Actions for ${name}`}
          className="inline-flex h-8 w-8 items-center justify-center rounded-pill text-black transition-colors hover:bg-neutral-100 data-[state=open]:bg-neutral-100"
        >
          <svg width="4" height="16" viewBox="0 0 4 16" fill="currentColor" aria-hidden="true">
            <circle cx="2" cy="2" r="2" />
            <circle cx="2" cy="8" r="2" />
            <circle cx="2" cy="14" r="2" />
          </svg>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={4} className={MENU}>
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
