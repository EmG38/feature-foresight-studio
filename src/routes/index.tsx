import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { zodValidator } from "@tanstack/zod-adapter";
import { z } from "zod";
import { X } from "lucide-react";
import { useState } from "react";
import { ChevronRight, Pencil } from "lucide-react";
import { AutoScoredBadge } from "@/components/admin/AutoScoredBadge";
import { ScoringRulesDialog } from "@/components/admin/ScoringRulesDialog";
import { AdminShell } from "@/components/admin/AdminShell";
import { cn } from "@/lib/utils";
import { QueueTab } from "@/components/admin/QueueTab";
import { ApplicantSearch } from "@/components/admin/ApplicantSearch";
import { useCrewMatch } from "@/lib/crew-match/context";
import { MovedTable } from "@/components/admin/MovedTable";
import { ZONES } from "@/lib/crew-match/zones";
import { excludedEntries, zoneCandidates } from "@/lib/crew-match/data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Crew Match · Proline" },
      { name: "description", content: "Review scored applicant matches and approve crew for your event." },
      { property: "og:title", content: "Crew Match · Proline" },
      { property: "og:description", content: "Review scored applicant matches and approve crew for your event." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: zodValidator(z.object({ zone: z.string().optional().catch(undefined) })),
  component: CrewMatchPage,
});

const EVENT_NAME = "Summer Sound Festival 2026";
const EVENT_TABS = ["Basic Info", "Roles", "Zones", "Requirements & Comments", "Applicants", "Payroll", "Timesheet", "Reports", "Evaluations", "Heatmaps"];
const TABS = ["Queue", "Placed", "Rejected", "Removed"] as const;
type Tab = (typeof TABS)[number];

function CrewMatchPage() {
  const { zone } = Route.useSearch();
  const navigate = useNavigate({ from: "/" });
  const [tab, setTab] = useState<Tab>("Queue");
  const [rulesOpen, setRulesOpen] = useState(false);
  const { groups, placed, rejected, removed, place, pass, remove, override, placeAs } = useCrewMatch();
  const rejectedRows = [...rejected, ...excludedEntries(groups)];
  const queueCount = groups.reduce((n, g) => n + zoneCandidates(g).length, 0);
  const counts: Record<Tab, number> = { Queue: queueCount, Placed: placed.length, Rejected: rejectedRows.length, Removed: removed.length };
  const filterGroup = zone ? groups.find((g) => g.id === zone) : undefined;
  const filterZone = zone ? ZONES.find((item) => item.id === zone) : undefined;
  const queueGroups = zone ? groups.filter((group) => group.id === zone) : groups;

  return (
    <AdminShell active="Events">
      <header className="px-8 pt-4">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-neutral-muted">
          <span>Events List</span>
          <span className="text-neutral-subtle">/</span>
          <span>Ongoing</span>
          <span className="text-neutral-subtle">/</span>
          <span className="font-medium text-primary">{EVENT_NAME}</span>
        </nav>
        <div className="mt-4 flex flex-wrap items-center gap-4 rounded-2xl bg-sidebar-gradient px-6 py-5 text-sidebar-accent-foreground">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-pill bg-background text-lg font-semibold text-primary-hover">SS</div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-xl font-semibold">{EVENT_NAME}</h1>
              <span className="rounded-pill bg-success px-3 py-0.5 text-xs font-medium text-sidebar-accent-foreground">Ongoing</span>
            </div>
            <p className="mt-1 text-sm text-sidebar-foreground">Riyadh Boulevard · Event ID: #EV-2026-0962</p>
          </div>
          <Link to="/events/new" className="inline-flex items-center gap-2 rounded-lg bg-logo-gradient px-5 py-2.5 text-sm font-medium text-sidebar-accent-foreground hover:opacity-90">
            <Pencil className="h-4 w-4" /> Edit Event
          </Link>
        </div>
      </header>
      <nav aria-label="Event sections" className="flex gap-6 overflow-x-auto border-b border-border px-8">
        {EVENT_TABS.map((t) => {
          const cls = cn(
            "-mb-px whitespace-nowrap border-b-2 py-3 text-sm font-medium",
            t === "Applicants" ? "border-primary text-primary" : "border-transparent text-neutral-muted",
          );
          // Zones lives on its own route (not a sidebar page) — this tab is its real home, matching Figma.
          if (t === "Zones") {
            return <Link key={t} to="/zones" className={cn(cls, "hover:text-foreground")}>{t}</Link>;
          }
          return <span key={t} aria-current={t === "Applicants" ? "page" : undefined} className={cls}>{t}</span>;
        })}
      </nav>
      <section className="px-8 py-6">
        <div className="flex items-center gap-3">
          <h2 className="text-2xl font-semibold">Crew Match</h2>
          <AutoScoredBadge />
        </div>
        <p className="mt-1.5 text-sm text-neutral-muted">
          Every request below was scored automatically the moment it came in — you make the final call.{" "}
          <button type="button" onClick={() => setRulesOpen(true)} className="font-medium text-primary hover:underline">How scoring works</button>
        </p>
        <div role="tablist" className="mt-5 inline-flex gap-1 rounded-pill border border-border p-1">
          {TABS.map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={cn(
                "rounded-pill px-4 py-1.5 text-sm font-medium transition-colors",
                tab === t ? "bg-primary text-primary-foreground" : "text-neutral-muted hover:text-foreground",
              )}
            >
              {`${t === "Placed" ? "Accepted" : t} · ${counts[t]}`}
            </button>
          ))}
        </div>
        {tab === "Queue" && <ApplicantSearch groups={groups} onPass={pass} onOverride={override} onPlaceAs={placeAs} />}
        {tab === "Queue" && zone && (
          <div className="mt-4">
            <button
              type="button"
              onClick={() => navigate({ search: { zone: undefined } })}
              className="inline-flex items-center gap-1.5 rounded-pill border border-primary-soft bg-primary-subtle px-3 py-1 text-xs font-medium text-primary-hover hover:border-primary"
            >
              Showing {filterGroup ? `${filterGroup.zone} · ${filterGroup.area}` : filterZone ? `${filterZone.name} · ${filterZone.type}` : "selected zone"}
              <span className="text-neutral-muted">· Clear filter</span>
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
        <div className="mt-6">
          {tab === "Queue" && <QueueTab groups={queueGroups} allGroups={groups} onPlace={place} onPass={pass} onOverride={override} onPlaceAs={placeAs} />}
          {tab === "Placed" && <MovedTable entries={placed} kind="placed" empty="No one accepted yet" onRemove={remove} />}
          {tab === "Rejected" && <MovedTable entries={rejectedRows} kind="rejected" empty="No one rejected yet" onOverride={override} groups={groups} />}
          {tab === "Removed" && <MovedTable entries={removed} kind="removed" empty="No one removed yet" />}
        </div>
      </section>
      <ScoringRulesDialog open={rulesOpen} onOpenChange={setRulesOpen} />
    </AdminShell>
  );
}
