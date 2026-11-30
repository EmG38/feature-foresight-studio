import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ChevronRight, Check, LockKeyhole, UnlockKeyhole, Undo2 } from "lucide-react";
import { AutoScoredBadge } from "@/components/admin/AutoScoredBadge";
import { AdminShell } from "@/components/admin/AdminShell";
import { dsToast } from "@/components/ui/ds-toast";
import { DEFAULT_WEIGHTS, FACTORS, allocate, type FactorId, type Weights } from "@/lib/weights/weights";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "AI Matching Weights · System Settings · Proline" },
      { name: "description", content: "Tune the weights behind Crew Match's automatic applicant scoring." },
      { property: "og:title", content: "AI Matching Weights · Proline" },
      { property: "og:description", content: "Tune the weights behind Crew Match's automatic applicant scoring." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SettingsPage,
});

type Allocation = { weights: Weights; locked: FactorId[] };

/** Controlled input with its own draft text, so clearing it to retype doesn't
 * reallocate the other factors as if this one were set to 0 mid-edit. */
function FactorWeightInput({
  factorId, label, value, disabled, min, max, onChange,
}: {
  factorId: string; label: string; value: number; disabled: boolean; min: number; max: number;
  onChange: (value: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);
  return (
    <input id={`w-${factorId}`} aria-label={`${label} weight`}
      type="number" min={min} max={max} step={1} inputMode="numeric"
      value={draft} disabled={disabled}
      onChange={(event) => {
        setDraft(event.target.value);
        if (event.target.value.trim() === "") return;
        const parsed = Number(event.target.value);
        if (Number.isFinite(parsed)) onChange(parsed);
      }}
      onBlur={() => { if (draft.trim() === "") onChange(0); }}
      className="w-12 bg-transparent text-right text-sm font-semibold tabular-nums outline-hidden disabled:cursor-not-allowed" />
  );
}

export function SettingsPage() {
  const [allocation, setAllocation] = useState<Allocation>({ weights: DEFAULT_WEIGHTS, locked: [] });
  const [undo, setUndo] = useState<Allocation | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const { weights, locked } = allocation;

  /** Reads the latest committed state via the updater, so two near-simultaneous
   * changes (e.g. two quick lock clicks) can't silently overwrite each other. */
  const change = (next: Weights, previous?: Weights) => {
    setAllocation((prev) => {
      if (FACTORS.every((factor) => next[factor.id] === prev.weights[factor.id])) return prev;
      setUndo({ weights: previous ?? prev.weights, locked: prev.locked });
      return { weights: next, locked: prev.locked };
    });
    setJustSaved(false);
  };

  return (
    <AdminShell active="Settings">
      <header className="border-b border-border px-4 py-4 sm:px-8">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-neutral-muted">
          <span>System Settings</span>
          <ChevronRight className="h-3.5 w-3.5 text-neutral-subtle" />
          <span className="font-medium text-foreground">AI Matching Weights</span>
        </nav>
      </header>
      <section className="w-full px-4 py-6 sm:px-8">
        <div className="enter-rise flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold">AI Matching Weights</h1>
          <AutoScoredBadge />
        </div>

        <div className={`settings-factors mt-6 rounded-card border border-border bg-card p-4 sm:p-6${justSaved ? " settings-factors-saved" : ""}`}>
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="font-medium">Scoring factors</span>
            <span role="status" aria-live="polite" data-testid="weights-total" className="inline-flex items-center gap-1.5 text-success-hover">
              <Check className="h-4 w-4" />Total <span className="font-semibold">100%</span>
            </span>
          </div>

          <div className="flex flex-col divide-y divide-border">
            {FACTORS.map((factor) => {
              const pinned = locked.includes(factor.id);
              const fixed = pinned || FACTORS.every((f) => f.id === factor.id || locked.includes(f.id));
              const max = 100 - FACTORS.reduce((sum, f) => sum + (locked.includes(f.id) ? weights[f.id] : 0), 0);
              const zero = weights[factor.id] === 0;
              const applyDelta = (delta: number) => change(allocate(weights, factor.id, weights[factor.id] + delta, locked));
              return (
                <div key={factor.id} data-factor={factor.id} data-zero={zero} className="settings-factor py-4 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-3">
                    <label htmlFor={`w-${factor.id}`} className={`min-w-0 truncate text-sm font-medium ${zero ? "text-neutral-muted" : "text-foreground"}`}>
                      {factor.label}
                    </label>
                    <div className="flex shrink-0 items-center gap-2">
                      <Button variant={pinned ? "brand-text" : "neutral-ghost"} size="icon-sm" type="button"
                        aria-label={`${pinned ? "Unlock" : "Lock"} ${factor.label}`} aria-pressed={pinned}
                        title={`${pinned ? "Unlock" : "Lock"} ${factor.label}`}
                        onClick={() => {
                          setAllocation((prev) => {
                            setUndo({ weights: prev.weights, locked: prev.locked });
                            return {
                              weights: prev.weights,
                              locked: prev.locked.includes(factor.id)
                                ? prev.locked.filter((id) => id !== factor.id)
                                : [...prev.locked, factor.id],
                            };
                          });
                          setJustSaved(false);
                        }}>
                        {pinned ? <LockKeyhole /> : <UnlockKeyhole />}
                      </Button>
                      <div className={`flex items-center rounded-lg border border-border px-2 py-1.5 focus-within:ring-1 focus-within:ring-ring ${zero || fixed ? "bg-muted text-neutral-muted" : "bg-background"}`}>
                        <FactorWeightInput factorId={factor.id} label={factor.label} value={weights[factor.id]}
                          disabled={fixed} min={0} max={pinned ? weights[factor.id] : max}
                          onChange={(value) => change(allocate(weights, factor.id, value, locked))} />
                        <span className="ml-1 text-sm text-neutral-muted">%</span>
                      </div>
                    </div>
                  </div>
                  {/* Always a true 0-100 scale, even when locked or capped by other
                   * locks — a reported "30%" must always render as 30% full,
                   * never as 100% full because this row's own cap happens to
                   * equal its value. The real ceiling is still enforced by
                   * allocate()'s clamp below, same as the number input. */}
                  <Slider className="mt-3" value={[weights[factor.id]]} min={0} max={100}
                    step={1} disabled={fixed} thumbLabel={`${factor.label} allocation`}
                    onValueChange={([value]) => change(allocate(weights, factor.id, value, locked))}
                    onThumbKeyDown={(event) => {
                      if (!event.shiftKey) return;
                      const delta = event.key === "ArrowRight" || event.key === "ArrowUp" ? 10
                        : event.key === "ArrowLeft" || event.key === "ArrowDown" ? -10 : null;
                      if (delta === null) return;
                      event.preventDefault();
                      applyDelta(delta);
                    }} />
                  <p className="mt-2 text-xs text-neutral-subtle">{factor.hint}</p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Button variant="brand-text" size="ds-md" type="button" onClick={() => {
              setAllocation((prev) => {
                if (prev.locked.length === 0 && FACTORS.every((f) => prev.weights[f.id] === DEFAULT_WEIGHTS[f.id])) return prev;
                setUndo({ weights: prev.weights, locked: prev.locked });
                return { weights: DEFAULT_WEIGHTS, locked: [] };
              });
              setJustSaved(false);
            }}>Reset to defaults</Button>
            <Button variant="neutral-ghost" size="icon-sm" type="button" disabled={!undo} aria-label="Undo last change" title="Undo last change"
              onClick={() => {
                if (!undo) return;
                setAllocation(undo);
                setUndo(null);
                setJustSaved(false);
              }}><Undo2 /></Button>
          </div>
          <div className="flex items-center gap-3">
            <span aria-live="polite" className="inline-flex min-w-16 items-center justify-end text-sm text-success-hover">
              {justSaved && <span className="settings-save-result inline-flex items-center gap-1.5"><Check className="settings-save-check h-4 w-4" />Saved</span>}
            </span>
            <Button variant="brand" size="ds-md" type="button" onClick={() => {
              setJustSaved(true);
              dsToast("success", "Weights saved successfully.", "weights");
            }}>Save Weights</Button>
          </div>
        </div>
        <p className="mt-3 text-xs text-neutral-muted">Changes apply to new requests only. Already-scored candidates in Crew Match keep their original score.</p>
      </section>
    </AdminShell>
  );
}
