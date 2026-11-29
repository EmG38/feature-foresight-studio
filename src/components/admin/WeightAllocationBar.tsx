import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { allocate, allocateAtEdge, FACTORS, type FactorId, type Weights } from "@/lib/weights/weights";

type Props = {
  weights: Weights;
  locked: readonly FactorId[];
  onChange: (next: Weights, previous: Weights) => void;
};

export function WeightAllocationBar({ weights, locked, onChange }: Props) {
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: FactorId; weights: Weights; left: number; width: number; offset: number } | null>(null);
  let edge = 0;

  return (
    <div ref={track} aria-label="Matching weights allocation" className="relative my-6 h-12">
      <div className="flex h-full overflow-hidden rounded-lg bg-muted">
        {FACTORS.map((factor) => (
          <div key={factor.id} data-factor={factor.id} data-zero={weights[factor.id] === 0}
            data-testid={`segment-${factor.id}`}
            className="allocation-factor allocation-swatch flex min-w-0 items-center justify-center overflow-hidden text-sm font-semibold tabular-nums text-primary-foreground"
            style={{ width: `${weights[factor.id]}%` }}
            title={`${factor.label}: ${weights[factor.id]}%${locked.includes(factor.id) ? " (locked)" : ""}`}>
            {weights[factor.id] >= 8 && <span>{weights[factor.id]}%</span>}
          </div>
        ))}
      </div>
      {FACTORS.slice(0, -1).map((factor) => {
        edge += weights[factor.id];
        const position = edge;
        const disabled = locked.includes(factor.id) || FACTORS.every((f) => f.id === factor.id || locked.includes(f.id));
        const max = 100 - FACTORS.reduce((sum, f) => sum + (locked.includes(f.id) ? weights[f.id] : 0), 0);
        return (
          <Button key={factor.id} variant="neutral-ghost" size="icon-sm" role="slider" type="button"
            aria-label={`${factor.label} allocation`} aria-valuemin={0} aria-valuemax={max}
            aria-valuenow={weights[factor.id]} aria-valuetext={`${weights[factor.id]}%`} aria-orientation="horizontal"
            disabled={disabled} title={`${factor.label}: ${weights[factor.id]}%`}
            className="allocation-handle absolute top-1/2 z-10 flex h-8 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center cursor-ew-resize"
            style={{ left: `${position}%` }}
            onPointerDown={(event) => {
              if (event.button !== 0 || !track.current) return;
              const rect = track.current.getBoundingClientRect();
              if (rect.width === 0) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              drag.current = { id: factor.id, weights, left: rect.left, width: rect.width,
                offset: (event.clientX - rect.left) / rect.width * 100 - position };
            }}
            onPointerMove={(event) => {
              const gesture = drag.current;
              if (!gesture) return;
              const percent = (event.clientX - gesture.left) / gesture.width * 100 - gesture.offset;
              onChange(allocateAtEdge(gesture.weights, gesture.id, percent, locked), gesture.weights);
            }}
            onPointerUp={() => { drag.current = null; }}
            onPointerCancel={() => { drag.current = null; }}
            onLostPointerCapture={() => { drag.current = null; }}
            onKeyDown={(event) => {
              let value = weights[factor.id];
              if (event.key === "ArrowRight" || event.key === "ArrowUp") value += event.shiftKey ? 10 : 1;
              else if (event.key === "ArrowLeft" || event.key === "ArrowDown") value -= event.shiftKey ? 10 : 1;
              else if (event.key === "Home") value = 0;
              else if (event.key === "End") value = max;
              else return;
              event.preventDefault();
              onChange(allocate(weights, factor.id, value, locked), weights);
            }}>
            {/* Matches ui/slider.tsx's thumb exactly, so this handle reads as the same control. */}
            <span aria-hidden className="block h-4 w-4 rounded-full border border-primary/50 bg-background shadow transition-colors" />
          </Button>
        );
      })}
    </div>
  );
}