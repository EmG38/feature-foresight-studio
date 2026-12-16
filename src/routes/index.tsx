import { Button } from "@/components/ui/button";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { zodValidator } from "@tanstack/zod-adapter";
import { z } from "zod";
import { toast } from "sonner";
import { X } from "lucide-react";
import { useMemo, useState } from "react";
import { ChevronRight, Pencil } from "lucide-react";
import { ScoringRulesDialog } from "@/components/admin/ScoringRulesDialog";
import { AdminShell } from "@/components/admin/AdminShell";
import { cn } from "@/lib/utils";
import { useCrewMatch } from "@/lib/crew-match/context";
import { MovedTable } from "@/components/admin/MovedTable";
import { isZoneFull, overCapacity } from "@/lib/crew-match/data";
import { draftPlan } from "@/lib/crew-match/plan";
import { NO_RESULTS_QUERY, scenarioData, type ScenarioOption } from "@/lib/crew-match/scenarios";
import { ZONES } from "@/lib/crew-match/zones";
import { AiTriggerButton } from "@/components/admin/ai/AiTriggerButton";
import { AiModeFrame } from "@/components/admin/ai/AiModeFrame";
import { ManualPendingTable } from "@/components/admin/ai/ManualPendingTable";
import { AiPendingByRole } from "@/components/admin/ai/AiPendingByRole";
import { AiZoneSuggestions } from "@/components/admin/ai/AiZoneSuggestions";
import { ManualJoinedTable } from "@/components/admin/ai/ManualJoinedTable";
import { SuggestSetupDialog, type SuggestMode } from "@/components/admin/ai/SuggestSetupDialog";
import { OneZoneBanner } from "@/components/admin/ai/OneZoneBanner";
import { OverCapacityBanner } from "@/components/admin/ai/OverCapacityBanner";
import { PlanMode } from "@/components/admin/plan/PlanMode";
import { PublishDialog } from "@/components/admin/plan/PublishDialog";
import { ViewSwitch } from "@/components/admin/ai/ViewSwitch";
import { useAiView } from "@/components/admin/ai/useAiView";
import { PrototypeBar } from "@/components/admin/ai/PrototypeBar";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Applicants · Proline" },
      {
        name: "description",
        content: "Review scored applicant matches and approve crew for your event.",
      },
      { property: "og:title", content: "Crew Match · Proline" },
      {
        property: "og:description",
        content: "Review scored applicant matches and approve crew for your event.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: zodValidator(
    z.object({
      zone: z.string().optional().catch(undefined),
      /** Which design proposal to show: 1 (default), 2 or 3. */
      p: z.coerce.number().int().min(1).max(3).optional().catch(undefined),
    }),
  ),
  component: CrewMatchPage,
});

const EVENT_NAME = "Summer Sound Festival 2026";
const EVENT_TABS = [
  "Basic Info",
  "Roles",
  "Zones",
  "Requirements & Comments",
  "Applicants",
  "Payroll",
  "Timesheet",
  "Reports",
  "Evaluations",
  "Heatmaps",
];
const TABS = ["Pending", "Joined", "Rejected", "Removed"] as const;
type Tab = (typeof TABS)[number];
type AiState = null | { tab: "Pending"; mode: SuggestMode } | { tab: "Joined" };

