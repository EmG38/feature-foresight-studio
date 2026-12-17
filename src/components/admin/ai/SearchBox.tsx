import { Search } from "lucide-react";

/** The search field above every table. */
export function SearchBox({
  value,
  onChange,
  disabled = false,
}: {
  value: string;
  onChange: (v: string) => void;
  /** Nobody to search. */
  disabled?: boolean;
}) {
  return (
    <label className="flex h-9 w-[300px] max-w-full items-center gap-2 rounded-lg border border-border bg-background px-3 text-sm">
      <Search className="h-4 w-4 shrink-0 text-neutral-subtle" />
      <input
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search by name or ID"
        className="min-w-0 flex-1 bg-transparent outline-none disabled:cursor-not-allowed"
      />
    </label>
  );
}
