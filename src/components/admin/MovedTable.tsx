import { useState } from "react";
import { ReasonPrompt } from "@/components/admin/ReasonPrompt";
import { initials, type MovedEntry } from "@/lib/crew-match/data";

const fmt = (d: Date) =>
  d.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

interface Props {
  entries: MovedEntry[];
  kind: "placed" | "rejected" | "removed";
  empty: string;
  onRemove?: (id: string, reason: string) => void;
}

export function MovedTable({ entries, kind, empty, onRemove }: Props) {
  if (entries.length === 0) {
    return (
      <div className="flex h-60 items-center justify-center rounded-card border border-border text-sm text-neutral-subtle">
        {empty}
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-card border border-border bg-card">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-border text-xs font-medium uppercase tracking-wide text-neutral-muted">
          <tr>
            <th className="px-5 py-3 font-medium">Name</th>
            <th className="px-5 py-3 font-medium">Zone / Role</th>
            <th className="px-5 py-3 font-medium">Status</th>
            <th className="px-5 py-3 font-medium">Date</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {entries.map((e) => (
            <MovedRow key={e.candidate.id} e={e} kind={kind} onRemove={onRemove} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MovedRow({ e, kind, onRemove }: { e: MovedEntry; kind: Props["kind"]; onRemove?: Props["onRemove"] }) {
  const [removing, setRemoving] = useState(false);
  return (
    <>
      <tr>
        <td className="px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-pill bg-primary-subtle text-xs font-semibold text-primary">
              {initials(e.candidate.name)}
            </div>
            <div className="min-w-0">
              <div className="font-medium">{e.candidate.name}</div>
              {e.reason && <p className="text-neutral-muted">{e.reason}</p>}
            </div>
          </div>
        </td>
        <td className="px-5 py-3.5 text-neutral-muted">{e.zone} · {e.role}</td>
        <td className="px-5 py-3.5">
          <div className="flex items-center gap-2">
            {kind === "placed" ? (
              <span className="rounded-pill bg-success-subtle px-2.5 py-1 text-xs font-medium text-success-hover">Placed</span>
            ) : (
              <span className="rounded-pill border border-border px-2.5 py-1 text-xs font-medium text-neutral-muted">
                {kind === "rejected" ? "Rejected" : "Removed"}
              </span>
            )}
            {kind === "placed" && onRemove && !removing && (
              <button
                type="button"
                onClick={() => setRemoving(true)}
                className="rounded-lg border border-border px-3 py-1 text-sm font-medium text-neutral-muted transition-colors hover:bg-muted hover:text-foreground"
              >
                Remove
              </button>
            )}
          </div>
        </td>
        <td className="whitespace-nowrap px-5 py-3.5 text-neutral-muted">{fmt(e.date)}</td>
      </tr>
      {removing && (
        <tr>
          <td colSpan={4} className="px-5 pb-4">
            <ReasonPrompt
              placeholder="Why are you removing them? (short reason)"
              confirmLabel="Confirm remove"
              onConfirm={(r) => {
                setRemoving(false);
                onRemove?.(e.candidate.id, r);
              }}
              onCancel={() => setRemoving(false)}
            />
          </td>
        </tr>
      )}
    </>
  );
}
