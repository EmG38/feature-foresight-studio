import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PopupModal } from "@/components/ui/popup-modal";
import { LOW_SCORE, type Candidate } from "@/lib/crew-match/data";
import { rejectBelow } from "@/lib/crew-match/newcomers";
import { HeadsUpNote } from "@/components/admin/TierChip";
import { applicants, crew } from "@/lib/crew-match/copy";
import { cn } from "@/lib/utils";
import { CUSTOM, CUTOFFS } from "./cutoffs";
import { ComboBox } from "@/components/ui/combo-box";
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
  const cutoff = Number.isInteger(raw) && raw >= 1 && raw <= 100 ? raw : null;
  // New applicants with no past events have no score: rejecting by score never takes them.
  const below = scope && cutoff ? rejectBelow(scope, cutoff) : null;
  const ids = below?.ids ?? [];
  const skipped = scope ? (below?.skipped ?? 0) : 0;
  const newIn = below?.newIn ?? 0;
  // Follows the chosen score until the admin writes their own.
  const reason = typed ?? (scope && cutoff ? `Score below ${cutoff}` : "");
  const verb = shown.action === "reject" ? "Reject" : "Remove";
  const people = crewList ? crew : applicants;
  return (
    <PopupModal
      open={open}
      onClose={onClose}
      tone="danger"
      title={scope ? "Reject by score" : `${verb} ${people(shown.count)}?`}
      description={
        shown.action === "reject"
          ? `They'll move to Rejected. ${REJECT_NOTICE}`
          : "They'll move to Removed, and their place opens again."
      }
      confirmLabel={
        scope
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
        <div className="mb-4 flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <span id="score-below" className="text-sm text-neutral-muted">
              Score below
            </span>
            <ComboBox
              id="score-below-field"
              label="Score below"
              value={pick}
              onChange={setPick}
              // Each score with how many it would reject (people without a score don't count).
              options={[
                ...CUTOFFS.map((c) => ({
                  value: String(c),
                  label: `${c} (${rejectBelow(scope, c).ids.length})`,
                })),
                { value: CUSTOM, label: "Custom" },
              ]}
            />
          </div>
          {pick === CUSTOM && (
            <label className="flex flex-col gap-1">
              <span className="text-sm text-neutral-muted">Custom score</span>
              <input
                type="number"
                min={1}
                max={100}
                step={1}
                ref={customField}
                onFocus={(e) => e.target.select()}
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
                placeholder="1 to 100"
                className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-background px-3 py-2 text-sm outline-none [appearance:textfield] placeholder:text-neutral-subtle focus:border-primary [&::-webkit-inner-spin-button]:appearance-none"
              />
            </label>
          )}
          <p role="status" className="h-5 text-sm tabular-nums text-[#121212]">
            {cutoff === null
              ? "Enter a whole number from 1 to 100."
              : ids.length === 0
                ? `No one scores below ${cutoff}.`
                : `${people(ids.length)} will be rejected.`}
          </p>
          {skipped > 0 && (
            <p className="-mt-2 text-sm text-neutral-muted">
              {skipped} new {skipped === 1 ? "applicant" : "applicants"} without a score{" "}
              {skipped === 1 ? "is" : "are"} skipped.
            </p>
          )}
          {newIn > 0 && (
            <HeadsUpNote plain>
              Includes {newIn} new {newIn === 1 ? "applicant" : "applicants"}. We recommend about
              15% new applicants in the event.
            </HeadsUpNote>
          )}
        </div>
      )}
      <label className="flex flex-col gap-1">
        <span className="text-sm text-neutral-muted">Reason</span>
        <textarea
          value={reason}
          onChange={(e) => setTyped(e.target.value)}
          placeholder="Add a reason"
          rows={4}
          className="block h-[100px] w-full resize-none rounded-lg border border-[#E2E8F0] bg-background px-3 py-2 text-sm outline-none placeholder:text-neutral-subtle focus:border-primary"
        />
      </label>
    </PopupModal>
  );
}
