import { Button } from "@/components/ui/button";
import { ChevronRight, Headphones } from "lucide-react";
import { cn } from "@/lib/utils";
import { CREW_SIZE_TIERS, type CrewSizeTierId } from "@/lib/create-event/types";
import { StepFooter, StepHeading } from "./ui";

export function CrewSizeStep({
  tierId, onTierChange, onBack, onNext,
}: { tierId: CrewSizeTierId | undefined; onTierChange: (id: CrewSizeTierId) => void; onBack: () => void; onNext: () => void }) {
  return (
    <div>
      <StepHeading title="Step 2: Choose Crew Size" subtitle="Select the Crew size that matches your expectation." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CREW_SIZE_TIERS.map((tier) => (
          <button
            key={tier.id} type="button" onClick={() => onTierChange(tier.id)} aria-pressed={tierId === tier.id}
            className={cn("rounded-card border bg-card p-4 text-left transition-colors", tierId === tier.id ? "border-primary ring-1 ring-primary" : "border-border hover:border-primary-soft")}
          >
            <p className="text-sm font-semibold">{tier.name}</p>
            <p className="mt-2 text-xs">{tier.range}</p>
            <p className="mt-3 text-xs">{tier.rateLabel}</p>
            <span className="mt-3 inline-block rounded-md bg-success-subtle px-2 py-0.5 text-[10px] font-medium text-success-hover">{tier.note}</span>
          </button>
        ))}
      </div>

      <Button variant="neutral" size="ds-lg" type="button" className="mt-4 w-full justify-start whitespace-normal text-left">
        <Headphones className="h-4 w-4 shrink-0 text-primary" />
        <div className="flex-1">
          <p className="text-sm font-semibold">Custom Plan</p>
          <p className="mt-0.5 text-xs">Need more than 300 applicants? Talk to our sales team for a tailored crew size and rate.</p>
        </div>
        <ChevronRight className="h-4 w-4 text-neutral-subtle" />
      </Button>

      {!tierId && (
        <div className="mt-4 rounded-card border border-primary-soft bg-card p-4">
          <p className="text-xs">Crew Size Required</p>
          <p className="mt-2 text-lg font-semibold text-primary">Select a Crew Size</p>
          <p className="mt-2 text-xs">Choose one of the options above to calculate your Crew Fee.</p>
          <p className="mt-1 text-xs">You'll need to select a size before you can continue creating this event.</p>
        </div>
      )}

      <div className="mt-4 rounded-card border border-primary-soft bg-card p-4">
        <p className="text-xs font-medium">How Charges Work</p>
        <ul className="mt-2 flex list-disc flex-col gap-1 pl-4 text-xs">
          <li>Charged when you publish.</li>
          <li>To add applicants beyond the cap during the event, you'll need to request a Crew Size upgrade; it won't happen automatically. The upgrade is charged for the remaining days only, and there are no refunds if the crew size decreases.</li>
        </ul>
      </div>

      <StepFooter onBack={onBack} nextLabel="Next Step: Roles & Shifts" onNext={onNext} nextDisabled={!tierId} />
    </div>
  );
}
