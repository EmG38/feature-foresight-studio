import { Button } from "@/components/ui/button";
import { useState } from "react";
import { Copy, FileText, Trash2, TriangleAlert, Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import { CREW_SIZE_TIERS, type BasicInfo, type CrewSizeTierId } from "@/lib/create-event/types";
import { Card, StepFooter, StepHeading } from "./ui";

const BANK_DETAILS = [
  { label: "Bank Name", value: "Al Rajhi Bank", copy: false },
  { label: "Account Name", value: "Event Staffing Platform Co.", copy: false },
  { label: "IBAN", value: "SA44 8000 0000 6080 1016 7519", copy: true },
  { label: "Account Number", value: "608010167519", copy: true },
  { label: "SWIFT / BIC Code", value: "RJHISARI", copy: false },
];

const fmtDate = (v: string) => {
  if (!v) return undefined;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? undefined : `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`;
};

export function PublishStep({
  info, tierId, onBack, onPublish,
}: { info: BasicInfo; tierId: CrewSizeTierId | undefined; onBack: () => void; onPublish: () => void }) {
  const [method, setMethod] = useState<"offline" | "online">("offline");
  const [fileName, setFileName] = useState<string | undefined>("Transfer Evidence_Aug24.pdf");
  const tier = CREW_SIZE_TIERS.find((t) => t.id === tierId);
  const days = info.singleDayEvent ? 1 : Math.max(1, Number(info.numberOfDays) || 1);
  const total = (tier?.ratePerDay ?? 0) * days;
  const start = fmtDate(info.actualStart);
  const end = fmtDate(info.actualEnd);
  const dates = `${start && end ? `${start} – ${end} · ` : ""}${days} operating day${days === 1 ? "" : "s"}`;

  const summary = [
    ["Event", info.eventName || "Untitled event"],
    ["Dates", dates],
    ["Crew Size", tier ? `${tier.name} (${tier.range.toLowerCase()})` : "Not selected"],
    ["Applied Rate", tier ? `${tier.rateLabel} · Basic plan` : "—"],
  ] as const;

  return (
    <div>
      <StepHeading title="Publish & Pay" subtitle="Review the summary and submit your payment to publish this event." />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-6">
          <Card title="Event Summary">
            <dl className="flex flex-col gap-3 text-xs">
              {summary.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4"><dt>{k}</dt><dd className="text-right">{v}</dd></div>
              ))}
              <div className="mt-1 flex items-center justify-between border-t border-border pt-3">
                <dt>Total Amount Due</dt>
                <dd className="text-lg font-semibold text-warning">{total.toLocaleString()} SAR</dd>
              </div>
            </dl>
          </Card>

          <Card title="Bank Transfer Details">
            <dl className="flex flex-col gap-3 text-xs">
              {BANK_DETAILS.map((d) => (
                <div key={d.label} className="flex items-center justify-between gap-3">
                  <dt>{d.label}</dt>
                  <dd className="flex items-center gap-1.5 font-medium">
                    {d.value}
                    {d.copy && (
                      <Button variant="neutral-ghost" size="icon-sm" type="button" aria-label={`Copy ${d.label}`} onClick={() => navigator.clipboard?.writeText(d.value)}><Copy className="h-3.5 w-3.5" /></Button>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </Card>
        </div>

        <Card title="Payment Method">
          <div className="flex flex-wrap items-center gap-6">
            <label className="flex items-center gap-2 text-xs">
              <input type="radio" name="payment-method" checked={method === "offline"} onChange={() => setMethod("offline")} className="accent-primary" />
              Offline — Bank Transfer
            </label>
            <label className="flex items-center gap-2 text-xs text-neutral-subtle">
              <input type="radio" name="payment-method" disabled checked={method === "online"} readOnly />
              Online <span className="text-[10px]">(Coming soon)</span>
            </label>
          </div>

          <p className="mt-5 text-xs font-medium">Upload Proof of Transfer</p>
          <label className="mt-2 flex h-32 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-border bg-muted text-center hover:border-primary">
            <Upload className="h-4 w-4 text-neutral-muted" />
            <span className="text-xs">Click to upload or drag and drop</span>
            <span className="text-xs">PNG, JPG or PDF (Max 10MB)</span>
            <input type="file" accept=".png,.jpg,.jpeg,.pdf" className="hidden" onChange={(e) => setFileName(e.target.files?.[0]?.name)} />
          </label>
          {fileName && (
            <div className="mt-3 rounded-lg border border-border px-3 py-2.5">
              <div className="flex items-center gap-2 text-xs">
                <FileText className="h-4 w-4 text-primary" />
                <span className="flex-1 truncate">{fileName}</span>
                <span className="font-semibold text-success">100%</span>
                <Button variant="neutral-ghost" size="icon-sm" type="button" aria-label="Remove file" onClick={() => setFileName(undefined)}><Trash2 className="h-3.5 w-3.5" /></Button>
              </div>
              <div className="mt-2 h-1 overflow-hidden rounded-pill bg-neutral-border"><div className="h-full w-full rounded-pill bg-success" /></div>
            </div>
          )}

          <div className="mt-5 rounded-lg border border-warning/30 bg-warning-subtle px-3 py-3 text-xs text-warning">
            <p className="flex items-center gap-1.5 font-semibold"><TriangleAlert className="h-3.5 w-3.5" /> Payment requires approval</p>
            <p className="mt-1 pl-5">The event won't publish until the Super Admin confirms your payment. Event dates and crew size lock once submitted.</p>
          </div>
        </Card>
      </div>

      <StepFooter onBack={onBack} nextLabel="Submit for Approval" onNext={onPublish} nextDisabled={!tier || (method === "offline" && !fileName)} />
    </div>
  );
}
