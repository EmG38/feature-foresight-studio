import { TableTools } from "@/components/admin/TableTools";
import { Pagination } from "@/components/admin/Pagination";
import { pageOf } from "@/lib/prototype/paging";
import { HEAD_BG, TABLE_CARD, TABLE_HEAD, rowTone } from "@/lib/prototype/table-style";
import { useEffect, useState, type ReactNode } from "react";
import { ACCEPT_NOTICE, notifyingIn } from "@/lib/crew-match/notify";
import { Star, UserMinus, UserX } from "lucide-react";
import { useCrewMatch } from "@/lib/crew-match/context";
import { applicantMeta } from "@/lib/crew-match/score";
import { applicants, crew } from "@/lib/crew-match/copy";
import { PopupModal } from "@/components/ui/popup-modal";
import { ActionButton } from "@/components/ui/why-off";
import { SelectAllCheckbox } from "@/components/admin/ai/BulkToolbar";
import { EmptyState, NoMatches } from "@/components/admin/EmptyState";
import { ManageColumns, ManageColumnsSpacer } from "@/components/admin/ManageColumns";
import { useColumns, type ColumnDef } from "@/lib/prototype/columns";
import { cn } from "@/lib/utils";
import { initials, type MovedEntry } from "@/lib/crew-match/data";

interface Props {
  entries: MovedEntry[];
  kind: "rejected" | "removed";
  /** Buttons for the right of the search row, before Filter. */
  actions?: ReactNode;
}

const day = (d: Date) =>
  d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
type Column = {
  key: string;
  title: string;
  value: (e: MovedEntry) => ReactNode;
  truncate?: boolean;
};
const role: Column = {
  key: "role",
  title: "Requested role",
  value: (e) => e.appliedRole ?? e.role,
};
const rating: Column = {
  key: "rating",
  title: "Rating",
  value: (e) => (
    <span className="inline-flex items-center gap-1 text-foreground">
      {applicantMeta(e.candidate.id, e.candidate.score).rating}
      <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
    </span>
  ),
};
/** As in Figma: the Rejected and Removed lists share every column but the date and reason. */
const COLUMNS: Record<Props["kind"], Column[]> = {
  rejected: [
    role,
    {
      key: "date",
      title: "Request date",
      value: (e) => applicantMeta(e.candidate.id, e.candidate.score).requestDate,
    },
    rating,
    { key: "reason", title: "Rejection reason", value: (e) => e.reason || "—", truncate: true },
  ],
  removed: [
    role,
    { key: "date", title: "Removed date", value: (e) => day(e.date) },
    rating,
    { key: "reason", title: "Remove reason", value: (e) => e.reason || "—", truncate: true },
  ],
};

