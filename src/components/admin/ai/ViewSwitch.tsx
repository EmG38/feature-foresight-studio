import { LayoutGrid, List } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AiView } from "./useAiView";

const VIEWS = [
  { id: "list", label: "List", icon: List },
  { id: "board", label: "Board", icon: LayoutGrid },
] as const;

/** List | Board, in the AI banner. Same suggestions, two layouts. */
export function ViewSwitch({ view, onChange }: { view: AiView; onChange: (v: AiView) => void }) {
  return (
    <div
      role="group"
      aria-label="View"
      className="inline-flex gap-0.5 rounded-lg border border-white/25 bg-white/10 p-0.5"
    >
      {VIEWS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={view === id}
          onClick={() => onChange(id)}
          className={cn(
            "inline-flex h-[30px] items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium transition-colors",
            view === id ? "bg-white text-primary" : "text-white hover:bg-white/15",
          )}
        >
          <Icon className="h-3.5 w-3.5" /> {label}
        </button>
      ))}
    </div>
  );
}
