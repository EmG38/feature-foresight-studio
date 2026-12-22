import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { dsToast } from "@/components/ui/ds-toast";
import { AdminShell } from "@/components/admin/AdminShell";
import { Stepper } from "@/components/create-event/Stepper";
import { BasicInfoStep } from "@/components/create-event/BasicInfoStep";
import { CrewSizeStep } from "@/components/create-event/CrewSizeStep";
import { RolesStep } from "@/components/create-event/RolesStep";
import { ZonesStep } from "@/components/create-event/ZonesStep";
import { PublishStep } from "@/components/create-event/PublishStep";
import { SEED_INFO, SEED_REQUIREMENTS, SEED_ROLES, SEED_ZONES } from "@/lib/create-event/seed";
import type { BasicInfo, CrewSizeTierId, DraftRole, DraftZone, LogisticalRequirement } from "@/lib/create-event/types";

export const Route = createFileRoute("/events/new")({
  head: () => ({
    meta: [
      { title: "Create Event · Proline" },
      { name: "description", content: "Set up a new event: basic info, crew size, roles, zones, and publish." },
      { property: "og:title", content: "Create Event · Proline" },
      { property: "og:description", content: "Set up a new event: basic info, crew size, roles, zones, and publish." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CreateEventPage,
});

function CreateEventPage() {
  const navigate = useNavigate({ from: "/events/new" });
  const [step, setStep] = useState(1);
  const [info, setInfo] = useState<BasicInfo>(SEED_INFO);
  const [tierId, setTierId] = useState<CrewSizeTierId | undefined>(undefined);
  const [roles, setRoles] = useState<DraftRole[]>(SEED_ROLES);
  const [zones, setZones] = useState<DraftZone[]>(SEED_ZONES);
  const [requirements, setRequirements] = useState<LogisticalRequirement[]>(SEED_REQUIREMENTS);

  const goTo = (n: number) => { setStep(n); window.scrollTo({ top: 0, behavior: "smooth" }); };

  const publish = () => {
    dsToast("success", `${info.eventName || "Event"} submitted for approval`, { description: "It will publish once the Super Admin confirms payment." });
    navigate({ to: "/", search: { zone: undefined } });
  };

  return (
    <AdminShell
      active="events"
      className="bg-muted"
      topLeft={
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-neutral-muted">
          <Link to="/" search={{ zone: undefined }} className="transition-colors hover:text-foreground hover:underline">Events</Link>
          <span className="text-neutral-subtle">/</span>
          <span className="font-medium text-primary">Create New Event</span>
        </nav>
      }
    >
      <section className="px-4 pt-6 sm:px-8">
        <Stepper current={step} />
        <div className="mt-8">
          {step === 1 && <BasicInfoStep info={info} onChange={setInfo} nextLabel="Next Step: Crew Size" onNext={() => goTo(2)} />}
          {step === 2 && <CrewSizeStep tierId={tierId} onTierChange={setTierId} onBack={() => goTo(1)} onNext={() => goTo(3)} />}
          {step === 3 && <RolesStep roles={roles} onChange={setRoles} onBack={() => goTo(2)} onNext={() => goTo(4)} />}
          {step === 4 && (
            <ZonesStep
              zones={zones} requirements={requirements} roles={roles}
              onZonesChange={setZones} onRequirementsChange={setRequirements}
              onBack={() => goTo(3)} nextLabel="Next Step: Publish & Pay" onNext={() => goTo(5)}
            />
          )}
          {step === 5 && <PublishStep info={info} tierId={tierId} onBack={() => goTo(4)} onPublish={publish} />}
        </div>
      </section>
    </AdminShell>
  );
}
