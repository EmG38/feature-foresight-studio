import { useState } from "react";
import { Search } from "lucide-react";
import { CandidateRow, MiniAcceptCelebration } from "@/components/admin/QueueTab";
import type { PendingRoleGroup, Role } from "@/lib/crew-match/data";

interface Props {
  pending: PendingRoleGroup[];
  onAcceptByRole: (ids: string[]) => void;
  onReject: (id: string, reason: string) => void;
  onOverride: (id: string, targetRole: Role) => void;
}

/** Find any Pending applicant by name or ID and act on them directly (accept, reject, override). */
export function ApplicantSearch({ pending, onAcceptByRole, onReject, onOverride }: Props) {
  const [q, setQ] = useState("");
  // Lives here, not on the row: the accepted row leaves the results on placement.
  const [acceptedName, setAcceptedName] = useState<string | null>(null);
  const celebrate = (name: string) => {
    setAcceptedName(name);
    window.setTimeout(() => setAcceptedName(null), 1700);
  };
  const term = q.trim().toLowerCase().replace(/^#/, "");
  const hits = term
    ? pending.flatMap((pg) =>
        pg.candidates
          .filter(
            (c) =>
              c.name.toLowerCase().includes(term) ||
              c.staffId.toLowerCase().replace(/^#/, "").includes(term) ||
              c.id.toLowerCase() === term,
          )
          .map((c) => ({ c, role: pg.role })),
      )
    : [];
  return (
    <div className="mt-4">
      <label className="relative block w-full max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-subtle" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by Name/ID"
          aria-label="Search applicants by name or ID"
          className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm outline-none placeholder:text-neutral-subtle focus:border-primary"
        />
      </label>
      {term && (
        <div className="mt-3 overflow-hidden rounded-card border border-border border-l-4 border-l-primary bg-card">
          {hits.length === 0 ? (
            <p className="px-5 py-3 text-sm text-neutral-subtle">
              No applicant in Pending matches “{q.trim()}”.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {hits.map(({ c, role }) => (
                <CandidateRow
                  key={c.id}
                  c={c}
                  role={role}
                  onAccept={() => {
                    celebrate(c.name.split(" ")[0] ?? c.name);
                    onAcceptByRole([c.id]);
                  }}
                  onReject={(reason) => onReject(c.id, reason)}
                  onOverride={(targetRole) => onOverride(c.id, targetRole)}
                />
              ))}
            </ul>
          )}
        </div>
      )}
      {acceptedName && <MiniAcceptCelebration name={acceptedName} />}
    </div>
  );
}
