import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface Option {
  value: string;
  label: string;
  disabled?: boolean;
}

/** The pop-ups' dropdown field. The label doubles as the placeholder until something is chosen. */
export function Select({
  label,
  showLabel = false,
  value,
  options,
  onChange,
  disabled = false,
}: {
  label: string;
  /** Also show the label above the field. */
  showLabel?: boolean;
  value: string;
  options: readonly (string | Option)[];
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  return (
    <label className="block">
      <span className={showLabel ? "mb-1.5 block font-medium text-neutral-muted" : "sr-only"}>
        {label}
      </span>
      <span className="relative block">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          className={cn(
            "h-10 w-full appearance-none rounded-lg border border-[#E2E8F0] bg-background px-4 pr-9 text-sm outline-none focus:border-primary disabled:cursor-not-allowed disabled:bg-[#F8FAFC] disabled:opacity-60",
            !value && "text-neutral-subtle",
          )}
        >
          <option value="" disabled>
            {showLabel ? `Select ${label.toLowerCase()}` : label}
          </option>
          {options.map((o) => {
            const opt: Option = typeof o === "string" ? { value: o, label: o } : o;
            return (
              <option
                key={opt.value}
                value={opt.value}
                disabled={!!opt.disabled}
                className={opt.disabled ? "text-neutral-subtle" : "text-foreground"}
              >
                {opt.label}
              </option>
            );
          })}
        </select>
        <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-subtle" />
      </span>
    </label>
  );
}
