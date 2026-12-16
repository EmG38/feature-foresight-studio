import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { ROLES, type Role, type ZoneGroup } from "@/lib/crew-match/data";

export type CellStatus = "full" | "partial" | "short";

export interface BoardCell {
  key: string;
  group: ZoneGroup;
  role: Role;
  quota: number;
  /** In place already. */
  filled: number;
  /** Suggested on top of them. */
  suggested: number;
  /** People in this cell worth a second look: the amber count in the corner. */
  review: number;
  status: CellStatus;
  /** Set when nobody is in place and nobody could be: what to say, like "No applicants". */
  none?: string | undefined;
  /** The current filter or search finds nothing here. */
  dim?: boolean;
}

interface Props {
  title: string;
  hint: ReactNode;
  groups: ZoneGroup[];
  cells: BoardCell[];
  /** Key of the open cell. */
  open: string | null;
  onOpen: (key: string | null) => void;
  /** The people of one cell, shown right under its zone. */
  panel: (cell: BoardCell) => ReactNode;
}

const CELL: Record<CellStatus, string> = {
  full: "bg-success-50 text-success-700 hover:bg-success-100",
  partial: "bg-[#FEF3C7] text-warning-800 hover:bg-[#FDE68A]",
  short: "bg-error-50 text-error-700 hover:bg-error-100",
};
const LEGEND: Record<CellStatus, string> = {
  full: "Filled",
  partial: "Suggestions fill it",
  short: "Short",
};
/** Keep in step with the widths of the first and last column and the gap between cells. */
const FIRST = 96;
const LAST = 60;
const GAP = 4;
const EXPAND_MS = 220;

/**
 * Zones down, roles across. A cell opens its people in one panel right under the zone's row:
 * one at a time, and the board stays in view around it.
 */
