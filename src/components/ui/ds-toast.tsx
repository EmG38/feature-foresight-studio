import { toast } from "sonner";
import { CheckCircle2, Info, X, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

type Kind = "success" | "error" | "info";

interface Options {
  id?: string | undefined;
  description?: string | undefined;
  /** Shown as a text button before the dismiss X. */
  action?: { label: string; onClick: () => void } | undefined;
  duration?: number;
}

const ICON = {
  success: { Icon: CheckCircle2, cls: "text-[#059669]" },
  error: { Icon: XCircle, cls: "text-error-500" },
  info: { Icon: Info, cls: "text-primary" },
} as const;

/** The design system's "Request success" toast: green card, filled check, message, dismiss X. */
export function dsToast(kind: Kind, message: string, options: string | Options = {}) {
  const o: Options = typeof options === "string" ? { id: options } : options;
  const { Icon, cls } = ICON[kind];
  const ok = kind === "success";
  return toast.custom(
    (t) => (
      <div
        role={kind === "error" ? "alert" : "status"}
        className={cn(
          "flex w-[480px] max-w-[calc(100vw-2rem)] items-center gap-3 font-sans text-sm",
          ok
            ? "rounded-lg border border-[#059669] bg-[#F0FDF4] px-4 py-2 text-[#166534]"
            : "min-h-[60px] rounded-xl border border-border bg-background px-4 py-3 text-foreground shadow-[0_10px_30px_-10px_rgba(16,24,40,0.28)]",
        )}
      >
        <Icon
          className={`h-6 w-6 shrink-0 fill-current [&>*:not(:first-child)]:stroke-white ${cls}`}
        />
        <div className="min-w-0 flex-1">
          <p className="font-medium leading-5">{message}</p>
          {o.description && (
            <p className={cn("mt-0.5 text-xs", ok ? "text-[#166534]/80" : "text-neutral-muted")}>
              {o.description}
            </p>
          )}
        </div>
        {o.action && (
          <button
            type="button"
            onClick={() => {
              o.action?.onClick();
              toast.dismiss(t);
            }}
            className="shrink-0 rounded px-1.5 py-1 font-medium text-primary hover:text-primary-hover hover:underline"
          >
            {o.action.label}
          </button>
        )}
        <button
          type="button"
          aria-label="Close"
          onClick={() => toast.dismiss(t)}
          className={cn(
            "shrink-0 rounded p-0.5",
            ok ? "text-[#121212]" : "text-neutral-muted hover:text-foreground",
          )}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    ),
    { duration: o.duration ?? 4000, ...(o.id ? { id: o.id } : {}) },
  );
}
