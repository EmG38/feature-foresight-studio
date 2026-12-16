import { AlertTriangle } from "lucide-react";

/** Amber line under a role: places someone left, while others could still take them. */
export function OpenPlaces({ n }: { n: number }) {
  return (
    <p className="flex items-center gap-2 border-b border-warning-300 bg-warning-0 px-4 py-2 text-sm">
      <AlertTriangle className="h-4 w-4 shrink-0 text-warning-500" />
      {n} {n === 1 ? "place is" : "places are"} open. Pick someone from Unassigned below, or use
      Suggest again.
    </p>
  );
}
