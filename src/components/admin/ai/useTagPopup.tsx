import { useState } from "react";
import { useCrewMatch } from "@/lib/crew-match/context";
import { tagOff } from "@/lib/crew-match/tags";
import { MenuItem } from "./RowMenu";
import { TagPopup, type TagAsk } from "./TagPopup";

/** The tag menu items and the pop-ups they open, the same in every table and in the bulk bar. */
export function useTagPopup() {
  const { tags } = useCrewMatch();
  const [ask, setAsk] = useState<TagAsk | null>(null);
  // For one person the menu itself says what can't be done; for several, the pop-up explains it.
  const off = (kind: TagAsk["kind"], ids: string[]) =>
    ids.length === 1 ? tagOff(kind, tags[ids[0]!]) : undefined;
  return {
    edit: (id: string) => setAsk({ kind: "edit", ids: [id] }),
    items: (ids: string[]) => (
      <>
        <MenuItem off={off("edit", ids)} onSelect={() => setAsk({ kind: "edit", ids })}>
          Add/Edit tag
        </MenuItem>
        <MenuItem danger off={off("delete", ids)} onSelect={() => setAsk({ kind: "delete", ids })}>
          Delete tag
        </MenuItem>
      </>
    ),
    popup: <TagPopup ask={ask} onClose={() => setAsk(null)} />,
  };
}
