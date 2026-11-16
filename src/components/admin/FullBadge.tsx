import { Check } from "lucide-react";

export function FullBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-pill bg-success-subtle px-2.5 py-0.5 text-xs font-medium text-success-hover">
      <Check className="h-3 w-3" /> Full
    </span>
  );
}
