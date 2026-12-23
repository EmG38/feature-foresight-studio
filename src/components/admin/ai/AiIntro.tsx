import { Fragment } from "react";
import { Check } from "lucide-react";
import { PopupModal } from "@/components/ui/popup-modal";
import { INTRO_STEPS, type IntroKind } from "@/lib/prototype/intro";

/**
 * The first time someone starts the AI: three steps on a line, each with a tiny moving preview
 * and one sentence. Start and Skip both go on into AI mode; closing it goes nowhere.
 */
export function AiIntro({
  kind,
  open,
  onClose,
  onStart,
}: {
  kind: IntroKind;
  open: boolean;
  onClose: () => void;
  onStart: () => void;
}) {
  const steps = INTRO_STEPS[kind];
  return (
    <PopupModal
      open={open}
      onClose={onClose}
      tone="ai"
      wide
      title={kind === "pending" ? "How Suggest with AI works" : "How Split into zones works"}
      divider={false}
      cancelLabel="Skip"
      confirmLabel="Start"
      onConfirm={onStart}
      onCancel={onStart}
      cancelText
    >
      <ol className="flex items-start" aria-label="Three steps">
        {steps.map((line, i) => (
          <Fragment key={line}>
            {i > 0 && <li aria-hidden="true" className="mt-[52px] h-px flex-1 bg-[#D9C7FF]" />}
            <li className="flex w-[180px] shrink-0 flex-col items-center gap-3 text-center">
              <Preview kind={kind} step={i} />
              <span className="flex h-6 w-6 items-center justify-center rounded-pill bg-[#9645FF] text-xs font-semibold text-white">
                {i + 1}
              </span>
              <p className="text-sm font-medium leading-5 text-[#121212]">{line}</p>
            </li>
          </Fragment>
        ))}
      </ol>
    </PopupModal>
  );
}

/** A tiny CSS-only picture of each step: rows getting picked, a short list, a tick. */
function Preview({ kind, step }: { kind: IntroKind; step: number }) {
  const box =
    "intro-preview relative h-[104px] w-[150px] overflow-hidden rounded-xl border border-[#E9DDFF] bg-[#FAF7FF] p-2.5";
  if (step === 0)
    return (
      <div className={box} aria-hidden="true">
        {[0, 1, 2, 3].map((r) => (
          <div key={r} className="mb-1.5 flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-pill bg-[#E4D7FF]" />
            <span className="h-2 flex-1 rounded-pill bg-[#ECE4FF]" />
            <span
              className="intro-pick h-2.5 w-5 rounded-pill bg-[#9645FF]"
              style={{ animationDelay: `${r * 0.35}s` }}
            />
          </div>
        ))}
        {kind === "joined" && (
          <div className="mt-1 flex gap-1">
            {["Z1", "Z2", "Z3"].map((z) => (
              <span
                key={z}
                className="flex-1 rounded-md bg-white py-0.5 text-center text-[9px] font-semibold text-[#9645FF]"
              >
                {z}
              </span>
            ))}
          </div>
        )}
      </div>
    );
  if (step === 1)
    return (
      <div className={box} aria-hidden="true">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="h-2 w-12 rounded-pill bg-[#CDB5FF]" />
          <span className="text-[9px] font-semibold text-[#9645FF]">
            {kind === "pending" ? "50" : "Z1"}
          </span>
        </div>
        <div className="intro-scroll flex flex-col gap-1.5">
          {[0, 1, 2, 3, 4, 5].map((r) => (
            <span key={r} className="h-2.5 rounded-md bg-white shadow-[0_0_0_1px_#EEE6FF]" />
          ))}
        </div>
      </div>
    );
  return (
    <div className={`${box} flex flex-col items-center justify-center gap-2`} aria-hidden="true">
      <span className="intro-tick flex h-9 w-9 items-center justify-center rounded-pill bg-[#9645FF] text-white">
        <Check className="h-5 w-5" />
      </span>
      <span className="h-2 w-16 rounded-pill bg-[#E4D7FF]" />
    </div>
  );
}
