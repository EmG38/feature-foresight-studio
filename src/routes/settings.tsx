import { Button } from "@/components/ui/button";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronRight, Check, Wand2, Undo2 } from "lucide-react";
import { AutoScoredBadge } from "@/components/admin/AutoScoredBadge";
import { AdminShell } from "@/components/admin/AdminShell";
import { dsToast } from "@/components/ui/ds-toast";
import { DEFAULT_WEIGHTS, FACTORS, autoCorrect, setManual, totalOf, type FactorId, type Weights } from "@/lib/weights/weights";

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

function SettingsPage() {
  const [saved, setSaved] = useState<Weights>(DEFAULT_WEIGHTS);
  const [w, setW] = useState<Weights>(DEFAULT_WEIGHTS);
  const [lastEdited, setLastEdited] = useState<FactorId | undefined>();
  const [audit, setAudit] = useState<Weights | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const total = totalOf(w);
  const gap = 100 - total;
  const dirty = FACTORS.some((f) => w[f.id] !== saved[f.id]);

  const change = (id: FactorId, value: number) => {
    setW(setManual(w, id, value));
    setLastEdited(id);
    setAudit(null);
    setJustSaved(false);
  };

  const fix = () => {
    const next = autoCorrect(w, lastEdited);
    const moved = FACTORS.filter((f) => next[f.id] !== w[f.id]);
    setAudit(w);
    setW(next);
    dsToast("success", `Total corrected to 100%. ${moved.map((f) => `${f.label} ${w[f.id]}% → ${next[f.id]}%`).join(", ")}. Review the changes, then save or undo.`, "weights");
  };

  return (
    <AdminShell active="Settings">
      <header className="border-b border-border px-8 py-4">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-neutral-muted">
          <span>System Settings</span>
          <ChevronRight className="h-3.5 w-3.5 text-neutral-subtle" />
          <span className="font-medium text-foreground">AI Matching Weights</span>
        </nav>
      </header>
      <section className="w-full px-8 py-6">
        <div className="enter-rise flex items-center gap-3">
          <h1 className="text-2xl font-semibold">AI Matching Weights</h1>
          <AutoScoredBadge />
        </div>
        <p className="mt-1.5 text-sm text-neutral-muted">Type or drag each weight. If the total isn't 100%, use Auto-correct and review what changed before saving.</p>

        <div className={`settings-factors mt-6 rounded-card border border-border bg-card p-6${justSaved ? " settings-factors-saved" : ""}`}>
          <div className="mb-4 flex items-center justify-between gap-3 text-sm">
            <span className="font-medium">Scoring factors</span>
            <div className="flex items-center gap-3">
              <span role="status" aria-live="polite" data-testid="weights-total" className={gap === 0 ? "text-success-hover" : "text-error-600"}>
                Total <span className="font-semibold">{total}%</span>
                {gap > 0 && <> · add {gap}% more</>}
                {gap < 0 && <> · remove {-gap}%</>}
              </span>
              {gap !== 0 && (
                <Button variant="brand-outline" size="ds-sm" type="button" onClick={fix}>
                  <Wand2 className="h-4 w-4" />Auto-correct to 100%
                </Button>
              )}
            </div>
          </div>

          {audit && (
            <div className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-border bg-neutral-50 px-4 py-2.5 text-sm">
              <span className="text-neutral-muted">Auto-corrected. Changed values are marked below with their previous value.</span>
              <Button variant="brand-text" size="ds-sm" type="button" onClick={() => { setW(audit); setAudit(null); dsToast("success", "Auto-correct undone. Your typed values are back.", "weights"); }}>
                <Undo2 className="h-4 w-4" />Undo
              </Button>
            </div>
          )}

          <div className="flex flex-col gap-5">
            {FACTORS.map((f) => {
              const was = audit && audit[f.id] !== w[f.id] ? audit[f.id] : null;
              return (
                <div key={f.id} className="settings-factor">
                  <div className="flex items-center justify-between gap-3">
                    <label htmlFor={`w-${f.id}`} className="text-sm font-medium">{f.label}</label>
                    <div className="flex items-center gap-2">
                      {was !== null && <span className="text-xs text-neutral-subtle">was <span className="line-through">{was}%</span></span>}
                      <div className={`flex items-center rounded-lg border px-2 py-1 ${was !== null ? "border-primary bg-brand-50" : "border-border"}`}>
                        <input
                          aria-label={`${f.label} weight`}
                          type="number" min={0} max={100} inputMode="numeric"
                          value={w[f.id]}
                          onChange={(e) => change(f.id, Number(e.target.value))}
                          className="w-12 bg-transparent text-right text-sm font-semibold tabular-nums outline-hidden"
                        />
                        <span className="text-sm text-neutral-muted">%</span>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-neutral-subtle">{f.hint}</p>
                  <input
                    id={`w-${f.id}`}
                    type="range" min={0} max={100}
                    value={w[f.id]}
                    onChange={(e) => change(f.id, Number(e.target.value))}
                    className="mt-2 w-full accent-primary"
                  />
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between">
          <Button variant="brand-text" size="ds-md" type="button" onClick={() => {
            if (FACTORS.every((f) => w[f.id] === DEFAULT_WEIGHTS[f.id])) { dsToast("error", "Weights are already at their defaults.", "weights"); return; }
            setW(DEFAULT_WEIGHTS); setAudit(null); setJustSaved(false); dsToast("success", "Weights reset to defaults (25% each). Save to apply.", "weights");
          }}>
            Reset to defaults
          </Button>
          <div className="flex items-center gap-3">
            <span aria-live="polite" className="inline-flex min-w-16 items-center justify-end text-sm text-success-hover">
              {justSaved && <span className="settings-save-result inline-flex items-center gap-1.5"><Check className="settings-save-check h-4 w-4" />Saved</span>}
            </span>
            <Button variant="brand" size="ds-md"
              type="button"
              disabled={!dirty}
              onClick={() => {
                if (total !== 100) { dsToast("error", `Weights must total 100%. They total ${total}% now. Adjust them or use Auto-correct.`, "weights"); return; }
                setSaved(w); setAudit(null); setJustSaved(true); dsToast("success", "Weights saved successfully. New requests will use them.", "weights");
              }}
            >
              Save Weights
            </Button>
          </div>
        </div>
        <p className="mt-3 text-xs text-neutral-muted">Changes apply to new requests only. Already-scored candidates in Crew Match keep their original score.</p>
      </section>
    </AdminShell>
  );
}
