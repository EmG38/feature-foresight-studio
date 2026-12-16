import { useEffect, useRef, useState } from "react";

/** People who were backups a moment ago and are suggested now, to mark "Moved up from backups". */
export function useMovedUp(suggested: string[], backups: string[]): Set<string> {
  const before = useRef<Set<string> | null>(null);
  const [moved, setMoved] = useState<Set<string>>(new Set());
  const key = `${suggested.join()}|${backups.join()}`;
  useEffect(() => {
    const prev = before.current;
    before.current = new Set(backups);
    if (!prev) return;
    setMoved((m) => new Set(suggested.filter((id) => m.has(id) || prev.has(id))));
    // The key stands for both lists, which are new arrays on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return moved;
}