export function ZoneBoard({ title, hint, groups, cells, open, onOpen, panel }: Props) {
  const byKey = new Map(cells.map((c) => [c.key, c]));
  const roles = ROLES.filter((r) => cells.some((c) => c.role === r));
  const current = open ? byKey.get(open) : undefined;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      // A pop-up, menu or tooltip on top gets Esc first.
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (document.querySelector("[role=dialog],[role=alertdialog],[role=menu]")) return;
      onOpen(null);
      document.getElementById(`cell-${open}`)?.focus({ preventScroll: true });
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onOpen]);

  return (
    <section
      aria-label="Coverage board"
      className="min-w-0 overflow-hidden rounded-card border border-border bg-background"
    >
      <div className="border-b border-border px-5 py-3.5">
        <h2 className="text-base font-bold">{title}</h2>
        <p className="text-sm text-neutral-muted">{hint}</p>
      </div>
      <div className="overflow-x-auto p-3 [container-type:inline-size]">
        <table className="w-full min-w-[720px] table-fixed border-separate border-spacing-1 text-sm">
          <thead className="text-xs text-neutral-muted">
            <tr>
              <th scope="col" style={{ width: FIRST }} className="px-1 py-1 text-left font-medium">
                Zone
              </th>
              {roles.map((r) => (
                <th
                  key={r}
                  scope="col"
                  className={cn(
                    "truncate py-1 text-[11px] font-medium tracking-tight",
                    current?.role === r && "text-primary",
                  )}
                  title={r}
                >
                  {r}
                </th>
              ))}
              <th scope="col" style={{ width: LAST }} className="px-0 py-1 font-medium">
                Total
              </th>
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => {
              const here = current?.group.id === g.id ? current : undefined;
              return (
                <Fragment key={g.id}>
                  <tr>
                    <th scope="row" className="px-1 py-1 text-left font-medium">
                      {g.zone}
                      <span className="block truncate text-xs font-normal text-neutral-muted">
                        {g.area}
                      </span>
                    </th>
                    {roles.map((r) => {
                      const cell = cells.find((c) => c.group.id === g.id && c.role === r);
                      return cell ? (
                        <Cell
                          key={r}
                          cell={cell}
                          active={open === cell.key}
                          meaning={LEGEND[cell.status]}
                          onClick={() => onOpen(open === cell.key ? null : cell.key)}
                        />
                      ) : (
                        <td
                          key={r}
                          className="rounded-lg bg-muted text-center text-neutral-subtle"
                          aria-label={`${g.zone} doesn't need ${r}`}
                        >
                          -
                        </td>
                      );
                    })}
                    <Total cells={cells.filter((c) => c.group.id === g.id)} />
                  </tr>
                  <ExpandRow
                    cellKey={here?.key}
                    column={here ? roles.indexOf(here.role) : 0}
                    columns={roles.length}
                  >
                    {here && panel(here)}
                  </ExpandRow>
                </Fragment>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className="px-1 py-1 text-left font-medium">
                Total
              </th>
              {roles.map((r) => (
                <Total key={r} cells={cells.filter((c) => c.role === r)} />
              ))}
              <Total cells={cells} strong />
            </tr>
          </tfoot>
        </table>
      </div>
      <ul
        aria-label="What the colours mean"
        className="flex flex-wrap gap-x-5 gap-y-1.5 border-t border-border px-5 py-3 text-xs text-neutral-muted"
      >
        {(["full", "partial", "short"] as const).map((s) => (
          <li key={s} className="flex items-center gap-1.5">
            <span className={cn("h-3 w-3 rounded", CELL[s].split(" ")[0])} /> {LEGEND[s]}
          </li>
        ))}
        <li className="flex items-center gap-1.5">
          <span className="flex h-3 w-3 items-center justify-center rounded bg-muted">-</span> Not
          needed
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-pill bg-warning-500" /> To review
        </li>
      </ul>
    </section>
  );
}

function Cell({
  cell,
  active,
  meaning,
  onClick,
}: {
  cell: BoardCell;
  active: boolean;
  meaning: string;
  onClick: () => void;
}) {
  const { group, role, filled, quota, suggested, review, status, none } = cell;
  const gap = Math.max(quota - filled - suggested, 0);
  // One short line at most: what is still missing comes before what is suggested.
  const line =
    status === "full"
      ? null
      : status === "short"
        ? (none ?? `${gap} short`)
        : gap > 0
          ? `${gap} open`
          : `+${suggested} suggested`;
  return (
    <td className="p-0">
      <button
        id={`cell-${cell.key}`}
        type="button"
        aria-expanded={active}
        aria-label={`${group.zone}, ${role}: ${filled} of ${quota} filled${
          suggested ? `, ${suggested} suggested` : ""
        }${gap ? `, ${gap} still needed` : ""}${review ? `, ${review} to review` : ""}. ${meaning}`}
        onClick={onClick}
        className={cn(
          "relative flex h-14 w-full flex-col items-center justify-center rounded-lg border-2 text-base font-semibold leading-5 tabular-nums transition-[background-color,border-color,opacity]",
          CELL[status],
          active ? "border-primary" : "border-transparent",
          cell.dim && !active && "opacity-35",
        )}
      >
        <span className="inline-flex items-center gap-1">
          {status === "full" && <Check aria-hidden="true" className="h-4 w-4" strokeWidth={2.5} />}
          {Math.min(filled, quota)}/{quota}
        </span>
        {line && (
          <span className="whitespace-nowrap text-[11px] font-normal leading-4 tracking-tight">
            {line}
          </span>
        )}
        {review > 0 && (
          <span
            title={`${review} to review`}
            className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-pill bg-warning-500 px-1 text-[10px] font-semibold leading-none text-neutral-950 ring-2 ring-background"
          >
            {review}
          </span>
        )}
      </button>
    </td>
  );
}

function Total({ cells, strong = false }: { cells: BoardCell[]; strong?: boolean }) {
  return (
    <td
      className={cn(
        "py-2 text-center tabular-nums",
        strong ? "font-semibold" : "text-neutral-muted",
      )}
    >
      {cells.reduce((n, c) => n + Math.min(c.filled, c.quota), 0)}/
      {cells.reduce((n, c) => n + c.quota, 0)}
    </td>
  );
}

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The row under a zone. Its height follows its content, so opening, closing and going from one
 * cell to the next all glide. Gone from the page once it has closed.
 */
function ExpandRow({
  cellKey,
  column,
  columns,
  children,
}: {
  cellKey: string | undefined;
  column: number;
  columns: number;
  children: ReactNode;
}) {
  const isOpen = !!cellKey;
  // What was open last stays on screen while the row closes.
  const [last, setLast] = useState<{ key: string; column: number; children: ReactNode } | null>(
    null,
  );
  const [height, setHeight] = useState(0);
  const content = useRef<HTMLDivElement>(null);
  const shown = cellKey ? { key: cellKey, column, children } : last;
  const mounted = shown !== null;

  useLayoutEffect(() => {
    if (cellKey) setLast({ key: cellKey, column, children });
    // Only the cell matters: while it's open, the live children are drawn.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cellKey]);

  useEffect(() => {
    if (isOpen) return;
    setHeight(0);
    const t = setTimeout(() => setLast(null), EXPAND_MS);
    return () => clearTimeout(t);
  }, [isOpen]);

  useEffect(() => {
    const el = content.current;
    if (!isOpen || !mounted || !el) return;
    const ro = new ResizeObserver(() => setHeight(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, [isOpen, mounted]);

  // Once it has its full height, bring all of it into view (its top, when it's taller than the page).
  useEffect(() => {
    if (!cellKey) return;
    const t = setTimeout(() => {
      const el = content.current;
      el?.scrollIntoView({
        behavior: still() ? "auto" : "smooth",
        block: el.offsetHeight + 180 > window.innerHeight ? "start" : "nearest",
        inline: "nearest",
      });
    }, EXPAND_MS + 30);
    return () => clearTimeout(t);
  }, [cellKey]);

  if (!shown) return null;
  // Middle of the selected column, so the notch points at its cell.
  const col = `(100% - ${FIRST + LAST + GAP * (columns + 1)}px) / ${columns}`;
  return (
    <tr>
      <td colSpan={columns + 2} className="p-0">
        <div className="relative">
          <span
            aria-hidden="true"
            style={{
              left: `calc(${FIRST + GAP + shown.column * GAP}px + ${col} * ${shown.column + 0.5})`,
            }}
            className={cn(
              "absolute top-1 z-10 h-3 w-3 -translate-x-1/2 rotate-45 rounded-tl-[3px] border-l border-t border-border bg-background transition-[left,opacity] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
              !isOpen && "opacity-0",
            )}
          />
          <div
            style={{ height, transitionDuration: `${EXPAND_MS}ms` }}
            className={cn(
              "sticky left-4 w-[calc(100cqw-8px)] overflow-clip transition-[height,opacity] ease-[cubic-bezier(0.23,1,0.32,1)] [overflow-clip-margin:10px] motion-reduce:transition-none",
              !isOpen && "opacity-0",
            )}
          >
            <div ref={content} className="scroll-mb-6 scroll-mt-32 pb-3 pt-2.5">
              <div className="rounded-xl border border-border overflow-hidden bg-background shadow-[0_4px_16px_rgba(16,24,40,0.08)]">
                <Fragment key={shown.key}>{shown.children}</Fragment>
              </div>
            </div>
          </div>
        </div>
      </td>
    </tr>
  );
}
