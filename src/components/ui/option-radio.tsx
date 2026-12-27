import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * The Figma "Radio with text": a 16px circle, grey border when off, slate border with a 10px
 * deep-purple dot when on. The native input stays for keyboard and screen readers.
 */
export function RadioDot({
  name,
  checked,
  disabled = false,
  onChange,
  className,
}: {
  name: string;
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
  className?: string;
}) {
  return (
    <span className={cn("relative mt-0.5 flex h-4 w-4 shrink-0", className)}>
      <input
        type="radio"
        name={name}
        checked={checked}
        disabled={disabled}
        onChange={onChange}
        className="peer absolute inset-0 m-0 cursor-pointer opacity-0 disabled:cursor-not-allowed"
      />
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none flex h-4 w-4 items-center justify-center rounded-pill border bg-background peer-focus-visible:ring-2 peer-focus-visible:ring-[#94A3B8] peer-focus-visible:ring-offset-1",
          checked ? "border-[#64748B]" : "border-[#E2E8F0]",
        )}
      >
        {checked && <span className="h-2.5 w-2.5 rounded-pill bg-[#5B21B6]" />}
      </span>
    </span>
  );
}

/** One option: the dot, its text, an optional helper line, and what opens under it. */
export function OptionRadio({
  name,
  checked,
  onChange,
  label,
  help,
  disabled = false,
  children,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  label: string;
  help?: string;
  disabled?: boolean;
  /** Fields that belong to this option, lined up with its text. */
  children?: ReactNode;
}) {
  return (
    <div>
      <label
        className={cn(
          "flex items-start gap-3 text-left",
          disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
        )}
      >
        <RadioDot name={name} checked={checked} disabled={disabled} onChange={onChange} />
        <span className="flex flex-col gap-1">
          <span className="text-sm leading-5 text-[#64748B]">{label}</span>
          {help && <span className="text-xs leading-4 text-[#94A3B8]">{help}</span>}
        </span>
      </label>
      {children && <div className="mt-2 flex flex-col gap-3 pl-7">{children}</div>}
    </div>
  );
}

/** A labelled group of options. Groups sit 24px apart; options 12px apart. */
export function OptionGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-col text-left">
      <span className="mb-2 text-sm font-medium leading-5 text-[#64748B]">{label}</span>
      <div className="flex flex-col gap-3">{children}</div>
    </div>
  );
}
