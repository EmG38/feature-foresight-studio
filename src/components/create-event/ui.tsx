import type { ReactNode } from "react";
import { ArrowLeft, Trash2 } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Shared building blocks so every Create Event step matches the Figma screens. */
export function Field({ label, required, children, className }: { label: string; required?: boolean; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <Label className="text-xs font-normal text-foreground">{label}{required && <span className="text-destructive"> *</span>}</Label>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

export function Card({ title, action, children, className }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-card border border-border bg-card", className)}>
      {title && (
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
          <h3 className="text-sm font-semibold">{title}</h3>
          {action}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function StepHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="mb-6">
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="mt-1 text-xs text-neutral-muted">{subtitle}</p>
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button
      type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={cn("relative h-5 w-9 shrink-0 rounded-pill transition-colors", checked ? "bg-primary" : "bg-neutral-border")}
    >
      <span className={cn("absolute left-0 top-0.5 h-4 w-4 rounded-pill bg-background shadow-sm transition-transform", checked ? "translate-x-[18px]" : "translate-x-0.5")} />
    </button>
  );
}

export function RemoveButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex items-center gap-1.5 rounded-lg border border-destructive/40 px-2.5 py-1 text-xs font-medium text-destructive transition-colors hover:bg-destructive/5">
      <Trash2 className="h-3.5 w-3.5" /> {children}
    </button>
  );
}

/** Sticky bottom action bar: Back on the left, Save As Draft + primary on the right. */
export function StepFooter({ onBack, nextLabel, onNext, nextDisabled }: { onBack?: () => void; nextLabel: string; onNext: () => void; nextDisabled?: boolean }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 mt-10 flex items-center justify-between gap-3 border-t border-border bg-background px-4 py-4 sm:-mx-8 sm:px-8">
      {onBack ? (
        <button type="button" onClick={onBack} className="inline-flex items-center gap-2 text-sm text-neutral-muted hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
      ) : <span />}
      <div className="flex gap-2">
        <Button variant="outline">Save As Draft</Button>
        <Button onClick={onNext} disabled={nextDisabled}>{nextLabel}</Button>
      </div>
    </div>
  );
}
