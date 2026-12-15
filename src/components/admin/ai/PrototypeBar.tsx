import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronUp, Compass } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import type { Demo } from "@/lib/crew-match/data";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "prototype-bar-collapsed";

interface Props {
  proposal: 1 | 2;
  onProposal: (p: 1 | 2) => void;
  demo: Demo;
  onDemo: (change: Partial<Demo>) => void;
  /** The Joined states only matter while that tab is open. */
  showCrew: boolean;
}

/**
 * Floating navigator for whoever is reviewing the prototype: proposals and demo states. It sits
 * above the page on purpose and looks nothing like it, so nobody takes it for part of the design.
 */
export function PrototypeBar({ proposal, onProposal, demo, onDemo, showCrew }: Props) {
  // Rendered only in the browser: it's portaled to <body> and remembers if it was collapsed.
  const [collapsed, setCollapsed] = useState<boolean | null>(null);
  useEffect(() => setCollapsed(localStorage.getItem(STORAGE_KEY) === "1"), []);
  if (collapsed === null) return null;
  const toggle = () => {
    localStorage.setItem(STORAGE_KEY, collapsed ? "0" : "1");
    setCollapsed(!collapsed);
  };
  return createPortal(
    <TooltipProvider delayDuration={150}>
      <div
        role="region"
        aria-label="Prototype navigator"
        className="fixed left-1/2 top-2 z-[60] flex max-w-[calc(100vw-1rem)] -translate-x-1/2 items-center gap-3 overflow-x-auto whitespace-nowrap rounded-full bg-[#111827]/90 p-1.5 font-sans text-xs font-medium text-white shadow-[0_8px_30px_-6px_rgba(0,0,0,0.5)] ring-1 ring-white/15 backdrop-blur"
      >
        <button
          type="button"
          onClick={toggle}
          aria-expanded={!collapsed}
          title={collapsed ? "Open the prototype navigator" : "Collapse"}
          className="flex h-7 items-center gap-1.5 rounded-full px-2.5 text-white/80 hover:bg-white/10 hover:text-white"
        >
          <Compass className="h-3.5 w-3.5" /> Prototype
        </button>
        {!collapsed && (
          <>
            <Segments
              label="Proposal"
              value={proposal}
              onChange={onProposal}
              options={[
                { value: 1, label: "Proposal 1", tip: "Two AI modes: by role or by zone" },
                {
                  value: 2,
                  label: "Proposal 2",
                  tip: "One zone-first AI view, with a single-zone hint",
                },
              ]}
            />
            {proposal === 2 && (
              <Segments
                label="Event"
                showLabel
                value={demo.layout}
                onChange={(layout) => onDemo({ layout })}
                options={[
                  { value: "five", label: "5 zones" },
                  { value: "one", label: "1 zone" },
                ]}
              />
            )}
            {showCrew && (
              <Segments
                label="Joined"
                showLabel
                value={demo.crew}
                onChange={(crew) => onDemo({ crew })}
                options={[
                  { value: "unzoned", label: "Unzoned crew" },
                  { value: "zoned", label: "All zoned" },
                  { value: "nozones", label: "No zones yet" },
                ]}
              />
            )}
            <button
              type="button"
              onClick={toggle}
              aria-label="Collapse the prototype navigator"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
            >
              <ChevronUp className="h-4 w-4" />
            </button>
          </>
        )}
      </div>
    </TooltipProvider>,
    document.body,
  );
}

function Segments<T extends string | number>({
  label,
  showLabel = false,
  value,
  onChange,
  options,
}: {
  label: string;
  showLabel?: boolean;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; tip?: string }[];
}) {
  return (
    <div className="flex items-center gap-2">
      {showLabel && <span className="text-white/60">{label}</span>}
      <div role="radiogroup" aria-label={label} className="flex rounded-full bg-white/10 p-0.5">
        {options.map((o) => {
          const button = (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={value === o.value}
              onClick={() => onChange(o.value)}
              className={cn(
                "h-6 rounded-full px-3 transition-colors",
                value === o.value ? "bg-white text-[#111827]" : "text-white/75 hover:text-white",
              )}
            >
              {o.label}
            </button>
          );
          return o.tip ? (
            <Tooltip key={o.value}>
              <TooltipTrigger asChild>{button}</TooltipTrigger>
              <TooltipContent side="bottom" className="z-[70] bg-[#111827] text-white">
                {o.tip}
              </TooltipContent>
            </Tooltip>
          ) : (
            button
          );
        })}
      </div>
    </div>
  );
}
