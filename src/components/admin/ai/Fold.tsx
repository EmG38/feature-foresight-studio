import { ChevronDown, ChevronRight } from "lucide-react";

/**
 * The fold control of every list header: at the right end, pointing down when open and right
 * when folded. The whole header folds too (see `foldOnClick`).
 */
export function FoldButton({
  open,
  onToggle,
  name,
  disabled,
  reason,
}: {
  open: boolean;
  onToggle: () => void;
  /** What folds: "Usher · Morning". */
  name: string;
  disabled?: boolean | undefined;
  /** Why it can't open, as its tooltip. */
  reason?: string | undefined;
}) {
  const Icon = open ? ChevronDown : ChevronRight;
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-label={`${open ? "Collapse" : "Expand"} ${name}`}
      title={disabled ? reason : undefined}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#64748B] transition-colors hover:bg-black/5 hover:text-[#121212] disabled:cursor-not-allowed disabled:opacity-50"
    >
      <Icon className="h-5 w-5" />
    </button>
  );
}