/** The Rejected and Removed tabs. */
export function MovedTable({ entries, kind, actions }: Props) {
  const { bringBack, editReason, undoReject } = useCrewMatch();
  // A clock for "Notifying in 2h 40m": ticks every minute.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(t);
  }, []);
  const [popup, setPopup] = useState<"back" | "reason" | null>(null);
  const [acceptedOk, setAcceptedOk] = useState<{ title: string; text: string } | null>(null);
  const [q, setQ] = useState("");
  const [roleF, setRoleF] = useState("");
  const [page, setPage] = useState(0);
  const [perPage, setPerPage] = useState(50);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const needle = q.trim().toLowerCase();
  const rows = entries.filter(
    (e) =>
      (!roleF || e.role === roleF) &&
      (!needle ||
        [e.candidate.name, e.candidate.staffId, e.candidate.nationality, e.role].some((v) =>
          v.toLowerCase().includes(needle),
        )),
  );
  const shown = pageOf(rows, page, perPage);
  const picked = shown.filter((e) => selected.has(e.candidate.id)).length;
  const ids = rows.filter((e) => selected.has(e.candidate.id)).map((e) => e.candidate.id);
  const off = ids.length === 0 ? "Select applicants first" : undefined;
  const back = kind === "rejected" ? "Accept" : "Reactivate";
  const done = () => {
    setPopup(null);
    setSelected(new Set());
  };
  const defs: ColumnDef[] = [
    { key: "name", label: "Staff / Applicant", locked: true },
    { key: "nationality", label: "Nationality" },
    ...COLUMNS[kind].map((c) => ({ key: c.key, label: c.title })),
  ];
  const { hidden, show, toggle: toggleColumn } = useColumns(kind, defs);
  const columns = COLUMNS[kind].filter((c) => show(c.key));

  return (
    <div className="flex flex-col gap-4">
      <TableTools
        query={q}
        onQuery={setQ}
        disabled={entries.length === 0}
        actions={actions}
        filters={[
          {
            label: "Role",
            value: roleF,
            onChange: setRoleF,
            options: [...new Set(entries.map((e) => e.role as string))],
          },
        ]}
      />
      {entries.length > 0 && (
        <div
          role="toolbar"
          aria-label="Bulk actions"
          className={cn(
            "flex flex-wrap items-center gap-2 rounded-card border border-border bg-background px-6 py-3",
            !off && "sticky top-14 z-20 shadow-sm",
          )}
        >
          <ActionButton variant="success-outline" off={off} onClick={() => setPopup("back")}>
            {back}
          </ActionButton>
          <ActionButton variant="neutral" off={off} onClick={() => setPopup("reason")}>
            Edit reason
          </ActionButton>
          <span className="ml-auto text-sm text-neutral-muted">{ids.length} selected</span>
        </div>
      )}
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
        <>
          <div className={TABLE_CARD}>
            <table className="w-full text-left text-sm">
              <thead className={TABLE_HEAD}>
                <tr>
                  <th className="w-10 px-4 py-3">
                    <SelectAllCheckbox
                      label="Select all"
                      selected={picked}
                      total={shown.length}
                      onChange={() =>
                        setSelected((s) => {
                          const n = new Set(s);
                          for (const e of shown)
                            if (picked === shown.length) n.delete(e.candidate.id);
                            else n.add(e.candidate.id);
                          return n;
                        })
                      }
                    />
                  </th>
                  {[
                    "ID",
                    "Staff / Applicant",
                    ...(show("nationality") ? ["Nationality"] : []),
                    ...columns.map((c) => c.title),
                  ].map((h) => (
                    <th key={h} className="whitespace-nowrap px-4 py-3 font-medium">
                      {h}
                    </th>
                  ))}
                  <ManageColumns
                    bg={HEAD_BG}
                    columns={defs}
                    hidden={hidden}
                    onToggle={toggleColumn}
                  />
                </tr>
              </thead>
              <tbody>
                {shown.map((e) => (
                  <tr key={e.candidate.id} className={rowTone(selected.has(e.candidate.id))}>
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
                        <div>
                          <span className="whitespace-nowrap font-medium">{e.candidate.name}</span>
                          {kind === "rejected" && !e.zone && notifyingIn(e.date, now) && (
                            <span className="flex items-center gap-1.5 whitespace-nowrap text-xs text-neutral-muted">
                              Notifying in {notifyingIn(e.date, now)} ·
                              <button
                                type="button"
                                onClick={() => undoReject([e.candidate.id])}
                                className="font-medium text-primary hover:underline"
                              >
                                Undo
                              </button>
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    {show("nationality") && (
                      <td className="whitespace-nowrap px-4 py-3">{e.candidate.nationality}</td>
                    )}
                    {columns.map((c) => (
                      <td
                        key={c.title}
                        title={c.truncate ? e.reason : undefined}
                        className={cn(
                          "px-4 py-3",
                          c.truncate ? "max-w-[180px] truncate" : "whitespace-nowrap",
                        )}
                      >
                        {c.value(e)}
                      </td>
                    ))}
                    <ManageColumnsSpacer />
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            total={rows.length}
            page={page}
            perPage={perPage}
            onPage={setPage}
            onPerPage={setPerPage}
          />
        </>
      )}
      <PopupModal
        open={popup === "back"}
        onClose={() => {
          if (acceptedOk) {
            setAcceptedOk(null);
            done();
          } else setPopup(null);
        }}
        title={
          kind === "rejected"
            ? `Accept ${applicants(ids.length)}?`
            : `Reactivate ${crew(ids.length)}?`
        }
        description={
          kind === "rejected"
            ? `They move to Joined without a zone. Assign them a zone from Joined. ${ACCEPT_NOTICE}`
            : "They move to Joined without a zone. Assign them a zone from Joined."
        }
        confirmLabel={back}
        onConfirm={() => {
          bringBack(kind, ids);
          if (kind === "rejected") {
            // Accepting ends in the success pop-up, until Done.
            const one = ids.length === 1 && entries.find((e) => e.candidate.id === ids[0]);
            setAcceptedOk({
              title: ids.length === 1 ? "Applicant Accepted" : "Applicants Accepted",
              text: `${one ? `${one.candidate.name} was` : `${applicants(ids.length)} were`} accepted. They're in Joined without a zone. They've been notified.`,
            });
          } else done();
        }}
        success={acceptedOk}
      />
      <ReasonDialog
        open={popup === "reason"}
        kind={kind}
        count={ids.length}
        current={
          ids.length === 1 ? (entries.find((e) => e.candidate.id === ids[0])?.reason ?? "") : ""
        }
        onClose={() => setPopup(null)}
        onSave={(reason) => {
          editReason(kind, ids, reason);
          done();
        }}
      />
    </div>
  );
}

/** Edit reason: the same pop-up family and reason box as Reject and Remove. */
function ReasonDialog({
  open,
  kind,
  count,
  current,
  onClose,
  onSave,
}: {
  open: boolean;
  kind: Props["kind"];
  count: number;
  current: string;
  onClose: () => void;
  onSave: (reason: string) => void;
}) {
  const [typed, setTyped] = useState<string | null>(null);
  const reason = typed ?? current;
  const close = () => {
    setTyped(null);
    onClose();
  };
  return (
    <PopupModal
      open={open}
      onClose={close}
      title={kind === "rejected" ? "Edit rejection reason" : "Edit remove reason"}
      description={count > 1 ? `The new reason replaces it for all ${count}.` : undefined}
      confirmLabel="Save reason"
      confirmOff={reason.trim() ? undefined : "Write a reason"}
      onConfirm={() => {
        onSave(reason.trim());
        setTyped(null);
      }}
    >
      <label className="block">
        <span className="font-medium text-neutral-muted">Reason</span>
        <textarea
          value={reason}
          onChange={(e) => setTyped(e.target.value)}
          placeholder="Add a reason"
          rows={4}
          className="mt-1.5 block h-[100px] w-full resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none placeholder:text-neutral-subtle focus:border-primary"
        />
      </label>
    </PopupModal>
  );
}
