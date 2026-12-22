import { useState } from "react";
import { Search, SlidersHorizontal, UserMinus, UserX } from "lucide-react";
import { ActionButton } from "@/components/ui/why-off";
import { SelectAllCheckbox } from "@/components/admin/ai/BulkToolbar";
import { EmptyState, NoMatches } from "@/components/admin/EmptyState";
import { ManageColumns, ManageColumnsSpacer } from "@/components/admin/ManageColumns";
import { useColumns, type ColumnDef } from "@/lib/prototype/columns";
import { cn } from "@/lib/utils";
import { initials, SOURCE_LABEL, type MovedEntry } from "@/lib/crew-match/data";

interface Props {
  entries: MovedEntry[];
  kind: "rejected" | "removed";
}

const by = (e: MovedEntry) => (e.source ? SOURCE_LABEL[e.source] : "—");
type Column = { key: string; title: string; value: (e: MovedEntry) => string };
const COLUMNS: Record<Props["kind"], Column[]> = {
  rejected: [
    { key: "role", title: "Role", value: (e) => e.role },
    { key: "by", title: "Rejected by", value: by },
    { key: "reason", title: "Rejection reason", value: (e) => e.reason || "—" },
  ],
  removed: [
    { key: "zone", title: "Zone", value: (e) => e.zone ?? "—" },
    { key: "role", title: "Role", value: (e) => e.role },
    { key: "shift", title: "Shift", value: (e) => e.shift ?? "—" },
    { key: "reason", title: "Removal reason", value: (e) => e.reason || "—" },
  ],
};

/** The Rejected and Removed tabs. */
export function MovedTable({ entries, kind }: Props) {
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const needle = q.trim().toLowerCase();
  const rows = entries.filter(
    (e) =>
      !needle ||
      [e.candidate.name, e.candidate.staffId, e.candidate.nationality, e.role].some((v) =>
        v.toLowerCase().includes(needle),
      ),
  );
  const picked = rows.filter((e) => selected.has(e.candidate.id)).length;
  const defs: ColumnDef[] = [
    { key: "name", label: "Applicant", locked: true },
    { key: "nationality", label: "Nationality" },
    ...COLUMNS[kind].map((c) => ({ key: c.key, label: c.title })),
  ];
  const { hidden, show, toggle: toggleColumn } = useColumns(kind, defs);
  const columns = COLUMNS[kind].filter((c) => show(c.key));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <label className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-subtle" />
          <input
            value={q}
            disabled={entries.length === 0}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name or ID"
            aria-label="Search"
            className="w-full rounded-lg border border-border bg-background py-2 pl-9 pr-3 text-sm outline-none placeholder:text-neutral-subtle disabled:cursor-not-allowed focus:border-primary"
          />
        </label>
        <ActionButton
          variant="neutral"
          size="ds-md"
          off={entries.length === 0 ? "Nothing to filter yet" : undefined}
        >
          <SlidersHorizontal className="h-4 w-4" />
          Filter
        </ActionButton>
      </div>
      {entries.length === 0 ? (
        kind === "rejected" ? (
          <EmptyState
            icon={UserX}
            title="No rejected applicants"
            body="Applicants you reject will appear here, with the reason."
          />
        ) : (
          <EmptyState
            icon={UserMinus}
            title="No removed crew"
            body="Crew you remove will appear here, with the reason."
          />
        )
      ) : rows.length === 0 ? (
        <NoMatches query={q} onClear={() => setQ("")} />
      ) : (
        <div className="overflow-x-auto rounded-card border border-border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-xs text-neutral-muted">
              <tr>
                <th className="w-10 px-4 py-3">
                  <SelectAllCheckbox
                    label="Select all"
                    selected={picked}
                    total={rows.length}
                    onChange={() =>
                      setSelected(
                        picked === rows.length
                          ? new Set()
                          : new Set(rows.map((e) => e.candidate.id)),
                      )
                    }
                  />
                </th>
                {[
                  "ID",
                  "Applicant",
                  ...(show("nationality") ? ["Nationality"] : []),
                  ...columns.map((c) => c.title),
                ].map((h) => (
                  <th key={h} className="whitespace-nowrap px-4 py-3 font-medium">
                    {h}
                  </th>
                ))}
                <ManageColumns
                  bg="bg-card"
                  columns={defs}
                  hidden={hidden}
                  onToggle={toggleColumn}
                />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((e) => (
                <tr
                  key={e.candidate.id}
                  className={cn(selected.has(e.candidate.id) && "bg-primary-subtle")}
                >
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label={`Select ${e.candidate.name}`}
                      checked={selected.has(e.candidate.id)}
                      onChange={() =>
                        setSelected((s) => {
                          const n = new Set(s);
                          if (!n.delete(e.candidate.id)) n.add(e.candidate.id);
                          return n;
                        })
                      }
                      className="h-4 w-4 accent-primary"
                    />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-neutral-muted">
                    {e.candidate.staffId}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-pill bg-primary-subtle text-xs font-semibold text-primary">
                        {initials(e.candidate.name)}
                      </div>
                      <span className="whitespace-nowrap font-medium">{e.candidate.name}</span>
                    </div>
                  </td>
                  {show("nationality") && (
                    <td className="whitespace-nowrap px-4 py-3 text-neutral-muted">
                      {e.candidate.nationality}
                    </td>
                  )}
                  {columns.map((c) => (
                    <td key={c.title} className="px-4 py-3 text-neutral-muted">
                      {c.value(e)}
                    </td>
                  ))}
                  <ManageColumnsSpacer />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
