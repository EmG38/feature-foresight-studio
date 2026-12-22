import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Inbox, Star } from "lucide-react";
import { useCrewMatch } from "@/lib/crew-match/context";
import { EmptyState, NoMatches } from "@/components/admin/EmptyState";
import { ManageColumns, ManageColumnsSpacer } from "@/components/admin/ManageColumns";
import { useColumns, type ColumnDef } from "@/lib/prototype/columns";
import { cn } from "@/lib/utils";
import { initials, type Candidate, type PendingRoleGroup, type Role } from "@/lib/crew-match/data";
import { applicantMeta } from "@/lib/crew-match/score";
import { ApproveDialog, type ApproveTarget } from "./ApproveDialog";
import { BulkToolbar, SelectAllCheckbox } from "./BulkToolbar";
import { RoleName } from "./RoleName";
import { TableTools } from "@/components/admin/TableTools";
import { HEAD_BG, TABLE_CARD, TABLE_HEAD, rowTone } from "@/lib/prototype/table-style";
import { TagCell } from "./TagCell";
import { useTagPopup } from "./useTagPopup";

interface Props {
  pending: PendingRoleGroup[];
  /** Buttons for the right of the search row, before Filter. */
  actions?: ReactNode;
}

const PAGE = 10;

const COLUMNS: ColumnDef[] = [
  { key: "name", label: "Staff / Applicant", locked: true },
  { key: "nationality", label: "Nationality" },
  { key: "role", label: "Requested role" },
  { key: "date", label: "Request date" },
  { key: "shift", label: "Shift" },
  { key: "hours", label: "Working hours" },
  { key: "rating", label: "Rating" },
  { key: "tags", label: "Tags" },
];

/**
 * The original manual Pending table, as in Figma: select rows, then use the bulk bar to accept
 * (with an optional role, shift and zone) or reject.
 */
export function ManualPendingTable({ pending, actions }: Props) {
  const { groups, tags, approve, rejectMany } = useCrewMatch();
  const tagging = useTagPopup();
  const [approving, setApproving] = useState<ApproveTarget[]>([]);
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [roleF, setRoleF] = useState("");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const { hidden, show, toggle: toggleColumn } = useColumns("pending", COLUMNS);

  const rows = useMemo(() => {
    const all: { c: Candidate; role: Role }[] = pending.flatMap((pg) =>
      pg.candidates.map((c) => ({ c, role: pg.role })),
    );
    const needle = q.trim().toLowerCase();
    return all.filter(
      ({ c, role }) =>
        (!roleF || role === roleF) &&
        (!needle || c.name.toLowerCase().includes(needle) || c.staffId.includes(needle)),
    );
  }, [pending, q, roleF]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const current = Math.min(page, pages - 1);
  const shown = rows.slice(current * PAGE, current * PAGE + PAGE);
  const on = shown.filter((r) => selected.has(r.c.id)).length;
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
        if (on === shown.length) n.delete(r.c.id);
        else n.add(r.c.id);
      }
      return n;
    });
  const anyone = pending.some((pg) => pg.candidates.length > 0);
  const ids = [...selected].filter((id) => rows.some((r) => r.c.id === id));

  return (
    <div className="flex flex-col gap-4">
      <TableTools
        query={q}
        disabled={!anyone}
        onQuery={(v) => {
          setQ(v);
          setPage(0);
        }}
        actions={actions}
        filters={[
          {
            label: "Role",
            value: roleF,
            options: pending.filter((pg) => pg.candidates.length > 0).map((pg) => pg.role),
            onChange: (v) => {
              setRoleF(v);
              setPage(0);
            },
          },
        ]}
      />
      <BulkToolbar
        kind="pending"
        ids={ids}
        onAccept={() =>
          setApproving(
            rows.filter((r) => ids.includes(r.c.id)).map((r) => ({ c: r.c, role: r.role })),
          )
        }
        onReject={(reason) => {
          rejectMany(ids, reason);
          setSelected(new Set());
        }}
      />
      {!anyone ? (
        <EmptyState
          icon={Inbox}
          title="No pending applicants"
          body="New applicants will appear here."
        />
      ) : rows.length === 0 ? (
        <NoMatches query={q} onClear={() => setQ("")} />
      ) : (
        <>
          <div className={TABLE_CARD}>
            <table className="w-full min-w-[1020px] text-sm">
              <thead className={TABLE_HEAD}>
                <tr className="text-left">
                  <th className="w-12 px-4 py-3">
                    <SelectAllCheckbox
                      label="Select all on this page"
                      selected={on}
                      total={shown.length}
                      onChange={toggleAll}
                    />
                  </th>
                  <th className="px-3 py-3 font-medium">ID</th>
                  <th className="px-3 py-3 font-medium">Staff / Applicant</th>
                  {show("nationality") && <th className="px-3 py-3 font-medium">Nationality</th>}
                  {show("role") && <th className="px-3 py-3 font-medium">Requested role</th>}
                  {show("date") && <th className="px-3 py-3 font-medium">Request date</th>}
                  {show("shift") && <th className="px-3 py-3 font-medium">Shift</th>}
                  {show("hours") && <th className="px-3 py-3 font-medium">Working hours</th>}
                  {show("rating") && <th className="px-3 py-3 font-medium">Rating</th>}
                  {show("tags") && <th className="px-3 py-3 text-center font-medium">Tags</th>}
                  <ManageColumns
                    bg={HEAD_BG}
                    columns={COLUMNS}
                    hidden={hidden}
                    onToggle={toggleColumn}
                  />
                </tr>
              </thead>
              <tbody>
                {shown.map(({ c, role }) => {
                  const m = applicantMeta(c.id, c.score);
                  return (
                    <tr key={c.id} className={rowTone(selected.has(c.id))}>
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
                      {show("nationality") && <td className="px-3 py-3">{c.nationality}</td>}
                      {show("role") && (
                        <td className="px-3 py-3">
                          <RoleName role={role} />
                        </td>
                      )}
                      {show("date") && <td className="px-3 py-3">{m.requestDate}</td>}
                      {show("shift") && <td className="px-3 py-3">{m.shift}</td>}
                      {show("hours") && <td className="px-3 py-3">{m.hours} hr</td>}
                      {show("rating") && (
                        <td className="px-3 py-3">
                          <span className="inline-flex items-center gap-1">
                            {m.rating} <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                          </span>
                        </td>
                      )}
                      {show("tags") && (
                        <td className="px-3 py-3 text-center">
                          <TagCell
                            name={c.name}
                            tag={tags[c.id]}
                            onEdit={() => tagging.edit(c.id)}
                          />
                        </td>
                      )}
                      <ManageColumnsSpacer />
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between text-sm text-neutral-muted">
            <span>
              Showing {current * PAGE + 1}–{Math.min(rows.length, (current + 1) * PAGE)} of{" "}
              {rows.length} applicants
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
        </>
      )}
      {tagging.popup}
      <ApproveDialog
        targets={approving}
        onClose={() => setApproving([])}
        zones={groups}
        onApprove={(change, zone) => {
          approve(
            approving.map((t) => t.c.id),
            { ...change, ...(zone ? { groupId: zone } : {}) },
          );
          setSelected(new Set());
        }}
      />
    </div>
  );
}
