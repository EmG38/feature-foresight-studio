import type { MouseEvent } from "react";

/** A header click folds the list, unless it landed on its own controls (a checkbox, a button). */
export const foldOnClick = (onToggle: (() => void) | undefined, off = false) =>
  onToggle && !off
    ? (e: MouseEvent) => {
        if ((e.target as HTMLElement).closest("button, input, a, label, [role=menu]")) return;
        onToggle();
      }
    : undefined;
