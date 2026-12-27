import { Info } from "lucide-react";
import { NEW_UNDER } from "@/lib/crew-match/newcomers";

/** Under the AI banner: the rule in one light line. */
export function NewShareLine() {
  return (
    <div
      role="note"
      className="mb-3.5 flex items-center gap-2.5 rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] px-3.5 py-2.5 text-sm text-[#0F172A]"
    >
      <Info className="h-4 w-4 shrink-0 text-[#0284C7]" />
      <p className="min-w-0 truncate tabular-nums">
        We recommend that about 15% of accepted applicants are new (fewer than {NEW_UNDER} events).
      </p>
    </div>
  );
}
