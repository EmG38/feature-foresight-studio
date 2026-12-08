import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Search, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReasonPrompt } from "@/components/admin/ReasonPrompt";
import { cn } from "@/lib/utils";
import { initials, type Candidate, type PendingRoleGroup, type Role } from "@/lib/crew-match/data";
import { applicantMeta } from "./mockMeta";

interface Props {
  pending: PendingRoleGroup[];
  onAccept: (ids: string[]) => void;
  onReject: (id: string, reason: string) => void;
}

const PAGE = 10;

/** The original manual Pending table, as in Figma: select rows, then accept or reject by hand. */
export function ManualPendingTable({ pending, onAccept, onReject }: Props) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [rejecting, setRejecting] = useState(false);

  const rows = useMemo(() => {
    const all: { c: Candidate; role: Role }[] = pending.flatMap((pg) =>
      pg.candidates.filter((c) => c.tier !== "excluded").map((c) => ({ c, role: pg.role })),
    );
    const needle = q.trim().toLowerCase();
    return needle
      ? all.filter(({ c }) => c.name.toLowerCase().includes(needle) || c.staffId.includes(needle))
      : all;
  }, [pending, q]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const current = Math.min(page, pages - 1);
  const shown = rows.slice(current * PAGE, current * PAGE + PAGE);
  const allShown = shown.length > 0 && shown.every((r) => selected.has(r.c.id));
  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const toggleAll = () =>
    setSelected((s) => {
      const n = new Set(s);
      for (const r of shown) {
        if (allShown) n.delete(r.c.id);
        else n.add(r.c.id);
      }
      return n;
    });
  const ids = [...selected].filter((id) => rows.some((r) => r.c.id === id));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex h-10 w-72 items-center gap-2 rounded-lg border border-border bg-background px-3 text-sm">
          <Search className="h-4 w-4 text-neutral-subtle" />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(0);
            }}
            placeholder="Search by Name/ID"
            className="flex-1 bg-transparent outline-none"
          />
        </label>
        {ids.length > 0 && !rejecting && (
          <div className="ml-auto flex items-center gap-2">
            <span className="text-sm text-neutral-muted">{ids.length} selected</span>
            <Button
              variant="brand"
              size="ds-sm"
              type="button"
              onClick={() => {
                onAccept(ids);
                setSelected(new Set());
              }}
            >
              Accept
            </Button>
            <Button variant="neutral" size="ds-sm" type="button" onClick={() => setRejecting(true)}>
              Reject
            </Button>
          </div>
        )}
        {rejecting && (
          <ReasonPrompt
            className="ml-auto w-[420px]"
            placeholder={`Why reject ${ids.length} applicant${ids.length === 1 ? "" : "s"}?`}
            confirmLabel="Reject"
            onCancel={() => setRejecting(false)}
            onConfirm={(reason) => {
              for (const id of ids) onReject(id, reason);
              setSelected(new Set());
              setRejecting(false);
            }}
          />
        )}
      </div>
      <div className="overflow-x-auto rounded-card border border-border bg-background">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="bg-muted text-xs text-neutral-muted">
            <tr className="text-left">
              <th className="w-12 px-4 py-3">
                <input
                  type="checkbox"
                  aria-label="Select all on this page"
                  checked={allShown}
                  onChange={toggleAll}
                  className="h-4 w-4 accent-primary"
                />
              </th>
              <th className="px-3 py-3 font-medium">ID</th>
              <th className="px-3 py-3 font-medium">Staff / Applicant</th>
              <th className="px-3 py-3 font-medium">Nationality</th>
              <th className="px-3 py-3 font-medium">Requested Role</th>
              <th className="px-3 py-3 font-medium">Request Date</th>
              <th className="px-3 py-3 font-medium">Shift</th>
              <th className="px-3 py-3 font-medium">Working Hours</th>
              <th className="px-3 py-3 font-medium">Rating</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {shown.length === 0 && (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-neutral-subtle">
                  {q ? "No applicants match your search" : "No pending requests"}
                </td>
              </tr>
            )}
            {shown.map(({ c, role }) => {
              const m = applicantMeta(c.id, c.score);
              return (
                <tr
                  key={c.id}
                  className={cn("hover:bg-muted/60", selected.has(c.id) && "bg-primary-subtle")}
                >
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label={`Select ${c.name}`}
                      checked={selected.has(c.id)}
                      onChange={() => toggle(c.id)}
                      className="h-4 w-4 accent-primary"
                    />
                  </td>
                  <td className="px-3 py-3 text-neutral-muted">{c.staffId}</td>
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
                  <td className="px-3 py-3">{m.requestDate}</td>
                  <td className="px-3 py-3">{m.shift}</td>
                  <td className="px-3 py-3">{m.hours} Hr</td>
                  <td className="px-3 py-3">
                    <span className="inline-flex items-center gap-1">
                      {m.rating} <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between text-sm text-neutral-muted">
        <span>
          Showing {rows.length === 0 ? 0 : current * PAGE + 1}–
          {Math.min(rows.length, (current + 1) * PAGE)} of {rows.length} applicants
        </span>
        <div className="flex items-center gap-1">
          {Array.from({ length: pages }, (_, i) => i)
            .slice(Math.max(0, current - 2), Math.max(0, current - 2) + 5)
            .map((i) => (
              <button
                key={i}
                type="button"
                onClick={() => setPage(i)}
                className={cn(
                  "h-8 min-w-8 rounded-lg border px-2",
                  i === current
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background hover:border-primary-soft",
                )}
              >
                {i + 1}
              </button>
            ))}
        </div>
      </div>
    </div>
  );
}
