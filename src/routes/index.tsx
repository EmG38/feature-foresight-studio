import { Button } from "@/components/ui/button";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { zodValidator } from "@tanstack/zod-adapter";
import { z } from "zod";
import { X } from "lucide-react";
import { useState } from "react";
import { ChevronRight, Pencil } from "lucide-react";
import { ScoringRulesDialog } from "@/components/admin/ScoringRulesDialog";
import { AdminShell } from "@/components/admin/AdminShell";
import { cn } from "@/lib/utils";
import { QueueTab } from "@/components/admin/QueueTab";
import { ApplicantSearch } from "@/components/admin/ApplicantSearch";
import { JoinedSection } from "@/components/admin/JoinedSection";
import { useCrewMatch } from "@/lib/crew-match/context";
import { MovedTable } from "@/components/admin/MovedTable";
import { ZONES } from "@/lib/crew-match/zones";
import { excludedPendingEntries } from "@/lib/crew-match/data";
import { AiTriggerButton } from "@/components/admin/ai/AiTriggerButton";
import { AiModeFrame } from "@/components/admin/ai/AiModeFrame";
import { ManualPendingTable } from "@/components/admin/ai/ManualPendingTable";
import { ManualJoinedTable } from "@/components/admin/ai/ManualJoinedTable";
import { SuggestSetupDialog, type SuggestMode } from "@/components/admin/ai/SuggestSetupDialog";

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
  validateSearch: zodValidator(z.object({ zone: z.string().optional().catch(undefined) })),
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
  const { zone } = Route.useSearch();
  const navigate = useNavigate({ from: "/" });
  const [tab, setTabRaw] = useState<Tab>(zone ? "Joined" : "Pending");
  const [rulesOpen, setRulesOpen] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);
  const [ai, setAi] = useState<AiState>(zone ? { tab: "Joined" } : null);
  const {
    groups,
    pending,
    joined,
    placed,
    rejected,
    removed,
    acceptByRole,
    acceptAndSplit,
    reject,
    remove,
    override,
    splitIntoZones,
  } = useCrewMatch();
  const setTab = (t: Tab) => {
    setTabRaw(t);
    setAi(null);
  };
  const rejectedRows = [...rejected, ...excludedPendingEntries(pending)];
  const pendingCount = pending.reduce(
    (n, pg) => n + pg.candidates.filter((c) => c.tier !== "excluded").length,
    0,
  );
  const counts: Record<Tab, number> = {
    Pending: pendingCount,
    Joined: placed.length + joined.length,
    Rejected: rejectedRows.length,
    Removed: removed.length,
  };
  const zonesReady = groups.some((g) => g.roles.some((r) => r.quota > 0));
  const filterGroup = zone ? groups.find((g) => g.id === zone) : undefined;
  const filterZone = zone ? ZONES.find((item) => item.id === zone) : undefined;
  const placedRows = zone ? placed.filter((e) => e.zone === filterGroup?.zone) : placed;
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
            {tab === "Pending" && !aiOn && (
              <AiTriggerButton onClick={() => setSetupOpen(true)} disabled={pendingCount === 0}>
                Suggest with AI
              </AiTriggerButton>
            )}
            {tab === "Joined" && !aiOn && (
              <AiTriggerButton
                onClick={() => setAi({ tab: "Joined" })}
                disabled={!zonesReady || counts.Joined === 0}
              >
                Split into zones with AI
              </AiTriggerButton>
            )}
          </div>
        </div>
        <div className="mt-6">
          {tab === "Pending" && !aiOn && (
            <ManualPendingTable pending={pending} onAccept={acceptByRole} onReject={reject} />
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
                    onClick={() => setSetupOpen(true)}
                    className="border-white/60 bg-white/10 text-white hover:border-white hover:text-white"
                  >
                    Suggest again
                  </Button>
                </>
              }
            >
              <ApplicantSearch
                pending={pending}
                onAcceptByRole={
                  ai.mode === "zones"
                    ? (ids) =>
                        ids.forEach((id) => {
                          const pg = pending.find((g) => g.candidates.some((c) => c.id === id));
                          if (pg) acceptAndSplit(pg.role, [id]);
                        })
                    : acceptByRole
                }
                onReject={reject}
                onOverride={override}
              />
              <div className="mt-6">
                <QueueTab
                  mode={ai.mode}
                  pending={pending}
                  groups={groups}
                  onAcceptByRole={acceptByRole}
                  onAcceptAndSplit={acceptAndSplit}
                  onReject={reject}
                  onOverride={override}
                />
              </div>
            </AiModeFrame>
          )}
          {tab === "Joined" && !aiOn && (
            <>
              {joined.length > 0 && (
                <div className="mb-4 flex flex-wrap items-center gap-3 rounded-card border border-warning-300 bg-warning-0 px-5 py-3.5 text-sm">
                  <span className="flex-1">
                    <strong>{joined.length} joined applicants have no zone.</strong> Staff can't
                    check in on the event day without a zone and a zone supervisor.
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
              <ManualJoinedTable joined={joined} placed={placedRows} />
            </>
          )}
          {tab === "Joined" && ai?.tab === "Joined" && (
            <AiModeFrame
              title="Split into zones with AI"
              subtitle="Places people without a zone using each zone's staffing needs. No one already in a zone moves."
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
              {joined.length === 0 && (
                <p className="mb-4 rounded-card border border-dashed border-primary-soft bg-background/70 px-5 py-4 text-sm text-neutral-muted">
                  Everyone already has a zone. Accept more people from Pending, then split again.
                </p>
              )}
              <JoinedSection joined={joined} onSplit={splitIntoZones} />
              <MovedTable
                entries={placedRows}
                kind="placed"
                empty="No one placed yet"
                onRemove={remove}
              />
            </AiModeFrame>
          )}
          {tab === "Rejected" && (
            <MovedTable
              entries={rejectedRows}
              kind="rejected"
              empty="No one rejected yet"
              onOverride={override}
            />
          )}
          {tab === "Removed" && (
            <MovedTable entries={removed} kind="removed" empty="No one removed yet" />
          )}
        </div>
      </section>
      <SuggestSetupDialog
        open={setupOpen}
        onOpenChange={setSetupOpen}
        zonesReady={zonesReady}
        onSuggest={(mode) => {
          setSetupOpen(false);
          setAi({ tab: "Pending", mode });
        }}
      />
      <ScoringRulesDialog open={rulesOpen} onOpenChange={setRulesOpen} />
    </AdminShell>
  );
}
