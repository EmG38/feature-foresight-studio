import { useId, useRef, useState, type KeyboardEvent } from "react";
import { ChevronDown } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export interface ComboOption {
  value: string;
  label: string;
  /** Shown greyed out with this hint, never hidden. */
  off?: string | undefined;
}

/**
 * The design system's "Combo Box": a 40px field and, right under it, a white menu of 28px options.
 * The one dropdown for every form in Create event, Edit event and the Zones tab.
 */
export function ComboBox({
  value,
  onChange,
  options,
  placeholder = "Select",
  label,
  invalid,
  empty = "Nothing to pick yet",
  onBlur,
  id,
  disabled = false,
}: {
  value: string;
  onChange: (value: string) => void;
  options: readonly (string | ComboOption)[];
  placeholder?: string | undefined;
  /** Accessible name when there is no visible label tied to it. */
  label?: string | undefined;
  invalid?: boolean | undefined;
  /** Menu text when there are no options. */
  empty?: string | undefined;
  /** When the menu closes: the field counts as touched. */
  onBlur?: (() => void) | undefined;
  id?: string | undefined;
  /** Greyed out and not openable, e.g. until another field is filled. */
  disabled?: boolean | undefined;
}) {
  const list: ComboOption[] = options.map((o) =>
    typeof o === "string" ? { value: o, label: o } : o,
  );
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const listId = useId();
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const current = list.find((o) => o.value === value);

  const toggle = (next: boolean) => {
    setOpen(next);
    if (next) {
      const i = list.findIndex((o) => o.value === value);
      setActive(i >= 0 ? i : list.findIndex((o) => !o.off));
    } else onBlur?.();
  };
  const pick = (o: ComboOption) => {
    if (o.off) return;
    onChange(o.value);
    toggle(false);
  };
  const move = (step: number) => {
    if (list.length === 0) return;
    let i = active;
    for (let n = 0; n < list.length; n++) {
      i = (i + step + list.length) % list.length;
      if (!list[i]!.off) break;
    }
    setActive(i);
    items.current[i]?.scrollIntoView({ block: "nearest" });
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return toggle(true);
      move(e.key === "ArrowDown" ? 1 : -1);
    } else if ((e.key === "Enter" || e.key === " ") && open) {
      e.preventDefault();
      const o = list[active];
      if (o) pick(o);
    }
  };

  return (
    <Popover open={open} onOpenChange={toggle}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          role="combobox"
          disabled={disabled}
          aria-label={label}
          aria-expanded={open}
          aria-controls={listId}
          aria-invalid={invalid || undefined}
          onKeyDown={onKey}
          className={cn(
            "flex h-10 w-full items-center justify-between gap-2 rounded-lg border bg-white px-3 py-2 text-left text-sm leading-5 outline-none transition-colors disabled:cursor-not-allowed disabled:bg-[#F8FAFC]",
            invalid
              ? "border-destructive"
              : open
                ? "border-[#9645FF]"
                : "border-[#E2E8F0] focus-visible:border-[#9645FF]",
          )}
        >
          <span className={cn("min-w-0 truncate", current ? "text-[#121212]" : "text-[#64748B]")}>
            {current?.label ?? placeholder}
          </span>
          <ChevronDown
            aria-hidden
            className={cn(
              "h-4 w-4 shrink-0 text-[#94A3B8] transition-transform",
              open && "rotate-180",
            )}
          />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={4}
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="w-(--radix-popover-trigger-width) rounded-xl border-0 p-0 py-2 shadow-[0_8px_24px_rgba(16,24,40,0.12)]"
      >
        <div id={listId} role="listbox" aria-label={label} className="max-h-60 overflow-y-auto">
          {list.length === 0 && <p className="px-4 py-1 text-sm text-[#64748B]">{empty}</p>}
          {list.map((o, i) => (
            <button
              key={o.value || `empty-${i}`}
              ref={(el) => {
                items.current[i] = el;
              }}
              type="button"
              role="option"
              aria-selected={o.value === value}
              aria-disabled={o.off ? true : undefined}
              onMouseEnter={() => !o.off && setActive(i)}
              onClick={() => pick(o)}
              className={cn(
                "flex min-h-7 w-full items-center justify-between gap-3 px-4 py-1 text-left text-sm leading-5",
                o.off ? "cursor-not-allowed text-[#94A3B8]" : "text-[#121212]",
                !o.off && (i === active || o.value === value) && "bg-[#F5F3FF]",
              )}
            >
              <span className="min-w-0 truncate">{o.label}</span>
              {o.off && <span className="shrink-0 text-xs">{o.off}</span>}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
