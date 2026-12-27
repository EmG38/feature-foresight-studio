import { useEffect, type ReactNode } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WhyOff } from "@/components/ui/why-off";
import { DialogOverlay, DialogPortal } from "@/components/ui/dialog";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";
import { cn } from "@/lib/utils";

/** How long the success check stays up before the pop-up closes itself. */
export const SUCCESS_MS = 1400;

interface Props {
  open: boolean;
  /** Cancel, Escape, clicking outside, and the end of the success state. */
  onClose: () => void;
  /** neutral: purple alert. danger: red alert, red button. ai: purple sparkle with the animated border. */
  tone?: "neutral" | "danger" | "ai";
  /** 720px instead of 480px, for pop-ups with side-by-side choices. */
  wide?: boolean;
  /** 560px: room for a summary table. */
  medium?: boolean;
  title: string;
  /** One grey line right under the title, in the header (who the pop-up is about). */
  subtitle?: string;
  /** Under the title, above the divider: a ProfileCard or a "You are about to…" line. */
  lead?: ReactNode;
  /** The line between the lead and the rest. */
  divider?: boolean;
  /** Grey text under the divider. */
  description?: ReactNode;
  children?: ReactNode;
  cancelLabel?: string;
  /** What the cancel button does when it is more than closing (Skip in the AI intro). */
  onCancel?: () => void;
  /** Draw the cancel button as a plain text link. */
  cancelText?: boolean;
  /** Leave out onConfirm for an information-only pop-up with one close button. */
  confirmLabel?: string;
  /** Why the main button is off: shown as its tooltip. */
  confirmOff?: string | undefined;
  onConfirm?: () => void;
  /** When set, the pop-up shows the animated check and closes itself after SUCCESS_MS. */
  success?: { title: string; text: string } | null;
  /** Its own buttons in place of Cancel and Confirm (a walkthrough's Skip, Back and Next). */
  footer?: ReactNode;
}

/** The design system's "Popup Modal". Every pop-up is drawn with it so they read as one family. */
export function PopupModal({
  open,
  onClose,
  tone = "neutral",
  wide = false,
  medium = false,
  title,
  subtitle,
  lead,
  divider = true,
  description,
  children,
  cancelLabel,
  onCancel,
  cancelText = false,
  confirmLabel = "Confirm",
  confirmOff,
  onConfirm,
  success,
  footer,
}: Props) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogPortal>
        <DialogOverlay className="bg-black/70" />
        <DialogPrimitive.Content
          {...(description ? {} : { "aria-describedby": undefined })}
          // Focus the pop-up itself on open, so no field or button starts with a ring. Tab moves
          // into it, and keyboard focus still shows the ring.
          onOpenAutoFocus={(e: Event) => {
            e.preventDefault();
            (e.currentTarget as HTMLElement | null)?.focus();
          }}
          className={cn(
            "fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl outline-none duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
            wide && !success
              ? "max-w-[720px]"
              : medium && !success
                ? "max-w-[560px]"
                : "max-w-[480px]",
            (tone === "ai" || success) && "ai-modal",
          )}
        >
          <div className="flex max-h-[calc(100vh-48px)] flex-col overflow-hidden rounded-2xl bg-background text-sm shadow-[0_8px_15px_#1219351f]">
            {success ? (
              <div className="p-8">
                <SuccessState {...success} onDone={onClose} />
              </div>
            ) : (
              <>
                <div className="min-h-0 overflow-y-auto px-8 pb-4 pt-8">
                  <div className="flex flex-col items-center text-center">
                    <span
                      className={cn(
                        "flex h-14 w-14 items-center justify-center rounded-pill",
                        tone === "danger"
                          ? "bg-error-0 text-error-500"
                          : "bg-primary-subtle text-primary",
                        tone === "ai" && "ai-modal-icon",
                      )}
                    >
                      {tone === "ai" ? (
                        <ScoringSpark className="h-8 w-8" />
                      ) : (
                        <AlertCircle className="h-9 w-9" />
                      )}
                    </span>
                    <DialogPrimitive.Title className="mt-3 text-lg font-semibold leading-7 text-[#121212]">
                      {title}
                    </DialogPrimitive.Title>
                    {subtitle && (
                      <p className="mt-1 text-sm leading-5 text-[#64748B]">{subtitle}</p>
                    )}
                  </div>
                  {lead && <div className="mt-4">{lead}</div>}
                  {divider ? (
                    <div className="my-4 h-px bg-[#FAFAFA]" />
                  ) : (
                    (description || children) && <div className="h-4" />
                  )}
                  {description && (
                    <DialogPrimitive.Description className="text-sm leading-5 text-neutral-muted">
                      {description}
                    </DialogPrimitive.Description>
                  )}
                  {children && <div className={cn(description && "mt-4")}>{children}</div>}
                </div>
                {/* Outside the scroll area, so the buttons are always on screen. */}
                {footer ? (
                  <div className="shrink-0 px-8 pb-8">{footer}</div>
                ) : (
                  <div className={cn("grid shrink-0 gap-3 px-8 pb-8", onConfirm && "grid-cols-2")}>
                    <Button
                      variant={cancelText ? "brand-text" : "neutral"}
                      type="button"
                      className={cn(
                        "rounded-[4px]",
                        !cancelText &&
                          "border-[#94A3B8] bg-transparent text-[#121212] focus-visible:ring-[#94A3B8]",
                      )}
                      onClick={onCancel ?? onClose}
                    >
                      {cancelLabel ?? (onConfirm ? "Cancel" : "Close")}
                    </Button>
                    {onConfirm && (
                      <WhyOff reason={confirmOff}>
                        <Button
                          variant={tone === "danger" ? "danger" : "brand"}
                          type="button"
                          className="w-full rounded-[4px]"
                          disabled={!!confirmOff}
                          onClick={onConfirm}
                        >
                          {confirmLabel}
                        </Button>
                      </WhyOff>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </DialogPrimitive.Content>
      </DialogPortal>
    </DialogPrimitive.Root>
  );
}

function SuccessState({
  title,
  text,
  onDone,
}: {
  title: string;
  text: string;
  onDone: () => void;
}) {
  useEffect(() => {
    const t = window.setTimeout(onDone, SUCCESS_MS);
    return () => window.clearTimeout(t);
    // Runs once per success; onDone is a new function on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div role="status" className="flex flex-col items-center py-6 text-center">
      <span className="ai-success-ring">
        <svg viewBox="0 0 80 80" className="h-20 w-20" fill="none" aria-hidden="true">
          <circle className="ai-success-circle" cx="40" cy="40" r="36" pathLength={1} />
          <path className="ai-success-check" d="M25 41.5 35.5 52 56 30" pathLength={1} />
        </svg>
      </span>
      <DialogPrimitive.Title className="mt-5 text-lg font-semibold leading-7">
        {title}
      </DialogPrimitive.Title>
      <DialogPrimitive.Description className="mt-1 text-sm text-neutral-muted">
        {text}
      </DialogPrimitive.Description>
    </div>
  );
}

/** Grey card naming the one person a pop-up is about. */
export function ProfileCard({ name, sub }: { name: string; sub: string }) {
  return (
    <div className="flex items-center gap-2 rounded-xl bg-muted p-3">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-pill bg-primary-subtle text-sm font-semibold text-primary">
        {name
          .split(" ")
          .map((p) => p[0])
          .slice(0, 2)
          .join("")}
      </span>
      <div className="min-w-0 text-sm leading-5">
        <p className="truncate font-medium">{name}</p>
        <p className="mt-1 text-neutral-muted">{sub}</p>
      </div>
    </div>
  );
}
