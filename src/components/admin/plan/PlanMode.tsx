import { useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { dsToast } from "@/components/ui/ds-toast";
import { AiModeFrame } from "@/components/admin/ai/AiModeFrame";
import { useCrewMatch } from "@/lib/crew-match/context";
import {
  draftPlan,
  fillPlan,
  putIn,
  rejectInPlan,
  swapOutFor,
  takeOut,
  viewPlan,
  type Plan,
  type PlanPerson,
} from "@/lib/crew-match/plan";
import { CellPanel } from "./CellPanel";
import { PlanBoard } from "./PlanBoard";
import { ReviewCard } from "./ReviewCard";

const union = (a: string[], b: string[]) => [...new Set([...a, ...b])];

/** Proposal 3 on Pending: the AI's draft plan. Every change stays in the draft until it's published. */
export function PlanMode({ plan, onPublish }: { plan: Plan; onPublish: () => void }) {
  const { groups, pending, joined, setPlan } = useCrewMatch();
  const event = useMemo(() => ({ groups, pending, joined }), [groups, pending, joined]);
  const view = useMemo(() => viewPlan(event, plan), [event, plan]);
  const [openCell, setOpenCell] = useState<string | null>(null);

  const change = (next: Plan | null, message: string, description?: string) => {
    setPlan(next);
    dsToast("success", message, {
      id: "plan",
      description,
      duration: 5000,
      action: { label: "Undo", onClick: () => setPlan(plan) },
    });
  };
  const put = (p: PlanPerson) => {
    const cell = openCell ? view.cells.get(openCell) : undefined;
    const out = cell && swapOutFor(plan, cell);
    if (!cell || !out || out === "locked") return;
    const next = putIn(plan, cell.key, p.c.id, out === "open" ? undefined : out.c.id);
    // The admin chose them, so filling the plan again must not undo it.
    change(
      { ...next, locked: union(next.locked, [p.c.id]) },
      out === "open" ? `${p.c.name} added` : `${p.c.name} replaces ${out.c.name}`,
      p.role === cell.role ? undefined : `Their role changes from ${p.role} to ${cell.role}.`,
    );
  };
  const nothingToDo =
    view.accepted + view.zoned + plan.rejected.length === 0 && !plan.kept.includes("over");

  return (
    <AiModeFrame
      title="Draft plan · nothing is sent until you publish"
      subtitle="AI put the best match in every place it could fill. Fix the exceptions, then publish once."
      actions={
        <>
          <Button
            variant="brand-text"
            size="ds-sm"
            type="button"
            title="Fill open places again. Locked people and your decisions stay."
            onClick={() =>
              change(
                draftPlan(event, plan),
                "Plan filled again",
                "Locked people and your decisions stayed.",
              )
            }
            className="text-white hover:text-white/80"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Fill again
          </Button>
          <Button
            variant="brand-outline"
            size="ds-sm"
            type="button"
            onClick={() => change(null, "Draft discarded. Nothing was sent.")}
            className="border-white/60 bg-white/10 text-white hover:border-white hover:text-white"
          >
            Discard draft
          </Button>
          <Button
            variant="brand-outline"
            size="ds-sm"
            type="button"
            disabled={nothingToDo}
            title={nothingToDo ? "Everyone is already in place" : undefined}
            onClick={onPublish}
            className="border-white bg-white font-semibold text-primary hover:bg-white/90"
          >
            Publish plan
          </Button>
        </>
      }
    >
      <div className="grid items-start gap-4 min-[1280px]:grid-cols-[minmax(0,1fr)_316px]">
        <div className="min-w-0 min-[1280px]:order-2">
          <ReviewCard
            items={view.review}
            rejecting={plan.rejected.length}
            withoutZone={plan.noZone.length}
            onClearRejected={() => setPlan({ ...plan, rejected: [] })}
            onClearWithoutZone={() => setPlan({ ...plan, noZone: [] })}
            act={{
              open: setOpenCell,
              keep: (keys) =>
                change(
                  { ...plan, kept: union(plan.kept, keys) },
                  keys.length > 1 ? `${keys.length} people kept` : "Kept as it is",
                ),
              replace: ({ person, cell, better }) =>
                better &&
                change(
                  putIn(plan, cell.key, better.c.id, person.c.id),
                  `${better.c.name} replaces ${person.c.name}`,
                  `${cell.role} · ${cell.group.zone}`,
                ),
              reject: (ids) =>
                change(rejectInPlan(plan, ids), `${ids.length} will be rejected when you publish`),
              fillRole: (item) =>
                change(fillPlan(event, plan, item.role), `${item.role} filled with backups`),
              acceptWithoutZone: (ids) =>
                change(
                  { ...plan, noZone: union(plan.noZone, ids) },
                  `${ids.length} will be accepted without a zone when you publish`,
                ),
            }}
          />
        </div>
        <PlanBoard groups={groups} view={view} active={openCell} onOpen={setOpenCell} />
      </div>
      <CellPanel
        cell={openCell ? view.cells.get(openCell) : undefined}
        plan={plan}
        view={view}
        onClose={() => setOpenCell(null)}
        onRemove={(p) => change(takeOut(plan, [p.c.id]), `${p.c.name} taken out of the plan`)}
        onLock={(id) =>
          setPlan({
            ...plan,
            locked: plan.locked.includes(id)
              ? plan.locked.filter((x) => x !== id)
              : [...plan.locked, id],
          })
        }
        onPut={put}
      />
    </AiModeFrame>
  );
}