function CrewMatchPage() {
  const { zone, p } = Route.useSearch();
  const proposal: 1 | 2 | 3 = p === 2 || p === 3 ? p : 1;
  const navigate = useNavigate({ from: "/" });
  const [tab, setTabRaw] = useState<Tab>(zone ? "Joined" : "Pending");
  const [rulesOpen, setRulesOpen] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);
  const [ai, setAiRaw] = useState<AiState>(zone ? { tab: "Joined" } : null);
  const [aiRun, setAiRun] = useState(0);
  const setAi = (next: AiState) => {
    setAiRaw(next);
    setAiRun((n) => n + 1);
  };
  const {
    groups,
    pending,
    joined,
    placed,
    rejected,
    removed,
    placeInZones,
    plan,
    setPlan,
    scenario,
    setScenario,
  } = useCrewMatch();
  const [view, setView] = useAiView();
  const viewSwitch = <ViewSwitch view={view} onChange={setView} />;
  const [publishing, setPublishing] = useState(false);
  const switchProposal = (next: 1 | 2 | 3) => {
    setAi(null);
    if (plan) {
      toast.dismiss();
      setPlan(null);
    }
    navigate({ search: (s) => ({ ...s, p: next === 1 ? undefined : next }) });
  };
  const oneZone = proposal === 2 && groups.length === 1;
  const setTab = (t: Tab) => {
    setTabRaw(t);
    setOnlyOver(false);
    setAi(null);
  };
  // Every scenario pick is a fresh event: start its tables with nothing selected.
  const [eventRun, setEventRun] = useState(0);
  const initialQuery = scenario === "noResults" ? NO_RESULTS_QUERY : "";
  const pickScenario = (s: ScenarioOption) => {
    setScenario(s.id);
    setEventRun((n) => n + 1);
    setOnlyOver(false);
    if (s.tab) setTabRaw(s.tab);
    if (proposal === 3 && tab === "Pending") {
      setAi(null);
      if (s.opens === "ai") setPlan(draftPlan(scenarioData(s.id)));
      return;
    }
    if (s.opens === "table") setAi(null);
    else if (s.opens === "ai" && tab === "Pending") setAi({ tab, mode: "zones" });
    else if (s.opens === "ai" && tab === "Joined") setAi({ tab });
  };
  const pendingCount = pending.reduce((n, pg) => n + pg.candidates.length, 0);
  const counts: Record<Tab, number> = {
    Pending: pendingCount,
    Joined: placed.length + joined.length,
    Rejected: rejected.length,
    Removed: removed.length,
  };
  const over = useMemo(() => overCapacity(groups, joined, placed), [groups, joined, placed]);
  const [onlyOver, setOnlyOver] = useState(false);
  // Dismissing hides the banner for this exact list: any change to it brings the banner back.
  const [overDismissed, setOverDismissed] = useState<typeof over | null>(null);
  const showOver = onlyOver && over.total > 0;
  const overBanner = over.total > 0 && overDismissed !== over && (
    <OverCapacityBanner
      over={over}
      showing={showOver}
      onToggleShow={() => {
        // The AI view lists people without a zone; extras already in a zone are in the table.
        if (!onlyOver && !joined.some((j) => over.ids.has(j.candidate.id))) setAi(null);
        setOnlyOver(!onlyOver);
      }}
      onDismiss={() => {
        setOverDismissed(over);
        setOnlyOver(false);
      }}
    />
  );
  const unzoned = joined.filter((j) => !j.keptWithoutZone).length;
  const filterGroup = zone ? groups.find((g) => g.id === zone) : undefined;
  const filterZone = zone ? ZONES.find((item) => item.id === zone) : undefined;
  const placedRows = zone ? placed.filter((e) => e.zone === filterGroup?.zone) : placed;
  const planning = proposal === 3 && plan !== null;
  const aiOn = ai !== null && ai.tab === tab;

  return (
    <AdminShell active="Events">
      <header className="px-8 pt-4">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-sm text-neutral-muted"
        >
          <span>Events List</span>
          <span className="text-neutral-subtle">/</span>
          <span>Ongoing</span>
          <span className="text-neutral-subtle">/</span>
          <span className="font-medium text-primary">{EVENT_NAME}</span>
        </nav>
        <div className="mt-4 flex flex-wrap items-center gap-4 rounded-2xl bg-sidebar-gradient px-6 py-5 text-sidebar-accent-foreground">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-pill bg-background text-lg font-semibold text-primary-hover">
            SS
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-xl font-semibold">{EVENT_NAME}</h1>
              <span className="rounded-pill bg-success px-3 py-0.5 text-xs font-medium text-sidebar-accent-foreground">
                Ongoing
              </span>
            </div>
            <p className="mt-1 text-sm text-sidebar-foreground">
              Riyadh Boulevard · Event ID: #EV-2026-0962
            </p>
          </div>
          <Link
            to="/events/new"
            className="inline-flex items-center gap-2 rounded-lg bg-logo-gradient px-5 py-2.5 text-sm font-medium text-sidebar-accent-foreground hover:opacity-90"
          >
            <Pencil className="h-4 w-4" /> Edit Event
          </Link>
        </div>
      </header>
      <nav
        aria-label="Event sections"
        className="flex gap-6 overflow-x-auto border-b border-border px-8"
      >
        {EVENT_TABS.map((t) => {
          const cls = cn(
            "-mb-px whitespace-nowrap border-b-2 py-3 text-sm font-medium",
            t === "Applicants"
              ? "border-primary text-primary"
              : "border-transparent text-neutral-muted",
          );
          return (
            <span key={t} aria-current={t === "Applicants" ? "page" : undefined} className={cls}>
              {t}
            </span>
          );
        })}
      </nav>
      <section className="px-8 py-6">
        <PrototypeBar
          proposal={proposal}
          onProposal={switchProposal}
          tab={tab}
          scenario={scenario}
          onScenario={pickScenario}
        />
        <div className="flex flex-wrap items-center gap-3">
          <div role="tablist" className="inline-flex gap-1 rounded-pill border border-border p-1">
            {TABS.map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={cn(
                  "rounded-pill px-4 py-1.5 text-sm font-medium transition-colors",
                  tab === t
                    ? "bg-primary text-primary-foreground"
                    : "text-neutral-muted hover:text-foreground",
                )}
              >
                {`${t} · ${counts[t]}`}
              </button>
            ))}
          </div>
          <div className="ml-auto">
            {tab === "Pending" && proposal === 3 && !plan && (
              <AiTriggerButton
                onClick={() => setPlan(draftPlan({ groups, pending, joined }))}
                disabled={pendingCount === 0 && unzoned === 0}
              >
                Build staffing plan with AI
              </AiTriggerButton>
            )}
            {tab === "Pending" && proposal !== 3 && !aiOn && (
              <AiTriggerButton
                onClick={() =>
                  proposal === 2 ? setAi({ tab: "Pending", mode: "zones" }) : setSetupOpen(true)
                }
                disabled={pendingCount === 0}
              >
                Suggest with AI
              </AiTriggerButton>
            )}
            {tab === "Joined" && !aiOn && (proposal !== 3 || unzoned > 0) && (
              <AiTriggerButton
                onClick={() => setAi({ tab: "Joined" })}
                disabled={counts.Joined === 0}
              >
                Split into zones with AI
              </AiTriggerButton>
            )}
          </div>
        </div>
        <div className="mt-6">
          {tab === "Pending" && planning && (
            <PlanMode key={eventRun} plan={plan} onPublish={() => setPublishing(true)} />
          )}
          {tab === "Pending" && !aiOn && !planning && (
            <ManualPendingTable key={eventRun} pending={pending} initialQuery={initialQuery} />
          )}
          {tab === "Pending" && ai?.tab === "Pending" && (
            <AiModeFrame
              title={
                ai.mode === "zones"
                  ? "AI suggestion · Best applicants, placed in zones"
                  : "AI suggestion · Best applicants per role"
              }
              subtitle="Every applicant is scored and ranked. Nothing reaches applicants until you accept."
              onExit={() => setAi(null)}
              actions={
                <>
                  {ai.mode === "zones" &&
                    pendingCount > 0 &&
                    !groups.every(isZoneFull) &&
                    viewSwitch}
                  <Button
                    variant="brand-text"
                    size="ds-sm"
                    type="button"
                    onClick={() => setRulesOpen(true)}
                    className="text-white hover:text-white/80"
                  >
                    How scoring works
                  </Button>
                  <Button
                    variant="brand-outline"
                    size="ds-sm"
                    type="button"
                    onClick={() =>
                      proposal === 2 ? setAi({ tab: "Pending", mode: "zones" }) : setSetupOpen(true)
                    }
                    className="border-white/60 bg-white/10 text-white hover:border-white hover:text-white"
                  >
                    Suggest again
                  </Button>
                </>
              }
            >
              {oneZone && pendingCount > 0 && <OneZoneBanner />}
              <AiPendingByRole
                key={`${aiRun}-${ai.mode}-${eventRun}`}
                mode={ai.mode}
                view={view}
                initialQuery={initialQuery}
                onExit={() => setAi(null)}
              />
            </AiModeFrame>
          )}
          {tab === "Joined" && !aiOn && (
            <>
              {overBanner}
              {unzoned > 0 && over.total === 0 && (
                <div className="mb-4 flex flex-wrap items-center gap-3 rounded-card border border-warning-300 bg-warning-0 px-5 py-3.5 text-sm">
                  <span className="flex-1">
                    {proposal === 2 ? (
                      <strong>{unzoned} crew have no zone. Split them into zones with AI</strong>
                    ) : (
                      <>
                        <strong>{unzoned} joined applicants have no zone.</strong> Staff can't check
                        in on the event day without a zone and a zone supervisor.
                      </>
                    )}
                  </span>
                  <Button
                    variant="brand-text"
                    size="ds-sm"
                    type="button"
                    onClick={() => setAi({ tab: "Joined" })}
                  >
                    Split into zones with AI
                  </Button>
                </div>
              )}
              <ManualJoinedTable
                key={eventRun}
                joined={joined}
                placed={placedRows}
                only={showOver ? over.ids : undefined}
                contracts={proposal === 3 && [...joined, ...placed].some((e) => e.contract)}
              />
            </>
          )}
          {tab === "Joined" && ai?.tab === "Joined" && (
            <AiModeFrame
              title="Split into zones with AI"
              subtitle="Suggested zones for joined people without one, based on each zone's staffing needs. No one already in a zone moves."
              actions={unzoned > 0 && !showOver && viewSwitch}
              onExit={() => setAi(null)}
            >
              {zone && (
                <div className="mb-4">
                  <Button
                    variant="brand-outline"
                    size="ds-sm"
                    type="button"
                    onClick={() => navigate({ search: { zone: undefined } })}
                  >
                    Showing{" "}
                    {filterGroup
                      ? `${filterGroup.zone} · ${filterGroup.area}`
                      : filterZone
                        ? `${filterZone.name} · ${filterZone.type}`
                        : "selected zone"}
                    <span className="text-neutral-muted">· Clear filter</span>
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}
              {overBanner}
              {oneZone && joined.length > 0 && <OneZoneBanner />}
              <AiZoneSuggestions
                key={eventRun}
                groups={groups}
                joined={joined}
                onPlace={placeInZones}
                onlyOver={showOver}
                view={view}
              />
            </AiModeFrame>
          )}
          {tab === "Rejected" && <MovedTable entries={rejected} kind="rejected" />}
          {tab === "Removed" && <MovedTable entries={removed} kind="removed" />}
        </div>
      </section>
      <SuggestSetupDialog
        open={setupOpen}
        onOpenChange={setSetupOpen}
        onSuggest={(mode) => {
          setSetupOpen(false);
          setAi({ tab: "Pending", mode });
        }}
      />
      <PublishDialog
        open={publishing}
        onClose={(published) => {
          setPublishing(false);
          if (published) setTab("Joined");
        }}
      />
      <ScoringRulesDialog open={rulesOpen} onOpenChange={setRulesOpen} />
    </AdminShell>
  );
}
