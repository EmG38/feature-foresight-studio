import { useLayoutEffect, useRef, useState } from "react";
import { PopupModal } from "@/components/ui/popup-modal";
import { HeadsUpNote } from "@/components/admin/TierChip";
import { fireConfetti } from "@/lib/confetti";
import { useCrewMatch } from "@/lib/crew-match/context";
import { viewPlan, type Plan, type PlanView } from "@/lib/crew-match/plan";

interface Props {
  open: boolean;
  /** Cancelled, or (published: true) the success state has finished. */
  onClose: (published: boolean) => void;
}

/** "Publish plan": the whole plan in three numbers, then the same success moment as every accept. */
export function PublishDialog({ open, onClose }: Props) {
  const { groups, pending, joined, plan, publishPlan } = useCrewMatch();
  const [done, setDone] = useState(false);
  useLayoutEffect(() => {
    if (open) setDone(false);
  }, [open]);
  // Publishing clears the plan; keep its numbers on screen for the success state.
  const last = useRef<{ plan: Plan; view: PlanView } | null>(null);
  if (open && plan) last.current = { plan, view: viewPlan({ groups, pending, joined }, plan) };
  if (!last.current) return null;
  const { view, plan: shown } = last.current;
  const short = view.shortRoles.length;
  const chips = [
    ...groups.map((g) => ({
      zone: g.zone,
      n: [...view.cells.values()]
        .filter((c) => c.group.id === g.id)
        .reduce((n, c) => n + c.people.length, 0),
    })),
    { zone: "No zone", n: shown.noZone.length },
  ].filter((z) => z.n > 0);
  return (
    <PopupModal
      open={open}
      onClose={() => onClose(done)}
      tone="ai"
      title="Publish plan?"
      lead={
        <div className="text-center">
          <p className="font-medium">
            {view.accepted} will be accepted · {shown.rejected.length} rejected ·{" "}
            {short === 0
              ? "every role covered"
              : `${short} ${short === 1 ? "role" : "roles"} still short`}
          </p>
          <ul className="mt-3 flex flex-wrap justify-center gap-1.5">
            {chips.map((z) => (
              <li
                key={z.zone}
                className="rounded-pill bg-primary-subtle px-2.5 py-1 text-xs font-medium text-primary-hover"
              >
                {z.zone} · {z.n}
              </li>
            ))}
          </ul>
        </div>
      }
      description="Each accepted applicant gets a contract and a notification."
      confirmLabel="Publish plan"
      onConfirm={() => {
        publishPlan();
        setDone(true);
        fireConfetti();
      }}
      success={
        done
          ? {
              title: "Plan published.",
              text:
                view.accepted > 0
                  ? `${view.accepted} ${view.accepted === 1 ? "contract" : "contracts"} sent.`
                  : "Everyone has been told their zone.",
            }
          : null
      }
    >
      {(view.zoned > 0 || view.review.length > 0) && (
        <div className="flex flex-col gap-3">
          {view.zoned > 0 && (
            <p className="text-neutral-muted">
              {view.zoned} {view.zoned === 1 ? "person" : "people"} who already joined will get a
              zone too.
            </p>
          )}
          {view.review.length > 0 && (
            <HeadsUpNote>
              {view.review.length} {view.review.length === 1 ? "item" : "items"} in "Needs your
              review" will be published without changes.
            </HeadsUpNote>
          )}
        </div>
      )}
    </PopupModal>
  );
}
