import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronRight, Check, History, Lock, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { AutoScoredBadge } from "@/components/admin/AutoScoredBadge";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  DEFAULT_WEIGHTS,
  ENGINE_SETTINGS,
  FACTORS,
  INITIAL_VERSION,
  NEVER_USED_IN_SCORING,
  REASON_MAX_LENGTH,
  clampWeight,
  totalOf,
  type WeightVersion,
  type Weights,
} from "@/lib/weights/weights";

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

const fmtDate = (d: Date) => format(d, "MMM d, yyyy, h:mm a");

/** Shared "why?" field for both Edit Weights and Restore (R.S#3.2 / R.S#3.3: mandatory, free text, max 250 chars). */
function ReasonField({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div>
      <label htmlFor="reason" className="text-sm font-medium">Reason for change</label>
      <Textarea
        id="reason"
        value={value}
        maxLength={REASON_MAX_LENGTH}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5"
        rows={3}
      />
      <p className="mt-1 text-right text-xs text-neutral-subtle">{value.length}/{REASON_MAX_LENGTH}</p>
    </div>
  );
}

function SettingsPage() {
  // Matching Settings Management (R.S#3.1–3.3) — single in-memory version history, same convention as Crew Match's own store: resets on reload.
  const [versions, setVersions] = useState<WeightVersion[]>([INITIAL_VERSION]);
  const current = versions[versions.length - 1]!;

  const [mode, setMode] = useState<"view" | "edit">("view");
  const [draft, setDraft] = useState<Weights>(current.weights);
  const [editReason, setEditReason] = useState("");

  const [historyOpen, setHistoryOpen] = useState(false);
  const [restoringVersion, setRestoringVersion] = useState<number | null>(null);
  const [restoreReason, setRestoreReason] = useState("");

  const total = totalOf(draft);
  const totalValid = total === 100;
  const canSave = totalValid && editReason.trim().length > 0;

  const startEdit = () => {
    setDraft(current.weights);
    setEditReason("");
    setMode("edit");
  };

  const saveWeights = () => {
    if (!canSave) return;
    const next: WeightVersion = {
      version: current.version + 1,
      weights: draft,
      updatedBy: "Super Admin",
      updatedAt: new Date(),
      reason: editReason.trim(),
    };
    setVersions((v) => [...v, next]);
    setMode("view");
    toast.success(`Weights saved as version ${next.version}`);
  };

  const confirmRestore = (target: WeightVersion) => {
    if (!restoreReason.trim()) return;
    const next: WeightVersion = {
      version: current.version + 1,
      weights: target.weights,
      updatedBy: "Super Admin",
      updatedAt: new Date(),
      reason: restoreReason.trim(),
    };
    setVersions((v) => [...v, next]);
    setRestoringVersion(null);
    setRestoreReason("");
    toast.success(`Version ${target.version} restored as version ${next.version}`);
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
      <section className="max-w-3xl px-8 py-6">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold">AI Matching Weights</h1>
          <AutoScoredBadge />
        </div>
        <p className="mt-1.5 text-sm text-neutral-muted">These weights decide how Crew Match scores every applicant request. Only the Super Admin can change them — the settings apply to every company.</p>
        <p className="mt-1 text-xs text-neutral-subtle">
          Version {current.version} · Updated by {current.updatedBy} · {fmtDate(current.updatedAt)}
        </p>

        <div className="mt-6 rounded-card border border-border bg-card p-6">
          <div className="mb-4 flex items-center justify-between text-sm">
            <span className="font-medium">Scoring factors</span>
            <span className={totalValid ? "text-neutral-muted" : "font-medium text-destructive"}>
              Total <span className="font-semibold">{mode === "edit" ? total : totalOf(current.weights)}%</span>
              {mode === "edit" && !totalValid && " — Weights must total 100"}
            </span>
          </div>
          <div className="flex flex-col gap-5">
            {FACTORS.map((f) => (
              <div key={f.id}>
                <div className="flex items-baseline justify-between gap-3">
                  <label htmlFor={`w-${f.id}`} className="text-sm font-medium">{f.label}</label>
                  {mode === "edit" ? (
                    <input
                      id={`w-${f.id}`}
                      type="number"
                      min={0}
                      max={100}
                      step={1}
                      value={draft[f.id]}
                      onChange={(e) => setDraft({ ...draft, [f.id]: clampWeight(Number(e.target.value)) })}
                      className="h-8 w-20 rounded-md border border-border bg-background px-2 text-right text-sm tabular-nums outline-none focus:border-primary"
                    />
                  ) : (
                    <span className="w-12 text-right text-sm font-semibold tabular-nums">{current.weights[f.id]}%</span>
                  )}
                </div>
                <p className="text-xs text-neutral-subtle">{f.hint}</p>
              </div>
            ))}
          </div>
        </div>

        {mode === "edit" && (
          <div className="mt-4 rounded-card border border-border bg-card p-6">
            <ReasonField value={editReason} onChange={setEditReason} placeholder="Why are these weights changing?" />
          </div>
        )}

        <div className="mt-6 flex items-center justify-between">
          {mode === "view" ? (
            <Button variant="neutral" size="ds-md" type="button" onClick={() => setHistoryOpen(true)}>
              <History className="h-4 w-4" />
              Version history
            </Button>
          ) : (
            <Button variant="brand-text" size="ds-md" type="button" onClick={() => { setDraft(DEFAULT_WEIGHTS); }}>
              Reset to defaults
            </Button>
          )}
          <div className="flex items-center gap-3">
            {mode === "view" ? (
              <Button variant="brand" size="ds-md" type="button" onClick={startEdit}>
                Edit weights
              </Button>
            ) : (
              <>
                <Button variant="neutral-ghost" size="ds-md" type="button" onClick={() => setMode("view")}>
                  Cancel
                </Button>
                <Button variant="brand" size="ds-md" type="button" disabled={!canSave} onClick={saveWeights}>
                  <Check className="h-4 w-4" />
                  Save Weights
                </Button>
              </>
            )}
          </div>
        </div>
        <p className="mt-3 text-xs text-neutral-muted">Changes apply to new requests only — already-scored candidates in Crew Match keep their original score.</p>

        <div className="mt-8 rounded-card border border-border bg-card p-6">
          <p className="text-sm font-medium">Fixed engine settings</p>
          <p className="text-xs text-neutral-subtle">Read-only — part of how the engine runs, not tunable here.</p>
          <ul className="mt-3 flex flex-col gap-1.5 text-sm text-neutral-muted">
            {ENGINE_SETTINGS.map((s) => <li key={s}>• {s}</li>)}
          </ul>
        </div>

        <div className="mt-4 rounded-card border border-border bg-muted/50 p-6">
          <p className="flex items-center gap-1.5 text-sm font-medium">
            <Lock className="h-3.5 w-3.5 text-neutral-subtle" />
            Never used in scoring
          </p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {NEVER_USED_IN_SCORING.map((field) => (
              <li key={field} className="rounded-pill border border-border bg-background px-2.5 py-1 text-xs text-neutral-muted">{field}</li>
            ))}
          </ul>
        </div>
      </section>

      <Dialog open={historyOpen} onOpenChange={(open) => { setHistoryOpen(open); if (!open) { setRestoringVersion(null); setRestoreReason(""); } }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Version history</DialogTitle>
            <DialogDescription>Every weight change, newest first. Restoring an old version creates a new one — nothing is deleted.</DialogDescription>
          </DialogHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Version</TableHead>
                <TableHead>Weights</TableHead>
                <TableHead>Updated by</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...versions].reverse().map((v) => (
                <TableRow key={v.version}>
                  <TableCell className="font-medium">v{v.version}{v.version === current.version && <span className="ml-1.5 text-xs text-neutral-muted">(current)</span>}</TableCell>
                  <TableCell className="text-xs text-neutral-muted">{FACTORS.map((f) => `${f.label} ${v.weights[f.id]}%`).join(" · ")}</TableCell>
                  <TableCell>{v.updatedBy}</TableCell>
                  <TableCell className="whitespace-nowrap text-xs">{fmtDate(v.updatedAt)}</TableCell>
                  <TableCell className="max-w-48 text-xs text-neutral-muted">{v.reason}</TableCell>
                  <TableCell>
                    {v.version !== current.version && (
                      <Button variant="neutral" size="ds-sm" type="button" onClick={() => { setRestoringVersion(v.version); setRestoreReason(""); }}>
                        <RotateCcw className="h-3.5 w-3.5" />
                        Restore
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {restoringVersion != null && (
            <div className="rounded-lg border border-border bg-muted/50 p-4">
              <p className="text-sm font-medium">Restore version {restoringVersion}?</p>
              <p className="mt-1 text-xs text-neutral-muted">This creates version {current.version + 1} with that version's weights.</p>
              <div className="mt-3">
                <ReasonField value={restoreReason} onChange={setRestoreReason} placeholder="Why are you restoring this version?" />
              </div>
              <div className="mt-3 flex justify-end gap-2">
                <Button variant="neutral-ghost" size="ds-sm" type="button" onClick={() => { setRestoringVersion(null); setRestoreReason(""); }}>
                  Cancel
                </Button>
                <Button
                  variant="brand" size="ds-sm" type="button"
                  disabled={!restoreReason.trim()}
                  onClick={() => { const v = versions.find((x) => x.version === restoringVersion); if (v) confirmRestore(v); }}
                >
                  Confirm restore
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}
