import { LayoutGrid, List } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AiView } from "./useAiView";

const VIEWS = [
  { id: "list", label: "List", icon: List },
  { id: "board", label: "Board", icon: LayoutGrid },
] as const;

/** List | Board, first in the toolbar under the AI bar. Same suggestions, two layouts. */
export function ViewSwitch({ view, onChange }: { view: AiView; onChange: (v: AiView) => void }) {
  return (
    <div
      role="group"
      aria-label="View"
      className="inline-flex h-9 items-center gap-0.5 rounded-lg border border-[#E5E7EB] bg-white p-0.5"
    >
      {VIEWS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={view === id}
          onClick={() => onChange(id)}
          className={cn(
            "inline-flex h-[30px] items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium transition-colors",
            view === id ? "bg-[#F4F0FF] text-primary" : "text-neutral-muted hover:text-foreground",
          )}
        >
          <Icon className="h-3.5 w-3.5" /> {label}
        </button>
      ))}
    </div>
  );
}
