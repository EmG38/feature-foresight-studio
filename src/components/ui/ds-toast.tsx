import { toast } from "sonner";
import { CheckCircle2, XCircle, X } from "lucide-react";

type Kind = "success" | "error";

const styles: Record<Kind, { box: string; icon: string }> = {
  success: { box: "border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]", icon: "text-[#16a34a]" },
  error: { box: "border-[#fecaca] bg-[#fef2f2] text-[#dc2626]", icon: "text-[#dc2626]" },
};

/** Design-system validation toast: tinted surface, filled status icon, message, close X. */
export function dsToast(kind: Kind, message: string, id?: string) {
  const s = styles[kind];
  const Icon = kind === "success" ? CheckCircle2 : XCircle;
  return toast.custom(
    (t) => (
      <div role={kind === "error" ? "alert" : "status"} className={`flex w-[360px] items-center gap-3 rounded-lg border px-4 py-3 text-sm font-medium shadow-sm ${s.box}`}>
        <Icon className={`h-5 w-5 shrink-0 fill-current [&>path]:stroke-white ${s.icon}`} />
        <span className="min-w-0 flex-1">{message}</span>
        <button type="button" aria-label="Close" onClick={() => toast.dismiss(t)} className="shrink-0 text-[#121212] opacity-70 hover:opacity-100">
          <X className="h-4 w-4" />
        </button>
      </div>
    ),
    id ? { id, duration: 4000 } : { duration: 4000 },
  );
}
