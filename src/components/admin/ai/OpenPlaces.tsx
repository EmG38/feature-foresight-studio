import { AlertTriangle } from "lucide-react";

/** Amber line under a role: places someone left, while others could still take them. */
export function OpenPlaces({
  n,
  from = "Unassigned",
}: {
  n: number;
  /** Where the others are listed. */ from?: string;
}) {
  return (
    <p className="flex items-center gap-2 border-b border-warning-300 bg-warning-0 px-4 py-2 text-sm">
      <AlertTriangle className="h-4 w-4 shrink-0 text-warning-500" />
      {n} open {n === 1 ? "place" : "places"}. Reshuffle, or pick someone from {from}.
    </p>
  );
}
