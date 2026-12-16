import { cn } from "@/lib/utils";
import { cellKey, type PlanCell, type PlanView } from "@/lib/crew-match/plan";
import type { Role, ZoneGroup } from "@/lib/crew-match/data";

const CELL: Record<PlanCell["status"], string> = {
  full: "bg-success-50 text-success-700 hover:bg-success-100",
  partial: "bg-[#FEF3C7] text-warning-800 hover:bg-[#FDE68A]",
  short: "bg-error-50 text-error-700 hover:bg-error-100",
};
const STATUS: Record<PlanCell["status"], string> = {
  full: "full",
  partial: "partly filled, backups available",
  short: "short of applicants",
};

interface Props {
  groups: ZoneGroup[];
  view: PlanView;
  active: string | null;
  onOpen: (key: string) => void;
}

/** Zones down, roles across, "filled/needed" in each cell. A cell opens its people in the side panel. */
export function PlanBoard({ groups, view, active, onOpen }: Props) {
  const total = (cells: PlanCell[]) => ({
    filled: cells.reduce((n, c) => n + Math.min(c.total, c.quota), 0),
    quota: cells.reduce((n, c) => n + c.quota, 0),
  });
  const all = [...view.cells.values()];
  return (
    <section
      aria-label="Coverage board"
      className="min-w-0 overflow-hidden rounded-card border border-border bg-background"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-border px-5 py-3.5">
        <div>
          <h2 className="text-base font-semibold">Coverage board</h2>
          <p className="text-[13px] text-neutral-muted">
            {view.filled} of {view.quota} places filled in this draft. Open a cell to change its
            people.
          </p>
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-muted">
          {(
            [
              ["full", "Full"],
              ["partial", "Partly filled"],
              ["short", "Empty or short of applicants"],
            ] as const
          ).map(([s, label]) => (
            <li key={s} className="flex items-center gap-1.5">
              <span className={cn("h-3 w-3 rounded", CELL[s].split(" ")[0])} /> {label}
            </li>
          ))}
        </ul>
      </div>
      <div className="overflow-x-auto p-3">
        <table className="w-full min-w-[720px] table-fixed border-separate border-spacing-1 text-sm">
          <thead className="text-xs text-neutral-muted">
            <tr>
              <th scope="col" className="w-24 px-1 py-1 text-left font-medium">
                Zone
              </th>
              {view.roles.map((r) => (
                <th
                  key={r}
                  scope="col"
                  className="truncate py-1 text-[11px] font-medium tracking-tight"
                  title={r}
                >
                  {r}
                </th>
              ))}
              <th scope="col" className="w-15 px-0 py-1 font-medium">
                Total
              </th>
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => (
              <tr key={g.id}>
                <th scope="row" className="px-1 py-1 text-left font-medium">
                  {g.zone}
                  <span className="block truncate text-xs font-normal text-neutral-muted">
                    {g.area}
                  </span>
                </th>
                {view.roles.map((r) => (
                  <Cell
                    key={r}
                    zone={g}
                    role={r}
                    cell={view.cells.get(cellKey(g.id, r))}
                    active={active === cellKey(g.id, r)}
                    onOpen={onOpen}
                  />
                ))}
                <Total {...total(all.filter((c) => c.group.id === g.id))} />
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className="px-1 py-1 text-left font-medium">
                Total
              </th>
              {view.roles.map((r) => (
                <Total key={r} {...total(all.filter((c) => c.role === r))} />
              ))}
              <Total filled={view.filled} quota={view.quota} strong />
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}

function Cell({
  zone,
  role,
  cell,
  active,
  onOpen,
}: {
  zone: ZoneGroup;
  role: Role;
  cell: PlanCell | undefined;
  active: boolean;
  onOpen: (key: string) => void;
}) {
  if (!cell)
    return (
      <td
        className="rounded-lg bg-muted text-center text-neutral-subtle"
        aria-label={`${zone.zone} doesn't need ${role}`}
      >
        –
      </td>
    );
  return (
    <td className="p-0">
      <button
        type="button"
        aria-label={`${zone.zone}, ${role}: ${cell.total} of ${cell.quota}, ${STATUS[cell.status]}`}
        onClick={() => onOpen(cell.key)}
        className={cn(
          "h-12 w-full rounded-lg font-semibold tabular-nums transition-colors",
          CELL[cell.status],
          active && "ring-2 ring-primary",
        )}
      >
        {cell.total}/{cell.quota}
      </button>
    </td>
  );
}

function Total({
  filled,
  quota,
  strong = false,
}: {
  filled: number;
  quota: number;
  strong?: boolean;
}) {
  return (
    <td
      className={cn(
        "py-2 text-center tabular-nums",
        strong ? "font-semibold" : "text-neutral-muted",
      )}
    >
      {filled}/{quota}
    </td>
  );
}
