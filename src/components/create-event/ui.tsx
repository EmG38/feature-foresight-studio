import { forwardRef, type ComponentProps, type ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { ComboBox, type ComboOption } from "@/components/ui/combo-box";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { ActionButton, WhyOff } from "@/components/ui/why-off";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

/** Shared building blocks so every Create Event step matches the Figma screens. */
export function Field({ label, required, children, className, error, htmlFor }: { label: string; required?: boolean; children: ReactNode; className?: string; error?: string | undefined; htmlFor?: string }) {
  return (
    <div className={className}>
      <Label htmlFor={htmlFor} className="text-[13px] font-normal text-foreground">{label}{required && <span className="text-destructive"> *</span>}</Label>
      <div className="mt-1.5">{children}</div>
      {error && <p role="alert" className="mt-1 text-xs text-destructive">{error}</p>}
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
      <h2 className="text-[22px] font-semibold leading-8">{title}</h2>
      <p className="mt-1 text-[13px] text-neutral-muted">{subtitle}</p>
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

export function RemoveButton({ children, onClick, off }: { children: ReactNode; onClick: () => void; off?: string | undefined }) {
  return (
    <ActionButton variant="danger-outline" size="ds-xs" off={off} onClick={onClick}>
      <Trash2 /> {children}
    </ActionButton>
  );
}

/**
 * Delete zone / delete role from the Figma zone card: a trash icon only, grey and red on hover.
 * Off, it turns lighter and its tooltip says why; on, the tooltip names the action.
 */
export function TrashButton({ label, onClick, off }: { label: string; onClick: () => void; off?: string | undefined }) {
  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip>
        <TooltipTrigger asChild>
          <span tabIndex={off ? 0 : -1} className={cn("inline-flex rounded-lg", off && "cursor-not-allowed")}>
            <button
              type="button"
              aria-label={label}
              disabled={!!off}
              onClick={onClick}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-muted transition-colors hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:pointer-events-none disabled:text-neutral-subtle/60"
            >
              <Trash2 className="h-[18px] w-[18px]" />
            </button>
          </span>
        </TooltipTrigger>
        <TooltipContent className="bg-neutral-950 px-3 py-2 text-white">{off ?? label}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

/** The dashed full-width "+ Add Another …" row from Figma. */
export function DashedAdd({ children, onClick, off }: { children: ReactNode; onClick: () => void; off?: string | undefined }) {
  return (
    <WhyOff reason={off}>
      <button
        type="button"
        onClick={onClick}
        disabled={!!off}
        className="flex h-14 w-full items-center justify-center gap-2 rounded-card border border-dashed border-neutral-border text-sm font-medium text-primary transition-colors hover:border-primary hover:bg-primary-subtle/40 disabled:cursor-not-allowed disabled:text-neutral-subtle disabled:hover:border-neutral-border disabled:hover:bg-transparent"
      >
        <Plus className="h-4 w-4" /> {children}
      </button>
    </WhyOff>
  );
}

interface FooterAction { label: string; onClick?: () => void; off?: string | undefined }

/**
 * Sticky bottom action bar: Back on the left, a secondary outline button and the one primary on the right.
 * Every footer button is the same 40px size, in every step of Create and Edit event.
 */
export function StepFooter({
  onBack, nextLabel, onNext, nextDisabled, nextOff, onTry, secondary = { label: "Save As Draft" },
}: {
  /** Clicked while the primary button is off: show every error and scroll to the first. */
  onTry?: () => void;
  onBack?: () => void; nextLabel: string; onNext: () => void; nextDisabled?: boolean;
  /** Why the primary button is off: shown as its tooltip. */
  nextOff?: string | undefined;
  secondary?: FooterAction;
}) {
  const off = nextOff ?? (nextDisabled ? "Fill in the required fields first" : undefined);
  return (
    <div className="sticky bottom-0 z-10 -mx-4 mt-10 flex items-center justify-between gap-3 border-t border-border bg-background px-4 py-3 sm:-mx-8 sm:px-8">
      {onBack ? (
        <Button variant="neutral-ghost" size="ds-md" type="button" onClick={onBack}>
          <ArrowLeft /> Back
        </Button>
      ) : <span />}
      <div className="flex gap-2">
        <ActionButton variant="neutral" size="ds-md" className="px-5" off={secondary.off} onClick={secondary.onClick}>{secondary.label}</ActionButton>
        <div onClick={off ? onTry : undefined}>
          <ActionButton variant="brand" size="ds-md" className="px-5" off={off} onClick={onNext}>{nextLabel}</ActionButton>
        </div>
      </div>
    </div>
  );
}

/** The one select for these forms: the design system's Combo Box. */
export function Select({ value, onChange, options, placeholder, label, invalid, empty, onBlur, id, disabled }: {
  value: string; onChange: (v: string) => void; options: readonly (string | ComboOption)[];
  placeholder?: string; label?: string; invalid?: boolean; empty?: string; onBlur?: () => void; id?: string; disabled?: boolean;
}) {
  return <ComboBox value={value} onChange={onChange} options={options} placeholder={placeholder} label={label} invalid={invalid} empty={empty} onBlur={onBlur} id={id} disabled={disabled} />;
}

/** The text field for these forms, the same 40px box as the Combo Box. */
export const TextInput = forwardRef<HTMLInputElement, ComponentProps<typeof Input> & { invalid?: boolean | undefined }>(
  ({ className, invalid, ...props }, ref) => (
    <Input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(
        "h-10 rounded-lg bg-white text-sm text-[#121212] shadow-none placeholder:text-[#64748B] focus-visible:ring-0 md:text-sm",
        invalid ? "border-destructive" : "border-[#E2E8F0] focus-visible:border-[#9645FF]",
        className,
      )}
      {...props}
    />
  ),
);
TextInput.displayName = "TextInput";

