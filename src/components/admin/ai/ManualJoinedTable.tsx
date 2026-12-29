import { useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Star, Users } from "lucide-react";
import { Chip } from "@/components/admin/Chip";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { acceptedLabel } from "@/lib/crew-match/data";
import { useCrewMatch } from "@/lib/crew-match/context";
import { EmptyState, NoMatches } from "@/components/admin/EmptyState";
import { ManageColumns, ManageColumnsSpacer } from "@/components/admin/ManageColumns";
import { useColumns, type ColumnDef } from "@/lib/prototype/columns";
import { BulkToolbar, SelectAllCheckbox } from "./BulkToolbar";
import { RoleName } from "./RoleName";
import { TableTools } from "@/components/admin/TableTools";
import { HEAD_BG, TABLE_CARD, TABLE_HEAD, isCheckedIn, rowTone } from "@/lib/prototype/table-style";
import { TagCell } from "./TagCell";
import { Pagination } from "@/components/admin/Pagination";
import { pageOf } from "@/lib/prototype/paging";
import { useTagPopup } from "./useTagPopup";
import { initials, type JoinedEntry, type MovedEntry, type Role } from "@/lib/crew-match/data";
import { dayLabel } from "@/lib/crew-match/copy";
import { applicantMeta } from "@/lib/crew-match/score";

interface Props {
  joined: JoinedEntry[];
  placed: MovedEntry[];
  /** Buttons for the right of the search row, before Filter. */
  actions?: ReactNode;
  /** Only the people without a zone. */
  onlyNoZone?: boolean;
}

const COLUMNS: ColumnDef[] = [
  { key: "name", label: "Staff / Applicant", locked: true },
  { key: "nationality", label: "Nationality" },
  { key: "zone", label: "Zone" },
  { key: "role", label: "Role" },
  { key: "shift", label: "Shift" },
  { key: "checkin", label: "Check-in" },
  { key: "date", label: "Joined date" },
  { key: "tags", label: "Tags" },
  { key: "hours", label: "Working hours", hiddenByDefault: true },
  { key: "rating", label: "Rating", hiddenByDefault: true },
];

/**
 * Manual Joined table: everyone accepted, with their zone, or the yellow "No zone" chip for anyone
 * without one.
 */
