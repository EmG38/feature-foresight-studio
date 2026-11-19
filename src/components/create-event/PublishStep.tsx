import { useState } from "react";
import { Copy, TriangleAlert, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CREW_SIZE_TIERS, type BasicInfo, type CrewSizeTierId } from "@/lib/create-event/types";

const BANK_DETAILS = [
  { label: "Bank Name", value: "Al Rajhi Bank" },
  { label: "Account Name", value: "Event Staffing Platform Co." },
  { label: "IBAN", value: "SA44 8000 0000 6080 1016 7519" },
  { label: "Account Number", value: "608010167519" },
  { label: "SWIFT / BIC Code", value: "RJHISARI" },
];

export function PublishStep({
  info, tierId, onBack, onPublish,
}: { info: BasicInfo; tierId: CrewSizeTierId | undefined; onBack: () => void; onPublish: () => void }) {
  const [method, setMethod] = useState<"offline" | "online">("offline");
  const [fileName, setFileName] = useState<string | undefined>();
  const tier = CREW_SIZE_TIERS.find((t) => t.id === tierId);
  const days = info.singleDayEvent ? 1 : Math.max(1, Number(info.numberOfDays) || 1);
  const total = (tier?.ratePerDay ?? 0) * days;

  return (
    <div>
      <h2 className="text-lg font-semibold">Publish &amp; Pay</h2>
      <p className="mt-1 text-sm text-neutral-muted">Review the summary and submit your payment to publish this event.</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          <section className="rounded-card border border-border bg-card p-5">
            <h3 className="text-sm font-semibold">Event Summary</h3>
            <dl className="mt-3 flex flex-col gap-2 text-sm">
              <div className="flex justify-between"><dt className="text-neutral-muted">Event</dt><dd className="font-medium">{info.eventName || "Untitled event"}</dd></div>
              <div className="flex justify-between"><dt className="text-neutral-muted">Dates</dt><dd className="font-medium">{days} operating day{days === 1 ? "" : "s"}</dd></div>
              <div className="flex justify-between"><dt className="text-neutral-muted">Crew Size</dt><dd className="font-medium">{tier ? `${tier.name} (${tier.range})` : "Not selected"}</dd></div>
              <div className="flex justify-between"><dt className="text-neutral-muted">Applied Rate</dt><dd className="font-medium">{tier?.rateLabel ?? "—"}</dd></div>
              <div className="mt-2 flex justify-between border-t border-border pt-2"><dt className="text-neutral-muted">Total Amount Due</dt><dd className="text-lg font-semibold text-primary">{total.toLocaleString()} SAR</dd></div>
            </dl>
          </section>

          <section className="rounded-card border border-border bg-card p-5">
            <h3 className="text-sm font-semibold">Bank Transfer Details</h3>
            <dl className="mt-3 flex flex-col gap-2 text-sm">
              {BANK_DETAILS.map((d) => (
                <div key={d.label} className="flex items-center justify-between gap-3">
                  <dt className="text-neutral-muted">{d.label}</dt>
                  <dd className="flex items-center gap-1.5 font-medium">
                    {d.value}
                    <button type="button" aria-label={`Copy ${d.label}`} onClick={() => navigator.clipboard?.writeText(d.value)} className="text-neutral-subtle hover:text-primary"><Copy className="h-3.5 w-3.5" /></button>
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        <section className="rounded-card border border-border bg-card p-5">
          <h3 className="text-sm font-semibold">Payment Method</h3>
          <div className="mt-3 flex flex-col gap-2">
            <label className="flex items-center gap-2 text-sm">
              <input type="radio" name="payment-method" checked={method === "offline"} onChange={() => setMethod("offline")} className="accent-primary" />
              Offline — Bank Transfer
            </label>
            <label className="flex items-center gap-2 text-sm text-neutral-subtle">
              <input type="radio" name="payment-method" disabled checked={method === "online"} readOnly className="accent-primary" />
              Online <span className="text-xs">(Coming soon)</span>
            </label>
          </div>

          {method === "offline" && (
            <div className="mt-4">
              <p className="text-xs font-medium text-neutral-muted">Upload Proof of Transfer</p>
              <label className="mt-1 flex h-28 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border text-neutral-subtle hover:border-primary hover:text-primary">
                <Upload className="h-5 w-5" />
                <span className="text-xs">Click to upload or drag and drop</span>
                <span className="text-[11px]">PNG, JPG or PDF (Max 10MB)</span>
                <input type="file" accept=".png,.jpg,.jpeg,.pdf" className="hidden" onChange={(e) => setFileName(e.target.files?.[0]?.name)} />
              </label>
              {fileName && (
                <div className="mt-2 rounded-lg border border-border bg-muted/50 px-3 py-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">{fileName}</span>
                    <span className="text-success">100%</span>
                  </div>
                  <div className="mt-1 h-1 overflow-hidden rounded-pill bg-neutral-border"><div className="h-full w-full rounded-pill bg-success" /></div>
                </div>
              )}
            </div>
          )}

          <div className="mt-4 flex items-start gap-2 rounded-lg border border-warning/30 bg-warning-subtle px-3 py-2.5 text-xs text-warning">
            <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <p>Payment requires approval — the event won't publish until the Super Admin confirms your payment. Event dates and crew size lock once submitted.</p>
          </div>
        </section>
      </div>

      <div className="mt-8 flex items-center justify-between border-t border-border pt-5">
        <Button variant="outline" onClick={onBack}>Back</Button>
        <div className="flex gap-2">
          <Button variant="outline">Save As Draft</Button>
          <Button onClick={onPublish} disabled={!tier} className={cn(method === "offline" && !fileName && "opacity-60")}>Submit for Approval</Button>
        </div>
      </div>
    </div>
  );
}
