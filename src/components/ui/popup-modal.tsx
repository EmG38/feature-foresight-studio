import { useEffect, type ReactNode } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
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
  title: string;
  /** Under the title, above the divider: a ProfileCard or a "You are about to…" line. */
  lead?: ReactNode;
  /** Grey text under the divider. */
  description?: ReactNode;
  children?: ReactNode;
  cancelLabel?: string;
  /** Leave out onConfirm for an information-only pop-up with one close button. */
  confirmLabel?: string;
  confirmDisabled?: boolean;
  onConfirm?: () => void;
  /** When set, the pop-up shows the animated check and closes itself after SUCCESS_MS. */
  success?: { title: string; text: string } | null;
}

/** The design system's "Popup Modal". Every pop-up is drawn with it so they read as one family. */
export function PopupModal({
  open,
  onClose,
  tone = "neutral",
  title,
  lead,
  description,
  children,
  cancelLabel,
  confirmLabel = "Confirm",
  confirmDisabled = false,
  onConfirm,
  success,
}: Props) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogPortal>
        <DialogOverlay className="bg-black/70" />
        <DialogPrimitive.Content
          {...(description ? {} : { "aria-describedby": undefined })}
          className={cn(
            "fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-2xl outline-none duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
            (tone === "ai" || success) && "ai-modal",
          )}
        >
          <div className="max-h-[calc(100vh-3rem)] overflow-y-auto rounded-2xl bg-background p-8 text-sm">
            {success ? (
              <SuccessState {...success} onDone={onClose} />
            ) : (
              <>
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
                      <ScoringSpark className="h-7 w-7" />
                    ) : (
                      <AlertCircle className="h-9 w-9" />
                    )}
                  </span>
                  <DialogPrimitive.Title className="mt-3 text-lg font-semibold leading-7">
                    {title}
                  </DialogPrimitive.Title>
                </div>
                {lead && <div className="mt-4">{lead}</div>}
                <div className="my-4 h-px bg-border" />
                {description && (
                  <DialogPrimitive.Description className="text-sm leading-5 text-neutral-muted">
                    {description}
                  </DialogPrimitive.Description>
                )}
                {children && <div className={cn(description && "mt-4")}>{children}</div>}
                <div className={cn("mt-4 grid gap-3", onConfirm && "grid-cols-2")}>
                  <Button variant="neutral" type="button" onClick={onClose}>
                    {cancelLabel ?? (onConfirm ? "Cancel" : "Close")}
                  </Button>
                  {onConfirm && (
                    <Button
                      variant={tone === "danger" ? "danger" : "brand"}
                      type="button"
                      disabled={confirmDisabled}
                      onClick={onConfirm}
                    >
                      {confirmLabel}
                    </Button>
                  )}
                </div>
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
