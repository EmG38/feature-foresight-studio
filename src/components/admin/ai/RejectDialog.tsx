import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PopupModal } from "@/components/ui/popup-modal";
import { LOW_SCORE, scoredBelow, type Candidate } from "@/lib/crew-match/data";
import { applicants, crew } from "@/lib/crew-match/copy";
import { cn } from "@/lib/utils";
import { CUSTOM, CUTOFFS } from "./cutoffs";
import { REJECT_NOTICE } from "@/lib/crew-match/notify";

/** Reject by score: everyone in here under the picked score is rejected. */
export interface ByScore {
  people: Candidate[];
  /** The choice it opens on: a score from CUTOFFS, or CUSTOM. */
  start: string;
}

interface Props {
  open: boolean;
  /** How many people it's about. */
  count?: number;
  /** remove: the same pop-up for taking people out of Joined. */
  action?: "reject" | "remove";
  /** The people already joined: they are called crew members, not applicants. */
  crewList?: boolean;
  byScore?: ByScore | null;
  onClose: () => void;
  /** ids: who to reject in a rejection by score, empty otherwise. */
  onReject: (reason: string, ids: string[]) => void;
}

/** The rejection pop-up from Figma, and its twin for removing crew. The reason is optional. */
export function RejectDialog({
  open,
  count = 1,
  action = "reject",
  crewList = action === "remove",
  byScore,
  onClose,
  onReject,
}: Props) {
  // Keep the last content on screen while the pop-up fades out.
  const last = useRef({ count, action, byScore });
  if (open) last.current = { count, action, byScore };
  const shown = last.current;
  const scope = shown.byScore?.people;

  const [pick, setPick] = useState(String(LOW_SCORE));
  const [custom, setCustom] = useState(String(LOW_SCORE));
  const start = byScore?.start ?? String(LOW_SCORE);
  const [typed, setTyped] = useState<string | null>(null);
  useLayoutEffect(() => {
    if (open) {
      setPick(start);
      setCustom(String(LOW_SCORE));
      setTyped(null);
    }
  }, [open, start]);
  const customField = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!open || pick !== CUSTOM) return;
    // A frame later: an opening pop-up first puts the focus on its first field.
    const f = requestAnimationFrame(() => customField.current?.focus());
    return () => cancelAnimationFrame(f);
  }, [open, pick]);

  const raw = Number(pick === CUSTOM ? custom : pick);
  const cutoff = Number.isInteger(raw) && raw >= 1 && raw <= 99 ? raw : null;
  const ids = scope && cutoff ? scoredBelow(scope, cutoff).map((c) => c.id) : [];
  // Follows the chosen score until the admin writes their own.
  const reason = typed ?? (scope && cutoff ? `Score below ${cutoff}` : "");
  const verb = shown.action === "reject" ? "Reject" : "Remove";
  const people = crewList ? crew : applicants;
  return (
    <PopupModal
      open={open}
      onClose={onClose}
      tone="danger"
      title={
        scope && ids.length === 0
          ? "Reject by score"
          : `${verb} ${people(scope ? ids.length : shown.count)}?`
      }
      description={
        shown.action === "reject"
          ? `They'll move to Rejected. ${REJECT_NOTICE}`
          : "They'll move to Removed, and their place opens again."
      }
      confirmLabel={
        scope && ids.length > 0
          ? `${verb} ${ids.length}`
          : !scope && shown.count > 1
            ? `${verb} ${shown.count}`
            : verb
      }
      confirmOff={scope && ids.length === 0 ? "No one scores below this" : undefined}
      onConfirm={() => {
        onReject(reason.trim(), ids);
        onClose();
      }}
    >
      {scope && (
        <div className="mb-4">
          <div className="flex items-end gap-3">
            <div className="flex-1">
              <span id="score-below" className="mb-1.5 block font-medium text-neutral-muted">
                Score below
              </span>
              <div
                role="radiogroup"
                aria-labelledby="score-below"
                className="grid h-10 grid-cols-4 rounded-lg border border-border bg-background p-0.5"
              >
                {[...CUTOFFS.map(String), CUSTOM].map((v) => (
                  <button
                    key={v}
                    type="button"
                    role="radio"
                    aria-checked={pick === v}
                    onClick={() => setPick(v)}
                    className={cn(
                      "rounded-md text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                      pick === v
                        ? "bg-primary-subtle font-medium text-primary"
                        : "cursor-pointer text-neutral-muted hover:bg-muted",
                    )}
                  >
                    {v === CUSTOM ? "Custom" : v}
                  </button>
                ))}
              </div>
            </div>
            {pick === CUSTOM && (
              <label className="relative w-28">
                <span className="sr-only">Custom score, 1 to 99</span>
                <input
                  type="number"
                  min={1}
                  max={99}
                  step={1}
                  ref={customField}
                  onFocus={(e) => e.target.select()}
                  value={custom}
                  onChange={(e) => setCustom(e.target.value)}
                  placeholder="1 to 99"
                  className="h-10 w-full rounded-lg border border-border bg-background px-4 text-sm outline-none [appearance:textfield] placeholder:text-neutral-subtle focus:border-primary [&::-webkit-inner-spin-button]:appearance-none"
                />
              </label>
            )}
          </div>
          <p
            role="status"
            className={cn("mt-2", ids.length > 0 ? "font-medium" : "text-neutral-muted")}
          >
            {cutoff === null
              ? "Enter a whole number from 1 to 99."
              : ids.length === 0
                ? `No one scores below ${cutoff}.`
                : `${people(ids.length)} scored below ${cutoff}.`}
          </p>
        </div>
      )}
      <label className="block">
        <span className="font-medium text-neutral-muted">Reason</span>
        <textarea
          value={reason}
          onChange={(e) => setTyped(e.target.value)}
          placeholder="Add a reason"
          rows={4}
          className="mt-1.5 block h-[100px] w-full resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none placeholder:text-neutral-subtle focus:border-primary"
        />
      </label>
    </PopupModal>
  );
}
