import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const TONE = {
  neutral: "bg-neutral-100 text-neutral-700",
  success: "bg-success-subtle text-success-hover",
  warning: "bg-[#FEF3C7] text-warning-800",
  error: "bg-error-50 text-error-700",
  white: "bg-background text-foreground",
} as const;
export type ChipTone = keyof typeof TONE;

/** The look of every small status on the page: scores, "Filled", "4/26 filled", "No zone". */
export const chipClass = (tone: ChipTone, className?: string) =>
  cn(
    "inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-pill px-2.5 text-xs font-medium tabular-nums",
    TONE[tone],
    className,
  );

export function Chip({ tone = "neutral", children }: { tone?: ChipTone; children: ReactNode }) {
  return <span className={chipClass(tone)}>{children}</span>;
}
