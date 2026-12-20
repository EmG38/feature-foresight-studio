import { Pencil } from "lucide-react";
import { WhyOff } from "@/components/ui/why-off";
import { cn } from "@/lib/utils";
import { tagOff, type PersonTag } from "@/lib/crew-match/tags";

const CHIP =
  "inline-flex h-[26px] items-center gap-1.5 whitespace-nowrap rounded-pill border px-3 text-xs font-medium";

/** The Tags column: your tag with a pencil, another admin's in grey, or "Add Tag". */
export function TagCell({
  name,
  tag,
  onEdit,
}: {
  /** Whose tag it is. */
  name: string;
  tag: PersonTag | undefined;
  onEdit: () => void;
}) {
  const off = tagOff("edit", tag);
  if (tag && off)
    return (
      <WhyOff reason={off}>
        <span className={cn(CHIP, "border-neutral-400 text-neutral-muted")}>{tag.name}</span>
      </WhyOff>
    );
  return (
    <button
      type="button"
      aria-label={tag ? `Edit tag for ${name}: ${tag.name}` : `Add Tag for ${name}`}
      onClick={onEdit}
      className={cn(
        CHIP,
        "border-neutral-950 bg-background text-neutral-950 transition-colors hover:border-primary hover:text-primary",
      )}
    >
      {tag ? tag.name : "Add Tag"}
      {tag && <Pencil className="h-3.5 w-3.5" />}
    </button>
  );
}
