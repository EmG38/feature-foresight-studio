import { Headphones } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CREW_SIZE_TIERS, type CrewSizeTierId } from "@/lib/create-event/types";

export function CrewSizeStep({
  tierId, onTierChange, onBack, onNext,
}: { tierId: CrewSizeTierId | undefined; onTierChange: (id: CrewSizeTierId) => void; onBack: () => void; onNext: () => void }) {
  return (
    <div>
      <h2 className="text-lg font-semibold">Step 2: Choose Crew Size</h2>
      <p className="mt-1 text-sm text-neutral-muted">Select the Crew size that matches your expectation.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CREW_SIZE_TIERS.map((tier) => (
          <button
            key={tier.id} type="button" onClick={() => onTierChange(tier.id)}
            className={cn("rounded-card border p-4 text-left transition-colors", tierId === tier.id ? "border-primary bg-primary-subtle" : "border-border bg-card hover:bg-muted")}
          >
            <p className="text-sm font-semibold">{tier.name}</p>
            <p className="mt-1 text-xs text-neutral-muted">{tier.range}</p>
            <p className="mt-3 text-sm font-medium">{tier.rateLabel}</p>
            <span className="mt-2 inline-block rounded-pill bg-success-subtle px-2 py-0.5 text-[11px] font-medium text-success-hover">{tier.note}</span>
          </button>
        ))}
      </div>

      <div className="mt-4 flex items-center gap-3 rounded-card border border-border bg-card p-4">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-pill bg-primary-subtle text-primary"><Headphones className="h-4 w-4" /></span>
        <div>
          <p className="text-sm font-semibold">Custom Plan</p>
          <p className="text-xs text-neutral-muted">Need more than 300 applicants? Talk to our sales team for a tailored crew size and rate.</p>
        </div>
      </div>

      {!tierId && (
        <div className="mt-4 rounded-card border border-primary-soft bg-primary-subtle p-4">
          <p className="text-sm font-semibold text-primary-hover">Crew Size Required</p>
          <p className="mt-1 text-sm text-primary-hover">Select a Crew Size</p>
          <p className="mt-1 text-xs text-neutral-muted">Choose one of the options above to calculate your Crew Fee. You'll need to select a size before you can continue creating this event.</p>
        </div>
      )}

      <div className="mt-4 rounded-card border border-border bg-muted/50 p-4">
        <p className="text-xs font-semibold text-neutral-muted">How Charges Work</p>
        <ul className="mt-2 list-disc pl-4 text-xs text-neutral-muted">
          <li>Charged when you publish.</li>
          <li>To add applicants beyond the cap during the event, you'll need to request a Crew Size upgrade; it won't happen automatically. The upgrade is charged for the remaining days only, and there are no refunds if the crew size decreases.</li>
        </ul>
      </div>

      <div className="mt-8 flex items-center justify-between border-t border-border pt-5">
        <Button variant="outline" onClick={onBack}>Back</Button>
        <div className="flex gap-2">
          <Button variant="outline" disabled={!tierId}>Save As Draft</Button>
          <Button onClick={onNext} disabled={!tierId}>Next Step: Roles &amp; Shifts</Button>
        </div>
      </div>
    </div>
  );
}
