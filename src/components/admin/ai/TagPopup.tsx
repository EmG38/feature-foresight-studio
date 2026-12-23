import { useLayoutEffect, useRef, useState } from "react";
import { Info, TriangleAlert } from "lucide-react";
import { dsToast } from "@/components/ui/ds-toast";
import { PopupModal } from "@/components/ui/popup-modal";
import { useCrewMatch } from "@/lib/crew-match/context";
import { planAdd, planDelete, TAGS, type TagPlan } from "@/lib/crew-match/tags";
import { Select } from "./Select";

export interface TagAsk {
  kind: "edit" | "delete";
  ids: string[];
}

/** Figma's tag pop-ups: add, edit and delete, for one person or several. */
export function TagPopup({ ask, onClose }: { ask: TagAsk | null; onClose: () => void }) {
  const { tags, saveTag, deleteTags } = useCrewMatch();
  const [name, setName] = useState("");
  const now = ask && {
    kind: ask.kind,
    one: ask.ids.length === 1,
    tag: tags[ask.ids[0]!],
    count: ask.ids.length,
    plan: ((): TagPlan => {
      if (ask.ids.length > 1)
        return ask.kind === "edit" ? planAdd(ask.ids, tags, name) : planDelete(ask.ids, tags);
      if (ask.kind === "delete") return { ids: ask.ids, toast: "Tag deleted for the applicant" };
      return {
        ids: ask.ids,
        toast: tags[ask.ids[0]!] ? "Tag updated successfully" : "Tag added successfully",
      };
    })(),
  };
  // Keep the last content on screen while the pop-up fades out.
  const last = useRef(now);
  if (now) last.current = now;
  const shown = last.current;
  const start = ask?.ids.length === 1 ? (tags[ask.ids[0]!]?.name ?? "") : "";
  useLayoutEffect(() => {
    if (ask) setName(start);
    // Starts over for every new question, not when the tags change under it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ask]);
  if (!shown) return null;

  const { plan, one, count } = shown;
  const nothing = plan.ids.length === 0;
  const finish = (change: () => void) => {
    change();
    onClose();
    dsToast("success", plan.toast, { description: plan.sub });
  };

  if (shown.kind === "delete")
    return (
      <PopupModal
        open={!!ask}
        onClose={onClose}
        tone="danger"
        title="Delete Tag"
        divider={one}
        lead={
          nothing ? (
            <Note tone="danger" text={plan.note!} />
          ) : (
            <>
              <p className={one || plan.note ? "pb-4 text-center" : "text-center"}>
                {one
                  ? "You're about to remove this tag"
                  : "You're about to remove tags from multiple applicants."}
              </p>
              {plan.note && <Note tone="danger" text={plan.note} />}
            </>
          )
        }
        description={nothing ? undefined : "Are you sure you want to continue?"}
        cancelLabel="Cancel"
        confirmLabel="Delete"
        confirmOff={nothing ? "None of them has a tag to delete" : undefined}
        onConfirm={() => finish(() => deleteTags(plan.ids))}
      />
    );

  return (
    <PopupModal
      open={!!ask}
      onClose={onClose}
      title={nothing || (one && shown.tag) ? "Edit Tag" : "Add Tag"}
      divider={false}
      lead={nothing ? <Note tone="warning" text={plan.note!} /> : undefined}
      description={
        nothing
          ? undefined
          : !one
            ? `Apply a tag to all ${count} selected applicants.`
            : shown.tag
              ? "Update the tag for this applicant."
              : "Pick a tag for this applicant."
      }
      cancelLabel="Cancel"
      confirmLabel="Save Tag"
      confirmOff={
        nothing ? "None of them can be tagged here" : name ? undefined : "Select a tag first"
      }
      onConfirm={() => finish(() => saveTag(plan.ids, name))}
    >
      {!nothing && (
        <div className="flex flex-col gap-4">
          {plan.note && <Note tone="warning" text={plan.note} />}
          <Select label="Select Tag" value={name} options={TAGS} onChange={setName} />
        </div>
      )}
    </PopupModal>
  );
}

/** The coloured box: who is skipped, or why nothing can be done. */
function Note({ tone, text }: { tone: "warning" | "danger"; text: string[] }) {
  return tone === "warning" ? (
    <p className="flex gap-1 rounded-xl bg-warning-0 p-3 text-sm font-medium leading-5 text-warning-500">
      <TriangleAlert className="mt-0.5 h-4 w-5 shrink-0" />
      <span>
        {text.map((t, i) =>
          i % 2 ? (
            <span key={i} className="text-[#9A6100]">
              {t}
            </span>
          ) : (
            t
          ),
        )}
      </span>
    </p>
  ) : (
    <p className="flex gap-1 rounded-xl bg-error-0 p-3 text-base font-medium leading-6 text-error-500">
      <Info className="h-6 w-6 shrink-0" />
      <span>{text}</span>
    </p>
  );
}
