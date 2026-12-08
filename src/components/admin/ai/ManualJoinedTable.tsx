import { useNavigate } from "@tanstack/react-router";
import { initials, type JoinedEntry, type MovedEntry } from "@/lib/crew-match/data";
import { applicantMeta } from "./mockMeta";

interface Props {
  joined: JoinedEntry[];
  placed: MovedEntry[];
}

/** Manual Joined table: everyone accepted, with their zone or a "No zone" chip (RS 9.4). */
export function ManualJoinedTable({ joined, placed }: Props) {
  const navigate = useNavigate();
  const rows = [
    ...joined.map((j) => ({
      c: j.candidate,
      role: j.role as string,
      zone: undefined as string | undefined,
      shift: undefined as string | undefined,
      date: j.date,
    })),
    ...placed.map((p) => ({
      c: p.candidate,
      role: p.role,
      zone: p.zone,
      shift: p.shift,
      date: p.date,
    })),
  ];
  return (
    <div className="overflow-x-auto rounded-card border border-border bg-background">
      <table className="w-full min-w-[800px] text-sm">
        <thead className="bg-muted text-xs text-neutral-muted">
          <tr className="text-left">
            <th className="px-4 py-3 font-medium">ID</th>
            <th className="px-3 py-3 font-medium">Staff / Applicant</th>
            <th className="px-3 py-3 font-medium">Nationality</th>
            <th className="px-3 py-3 font-medium">Role</th>
            <th className="px-3 py-3 font-medium">Shift</th>
            <th className="px-3 py-3 font-medium">Zone</th>
            <th className="px-3 py-3 font-medium">Joined</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.length === 0 && (
            <tr>
              <td colSpan={7} className="px-4 py-10 text-center text-neutral-subtle">
                No joined applicants yet
              </td>
            </tr>
          )}
          {rows.map(({ c, role, zone, shift, date }) => (
            <tr key={c.id} className="hover:bg-muted/60">
              <td className="px-4 py-3 text-neutral-muted">{c.staffId}</td>
              <td className="px-3 py-3">
                <button
                  type="button"
                  onClick={() => navigate({ to: "/applicants/$id", params: { id: c.id } })}
                  className="flex items-center gap-2.5 font-medium hover:text-primary"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-pill bg-primary-subtle text-xs font-semibold text-primary">
                    {initials(c.name)}
                  </span>
                  {c.name}
                </button>
              </td>
              <td className="px-3 py-3">{c.nationality}</td>
              <td className="px-3 py-3">{role}</td>
              <td className="px-3 py-3">{shift ?? applicantMeta(c.id, c.score).shift}</td>
              <td className="px-3 py-3">
                {zone ? (
                  zone
                ) : (
                  <span className="rounded-pill bg-warning-100 px-2.5 py-0.5 text-xs font-medium text-warning-700">
                    No zone
                  </span>
                )}
              </td>
              <td className="px-3 py-3 text-neutral-muted">
                {date.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
