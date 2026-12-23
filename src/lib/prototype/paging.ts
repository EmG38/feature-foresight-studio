/** Page numbers to show: the first, the last, and the ones around this page, with gaps as null. */
export function pageList(pages: number, current: number): (number | null)[] {
  if (pages <= 5) return Array.from({ length: pages }, (_, i) => i);
  const around = [current - 1, current, current + 1].filter((i) => i > 0 && i < pages - 1);
  const list: (number | null)[] = [0];
  if (around[0]! > 1) list.push(null);
  list.push(...around);
  if (around[around.length - 1]! < pages - 2) list.push(null);
  list.push(pages - 1);
  return list;
}

/** One page of rows, with the page number kept in range. */
export const pageOf = <T>(rows: T[], page: number, perPage: number) => {
  const pages = Math.max(1, Math.ceil(rows.length / perPage));
  const current = Math.min(page, pages - 1);
  return rows.slice(current * perPage, (current + 1) * perPage);
};
