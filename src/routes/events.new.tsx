import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { ChevronRight } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { Stepper } from "@/components/create-event/Stepper";
import { BasicInfoStep, type BasicInfo } from "@/components/create-event/BasicInfoStep";
import { CrewSizeStep, type CrewSizeMode } from "@/components/create-event/CrewSizeStep";
import { RolesStep } from "@/components/create-event/RolesStep";
import { ZonesStep } from "@/components/create-event/ZonesStep";
import { PublishStep } from "@/components/create-event/PublishStep";
import type { DraftRole, DraftZone } from "@/lib/create-event/types";

export const Route = createFileRoute("/events/new")({
  head: () => ({
    meta: [
      { title: "Create Event · Proline" },
      { name: "description", content: "Set up a new event: basic info, crew size, roles, zone staffing needs, and publish." },
      { property: "og:title", content: "Create Event · Proline" },
      { property: "og:description", content: "Set up a new event: basic info, crew size, roles, zone staffing needs, and publish." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CreateEventPage,
});

// Seeded with the PM spec's own worked example, so Step 4 is ready to explore on load:
// Usher 10 / Traffic 5 / Cashier 3, with Zone 1 already known (Usher 3, Traffic 2, Cashier 0).
const SEED_ROLES: DraftRole[] = [
  { id: "usher", name: "Usher", male: 10, female: 0 },
  { id: "traffic", name: "Traffic", male: 5, female: 0 },
  { id: "cashier", name: "Cashier", male: 3, female: 0 },
];
const SEED_ZONES: DraftZone[] = [
  { id: "zone-1", name: "Zone 1", supervisor: "", needs: { usher: 3, traffic: 2, cashier: 0 } },
  { id: "zone-2", name: "Zone 2", supervisor: "", needs: {} },
  { id: "zone-3", name: "Zone 3", supervisor: "", needs: {} },
  { id: "zone-4", name: "Zone 4", supervisor: "", needs: {} },
];

function CreateEventPage() {
  const navigate = useNavigate({ from: "/events/new" });
  const [step, setStep] = useState(1);
  const [info, setInfo] = useState<BasicInfo>({ name: "Summer Sound Festival 2026", date: "", location: "" });
  const [crewSizeMode, setCrewSizeMode] = useState<CrewSizeMode>("roles");
  const [roles, setRoles] = useState<DraftRole[]>(SEED_ROLES);
  const [zones, setZones] = useState<DraftZone[]>(SEED_ZONES);

  const goTo = (n: number) => { setStep(n); window.scrollTo({ top: 0, behavior: "smooth" }); };

  const publish = () => {
    toast.success(`${info.name || "Event"} published`, { description: "Applicants can now be matched against its zones." });
    navigate({ to: "/", search: { zone: undefined } });
  };

  return (
    <AdminShell active="Create Event">
      <header className="border-b border-border px-8 py-4">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-neutral-muted">
          <span>Events</span>
          <ChevronRight className="h-3.5 w-3.5 text-neutral-subtle" />
          <span className="font-medium text-foreground">Create New Event</span>
        </nav>
      </header>
      <section className="px-4 py-6 sm:px-8">
        <Stepper current={step} />
        <div className="mt-8 rounded-card border border-border bg-card p-6 sm:p-8">
          {step === 1 && <BasicInfoStep info={info} onChange={setInfo} onNext={() => goTo(2)} />}
          {step === 2 && <CrewSizeStep mode={crewSizeMode} onModeChange={setCrewSizeMode} onBack={() => goTo(1)} onNext={() => goTo(3)} />}
          {step === 3 && <RolesStep roles={roles} onChange={setRoles} onBack={() => goTo(2)} onNext={() => goTo(4)} />}
          {step === 4 && <ZonesStep zones={zones} roles={roles} onChange={setZones} onBack={() => goTo(3)} onNext={() => goTo(5)} />}
          {step === 5 && <PublishStep info={info} roles={roles} zones={zones} onBack={() => goTo(4)} onPublish={publish} />}
        </div>
      </section>
    </AdminShell>
  );
}
