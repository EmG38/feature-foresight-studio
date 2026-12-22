import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { dsToast } from "@/components/ui/ds-toast";
import { AdminShell } from "@/components/admin/AdminShell";
import { EDIT_STEPS, Stepper } from "@/components/create-event/Stepper";
import { BasicInfoStep } from "@/components/create-event/BasicInfoStep";
import { RolesStep } from "@/components/create-event/RolesStep";
import { ZonesStep } from "@/components/create-event/ZonesStep";
import { useZonePlan } from "@/lib/zone-plan/context";
import { assignedIn } from "@/lib/zone-plan/crew";
import { SEED_INFO, SEED_REQUIREMENTS } from "@/lib/create-event/seed";
import type {
  BasicInfo,
  DraftRole,
  DraftZone,
  LogisticalRequirement,
} from "@/lib/create-event/types";
import { capacityOf, usedOutside, zoneErrors } from "@/lib/create-event/types";

export const Route = createFileRoute("/events/edit")({
  head: () => ({
    meta: [
      { title: "Edit Event · Proline" },
      {
        name: "description",
        content: "Edit a running event: basic info, roles and shifts, zones and requirements.",
      },
      { property: "og:title", content: "Edit Event · Proline" },
      {
        property: "og:description",
        content: "Edit a running event: basic info, roles and shifts, zones and requirements.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: EditEventPage,
});

/** Edit event: three steps. Crew Size and Publish & Pay belong to Create event only. */
function EditEventPage() {
  const navigate = useNavigate({ from: "/events/edit" });
  const plan = useZonePlan();
  const [step, setStep] = useState(1);
  const [info, setInfo] = useState<BasicInfo>(SEED_INFO);
  const [roles, setRoles] = useState<DraftRole[]>(plan.roles);
  const [zones, setZones] = useState<DraftZone[]>(plan.zones);
  const [requirements, setRequirements] = useState<LogisticalRequirement[]>(SEED_REQUIREMENTS);

  const goTo = (n: number) => {
    setStep(n);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const leave = () => navigate({ to: "/", search: { zone: undefined } });
  // Every step's first problem, so the stepper can flag it and Save & Continue can jump to it.
  const capacity = capacityOf(roles);
  const problems = [
    info.eventName.trim() ? undefined : "Enter the event name",
    roles.some((r) => !r.name.trim()) ? "Every role needs a name" : undefined,
    zones.length === 0
      ? "Add at least one zone"
      : zones
          .map(
            (z) =>
              zoneErrors(z, {
                otherNames: zones.filter((x) => x.id !== z.id).map((x) => x.name),
                capacity,
                usedElsewhere: usedOutside(zones, z.id),
              }).first,
          )
          .find(Boolean),
  ];

  return (
    <AdminShell
      active="events"
      className="bg-muted"
      topLeft={
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-xs text-neutral-muted"
        >
          <Link
            to="/"
            search={{ zone: undefined }}
            className="transition-colors hover:text-foreground hover:underline"
          >
            Events
          </Link>
          <span className="text-neutral-subtle">/</span>
          <span className="font-medium text-primary">Edit Event</span>
        </nav>
      }
    >
      <section className="px-4 pt-6 sm:px-8">
        <Stepper current={step} steps={EDIT_STEPS} onPick={goTo} errors={problems.map(Boolean)} />
        <div className="mt-8">
          {step === 1 && (
            <BasicInfoStep
              info={info}
              onChange={setInfo}
              nextLabel="Next Step: Roles & Shifts"
              onNext={() => goTo(2)}
            />
          )}
          {step === 2 && (
            <RolesStep
              roles={roles}
              onChange={setRoles}
              crewSize={{ limit: 290, name: "Huge" }}
              onBack={() => goTo(1)}
              onNext={() => goTo(3)}
            />
          )}
          {step === 3 && (
            <ZonesStep
              zones={zones}
              requirements={requirements}
              roles={roles}
              onZonesChange={setZones}
              onRequirementsChange={setRequirements}
              onBack={() => goTo(2)}
              supervisors={plan.supervisors}
              assignedIn={(zoneId) => assignedIn(plan.crew, zoneId)}
              secondary={{ label: "Cancel Editing", onClick: leave }}
              nextLabel="Save & Continue"
              onNext={() => {
                const first = problems.findIndex(Boolean);
                if (first >= 0 && first < 2) {
                  goTo(first + 1);
                  dsToast("error", "Fix this step first", { description: problems[first] });
                  return;
                }
                // The Zones tab shows the same zones: keep each one's badge, name a new one.
                plan.setRoles(roles);
                plan.setZones((old) =>
                  zones.map((z, i) => {
                    const was = old.find((o) => o.id === z.id);
                    return {
                      ...z,
                      badge: was?.badge ?? `Z${i + 1}`,
                      type: was?.type ?? "New zone",
                    };
                  }),
                );
                dsToast("success", `${info.eventName || "Event"} updated`, {
                  description: "Your changes are saved.",
                });
                leave();
              }}
            />
          )}
        </div>
      </section>
    </AdminShell>
  );
}