export function ManualJoinedTable({ joined, placed, actions, onlyNoZone = false }: Props) {
  const navigate = useNavigate();
  const { groups, tags, assignZone, unassignZone, removeJoined, editRole } = useCrewMatch();
  const tagging = useTagPopup();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [zoneF, setZoneF] = useState("");
  const [page, setPage] = useState(0);
  const [perPage, setPerPage] = useState(50);
  // Back to the first page when the chip turns the filter on or off.
  const [lastOnly, setLastOnly] = useState(onlyNoZone);
  if (lastOnly !== onlyNoZone) {
    setLastOnly(onlyNoZone);
    setPage(0);
  }
  const { hidden, show, toggle: toggleColumn } = useColumns("joined", COLUMNS);
  const all = [
    ...joined.map((j) => ({
      c: j.candidate,
      role: j.role as string,
      zone: undefined as string | undefined,
      shift: j.shift,
      date: j.date,
      accepted: j.accepted,
    })),
    ...placed.map((p) => ({
      c: p.candidate,
      role: p.role,
      zone: p.zone,
      shift: p.shift,
      date: p.date,
      accepted: p.accepted,
    })),
  ];
  const needle = q.trim().toLowerCase();
  const listed = all.filter(
    (r) =>
      (!onlyNoZone || !r.zone) &&
      (!role || r.role === role) &&
      (!zoneF || (zoneF === "No zone" ? !r.zone : r.zone === zoneF)),
  );
  const rows = needle
    ? listed.filter(({ c }) => c.name.toLowerCase().includes(needle) || c.staffId.includes(needle))
    : listed;
  const shown = pageOf(rows, page, perPage);
  const onPage = shown.filter((r) => selected.has(r.c.id)).length;
  const picked = rows.filter((r) => selected.has(r.c.id));
  const ids = picked.map((r) => r.c.id);
  const done = () => setSelected(new Set());
  return (
    <div className="flex flex-col gap-4">
      <TableTools
        query={q}
        onQuery={setQ}
        disabled={all.length === 0}
        actions={actions}
        filters={[
          {
            label: "Zone",
            value: zoneF,
            onChange: setZoneF,
            options: [...groups.map((g) => g.zone), "No zone"],
          },
          {
            label: "Role",
            value: role,
            onChange: setRole,
            options: [...new Set(all.map((r) => r.role))],
          },
        ]}
      />
      <BulkToolbar
        kind="joined"
        ids={ids}
        groups={groups}
        roles={picked.map((r) => r.role as Role)}
        onAssign={(gid) => {
          assignZone(ids, gid);
          done();
        }}
        onUnassign={
          picked.some((r) => r.zone)
            ? () => {
                unassignZone(ids);
                done();
              }
            : undefined
        }
        onEditRole={(change) => {
          editRole(ids, change);
          done();
        }}
        onRemove={(reason) => {
          removeJoined(ids, reason);
          done();
        }}
      />
      {all.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No crew yet"
          body="Applicants you accept will appear here."
        />
      ) : rows.length === 0 ? (
        <NoMatches query={q} onClear={() => setQ("")} />
      ) : (
        <>
          <div className={TABLE_CARD}>
            <table className="w-full min-w-[1080px] text-sm [&_td]:whitespace-nowrap">
              <thead className={TABLE_HEAD}>
                <tr className="text-left">
                  <th className="w-12 px-4 py-3">
                    <SelectAllCheckbox
                      label="Select all"
                      selected={onPage}
                      total={shown.length}
                      onChange={() =>
                        setSelected((s) => {
                          const n = new Set(s);
                          for (const r of shown)
                            if (onPage === shown.length) n.delete(r.c.id);
                            else n.add(r.c.id);
                          return n;
                        })
                      }
                    />
                  </th>
                  <th className="px-3 py-3 font-medium">ID</th>
                  <th className="px-3 py-3 font-medium">Staff / Applicant</th>
                  {show("nationality") && <th className="px-3 py-3 font-medium">Nationality</th>}
                  {show("zone") && <th className="px-3 py-3 font-medium">Zone</th>}
                  {show("role") && <th className="px-3 py-3 font-medium">Role</th>}
                  {show("shift") && <th className="px-3 py-3 font-medium">Shift</th>}
                  {show("checkin") && <th className="px-3 py-3 font-medium">Check-in</th>}
                  {show("date") && <th className="px-3 py-3 font-medium">Joined date</th>}
                  {show("tags") && <th className="px-3 py-3 text-center font-medium">Tags</th>}
                  {show("hours") && <th className="px-3 py-3 font-medium">Working hours</th>}
                  {show("rating") && <th className="px-3 py-3 font-medium">Rating</th>}
                  <ManageColumns
                    bg={HEAD_BG}
                    columns={COLUMNS}
                    hidden={hidden}
                    onToggle={toggleColumn}
                  />
                </tr>
              </thead>
              <tbody>
                {shown.map(({ c, role, zone, shift, date, accepted }) => (
                  <tr key={c.id} className={rowTone(selected.has(c.id))}>
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        aria-label={`Select ${c.name}`}
                        checked={selected.has(c.id)}
                        onChange={() =>
                          setSelected((s) => {
                            const n = new Set(s);
                            if (n.has(c.id)) n.delete(c.id);
                            else n.add(c.id);
                            return n;
                          })
                        }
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
                    {show("zone") && (
                      <td className="px-3 py-3">{zone ?? <Chip tone="warning">No zone</Chip>}</td>
                    )}
                    {show("role") && (
                      <td className="px-3 py-3">
                        <RoleName role={role} />
                      </td>
                    )}
                    {show("shift") && (
                      <td className="px-3 py-3">
                        {shift ?? c.shift ?? applicantMeta(c.id, c.score).shift}
                      </td>
                    )}
                    {show("checkin") && (
                      <td className="whitespace-nowrap px-3 py-3">
                        {isCheckedIn(c.id, !!zone) ? (
                          <span className="flex items-center gap-2">
                            <span className="h-1.5 w-1.5 rounded-full bg-success" /> Checked-in
                          </span>
                        ) : (
                          <span className="flex items-center gap-2 text-neutral-muted">
                            <span className="h-1.5 w-1.5 rounded-full bg-neutral-border" /> Not
                            Checked-in
                          </span>
                        )}
                      </td>
                    )}
                    {show("date") && (
                      <td className="px-3 py-3 text-neutral-muted">
                        <JoinedDate date={date} label={accepted ? acceptedLabel(accepted) : null} />
                      </td>
                    )}
                    {show("tags") && (
                      <td className="px-3 py-3 text-center">
                        <TagCell name={c.name} tag={tags[c.id]} onEdit={() => tagging.edit(c.id)} />
                      </td>
                    )}
                    {show("hours") && (
                      <td className="px-3 py-3">{applicantMeta(c.id, c.score).hours} hr</td>
                    )}
                    {show("rating") && (
                      <td className="px-3 py-3">
                        <span className="inline-flex items-center gap-1">
                          {applicantMeta(c.id, c.score).rating}{" "}
                          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                        </span>
                      </td>
                    )}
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
            noun="crew"
          />
        </>
      )}
      {tagging.popup}
    </div>
  );
}

/** The date, and on hover who accepted them and how. */
function JoinedDate({ date, label }: { date: Date; label: string | null }) {
  const text = dayLabel(date);
  if (!label) return <>{text}</>;
  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            className="cursor-help underline decoration-neutral-300 decoration-dotted underline-offset-4"
          >
            {text}
          </button>
        </TooltipTrigger>
        <TooltipContent className="bg-neutral-950 px-3 py-2 text-white">{label}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
