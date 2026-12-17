import type { ReactNode } from "react";
import { SearchBox } from "./SearchBox";
import type { AiView } from "./useAiView";
import { ViewSwitch } from "./ViewSwitch";

interface Props {
  /** off: why the layout can't be changed now. */
  view: { value: AiView; onChange: (v: AiView) => void; off?: string | undefined };
  /** Nobody to search. */
  empty: boolean;
  query: string;
  onQuery: (q: string) => void;
  /** Bulk actions, on the right. */
  children: ReactNode;
}

/** The row under the AI bar: layout and search on the left, bulk actions on the right. */
export function AiToolbar({ view, empty, query, onQuery, children }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <ViewSwitch view={view.value} onChange={view.onChange} off={view.off} />
      <SearchBox value={query} onChange={onQuery} disabled={empty} />
      <div className="ml-auto flex flex-wrap items-center gap-3">{children}</div>
    </div>
  );
}
