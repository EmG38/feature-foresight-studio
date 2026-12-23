import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PopupModal } from "@/components/ui/popup-modal";
import { cn } from "@/lib/utils";
import { INTRO_STEPS, introHidden, setIntroHidden, type IntroKind } from "@/lib/prototype/intro";

/**
 * The first time someone starts the AI: a walkthrough, one step per screen, each with a moving
 * preview, a short title and one line. Next goes on, Start (on the last step) and Skip both go into
 * AI mode; closing it goes nowhere. The arrow keys move between steps.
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
  const [hide, setHide] = useState(() => introHidden(kind));
  const [at, setAt] = useState({ i: 0, dir: 1 });
  const last = at.i === steps.length - 1;
  const go = (dir: number) =>
    setAt((x) => {
      const i = Math.min(Math.max(x.i + dir, 0), steps.length - 1);
      return i === x.i ? x : { i, dir };
    });
  const next = () => (last ? onStart() : go(1));

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        if (!last) go(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        go(-1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // go only reads the step count, which never changes while open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, last]);

  const step = steps[at.i]!;
  return (
    <PopupModal
      open={open}
      onClose={onClose}
      tone="ai"
      medium
      title={kind === "pending" ? "How Suggest with AI works" : "How Split into zones works"}
      divider={false}
      footer={
        <div className="flex items-center gap-3">
          <div className="mr-auto flex items-center gap-5">
            <Button variant="brand-text" type="button" onClick={onStart} className="px-0">
              Skip
            </Button>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-neutral-muted">
              <input
                type="checkbox"
                checked={hide}
                onChange={(e) => {
                  setHide(e.target.checked);
                  setIntroHidden(kind, e.target.checked);
                }}
                className="h-4 w-4 accent-primary"
              />
              Don&apos;t show again
            </label>
          </div>
          <Button
            variant="brand-outline"
            type="button"
            disabled={at.i === 0}
            onClick={() => go(-1)}
          >
            Back
          </Button>
          <Button variant="brand" type="button" onClick={next} className="min-w-24">
            {last ? "Start" : "Next"}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col items-center text-center">
        <div
          key={at.i}
          className={cn(
            "flex w-full flex-col items-center",
            at.dir > 0 ? "intro-in-next" : "intro-in-back",
          )}
          aria-live="polite"
        >
          <Preview kind={kind} step={at.i} />
          <p className="mt-5 text-base font-semibold leading-6 text-[#121212]">{step.title}</p>
          <p className="mt-1 text-sm leading-5 text-neutral-muted">{step.line}</p>
        </div>
        <div className="mt-5 flex items-center gap-2" aria-label={`Step ${at.i + 1} of 3`}>
          {steps.map((s, i) => (
            <button
              key={s.title}
              type="button"
              aria-label={`Step ${i + 1}: ${s.title}`}
              aria-current={i === at.i ? "step" : undefined}
              onClick={() => setAt((x) => ({ i, dir: i >= x.i ? 1 : -1 }))}
              className={cn(
                "h-2 rounded-pill transition-[width,background-color] duration-200 ease-out",
                i === at.i ? "w-6 bg-[#9645FF]" : "w-2 bg-[#E4D7FF] hover:bg-[#CDB5FF]",
              )}
            />
          ))}
        </div>
      </div>
    </PopupModal>
  );
}

/** A CSS-only picture of each step: rows getting picked, a batch that scrolls, a tick. */
function Preview({ kind, step }: { kind: IntroKind; step: number }) {
  const box =
    "intro-preview relative h-[200px] w-full max-w-[440px] overflow-hidden rounded-2xl border border-[#E9DDFF] bg-[#FAF7FF] p-5";
  if (step === 0)
    return (
      <div className={box} aria-hidden="true">
        {[0, 1, 2, 3].map((r) => (
          <div key={r} className="mb-3 flex items-center gap-3">
            <span className="h-6 w-6 rounded-pill bg-[#E4D7FF]" />
            <span className="h-3 flex-1 rounded-pill bg-[#ECE4FF]" />
            {kind === "pending" ? (
              <span
                className="intro-pick h-5 w-16 rounded-pill bg-[#9645FF]"
                style={{ animationDelay: `${r * 0.35}s` }}
              />
            ) : (
              <span
                className="intro-pick flex h-6 w-12 items-center justify-center rounded-md bg-white text-[11px] font-semibold text-[#9645FF] shadow-[0_0_0_1px_#E4D7FF]"
                style={{ animationDelay: `${r * 0.35}s` }}
              >
                Z{(r % 3) + 1}
              </span>
            )}
          </div>
        ))}
      </div>
    );
  if (step === 1)
    return (
      <div className={box} aria-hidden="true">
        <div className="mb-3 flex items-center justify-between">
          <span className="h-3 w-28 rounded-pill bg-[#CDB5FF]" />
          <span className="rounded-pill bg-[#F0E7FF] px-2.5 py-0.5 text-xs font-semibold text-[#9645FF]">
            {kind === "pending" ? "50 at a time" : "Zone 1"}
          </span>
        </div>
        <div className="h-[124px] overflow-hidden">
          <div className="intro-scroll flex flex-col gap-2.5">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((r) => (
              <span
                key={r}
                className="flex h-7 items-center gap-2 rounded-lg bg-white px-2.5 shadow-[0_0_0_1px_#EEE6FF]"
              >
                <span className="h-3.5 w-3.5 rounded-sm border border-[#CDB5FF]" />
                <span className="h-2.5 w-32 rounded-pill bg-[#ECE4FF]" />
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  return (
    <div className={`${box} flex flex-col items-center justify-center gap-4`} aria-hidden="true">
      <span className="intro-tick flex h-16 w-16 items-center justify-center rounded-pill bg-[#9645FF] text-white">
        <Check className="h-8 w-8" />
      </span>
      <span className="flex gap-2">
        <span className="h-8 w-24 rounded-lg bg-white shadow-[0_0_0_1px_#E4D7FF]" />
        <span className="h-8 w-24 rounded-lg bg-[#9645FF]/90" />
      </span>
    </div>
  );
}
