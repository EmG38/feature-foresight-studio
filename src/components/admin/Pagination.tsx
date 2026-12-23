import { useState } from "react";
import { Check, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { pageList } from "@/lib/prototype/paging";

interface Props {
  /** Every row, not just this page. */
  total: number;
  /** 0-based. */
  page: number;
  perPage: number;
  onPage: (page: number) => void;
  onPerPage: (perPage: number) => void;
  /** "applicants" or "crew". */
  noun?: string;
  options?: readonly number[];
}

const SQUARE =
  "flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-sm font-medium transition-colors";

/**
 * The table footer from the Figma main table: "Showing 1–50 of 812 applicants", the page buttons,
 * and "Number Of Rows".
 */
export function Pagination({
  total,
  page,
  perPage,
  onPage,
  onPerPage,
  noun = "applicants",
  options = [10, 20, 50],
}: Props) {
  const [open, setOpen] = useState(false);
  const pages = Math.max(1, Math.ceil(total / perPage));
  const current = Math.min(page, pages - 1);
  const from = total === 0 ? 0 : current * perPage + 1;
  const to = Math.min(total, (current + 1) * perPage);
  return (
    <nav
      aria-label="Pages"
      className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pb-4 pt-[17px] text-sm"
    >
      <p className="text-[#64748B]">
        Showing{" "}
        <span className="text-[#121212]">
          {from}–{to}
        </span>{" "}
        of {total} {noun}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Previous page"
          disabled={current === 0}
          onClick={() => onPage(current - 1)}
          className={cn(SQUARE, "border-[#E2E8F0] bg-white text-[#64748B] disabled:opacity-50")}
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        {pageList(pages, current).map((i, k) =>
          i === null ? (
            <span key={`gap${k}`} className="px-1 text-[#64748B]">
              …
            </span>
          ) : (
            <button
              key={i}
              type="button"
              aria-current={i === current ? "page" : undefined}
              aria-label={`Page ${i + 1}`}
              onClick={() => onPage(i)}
              className={cn(
                SQUARE,
                i === current
                  ? "border-[#9645FF] bg-[#9645FF] text-white"
                  : "border-[#E2E8F0] bg-white text-[#64748B] hover:border-[#9645FF]",
              )}
            >
              {i + 1}
            </button>
          ),
        )}
        <button
          type="button"
          aria-label="Next page"
          disabled={current >= pages - 1}
          onClick={() => onPage(current + 1)}
          className={cn(SQUARE, "border-[#E2E8F0] bg-white text-[#64748B] disabled:opacity-50")}
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
      <div className="flex items-center gap-6">
        <span className="text-[#121212]">Number Of Rows</span>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger
            aria-label="Number of rows"
            className={cn(SQUARE, "gap-1 border-[#E2E8F0] bg-white text-[#64748B]")}
          >
            {perPage}
            <ChevronDown className="h-4 w-4" />
          </PopoverTrigger>
          <PopoverContent align="end" className="w-24 p-1">
            {options.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => {
                  onPerPage(n);
                  onPage(0);
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-sm hover:bg-[#F5F3FF]"
              >
                {n}
                {n === perPage && <Check className="h-4 w-4 text-[#9645FF]" />}
              </button>
            ))}
          </PopoverContent>
        </Popover>
      </div>
    </nav>
  );
}
