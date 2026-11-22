import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { ChevronRight } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { Stepper } from "@/components/create-event/Stepper";
import { BasicInfoStep } from "@/components/create-event/BasicInfoStep";
import { CrewSizeStep } from "@/components/create-event/CrewSizeStep";
import { RolesStep } from "@/components/create-event/RolesStep";
import { ZonesStep } from "@/components/create-event/ZonesStep";
import { PublishStep } from "@/components/create-event/PublishStep";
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

const SEED_INFO: BasicInfo = {
  eventName: "Summer Sound Festival 2026", eventType: "Entertainment", city: "Riyadh", location: "", brief: "",
  recurrency: "Monthly", singleDayEvent: true, numberOfDays: "", paidDaysOff: "", locationBoundaries: "1000",
  buildUpStart: "", buildUpEnd: "", actualStart: "", actualEnd: "", dismantlingStart: "", dismantlingEnd: "",
  checkInMethod: "Basic Verification", managers: [{ id: "pm-1", name: "Sami Al-Harbi", role: "Operations Lead" }], clientName: "",
};
const SEED_ROLES: DraftRole[] = [
  { id: "role-1", name: "Usher", male: 10, female: 0, uniformCode: "", shifts: [{ id: "shift-1", shiftRole: "Full Time", payrollAmountHourly: "3.00", payrollPerDay: "", startTime: "", endTime: "", checkInMargin: "", checkOutMargin: "" }] },
];
const SEED_ZONES: DraftZone[] = [
  { id: "zone-1", name: "Zone 01", zoneManager: "", managerEmail: "", managerPhone: "" },
  { id: "zone-2", name: "Zone 02", zoneManager: "", managerEmail: "", managerPhone: "" },
];
const SEED_REQUIREMENTS: LogisticalRequirement[] = [
  { id: "req-1", name: "Mobile Tables", quantity: "15", explanation: "Required for supervisors and team leads" },
  { id: "req-2", name: "Safety Vests", quantity: "50", explanation: "High-visibility for all Zone 1 staff" },
];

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
    toast.success(`${info.eventName || "Event"} submitted for approval`, { description: "It will publish once the Super Admin confirms payment." });
    navigate({ to: "/", search: { zone: undefined } });
  };

  return (
    <AdminShell active="Events">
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
          {step === 2 && <CrewSizeStep tierId={tierId} onTierChange={setTierId} onBack={() => goTo(1)} onNext={() => goTo(3)} />}
          {step === 3 && <RolesStep roles={roles} onChange={setRoles} onBack={() => goTo(2)} onNext={() => goTo(4)} />}
          {step === 4 && (
            <ZonesStep
              zones={zones} requirements={requirements}
              onZonesChange={setZones} onRequirementsChange={setRequirements}
              onBack={() => goTo(3)} onNext={() => goTo(5)}
            />
          )}
          {step === 5 && <PublishStep info={info} tierId={tierId} onBack={() => goTo(4)} onPublish={publish} />}
        </div>
      </section>
    </AdminShell>
  );
}
