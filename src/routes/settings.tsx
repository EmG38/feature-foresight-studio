import { Button } from "@/components/ui/button";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronRight, Check } from "lucide-react";
import { AutoScoredBadge } from "@/components/admin/AutoScoredBadge";
import { AdminShell } from "@/components/admin/AdminShell";
import { dsToast } from "@/components/ui/ds-toast";
import { DEFAULT_WEIGHTS, FACTORS, rebalanceEven, totalOf, type FactorId, type Weights } from "@/lib/weights/weights";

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
  const [justSaved, setJustSaved] = useState(false);
  const dirty = FACTORS.some((f) => w[f.id] !== saved[f.id]);
  const labelOf = (id: FactorId) => FACTORS.find((f) => f.id === id)!.label;

  const change = (id: FactorId, value: number) => {
    const r = rebalanceEven(w, id, value);
    setW(r.weights);
    setJustSaved(false);
    const name = labelOf(id);
    if (r.requested > 0 && r.applied === 0) {
      dsToast("error", `Can't raise ${name} above ${w[id]}%. All other factors are already at 0%.`, "weights");
    } else if (r.requested > 0 && r.applied < r.requested) {
      dsToast("error", `${name} stopped at ${r.weights[id]}%. The other factors have no weight left to give.`, "weights");
    } else if (r.applied !== 0) {
      const others = FACTORS.filter((f) => f.id !== id);
      const per = Math.abs(r.applied) / others.length;
      const verb = r.applied > 0 ? "dropped" : "rose";
      const how = Number.isInteger(per) ? `each ${verb} by ${per}%` : `${verb} by ${Math.abs(r.applied)}% in total, one point at a time`;
      dsToast("success", `${name} set to ${r.weights[id]}%. Other factors ${how}.`, "weights");
      const emptied = others.filter((f) => r.weights[f.id] === 0 && w[f.id] > 0);
      if (emptied.length) dsToast("error", `${emptied.map((f) => f.label).join(", ")} reached 0% and will be ignored in scoring.`, "weights-zero");
    }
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
        <p className="mt-1.5 text-sm text-neutral-muted">These weights decide how Crew Match scores every applicant request.</p>

        <div className={`settings-factors mt-6 rounded-card border border-border bg-card p-6${justSaved ? " settings-factors-saved" : ""}`}>
          <div className="mb-4 flex items-center justify-between text-sm">
            <span className="font-medium">Scoring factors</span>
            <span className="text-neutral-muted">Total <span className="font-semibold text-foreground">{totalOf(w)}%</span></span>
          </div>
          <div className="flex flex-col gap-5">
            {FACTORS.map((f) => (
              <div key={f.id} className="settings-factor">
                <div className="flex items-baseline justify-between">
                  <label htmlFor={`w-${f.id}`} className="text-sm font-medium">{f.label}</label>
                  <span key={w[f.id]} className="settings-weight-value w-12 text-right text-sm font-semibold tabular-nums">{w[f.id]}%</span>
                </div>
                <p className="text-xs text-neutral-subtle">{f.hint}</p>
                <input
                  id={`w-${f.id}`}
                  type="range"
                  min={0}
                  max={100}
                  value={w[f.id]}
                  onChange={(e) => change(f.id, Number(e.target.value))}
                  className="mt-2 w-full accent-primary"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between">
          <Button variant="brand-text" size="ds-md" type="button" onClick={() => {
            if (FACTORS.every((f) => w[f.id] === DEFAULT_WEIGHTS[f.id])) { dsToast("error", "Weights are already at their defaults.", "weights"); return; }
            setW(DEFAULT_WEIGHTS); setJustSaved(false); dsToast("success", "Weights reset to defaults (25% each). Save to apply.", "weights");
          }}>
            Reset to defaults
          </Button>
          <div className="flex items-center gap-3">
            <span role="status" aria-live="polite" className="inline-flex min-w-16 items-center justify-end text-sm text-success-hover">
              {justSaved && <span className="settings-save-result inline-flex items-center gap-1.5"><Check className="settings-save-check h-4 w-4" />Saved</span>}
            </span>
            <Button variant="brand" size="ds-md"
              type="button"
              disabled={!dirty}
              onClick={() => {
                if (totalOf(w) !== 100) { dsToast("error", `Weights must total 100%. They total ${totalOf(w)}% now.`, "weights"); return; }
                setSaved(w); setJustSaved(true); dsToast("success", "Weights saved successfully. New requests will use them.", "weights");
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
