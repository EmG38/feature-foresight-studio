import type { ReactNode } from "react";
import { SearchBox } from "./SearchBox";
import type { AiView } from "./useAiView";
import { ViewSwitch } from "./ViewSwitch";

interface Props {
  /** Left out where there is only one layout. */
  view?: { value: AiView; onChange: (v: AiView) => void } | undefined;
  query: string;
  onQuery: (q: string) => void;
  /** Bulk actions, on the right. */
  children: ReactNode;
}

/** The row under the AI bar: layout and search on the left, bulk actions on the right. */
export function AiToolbar({ view, query, onQuery, children }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {view && <ViewSwitch view={view.value} onChange={view.onChange} />}
      <SearchBox value={query} onChange={onQuery} />
      <div className="ml-auto flex flex-wrap items-center gap-3">{children}</div>
    </div>
  );
}
