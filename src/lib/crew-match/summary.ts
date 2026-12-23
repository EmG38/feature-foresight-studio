import { ROLES, SHIFTS, type Role } from "./data";

/** One person in an Accept all / Assign all pop-up. */
export interface SummaryItem {
  zone?: string | undefined;
  role: Role;
  shift: string;
}

/** One closed row of the summary: a zone (or a role), how many, and what's inside. */
export interface SummaryGroup {
  key: string;
  /** "Zone 1", "No zone", or the role by role. */
  name: string;
  n: number;
  lines: { key: string; role: Role; shift: string; n: number }[];
}

/** The line a person is counted in: its group (zone, or role), role and shift. */
export const summaryKey = (t: SummaryItem, byZone: boolean) =>
  `${byZone ? (t.zone ?? "No zone") : t.role}|${t.role}|${t.shift}`;

const order = (role: string, shift: string) =>
  ROLES.indexOf(role as Role) * 10 + SHIFTS.indexOf(shift as (typeof SHIFTS)[number]);

/**
 * Who a pop-up takes, grouped by zone when any of them has one, else by role. Every group's
 * number is the sum of its lines, and the groups add up to everyone.
 */
export function summarize(items: SummaryItem[]): SummaryGroup[] {
  const byZone = items.some((t) => t.zone);
  const groups = new Map<
    string,
    Map<string, { key: string; role: Role; shift: string; n: number }>
  >();
  for (const t of items) {
    const name = byZone ? (t.zone ?? "No zone") : t.role;
    const lines = groups.get(name) ?? new Map();
    const k = `${t.role}|${t.shift}`;
    const line = lines.get(k) ?? { key: summaryKey(t, byZone), role: t.role, shift: t.shift, n: 0 };
    line.n += 1;
    lines.set(k, line);
    groups.set(name, lines);
  }
  return [...groups]
    .map(([name, lines]) => {
      const list = [...lines.values()].sort(
        (a, b) => order(a.role, a.shift) - order(b.role, b.shift),
      );
      return { key: name, name, n: list.reduce((s, l) => s + l.n, 0), lines: list };
    })
    .sort((a, b) =>
      byZone
        ? (a.name === "No zone" ? 1 : 0) - (b.name === "No zone" ? 1 : 0) ||
          a.name.localeCompare(b.name, undefined, { numeric: true })
        : ROLES.indexOf(a.name as Role) - ROLES.indexOf(b.name as Role),
    );
}

/** The muted line under a closed row: "Usher · Morning, Security · Night, +2". */
export function summaryLine(g: SummaryGroup, byZone: boolean, show = 2) {
  const names = g.lines.map((l) => (byZone ? `${l.role} · ${l.shift}` : l.shift));
  const rest = names.length - show;
  return rest > 0 ? `${names.slice(0, show).join(", ")}, +${rest}` : names.join(", ");
}
