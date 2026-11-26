import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronRight, MapPin, Plus, UserRound } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { useCrewMatch } from "@/lib/crew-match/context";
import { ZONES, sortZones, zoneSummary, type ZoneDetails } from "@/lib/crew-match/zones";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { FullBadge } from "@/components/admin/FullBadge";
import { CoverageRing } from "@/components/admin/CoverageRing";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/zones")({
  head: () => ({
    meta: [
      { title: "Zones · Staffing Summary · Proline" },
      {
        name: "description",
        content: "See open and filled crew slots for every event zone at a glance.",
      },
      { property: "og:title", content: "Zones · Staffing Summary · Proline" },
      {
        property: "og:description",
        content: "See open and filled crew slots for every event zone at a glance.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ZonesPage,
});

function ZonesPage() {
  const { groups, joined, placed, rejected, removed } = useCrewMatch();
  const [extraZones, setExtraZones] = useState<ZoneDetails[]>([]);
  const zones = sortZones([...ZONES, ...extraZones], groups, joined);
  const [expanded, setExpanded] = useState(zones[0]?.id ?? "");
  const [adding, setAdding] = useState(false);
  const [zoneType, setZoneType] = useState("");
  const [applicantZone, setApplicantZone] = useState<ZoneDetails | null>(null);
  const moved = [...placed, ...rejected, ...removed];
  return (
    <AdminShell active="My Applicants">
      <header className="border-b border-border px-8 py-4">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-sm text-neutral-muted"
        >
          <span>Events</span>
          <ChevronRight className="h-3.5 w-3.5 text-neutral-subtle" />
          <span>Summer Sound Festival 2026</span>
          <ChevronRight className="h-3.5 w-3.5 text-neutral-subtle" />
          <span className="font-medium text-foreground">Zones</span>
        </nav>
      </header>
      <section className="px-4 py-6 sm:px-8">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold">Zones</h1>
          <Button variant="brand" size="ds-md" onClick={() => setAdding(true)}>
            <Plus />
            Add Zone
          </Button>
        </div>
        <Accordion
          type="single"
          collapsible
          value={expanded}
          onValueChange={setExpanded}
          className="mt-6 overflow-hidden rounded-lg border border-border"
        >
          {zones.map((zone, i) => {
            const summary = zoneSummary(zone, groups, moved, joined);
            const ringState = summary.full
              ? ("full" as const)
              : summary.readyCount > 0
                ? ("actionable" as const)
                : ("quiet" as const);
            const ringValue = summary.quota > 0 ? summary.totalStaff / summary.quota : 0;
            const fillPct =
              summary.quota > 0 ? Math.round((summary.totalStaff / summary.quota) * 100) : 0;
            return (
              <AccordionItem
                key={zone.id}
                value={zone.id}
                style={{ animationDelay: `${Math.min(i * 50, 250)}ms` }}
                className="enter-rise last:border-b-0"
              >
                <AccordionTrigger className="gap-3 px-4 py-5 hover:no-underline sm:px-5">
                  <CoverageRing value={ringValue} state={ringState}>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-primary-soft bg-primary-subtle text-sm font-semibold text-primary">
                      {zone.badge}
                    </span>
                  </CoverageRing>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2 text-base font-medium">
                      {zone.name}
                      {summary.full && <FullBadge />}
                      {summary.readyCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-pill bg-primary-subtle px-2 py-0.5 text-xs font-medium text-primary-hover">
                          <ScoringSpark className="h-3 w-3" />
                          {summary.readyCount} ready now
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 block text-xs font-normal text-neutral-muted">
                      {zone.type} · {fillPct}% filled
                    </span>
                  </span>
                  <span className="text-right text-xs font-normal text-neutral-muted sm:text-sm">
                    Total Staff:{" "}
                    <span className="font-semibold text-foreground">{summary.totalStaff}</span>
                  </span>
                </AccordionTrigger>
                <AccordionContent className="px-4 pb-5 sm:px-5">
                  <div className="grid gap-6 border-t border-border pt-5 lg:grid-cols-2">
                    <div className="lg:border-r lg:border-border lg:pr-6">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-sm font-semibold">Supervisor Info</h2>
                        <span
                          className={
                            zone.supervisor
                              ? "rounded-pill bg-success-subtle px-2.5 py-1 text-xs text-success-hover"
                              : "rounded-pill bg-muted px-2.5 py-1 text-xs text-neutral-muted"
                          }
                        >
                          {zone.supervisor ? "Assigned" : "Unassigned"}
                        </span>
                      </div>
                      <div className="mt-5 flex items-center gap-3 text-sm text-neutral-muted">
                        <span className="flex h-9 w-9 items-center justify-center rounded-pill bg-muted">
                          <UserRound className="h-4 w-4" />
                        </span>
                        {zone.supervisor ?? "Not assigned yet"}
                      </div>
                    </div>
                    <div>
                      <h2 className="text-sm font-semibold">Staffing Summary</h2>
                      <dl className="mt-4 grid grid-cols-2 gap-4">
                        <div>
                          <dt className="text-xs text-neutral-muted">Total Requests</dt>
                          <dd className="mt-1 text-xl font-semibold">
                            {summary.applicants.length}
                          </dd>
                          <p className="mt-0.5 text-[11px] text-neutral-subtle">
                            Already placed in this zone
                          </p>
                        </div>
                        <div>
                          <dt className="text-xs text-neutral-muted">Open Slots</dt>
                          <dd className="mt-1 text-xl font-semibold text-primary">
                            {summary.openSlots}
                          </dd>
                          <p className="mt-0.5 text-[11px] text-neutral-subtle">
                            Same number Crew Match shows as "{summary.openSlots} open"
                          </p>
                        </div>
                      </dl>
                      {summary.quota > 0 && (
                        <div className="mt-4">
                          <div className="h-2 overflow-hidden rounded-pill bg-neutral-border/60 shadow-[inset_0_1px_1px_rgba(0,0,0,0.04)]">
                            <div
                              className={cn(
                                "h-full rounded-pill transition-[width] duration-500 ease-out",
                                summary.full ? "bg-success" : "bg-primary",
                              )}
                              style={{ width: `${fillPct}%` }}
                            />
                          </div>
                          <p className="mt-1 text-[11px] text-neutral-subtle">
                            {summary.totalStaff} of {summary.quota} roles staffed
                          </p>
                        </div>
                      )}
                      <ul className="mt-4 grid gap-1.5">
                        {summary.roles.map((r) => (
                          <li
                            key={r.id}
                            className="flex items-center justify-between gap-3 text-sm"
                          >
                            <span>{r.role}</span>
                            <span className="text-neutral-muted">
                              {Math.min(r.filled, r.quota)}/{r.quota} filled
                            </span>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <span className="rounded-pill border border-border px-3 py-1 text-xs text-neutral-muted">
                          Male · {summary.male}
                        </span>
                        <span className="rounded-pill border border-border px-3 py-1 text-xs text-neutral-muted">
                          Female · {summary.female}
                        </span>
                      </div>
                      <div className="mt-5 flex flex-wrap gap-2">
                        <Button
                          variant="neutral"
                          size="ds-md"
                          onClick={() => setApplicantZone(zone)}
                        >
                          View Applicants List
                        </Button>
                        <Button variant="brand" size="ds-md" asChild>
                          <Link to="/" search={{ zone: zone.id }}>
                            View Accepted
                          </Link>
                        </Button>
                      </div>
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
        <div className="mt-8">
          <h2 className="text-base font-semibold">Zone Map</h2>
          <div className="mt-3 flex h-48 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border text-neutral-subtle">
            <MapPin className="h-5 w-5" />
            <p className="text-sm">Map view coming soon</p>
          </div>
        </div>
      </section>
      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent>
          <DialogTitle>Add Zone</DialogTitle>
          <DialogDescription>Zone {ZONES.length + extraZones.length + 1}</DialogDescription>
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              if (!zoneType.trim()) return;
              const number = ZONES.length + extraZones.length + 1;
              const id = `z${number}-custom`;
              setExtraZones((items) => [
                ...items,
                { id, badge: `Z${number}`, name: `Zone ${number}`, type: zoneType.trim() },
              ]);
              setExpanded(id);
              setZoneType("");
              setAdding(false);
            }}
          >
            <label className="grid gap-2 text-sm">
              Zone type
              <input
                required
                value={zoneType}
                onChange={(event) => setZoneType(event.target.value)}
                className="rounded-lg border border-border bg-background px-3 py-2"
              />
            </label>
            <Button variant="brand" size="ds-md" type="submit" disabled={!zoneType.trim()}>
              Add Zone
            </Button>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog
        open={applicantZone !== null}
        onOpenChange={(open) => {
          if (!open) setApplicantZone(null);
        }}
      >
        <DialogContent>
          <DialogTitle>{applicantZone?.name} · Applicants</DialogTitle>
          <DialogDescription>{applicantZone?.type}</DialogDescription>
          {applicantZone && (
            <ul className="max-h-80 divide-y divide-border overflow-y-auto">
              {zoneSummary(applicantZone, groups, moved).applicants.map((candidate) => (
                <li key={candidate.id} className="flex justify-between gap-3 py-3 text-sm">
                  <span>{candidate.name}</span>
                  <span className="text-neutral-muted">{candidate.staffId}</span>
                </li>
              ))}
              {zoneSummary(applicantZone, groups, moved).applicants.length === 0 && (
                <li className="py-8 text-center text-sm text-neutral-muted">No applicants yet</li>
              )}
            </ul>
          )}
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}
