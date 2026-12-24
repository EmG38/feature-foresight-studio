import { AlertTriangle, Info } from "lucide-react";
import { useCrewMatch } from "@/lib/crew-match/context";
import { NEW_UNDER, newShare } from "@/lib/crew-match/newcomers";
import { cn } from "@/lib/utils";

/** The event's 15% rule, counted live: new applicants among everyone accepted, plus `adding`. */
function useShare(adding: string[]) {
  const { pending, joined, placed } = useCrewMatch();
  const places = pending.reduce((n, pg) => n + pg.quota, 0);
  const accepted = [...joined, ...placed].map((j) => j.candidate.id);
  return newShare(places, accepted, adding);
}

/**
 * In an accept pop-up: "New applicants: 92 accepted, 249 needed (15%)", counting the people being
 * accepted. Amber when the event would stay under 15% new; it never blocks accepting.
 */
export function NewShareNote({ adding }: { adding: string[] }) {
  const s = useShare(adding);
  const Icon = s.low ? AlertTriangle : Info;
  return (
    <div
      role="note"
      className={cn(
        "flex gap-2.5 rounded-xl border px-3.5 py-3 text-left text-sm",
        s.low ? "border-warning-300 bg-warning-0" : "border-[#BAE6FD] bg-[#F0F9FF]",
      )}
    >
      <Icon
        className={cn("mt-0.5 h-4 w-4 shrink-0", s.low ? "text-warning-500" : "text-[#0284C7]")}
      />
      <p className="tabular-nums">
        New applicants: {s.have.toLocaleString("en-US")} accepted, {s.need.toLocaleString("en-US")}{" "}
        needed (15%).
        {s.low && " The event is below 15% new applicants."}
      </p>
    </div>
  );
}

/** Under the AI banner: the rule in one light line. */
export function NewShareLine() {
  const s = useShare([]);
  return (
    <div
      role="note"
      className="mb-3.5 flex items-center gap-2.5 rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] px-3.5 py-2.5 text-sm text-[#0F172A]"
    >
      <Info className="h-4 w-4 shrink-0 text-[#0284C7]" />
      <p className="min-w-0 truncate tabular-nums">
        15% of the event&apos;s accepted applicants must be new applicants (fewer than {NEW_UNDER}{" "}
        events). Now {s.have.toLocaleString("en-US")} accepted, {s.need.toLocaleString("en-US")}{" "}
        needed.
      </p>
    </div>
  );
}
