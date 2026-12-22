import type { ReactNode } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { ComboBox } from "@/components/ui/combo-box";
import { WhyOff } from "@/components/ui/why-off";
import { SearchBox } from "@/components/admin/ai/SearchBox";

export interface TableFilter {
  /** "Role", "Zone"… */
  label: string;
  /** "" for all. */
  value: string;
  options: string[];
  onChange: (value: string) => void;
}

/** The row above every applicant table, as in Figma: search on the left; actions, then Filter, on the right. */
export function TableTools({
  query,
  onQuery,
  disabled = false,
  actions,
  filters,
}: {
  query: string;
  onQuery: (v: string) => void;
  /** Nobody in the table yet. */
  disabled?: boolean;
  actions?: ReactNode;
  filters: TableFilter[];
}) {
  const active = filters.filter((f) => f.value).length;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <SearchBox
        value={query}
        onChange={onQuery}
        disabled={disabled}
        placeholder="Search by Name/ID"
      />
      <div className="flex flex-wrap items-center gap-2">
        {actions}
        <Popover>
          <WhyOff reason={disabled ? "Nothing to filter yet" : undefined}>
            <PopoverTrigger asChild>
              <Button variant="brand-outline" size="ds-md" type="button" disabled={disabled}>
                <SlidersHorizontal className="h-4 w-4" />
                Filter{active > 0 && ` · ${active}`}
              </Button>
            </PopoverTrigger>
          </WhyOff>
          <PopoverContent align="end" className="w-72 rounded-xl p-4">
            <div className="flex flex-col gap-3">
              {filters.map((f) => (
                <div key={f.label} className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-medium">{f.label}</span>
                  <ComboBox
                    label={f.label}
                    value={f.value}
                    onChange={f.onChange}
                    options={[{ value: "", label: `All ${f.label.toLowerCase()}s` }, ...f.options]}
                  />
                </div>
              ))}
              <Button
                variant="neutral"
                size="ds-36"
                type="button"
                disabled={active === 0}
                onClick={() => filters.forEach((f) => f.onChange(""))}
              >
                Clear filters
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}
