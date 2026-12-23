import { MapPin } from "lucide-react";
import { FoldButton } from "./Fold";
import { foldOnClick } from "./fold-click";
import { Chip } from "@/components/admin/Chip";
import { cn } from "@/lib/utils";
import type { ZoneGroup } from "@/lib/crew-match/data";

interface Props {
  zone: ZoneGroup;
  open: boolean;
  onToggle: () => void;
  /** The count chip, like "4/26 filled". */
  count: string;
}

/** Header of a zone section, the same in every AI view: light purple, one step above its roles. */
export function ZoneHeader({ zone, open, onToggle, count }: Props) {
  return (
    <div
      onClick={foldOnClick(onToggle)}
      className={cn(
        "flex min-h-15 cursor-pointer select-none flex-wrap items-center gap-3 bg-[#F4F0FF] px-5 py-3",
        open && "border-b border-[#E9E3FF]",
      )}
    >
      <div className="mr-auto flex min-h-9 items-center gap-2 text-left">
        <MapPin className="h-4 w-4 text-neutral-muted" />
        <span className="text-base font-bold text-[#3B0764]">{zone.zone}</span>
        <span className="text-sm text-neutral-muted">{zone.area}</span>
      </div>
      <Chip tone="white">{count}</Chip>
      <FoldButton open={open} onToggle={onToggle} name={zone.zone} />
    </div>
  );
}
