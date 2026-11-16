import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronRight, Radar, Check } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { AHMED_FACTORS, DEFAULT_WEIGHTS, FACTORS, rebalance, scoreWith, totalOf, type Weights } from "@/lib/weights/weights";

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
  const base = scoreWith(DEFAULT_WEIGHTS, AHMED_FACTORS);
  const score = scoreWith(w, AHMED_FACTORS);
  const delta = score - base;
  const dirty = FACTORS.some((f) => w[f.id] !== saved[f.id]);

  return (
    <AdminShell active="System Settings">
      <header className="border-b border-border px-8 py-4">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-neutral-muted">
          <span>System Settings</span>
          <ChevronRight className="h-3.5 w-3.5 text-neutral-subtle" />
          <span className="font-medium text-foreground">AI Matching Weights</span>
        </nav>
      </header>
      <section className="max-w-3xl px-8 py-6">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold">AI Matching Weights</h1>
          <span className="inline-flex items-center gap-1.5 rounded-pill border border-primary-soft bg-primary-subtle px-2.5 py-1 text-xs font-medium text-primary-hover">
            <Radar className="h-3.5 w-3.5" aria-hidden />
            Auto-scored
          </span>
        </div>
        <p className="mt-1.5 text-sm text-neutral-muted">These weights decide how Crew Match scores every applicant request.</p>

        <div className="mt-6 rounded-card border border-border bg-card p-6">
          <div className="mb-4 flex items-center justify-between text-sm">
            <span className="font-medium">Scoring factors</span>
            <span className="text-neutral-muted">Total <span className="font-semibold text-foreground">{totalOf(w)}%</span></span>
          </div>
          <div className="flex flex-col gap-5">
            {FACTORS.map((f) => (
              <div key={f.id}>
                <div className="flex items-baseline justify-between">
                  <label htmlFor={`w-${f.id}`} className="text-sm font-medium">{f.label}</label>
                  <span className="w-12 text-right text-sm font-semibold tabular-nums">{w[f.id]}%</span>
                </div>
                <p className="text-xs text-neutral-subtle">{f.hint}</p>
                <input
                  id={`w-${f.id}`}
                  type="range"
                  min={0}
                  max={100}
                  value={w[f.id]}
                  onChange={(e) => { setW(rebalance(w, f.id, Number(e.target.value))); setJustSaved(false); }}
                  className="mt-2 w-full accent-primary"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 flex items-center gap-4 rounded-card border border-border bg-card p-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-subtle text-sm font-semibold text-primary">AA</div>
          <div className="flex-1">
            <div className="text-sm font-medium">Preview · Ahmed Al-Saud</div>
            <div className="text-xs text-neutral-muted">Zone 3 · VIP Gate — currently scored {base} in the Queue</div>
          </div>
          <div className="text-right">
            <span className="inline-flex items-center gap-1 rounded-pill bg-success-subtle px-2.5 py-1 text-sm font-semibold text-success-hover">
              <Radar className="h-3.5 w-3.5" aria-hidden />
              {score}
            </span>
            <div className="mt-1 text-xs text-neutral-muted" data-testid="delta">
              {delta === 0 ? "No change" : `${delta > 0 ? "+" : ""}${delta} vs current`}
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between">
          <button type="button" onClick={() => { setW(DEFAULT_WEIGHTS); setJustSaved(false); }} className="text-sm font-medium text-primary hover:text-primary-hover hover:underline">
            Reset to defaults
          </button>
          <div className="flex items-center gap-3">
            {justSaved && <span className="inline-flex items-center gap-1 text-sm text-success-hover"><Check className="h-4 w-4" />Saved</span>}
            <button
              type="button"
              disabled={!dirty}
              onClick={() => { setSaved(w); setJustSaved(true); }}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-50"
            >
              Save Weights
            </button>
          </div>
        </div>
        <p className="mt-3 text-xs text-neutral-muted">Changes apply to new requests only — already-scored candidates in Crew Match keep their original score.</p>
      </section>
    </AdminShell>
  );
}
